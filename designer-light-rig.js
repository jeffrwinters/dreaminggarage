/* Presentation lighting, not a radiosity or certified illumination simulation.
 * Sources are rebuilt with the saved design; static shadow maps need no loop.
 */
import * as THREE from './vendor/three/three.module.js';
import { RectAreaLightUniformsLib } from './vendor/three/RectAreaLightUniformsLib.js';

let areaUniformsReady=false;
const vector=p=>new THREE.Vector3(p[0],p[2],-p[1]);
const finitePoint=p=>Array.isArray(p)&&p.length===3&&p.every(Number.isFinite);
const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));

// Approximate correlated color temperature, converted from display RGB into
// Three's linear working space. Fixture color controls intentionally override
// the warm/neutral descriptor defaults; signs and fire retain their own hues.
function temperature(kelvin){
  const t=clamp(kelvin,2700,6500)/100;
  const r=t<=66?255:329.698727446*Math.pow(t-60,-.1332047592);
  const g=t<=66?99.4708025861*Math.log(t)-161.1195681661:288.1221695283*Math.pow(t-60,-.0755148492);
  const b=t>=66?255:t<=19?0:138.5177312231*Math.log(t-10)-305.0447927307;
  return new THREE.Color().setRGB(clamp(r,0,255)/255,clamp(g,0,255)/255,clamp(b,0,255)/255,THREE.SRGBColorSpace);
}

// Choose a spatial spread rather than the first row of fixtures. Seeding with
// the lowest fixture also preserves lighting underneath a mezzanine when the
// input contains both upper- and lower-level practicals.
function spread(fixtures,count){
  if(fixtures.length<=count)return fixtures.slice();
  const chosen=[fixtures.reduce((a,b)=>a.position[2]<=b.position[2]?a:b)];
  const upper=fixtures.find(f=>f.group==='upper'||f.level==='upper');
  if(upper&&upper!==chosen[0]&&chosen.length<count)chosen.push(upper);
  while(chosen.length<count){
    let best=null,bestDistance=-1;
    for(const fixture of fixtures){
      if(chosen.includes(fixture))continue;
      const distance=Math.min(...chosen.map(other=>Math.hypot(...fixture.position.map((v,i)=>v-other.position[i]))));
      if(distance>bestDistance){best=fixture;bestDistance=distance;}
    }
    if(!best)break;chosen.push(best);
  }
  return chosen;
}

