const {test}=require('node:test');const assert=require('node:assert/strict');const M=require('../designer-model.js');
let Loft={};try{Loft=require('../designer-loft.js');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
function doc(room='office',stairs='left'){const d=M.defaults();d.state.wallHeight=22;d.state.loft={enabled:true,x:2,y:42,width:20,depth:16,elevation:9,roomHeight:7.5,room,stairs,railing:'glass'};return d;}
test('loft floor, stairs and upper room follow the saved layout without mutation',()=>{
  assert.equal(typeof Loft.build,'function');
  for(const room of ['office','lounge','open'])for(const stairs of ['left','right']){
    const d=doc(room,stairs),before=JSON.stringify(d),layout=M.loftLayout(d),out=Loft.build(d);
    const floor=out.meshes.find(m=>m.id==='loft-floor');assert.equal(floor.position[2]+floor.size[2]/2,9);assert.deepEqual(floor.size.slice(0,2),[20,16]);
    const treads=out.meshes.filter(m=>m.kind==='loft-stair-tread');assert.equal(treads.length,layout.stairs.steps);assert.ok(Math.abs(treads.at(-1).position[2]+treads.at(-1).size[2]/2-9)<1e-9);
    assert.equal(treads[0].position[0],layout.stairs.x+layout.stairs.w/2);assert.equal(new Set(out.meshes.map(m=>m.id)).size,out.meshes.length);
    for(const mesh of out.meshes){const pts=mesh.type==='polygon'?mesh.points:mesh.type==='beam'?[mesh.a,mesh.b]:[mesh.position];assert.ok(pts.flat().every(Number.isFinite));assert.ok(pts.every(p=>p[2]>=0&&p[2]<=17.1));}
    if(room==='office')assert.ok(out.meshes.some(m=>m.kind==='office-glazing'&&m.position[2]>9));
    assert.equal(out.lights.filter(l=>l.group==='lower').length,2);
    assert.ok(out.assetItems.every(a=>a.id==='loft-'+a.item.t&&a.elevation===9));
    assert.ok(out.meshes.filter(m=>m.assetGroup).every(m=>out.assetItems.some(a=>a.id===m.assetGroup)));
    assert.equal(JSON.stringify(d),before);
  }
});
test('loft lights and geometry respect enablement and room layer visibility',()=>{
  const d=doc();assert.ok(Loft.build(d).lights.length>0);d.state.lighting.interior=false;assert.equal(Loft.build(d).lights.length,0);
  d.state.layers.rooms.visible=false;assert.deepEqual(Loft.build(d),{meshes:[],lights:[],assetItems:[]});
  d.state.layers.rooms.visible=true;d.state.loft.enabled=false;assert.deepEqual(Loft.build(d),{meshes:[],lights:[],assetItems:[]});
});
