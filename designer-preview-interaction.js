import * as THREE from './vendor/three/three.module.js';

// Preview gestures only move rendered groups. The controller validates and saves on release.
export function createPreviewInteraction({canvas,camera,scene,controls,getModel,getDoc,getGroups,isActive,draw,onSelect,onMove}){
  let drag=null,selection=null,selectedIndex=-1;
  const raycaster=new THREE.Raycaster(),mouse=new THREE.Vector2();
  function select(index){selectedIndex=index;
    selection?.removeFromParent();
    selection?.geometry.dispose();
    selection?.material.dispose();
    selection=null;
    const group=getGroups().get(index);
    if(group){const box=new THREE.Box3().setFromObject(group);
    selection=new THREE.Box3Helper(box,GarageModel.isLocked(getDoc(),getDoc().items[index])?0xd5ac71:0x71e8d2);
    selection.material.depthTest=false;
    selection.renderOrder=10;
    scene.add(selection);}draw();}
  function ray(e){const r=canvas.getBoundingClientRect();mouse.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);raycaster.setFromCamera(mouse,camera);
    return raycaster;}
  function cancelGesture(){if(!drag)return;
    const group=getGroups().get(drag.index);
    if(group)group.position.set(0,0,0);
    drag=null;
    controls.enabled=true;
    canvas.style.cursor='grab';
    select(selectedIndex);}
  function down(e){if(!isActive()||e.button!==0||e.shiftKey)return;
    if(drag){cancelGesture();
    return;}const hits=ray(e).intersectObject(getModel(),true);
    let hit,index=-1;for(const h of hits){if(h.object.isReflector)continue;
    let object=h.object;while(object&&object!==getModel()&&!Number.isInteger(object.userData.itemIndex))object=object.parent;
    const owner=object?.userData.itemIndex,item=getDoc().items[owner];if(h.object.material?.transparent&&!['door','window'].includes(item?.t))continue;if(Number.isInteger(owner)){hit=h;index=owner;}break;}if(index<0){select(-1);
    onSelect(-1);
    return;}e.stopImmediatePropagation();
    controls.enabled=false;
    select(index);
    onSelect(index);
    if(GarageModel.isLocked(getDoc(),getDoc().items[index])){controls.enabled=true;
    return;}const item=getDoc().items[index],opening=['door','window'].includes(item.t),normal=!opening?new THREE.Vector3(0,1,0):new THREE.Vector3(...(['north','south'].includes(item.wall)?[0,0,1]:[1,0,0])),plane=new THREE.Plane().setFromNormalAndCoplanarPoint(normal,hit.point);
    drag={id:e.pointerId,index,plane,start:hit.point.clone(),screen:[e.clientX,e.clientY],delta:{x:0,y:0},moved:false};
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor='grabbing';}
  function move(e){if(!drag||e.pointerId!==drag.id)return;
    e.stopImmediatePropagation();
    if(Math.hypot(e.clientX-drag.screen[0],e.clientY-drag.screen[1])<4&&!drag.moved)return;
    const p=ray(e).ray.intersectPlane(drag.plane,new THREE.Vector3());
    if(!p)return;
    const doc=getDoc(),o=doc.items[drag.index],opening=['door','window'].includes(o.t);
    let x=o.x+p.x-drag.start.x,y=o.y-p.z+drag.start.z,z=o.sill+(p.y-drag.start.y);
    if(doc.state.snap){x=Math.round(x);y=Math.round(y);z=Math.round(z);}
    if(![x,y].every(Number.isFinite)||Math.abs(x)>1000||Math.abs(y)>1000)return;
    if(opening){
      const horizontal=['north','south'].includes(o.wall),length=horizontal?doc.state.shopW:doc.state.shopD;
      const offset=Math.max(0,Math.min(length-o.openingWidth,horizontal?x:y));
      x=horizontal?offset:o.x;y=horizontal?o.y:offset;
      z=o.t==='window'?Math.max(0,Math.min(doc.state.wallHeight-o.openingHeight,z)):0;
    }else if(o.floor==='upper'){
      const placed=GarageModel.placeUpper(doc,{...o,x,y});x=placed.x;y=placed.y;
    }
    drag.delta={x:x-o.x,y:y-o.y,...(opening?{z:z-o.sill}:{})};drag.moved=true;
    getGroups().get(drag.index).position.set(drag.delta.x,drag.delta.z||0,-drag.delta.y);
    select(drag.index);}
  function up(e){if(!drag||e.pointerId!==drag.id)return;
    e.stopImmediatePropagation();
    const finished=drag;cancelGesture();
    if(e.type==='pointerup'&&finished.moved&&(finished.delta.x||finished.delta.y||finished.delta.z))onMove(finished.index,finished.delta);}
  canvas.addEventListener('pointerdown',down,true);
    canvas.addEventListener('pointermove',move,true);
    canvas.addEventListener('pointerup',up,true);
    canvas.addEventListener('pointercancel',up,true);
    canvas.style.cursor='grab';
  function clear(){selection?.removeFromParent();
    selection?.geometry.dispose();
    selection?.material.dispose();
    selection=null;}
  return {select,refresh:()=>select(selectedIndex),showSelection:value=>{if(selection)selection.visible=value;},cancelGesture,isDragging:()=>!!drag,clear,dispose(){cancelGesture();clear();
    canvas.removeEventListener('pointerdown',down,true);
    canvas.removeEventListener('pointermove',move,true);
    canvas.removeEventListener('pointerup',up,true);
    canvas.removeEventListener('pointercancel',up,true);}};
}
