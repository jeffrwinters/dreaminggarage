/* Locally hosted CC0 furniture. Shared GPU resources live until library disposal. */
import * as THREE from './vendor/three/three.module.js';
import { GLTFLoader } from './vendor/three/GLTFLoader.js';
const files={sofa:'sofa_02/sofa_02_1k.gltf',chair:'modern_arm_chair_01/modern_arm_chair_01_1k.gltf',desk:'metal_office_desk/metal_office_desk_1k.gltf'};
export function createAssetLibrary(onChange=()=>{}){
  const loader=new GLTFLoader(),records=new Map();let disposed=false;
  function release(scene){const geometry=new Set(),materials=new Set(),textures=new Set();scene.traverse(o=>{if(o.geometry)geometry.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:o.material?[o.material]:[]){materials.add(m);for(const value of Object.values(m))if(value?.isTexture)textures.add(value);}});geometry.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose());}
  function notify(){if(!disposed&&![...records.values()].some(r=>r.status==='loading'))onChange();}
  function request(type){
    if(records.has(type))return records.get(type);
    const record={status:'loading',scene:null,promise:null};records.set(type,record);
    record.promise=loader.loadAsync(new URL('./assets/curated/polyhaven/'+files[type],import.meta.url).href).then(gltf=>{
      if(disposed){release(gltf.scene);return;}
      const bounds=new THREE.Box3().setFromObject(gltf.scene),center=bounds.getCenter(new THREE.Vector3());
      const wrapper=new THREE.Group();wrapper.add(gltf.scene);gltf.scene.position.sub(new THREE.Vector3(center.x,bounds.min.y,center.z));
      wrapper.updateMatrixWorld(true);record.size=bounds.getSize(new THREE.Vector3());record.scene=wrapper;record.status='ready';
      wrapper.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.userData.sharedAsset=true;}});notify();
    }).catch(()=>{record.status='failed';notify();});return record;
  }
  function instance(type,rect,height,elevation=0,mirror=false,room=null){
    const r=request(type);if(r.status!=='ready')return null;
    const long=['sofa','desk'].includes(type)&&rect.h>rect.w;
    const scale=Math.min((long?rect.h:rect.w)*.94/r.size.x,(long?rect.w:rect.h)*.94/r.size.z,height/r.size.y);
    const group=r.scene.clone(true);group.scale.setScalar(scale);
    if(long)group.rotation.y=Math.PI/2;if(type==='chair')group.rotation.y=Math.PI;
    let x=rect.x+rect.w/2;if(mirror&&room)x=room.x+room.w-(x-room.x);
    group.position.set(x,elevation,-(rect.y+rect.h/2));return group;
  }
  function furniture(item,elevation=0,mirror=false){
    const group=new THREE.Group(),replaced=new Set();const {x,y,w,h}=item;
    if(item.t==='couch'){
      const sofa=instance('sofa',{x,y,w,h},3.1,elevation,mirror,item);
      if(sofa){group.add(sofa);replaced.add('*');}
    }else if(item.t==='desk'||item.t==='chair'){
      const loaded=instance(item.t,{x,y,w,h},item.t==='desk'?2.67:3.3,elevation,mirror,item);if(loaded){group.add(loaded);if(item.t==='chair')replaced.add('*');else for(const k of ['desk-top','desk-leg','desk-pedestal'])replaced.add(k);}
    }else if(item.t==='office'){
      const desk=instance('desk',{x:x+w*.1,y:y+h*.58,w:w*.66,h:h*.32},2.66,elevation,mirror,item);
      if(desk){group.add(desk);for(const k of ['desk-top','desk-leg','desk-pedestal','desk-drawer'])replaced.add(k);}
      const chair=instance('chair',{x:x+w*.28,y:y+h*.31,w:w*.3,h:h*.3},3.3,elevation,mirror,item);
      if(chair){group.add(chair);for(const k of ['chair-base','chair-pedestal','desk-chair','chair-arm','chair-arm-pad'])replaced.add(k);}
    }
    return{group,replaced};
  }
  return{furniture,status(){const all=[...records.values()];return all.some(r=>r.status==='loading')?'Loading detailed furnishings…':all.some(r=>r.status==='failed')?'Some details unavailable · lightweight models retained':all.length?'Detailed furnishings ready':'';},async whenReady(){let timer;await Promise.race([Promise.allSettled([...records.values()].map(r=>r.promise)),new Promise(resolve=>{timer=setTimeout(resolve,15000);})]);clearTimeout(timer);},dispose(){disposed=true;for(const r of records.values())if(r.scene)release(r.scene);records.clear();}};
}
