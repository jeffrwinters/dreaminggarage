/* GPU presentation adapter. Design coordinates remain feet, X/Y plan and Z up. */
import * as THREE from './vendor/three/three.module.js';
import { OrbitControls } from './vendor/three/OrbitControls.js';
import { Reflector } from './vendor/three/Reflector.js';
import {createLighting} from './designer-light-rig.js?v=window-height-9';
import {createAssetLibrary} from './designer-assets.js?v=window-height-9';
import {createPreviewInteraction} from './designer-preview-interaction.js?v=window-height-9';
import { RoomEnvironment } from './vendor/three/RoomEnvironment.js';

const vector=p=>new THREE.Vector3(p[0],p[2],-p[1]);
const point=v=>[v.x,-v.z,v.y];
export function create(canvas,{onError=()=>{},onAssetsStatus=()=>{},onSelect=()=>{},onMove=()=>{}}={}){
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,preserveDrawingBuffer:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFShadowMap;
  const scene=new THREE.Scene(),camera=new THREE.PerspectiveCamera(50,1,.1,3000);
  const controls=new OrbitControls(camera,canvas);
  controls.enableDamping=true;controls.dampingFactor=.09;controls.maxPolarAngle=Math.PI*.49;controls.minDistance=1;controls.maxDistance=800;
  controls.mouseButtons={LEFT:THREE.MOUSE.ROTATE,MIDDLE:THREE.MOUSE.DOLLY,RIGHT:THREE.MOUSE.PAN};
  controls.touches={ONE:THREE.TOUCH.ROTATE,TWO:THREE.TOUCH.DOLLY_PAN};
  const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();
  const environment=pmrem.fromScene(room,.04);scene.environment=environment.texture;room.dispose();pmrem.dispose();
  let model=new THREE.Group(),doc=null,fingerprint='',active=false,frame=0,first=true,disposed=false;
  scene.add(model);
  const assetLibrary=createAssetLibrary(()=>{if(disposed)return;fingerprint='';update(doc);});
  const textures={},materials=new Map();let reflections=[],accentLights=[],itemGroups=new Map();
  function itemGroup(index){if(!Number.isInteger(index)||index<0)return model;let group=itemGroups.get(index);if(!group){group=new THREE.Group();group.userData.itemIndex=index;itemGroups.set(index,group);model.add(group);}return group;}
  const interaction=createPreviewInteraction({canvas,camera,scene,controls,getModel:()=>model,getDoc:()=>doc,getGroups:()=>itemGroups,isActive:()=>active,draw,onSelect,onMove});
  let seed=187;const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  function texture(kind){
    if(textures[kind])return textures[kind];
    const image=document.createElement('canvas');image.width=image.height=256;const c=image.getContext('2d');
    const pixels=c.createImageData(256,256);
    for(let y=0;y<256;y++)for(let x=0;x<256;x++){
      const noise=random(),grain=Math.sin(x*.35+Math.sin(y*.018)*3)+Math.sin(x*.12+Math.sin(y*.04));
      const value=kind==='timber'?156+grain*11+noise*18:kind==='steel'?185+Math.pow(Math.cos(x*Math.PI/32),24)*45+noise*3:178+noise*35+Math.sin(x*.1)*3;
      const i=(y*256+x)*4;pixels.data[i]=pixels.data[i+1]=pixels.data[i+2]=value;pixels.data[i+3]=255;
    }
    c.putImageData(pixels,0,0);
    const t=new THREE.CanvasTexture(image);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());
    textures[kind]=t;return t;
  }
  function material(slot,color){
    const p=doc.state.presentation,key=slot+':'+color+':'+p.floor;
    if(materials.has(key))return materials.get(key);
    const defaults={timber:'#a77b49',steel:'#66737b',trim:doc.state.colors.trim,roof:doc.state.colors.roof,wall:doc.state.colors.wall,concrete:'#a6a59e',plaster:'#dedbd3',glass:'#a5bbc0',door:'#d8d5cb',leather:'#72503a',fabric:'#656d68',rubber:'#171b1d',chrome:'#a6b3b7',paint:'#788c99',emissive:'#ffe1a1'};
    const options={color:color||defaults[slot]||'#a4aea4',roughness:.65,metalness:0,side:THREE.DoubleSide};
    if(['steel','roof','trim','door','chrome'].includes(slot)){options.metalness=slot==='chrome'?.9:.55;options.roughness=slot==='chrome'?.18:.34;}
    if(['wall','roof','steel','door'].includes(slot)){options.bumpMap=texture('steel');options.bumpScale=.035;}
    if(slot==='timber'){options.map=texture('timber');options.bumpMap=texture('timber');options.bumpScale=.035;options.roughness=.66;}
    if(slot==='concrete'){options.map=texture('concrete');options.bumpMap=texture('concrete');options.bumpScale=.018;options.roughness=p.floor==='polished'?.19:.82;}
    if(slot==='paint'){options.metalness=.6;options.roughness=.23;options.clearcoat=1;options.clearcoatRoughness=.15;}
    if(slot==='glass'){options.color=new THREE.Color(color||'#b9d5db');options.transparent=true;options.opacity=.22;options.roughness=.08;options.metalness=.18;options.depthWrite=false;}
    if(slot==='leather'){options.roughness=.4;options.bumpMap=texture('concrete');options.bumpScale=.008;}
    if(slot==='emissive'){options.emissive=new THREE.Color(color||'#ffe1a1');options.emissiveIntensity=3;options.roughness=.3;}
    const mat=new THREE.MeshPhysicalMaterial(options);materials.set(key,mat);return mat;
  }
  function clearModel(){
    interaction.clear();itemGroups=new Map();
    reflections.forEach(r=>r.dispose());reflections=[];scene.remove(model);model.traverse(o=>{if(!o.userData.sharedAsset)o.geometry?.dispose();if(o.isPoints)o.material.dispose();if(o.isLight&&o.shadow){o.shadow.map?.dispose();o.shadow.mapPass?.dispose();}});
    materials.forEach(m=>m.dispose());materials.clear();model=new THREE.Group();scene.add(model);
  }
  function geometry(d){
    let g;
    if(d.type==='box'){g=new THREE.BoxGeometry(...[d.size[0],d.size[2],d.size[1]]);g.translate(...vector(d.position).toArray());}
    else if(d.type==='beam'){
      const a=vector(d.a),b=vector(d.b),delta=b.clone().sub(a);g=new THREE.BoxGeometry(d.width||.25,delta.length(),d.depth||d.width||.25);
      g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize()));g.translate(...a.add(b).multiplyScalar(.5).toArray());
    }else if(d.type==='cylinder'){
      g=new THREE.CylinderGeometry(d.radius,d.radius,d.height,16);if(d.axis==='x')g.rotateZ(Math.PI/2);if(d.axis==='y')g.rotateX(Math.PI/2);g.translate(...vector(d.position).toArray());
    }else if(d.type==='sphere'){g=new THREE.SphereGeometry(1,16,10);g.scale(d.size[0]/2,d.size[2]/2,d.size[1]/2);g.translate(...vector(d.position).toArray());}
    else if(d.type==='polygon'){
      const vertices=[];for(let i=1;i<d.points.length-1;i++)for(const p of [d.points[0],d.points[i],d.points[i+1]])vertices.push(...vector(p).toArray());
      g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));g.computeVertexNormals();
    }
    if(!g)return null;
    if(g.index){const expanded=g.toNonIndexed();g.dispose();g=expanded;}
    // World-scale UVs prevent texture stretching when a footprint is resized.
    const positions=g.getAttribute('position'),normals=g.getAttribute('normal'),uv=[];
    for(let i=0;i<positions.count;i++){
      const nx=Math.abs(normals.getX(i)),ny=Math.abs(normals.getY(i)),nz=Math.abs(normals.getZ(i));
      uv.push((nx>ny&&nx>nz?positions.getZ(i):positions.getX(i))/4,(ny>nx&&ny>nz?positions.getZ(i):positions.getY(i))/4);
    }
    g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));return g;
  }
  function addMeshes(descriptors){
    // Batch by object and material so each editable group can move without rebuilding geometry.
    const batches=new Map();
    for(const d of descriptors){const g=geometry(d);if(!g)continue;const mat=material(d.material,d.color),index=d.itemIndex??(/^(?:vehicle|opening)-(\d+)-/.exec(d.id||'')?.[1]*1),owner=Number.isInteger(index)?index:-1,key=mat.uuid+':'+owner;let batch=batches.get(key);if(!batch)batches.set(key,batch={mat,owner,p:[],n:[],uv:[]});
      for(const [name,key] of [['position','p'],['normal','n'],['uv','uv']]){const a=g.getAttribute(name).array;for(let i=0;i<a.length;i++)batch[key].push(a[i]);}g.dispose();}
    for(const b of batches.values()){const mat=b.mat,g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(b.p,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(b.n,3));g.setAttribute('uv',new THREE.Float32BufferAttribute(b.uv,2));g.computeBoundingSphere();const mesh=new THREE.Mesh(g,mat);mesh.castShadow=!mat.transparent;mesh.receiveShadow=true;itemGroup(b.owner).add(mesh);}
  }
  function elevated(mesh,height){
    if(!height)return mesh;const copy={...mesh},lift=p=>[p[0],p[1],p[2]+height];
    if(mesh.position)copy.position=lift(mesh.position);if(mesh.points)copy.points=mesh.points.map(lift);if(mesh.a){copy.a=lift(mesh.a);copy.b=lift(mesh.b);}return copy;
  }
  function legacy(doc,replaced){
    const state={...doc.state,loft:{...doc.state.loft,enabled:false},lighting:{...doc.state.lighting,time:'day'},layers:{...doc.state.layers,shell:{...doc.state.layers.shell,visible:false}}};
    const content={faces:[]};doc.items.forEach((o,index)=>{if(replaced.includes(o.t)||['door','window'].includes(o.t))return;if(!GarageModel.isVisible(doc,o))return;const source={...o};delete source.floor;const built=GarageScene.geometry({state,items:[source]},{visibility:'roof-off'});content.faces.push(...built.faces.map(f=>({...elevated(f,GarageModel.itemElevation(doc,o)),itemIndex:index})));});
    const extensions=GarageScene.geometry({state:{...doc.state,loft:{...doc.state.loft,enabled:false},lighting:{...doc.state.lighting,time:'day'}},items:[]},{visibility:'exterior'});
    const faces=content.faces.filter(f=>!['slab','foundation'].includes(f.kind)).concat(extensions.faces.filter(f=>/^(porch-|lean-|extension-|post$)/.test(f.kind)&&(!/roof/.test(f.kind)||doc.state.presentation.roofVisible)));
    function slot(f){if(f.emissive)return'emissive';if(/window/.test(f.kind))return'glass';if(/wheel|grille/.test(f.kind))return'rubber';if(/hub/.test(f.kind))return'chrome';if(/vehicle-body|vehicle-roof|truck-bed|boat-hull/.test(f.kind))return'paint';if(/deck|bench|post|railing/.test(f.kind))return'timber';if(/roof/.test(f.kind))return'roof';return'steel';}
    const glow=doc.state.lighting.time==='day'?{faces:[],lights:[]}:GarageScene.geometry({state:{...state,lighting:doc.state.lighting},items:doc.items.filter(o=>!replaced.includes(o.t)&&!['door','window'].includes(o.t))},{visibility:'roof-off'});
    accentLights=glow.lights.filter(l=>['fire','sign','landscape'].includes(l.kind)).slice(0,4).map((l,i)=>({...l,id:'accent-'+i,kind:'accent',intensity:75}));
    return faces.concat(glow.faces.filter(f=>f.emissive)).map((f,i)=>({id:'legacy-'+i,itemIndex:f.itemIndex,type:'polygon',points:f.points,kind:f.kind,material:slot(f),color:f.color}));
  }
  function lighting(lights){const rig=createLighting(doc,lights);model.add(rig.group);scene.background=new THREE.Color(rig.background);scene.environmentIntensity=rig.environmentIntensity;scene.fog=new THREE.Fog(rig.background,rig.fogNear,rig.fogFar);}
  function update(next){
    const key=JSON.stringify(next);if(key===fingerprint)return;fingerprint=key;interaction.cancelGesture();doc=next;clearModel();seed=187;
    const p=doc.state.presentation,structure=GarageArchitecture.build(doc,p),furniture=GarageFurnishings.build(doc,p),vehicles=GarageVehicles.build(doc,p),loft=GarageLoft.build(doc);furniture.meshes=furniture.meshes.map(mesh=>elevated(mesh,GarageModel.itemElevation(doc,doc.items[mesh.itemIndex])));
    if(p.assets==='detailed'){for(let i=0;i<doc.items.length;i++){const item=doc.items[i];if(!GarageModel.isVisible(doc,item)||!['couch','office','desk','chair'].includes(item.t))continue;const detailed=assetLibrary.furniture(item,GarageModel.itemElevation(doc,item));if(detailed.replaced.size){itemGroup(i).add(detailed.group);furniture.meshes=furniture.meshes.filter(m=>m.itemIndex!==i||(!detailed.replaced.has('*')&&!detailed.replaced.has(m.kind)));}}for(const a of loft.assetItems||[]){if(!['couch','office'].includes(a.item.t))continue;const detailed=assetLibrary.furniture(a.item,a.elevation,a.mirror);if(detailed.replaced.size){model.add(detailed.group);loft.meshes=loft.meshes.filter(m=>m.assetGroup!==a.id||(!detailed.replaced.has('*')&&!detailed.replaced.has(m.kind)));}}}
    onAssetsStatus(p.assets==='detailed'?assetLibrary.status():'');
    const descriptors=structure.meshes.concat(furniture.meshes,vehicles.meshes,loft.meshes.map(({itemIndex,...mesh})=>mesh),legacy(doc,[...furniture.replacedTypes,...vehicles.replacedTypes]));
    const s=doc.state,span=Math.max(s.shopW,s.shopD)*3;
    descriptors.push({id:'site-ground',type:'box',position:[s.shopW/2,s.shopD/2,-.7],size:[span,span,.2],material:'ground',color:s.environment==='desert'?'#9a8b75':s.environment==='studio'?'#757c79':'#4e5b46'});
    descriptors.push({id:'approach',type:'box',position:[s.shopW/2,-18,-.22],size:[s.shopW+12,36,.22],material:'concrete',color:'#898b87'});
    addMeshes(descriptors);
    if(p.floor==='polished'){
      const mirror=new Reflector(new THREE.PlaneGeometry(s.shopW,s.shopD+36),{textureWidth:768,textureHeight:768,color:0x858b88,multisample:0});
      mirror.rotation.x=-Math.PI/2;mirror.position.set(s.shopW/2,.012,-(s.shopD-36)/2);
      mirror.material.fragmentShader=mirror.material.fragmentShader.replace('blendOverlay( base.rgb, color ), 1.0','blendOverlay( base.rgb, color ), 0.18');
      mirror.material.transparent=true;mirror.material.depthWrite=false;mirror.renderOrder=2;model.add(mirror);reflections.push(mirror);
    }
    lighting(loft.lights.concat(structure.lights,furniture.lights||[],accentLights));renderer.toneMappingExposure=p.exposure;
    if(first){preset('hero');first=false;}resize();interaction.refresh();draw();
  }
  function preset(name){if(!doc)return;const s=doc.state,W=s.shopW,D=s.shopD,H=s.wallHeight;let position,target,fov=50;
    if(name==='loft'&&doc.state.loft.enabled){const l=doc.state.loft;position=[l.x+l.width*.5,l.y-6,l.elevation+5.5];target=[l.x+l.width*.5,l.y+l.depth*.6,l.elevation+4.8];fov=65;}
    else if(name==='interior'){position=[W*.22,D*.12,5.5];target=[W*.7,D*.82,6];fov=65;}
    else if(name==='front'){position=[W/2,-Math.max(28,W*.95),H*.8];target=[W/2,D*.3,H*.48];}
    else if(name==='workshop'){position=[W*.78,D*.7,5.5];target=[W*.2,D*.91,5.5];fov=65;}
    else{position=[W*1.35,-Math.max(W,D)*.65,H*1.45];target=[W*.45,D*.38,H*.45];}
    restore({position,target,fov});
  }
  function snapshot(){return{position:point(camera.position),target:point(controls.target),fov:camera.fov};}
  function restore(view){camera.position.copy(vector(view.position));controls.target.copy(vector(view.target));camera.fov=view.fov||50;camera.updateProjectionMatrix();controls.update();draw();}
  function resize(){const r=canvas.getBoundingClientRect();if(!r.width||!r.height)return;renderer.setSize(Math.round(r.width),Math.round(r.height),false);camera.aspect=r.width/r.height;camera.updateProjectionMatrix();draw();}
  function draw(){if(disposed||!doc)return;try{renderer.render(scene,camera);}catch(e){onError(e);setActive(false);}}
  function tick(){if(!active||disposed)return;if(!interaction.isDragging()&&controls.update())draw();frame=requestAnimationFrame(tick);}
  function setActive(value){if(!value)interaction.cancelGesture();active=value;cancelAnimationFrame(frame);if(value){resize();tick();}}
  function exportPNG(width=2560){
    const previous=renderer.getSize(new THREE.Vector2()),ratio=renderer.getPixelRatio(),aspect=camera.aspect;
    try{interaction.showSelection(false);renderer.setPixelRatio(1);const w=Math.min(3840,Math.max(1280,width)),h=Math.round(w*2/3);renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();renderer.render(scene,camera);return canvas.toDataURL('image/png');}
    finally{interaction.showSelection(true);renderer.setPixelRatio(ratio);renderer.setSize(previous.x,previous.y,false);camera.aspect=aspect;camera.updateProjectionMatrix();draw();}
  }
  const lost=e=>{e.preventDefault();setActive(false);onError(Error('The graphics context was interrupted. Reopen Render studio to try again, or keep designing in the planning view.'));};canvas.addEventListener('webglcontextlost',lost);
  return{update,preset,select:interaction.select,cancelGesture:interaction.cancelGesture,isDragging:interaction.isDragging,camera:snapshot,restore,resize,setActive,exportPNG,whenReady:()=>assetLibrary.whenReady(),dispose(){interaction.dispose();disposed=true;setActive(false);controls.dispose();clearModel();assetLibrary.dispose();textures&&Object.values(textures).forEach(t=>t.dispose());environment.dispose();renderer.dispose();canvas.removeEventListener('webglcontextlost',lost);}};
}