export function createLighting(doc,fixtures=[]){
  if(!areaUniformsReady){RectAreaLightUniformsLib.init();areaUniformsReady=true;}
  const state=doc.state||{},presentation=state.presentation||{};
  const enabled={time:'day',interior:true,exterior:true,landscape:true,...state.lighting};
  const time=enabled.time,night=time==='night',dusk=time==='dusk';
  const factor=clamp(Number.isFinite(presentation.lightIntensity)?presentation.lightIntensity:1,.25,2.5);
  const kelvin=Number.isFinite(presentation.lightTemperature)?presentation.lightTemperature:3200;
  const warm=temperature(kelvin),outsideWarm=temperature(kelvin-150);
  const soft=presentation.shadowSoftness!=='crisp';
  const W=state.shopW||40,D=state.shopD||60,H=state.wallHeight||12;
  const group=new THREE.Group();group.name='garage-light-rig';
  const background=night?'#0a1421':dusk?'#596472':'#b6c9d1';
  const environmentIntensity=night?.12:dusk?.32:.68;

  const hemisphere=new THREE.HemisphereLight(night?'#8197b5':dusk?'#aab5c4':'#e1ebf2',night?'#20272b':'#665b4c',night?.16:dusk?.42:.72);
  hemisphere.name='sky-fill';group.add(hemisphere);
  const sun=new THREE.DirectionalLight(night?'#91a9d0':dusk?'#ffca9b':'#fff0d9',night?.2:dusk?1.5:2.7);
  sun.name=night?'moon-key':'sun-key';
  sun.position.set(W*.15,Math.max(55,H*4.5),D*.52);
  sun.target.position.set(W/2,0,-D/2);sun.castShadow=true;
  sun.shadow.mapSize.set(2048,2048);
  const span=Math.max(W,D)*.78+28;
  Object.assign(sun.shadow.camera,{left:-span,right:span,top:span,bottom:-span,near:.5,far:Math.max(350,span*4)});
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.bias=-.00015;sun.shadow.normalBias=.045;
  sun.shadow.radius=soft?3.2:.65;sun.shadow.intensity=soft?.78:.92;
  sun.shadow.autoUpdate=false;sun.shadow.needsUpdate=true;
  group.add(sun,sun.target);

  const valid=fixtures.filter(f=>f&&finitePoint(f.position));
  const indoor=enabled.interior?valid.filter(f=>f.kind==='interior'):[];
  const outside=enabled.exterior?valid.filter(f=>f.kind==='exterior'):[];
  const accents=valid.filter(f=>{
    if(f.kind==='sign')return enabled.interior;
    return ['accent','landscape','fire'].includes(f.kind)&&enabled.landscape;
  });
  const areaSources=spread(indoor,8);
  for(const [i,fixture] of areaSources.entries()){
    const sourceStrength=clamp((fixture.intensity||150)/150,.35,2);
    const area=new THREE.RectAreaLight(warm,(night?34:dusk?27:19)*sourceStrength*factor,fixture.width||4.8,fixture.height||2.4);
    area.name=`practical-area-${fixture.id||i}`;
    area.position.copy(vector(fixture.position));
    const target=finitePoint(fixture.target)?fixture.target:[fixture.position[0],fixture.position[1],0];
    area.lookAt(vector(target));
    group.add(area);
  }

  // Area lights do not cast shadows in WebGLRenderer. Two modest overlapping
  // spot sources add contact/occlusion cues without eight shadow-map passes.
  for(const [i,fixture] of spread(areaSources,2).entries()){
    const spot=new THREE.SpotLight(warm,(fixture.intensity||150)*(night?1.7:dusk?1.5:1.1)*factor,Math.max(40,H*3),Math.PI*.39,soft?.85:.48,2);
    spot.name=`practical-shadow-${i}`;
    spot.position.copy(vector(fixture.position));
    spot.target.position.copy(vector(finitePoint(fixture.target)?fixture.target:[fixture.position[0],fixture.position[1],0]));
    spot.castShadow=true;spot.shadow.mapSize.set(1024,1024);
    spot.shadow.bias=-.00012;spot.shadow.normalBias=.025;
    spot.shadow.radius=soft?3.6:.55;spot.shadow.intensity=soft?.72:.9;
    spot.shadow.camera.near=.2;spot.shadow.camera.far=spot.distance;
    spot.shadow.autoUpdate=false;spot.shadow.needsUpdate=true;
    group.add(spot,spot.target);
  }
  if(indoor.length){
    // Small unshadowed fill is an explicit presentation approximation for
    // bounced light; it keeps lower-level details readable without white wash.
    const bounce=new THREE.AmbientLight(warm,(night?.10:dusk?.065:.035)*factor);
    bounce.name='restrained-interior-bounce';group.add(bounce);
  }
  for(const [i,fixture] of spread(outside,4).entries()){
    const spot=new THREE.SpotLight(outsideWarm,(fixture.intensity||100)*(night?2.2:1.2)*factor,Math.max(32,H*2.6),Math.PI*.31,.8,2);
    spot.name=`exterior-practical-${i}`;spot.position.copy(vector(fixture.position));
    spot.target.position.copy(vector(finitePoint(fixture.target)?fixture.target:[fixture.position[0],fixture.position[1],0]));
    group.add(spot,spot.target);
  }
  for(const [i,fixture] of spread(accents,4).entries()){
    const point=new THREE.PointLight(fixture.color||'#ffbb7b',(fixture.intensity||65)*(night?2.7:1.4)*factor,24,2);
    point.name=`accent-practical-${i}`;point.position.copy(vector(fixture.position));group.add(point);
  }
  group.userData={areaLightCount:areaSources.length,shadowLightCount:1+Math.min(2,areaSources.length),shadowSoftness:soft?'soft':'crisp'};
  return{group,background,environmentIntensity,fogNear:160,fogFar:650};
}
