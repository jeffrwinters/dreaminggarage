const {test}=require('node:test'),assert=require('node:assert/strict');const M=require('../designer-model.js'),Loft=require('../designer-loft.js'),F=require('../designer-furnishings.js'),P=require('../designer-planning.js'),Walk=require('../designer-walk.js'),{workspace}=require('./workspace-host.cjs');
const loft=()=>M.updateBuilding(M.defaults(),{wallHeight:20,loft:{enabled:true,x:2,y:42,width:20,depth:16,room:'office'}});
test('custom upper furnishings persist independently and follow loft movement/resizing atomically',()=>{
  assert.equal(typeof M.customizeLoft,'function');let d=M.customizeLoft(loft());assert.equal(d.state.loft.furnishingMode,'custom');assert.ok(d.items.some(o=>o.t==='desk'&&o.floor==='upper'));assert.ok(d.items.some(o=>o.t==='chair'));assert.equal(M.customizeLoft(d).items.length,d.items.length);assert.deepEqual(M.decode(M.encode(d)),d);
  const before=d.items[0];d=M.updateBuilding(d,{loft:{x:5,y:40}});assert.equal(d.items[0].x,before.x+3);assert.ok(Math.abs(d.items[0].y-(before.y-2))<1e-8);assert.equal(M.itemElevation(d,d.items[0]),9);
  const clamped=M.placeUpper(d,{...d.items[0],x:-50,y:900});assert.equal(clamped.x,5);assert.equal(clamped.y,40+16-clamped.h);
  d.items[0].w=12;d=M.normalize(d);assert.throws(()=>M.updateBuilding(d,{loft:{width:8}}),/fit|large/i);d=M.updateBuilding(d,{loft:{enabled:false}});assert.equal(M.isVisible(d,d.items[0]),false);assert.equal(d.items[0].floor,'upper');
});
test('custom office retains architectural glazing while automatic furniture disappears and independent types render',()=>{
  const a=loft(),custom=M.customizeLoft(a),built=Loft.build(custom);assert.ok(built.meshes.some(m=>m.kind==='office-glazing'));assert.ok(!built.meshes.some(m=>m.kind==='desk-top'));assert.equal(built.assetItems.length,0);
  const furnished=F.build(custom);assert.ok(furnished.meshes.some(m=>m.itemIndex===0&&m.kind==='desk-top'));assert.ok(furnished.meshes.some(m=>m.kind==='chair-seat'));
  custom.state.layers.rooms.locked=true;assert.ok(M.isLocked(custom,custom.items[0]));custom.state.layers.rooms.visible=false;assert.ok(!M.isVisible(custom,custom.items[0]));assert.equal(F.build(custom).meshes.length,0);
});
test('upper furniture does not create ground floor overlaps, access warnings or walking barriers',()=>{
  let d=M.customizeLoft(loft());d.items=[{t:'desk',floor:'upper',x:8,y:44,w:6,h:3,layer:'building'},{t:'car',x:8,y:44,w:8,h:16,layer:'building'}];d=M.normalize(d);assert.ok(!P.analyze(d).some(w=>w.kind==='overlap'));assert.ok(Walk.canStand({...d,items:d.items.slice(0,1)},{x:10,y:45}));
});
test('upper plan adds and drags selected furniture with one undo and enforces floor bounds',async()=>{
  const w=workspace({doc:loft()});await w.click('loft-customize');await w.click('loft-level','upper');await w.click('add','table');assert.equal(w.saved.items.at(-1).floor,'upper');const count=w.saved.items.length,item=w.saved.items.at(-1),scale=480/70,px=500-20*scale+(item.x+item.w/2)*scale,py=350-30*scale+(item.y+item.h/2)*scale;
  w.pointer('pointerdown',px,py);w.pointer('pointermove',px+scale*2,py-scale*2);w.pointer('pointerup',px+scale*2,py-scale*2);assert.equal(w.saved.items.length,count);assert.ok(w.saved.items.at(-1).x>=2);assert.ok(w.saved.items.at(-1).x+w.saved.items.at(-1).w<=22);assert.notDeepEqual(w.saved.items.at(-1),item);await w.click('undo');assert.deepEqual(w.saved.items.at(-1),item);
});
