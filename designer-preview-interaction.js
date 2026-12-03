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
    let hit,index=-1;for(const h of hits){if(h.object.material?.transparent||h.object.isReflector)continue;
    let object=h.object;while(object&&object!==getModel()&&!Number.isInteger(object.userData.itemIndex))object=object.parent;
    if(Number.isInteger(object?.userData.itemIndex)){hit=h;index=object.userData.itemIndex;}break;}if(index<0){select(-1);
    onSelect(-1);
    return;}e.stopImmediatePropagation();
    controls.enabled=false;
    select(index);
    onSelect(index);
    if(GarageModel.isLocked(getDoc(),getDoc().items[index])){controls.enabled=true;
    return;}const plane=new THREE.Plane(new THREE.Vector3(0,1,0),-hit.point.y);
    drag={id:e.pointerId,index,plane,start:hit.point.clone(),screen:[e.clientX,e.clientY],delta:{x:0,y:0},moved:false};
    canvas.setPointerCapture(e.pointerId);
    canvas.style.cursor='grabbing';}
  function move(e){if(!drag||e.pointerId!==drag.id)return;
    e.stopImmediatePropagation();
    if(Math.hypot(e.clientX-drag.screen[0],e.clientY-drag.screen[1])<4&&!drag.moved)return;
    const p=ray(e).ray.intersectPlane(drag.plane,new THREE.Vector3());
    if(!p)return;
    const o=getDoc().items[drag.index];
    let x=o.x+p.x-drag.start.x,y=o.y-p.z+drag.start.z;
    if(getDoc().state.snap){x=Math.round(x);y=Math.round(y);}if(Math.abs(x)>1000||Math.abs(y)>1000)return;drag.delta={x:x-o.x,y:y-o.y};drag.moved=true;getGroups().get(drag.index).position.set(drag.delta.x,0,-drag.delta.y);
    select(drag.index);}
  function up(e){if(!drag||e.pointerId!==drag.id)return;
    e.stopImmediatePropagation();
    const finished=drag;cancelGesture();
    if(e.type==='pointerup'&&finished.moved&&(finished.delta.x||finished.delta.y))onMove(finished.index,finished.delta);}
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
