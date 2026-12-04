const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../designer-model.js');

async function workspace({locked=false,wall=false,item=null}={}){
  global.GarageModel=M;
  const THREE=await import('../vendor/three/three.module.js');
  const {createPreviewInteraction}=await import('../designer-preview-interaction.js');
  const doc=M.normalize({...M.defaults(),items:[item||{t:'car',x:0,y:0,w:8,h:16,color:'#ffffff'}]});
  doc.state.layers[M.layerKey(doc.items[0])].locked=locked;
  const handlers={},moves=[],selected=[],controls={enabled:true};
  const canvas={style:{},setPointerCapture(){},getBoundingClientRect:()=>({left:0,top:0,width:400,height:400}),addEventListener:(name,fn)=>handlers[name]=fn,removeEventListener:name=>delete handlers[name]};
  const model=new THREE.Group(),group=new THREE.Group();group.userData.itemIndex=0;model.add(group);
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(4,4,4),new THREE.MeshBasicMaterial());group.add(mesh);
  if(wall){const obstruction=new THREE.Mesh(new THREE.BoxGeometry(20,1,20),new THREE.MeshBasicMaterial());obstruction.position.y=5;model.add(obstruction);}
  if(item){mesh.position.y=2;if(item.t==='window'){mesh.material.transparent=true;mesh.material.opacity=.25;}}
  model.updateMatrixWorld(true);
  const camera=new THREE.PerspectiveCamera(50,1,.1,100);camera.position.set(0,15,0);camera.up.set(0,0,-1);camera.lookAt(0,0,0);if(item){camera.up.set(0,1,0);camera.position.set(...(['east','west'].includes(item.wall)?[15,4,0]:[0,4,15]));camera.lookAt(0,2,0);}camera.updateMatrixWorld(true);
  const api=createPreviewInteraction({canvas,camera,scene:new THREE.Scene(),controls,getModel:()=>model,getDoc:()=>doc,getGroups:()=>new Map([[0,group]]),isActive:()=>true,draw:()=>model.updateMatrixWorld(true),onSelect:i=>selected.push(i),onMove:(i,d)=>moves.push({i,...d})});
  const event=(type,x=200,y=200)=>handlers[type]({type,button:0,pointerId:1,clientX:x,clientY:y,stopImmediatePropagation(){}});
  return{api,event,group,moves,controls,doc,selected};
}
test('Preview moves only the rendered group until release, saves once, and cancellation rolls back',async()=>{
  const w=await workspace();w.event('pointerdown');assert.equal(w.controls.enabled,false);
  w.event('pointermove',250,200);assert.ok(w.group.position.x>0);assert.equal(w.moves.length,0);assert.equal(w.doc.items[0].x,0);
  w.event('pointerup',250,200);assert.equal(w.moves.length,1);assert.equal(w.moves[0].x,Math.round(w.moves[0].x));assert.equal(w.group.position.x,0);assert.equal(w.controls.enabled,true);
  w.event('pointerdown');w.event('pointermove',260,200);w.api.cancelGesture();w.event('pointerup',260,200);assert.equal(w.moves.length,1);assert.equal(w.group.position.x,0);w.api.dispose();
});
test('Preview respects locked objects and opaque walls; pointer cancellation never saves',async()=>{
  const locked=await workspace({locked:true});locked.event('pointerdown');locked.event('pointermove',250,200);locked.event('pointerup');assert.equal(locked.moves.length,0);assert.equal(locked.group.position.x,0);locked.api.dispose();
  const hidden=await workspace({wall:true});hidden.event('pointerdown');assert.deepEqual(hidden.selected,[-1]);assert.equal(hidden.controls.enabled,true);hidden.api.dispose();
  const w=await workspace();w.event('pointerdown');w.event('pointermove',250,200);w.event('pointercancel');assert.equal(w.moves.length,0);assert.equal(w.group.position.x,0);w.api.dispose();
});

test('Preview windows drag on all four host walls with height and edge clamps; doors stay on the ground',async()=>{
  for(const wall of ['north','east','south','west']){
    const item={t:'window',wall,offset:5,openingWidth:4,openingHeight:4,sill:3},w=await workspace({item});
    w.event('pointerdown');w.event('pointermove',250,150);w.event('pointerup',250,150);
    assert.equal(w.moves.length,1,wall);const d=w.moves[0];assert.equal(['north','south'].includes(wall)?d.y:d.x,0,wall);assert.ok(d.z>0,wall);assert.ok(Math.abs(d.x)+Math.abs(d.y)>0,wall);
    const next=M.placeOpening({...w.doc.items[0],offset:5+(['north','south'].includes(wall)?d.x:d.y),sill:3+d.z},w.doc.state);
    assert.ok(next.sill+next.openingHeight<=w.doc.state.wallHeight);w.api.dispose();
  }
  const item={t:'door',wall:'north',offset:5,openingWidth:12,openingHeight:10,sill:0},w=await workspace({item});
  w.event('pointerdown');w.event('pointermove',3500,150);w.event('pointerup',3500,150);
  assert.equal(w.moves.length,1);assert.equal(w.moves[0].z,0);assert.equal(w.moves[0].x,40-12-5);w.api.dispose();
  const locked=await workspace({item,locked:true});locked.event('pointerdown');locked.event('pointermove',260,150);locked.event('pointerup');assert.equal(locked.moves.length,0);locked.api.dispose();
});
