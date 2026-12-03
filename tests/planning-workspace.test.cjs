const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../designer-model.js');
const {workspace}=require('./workspace-host.cjs');

test('a locked object resists keyboard-style editing actions until its layer is unlocked',async()=>{
  const doc=M.defaults();doc.items=[{t:'car',x:5,y:5,w:8,h:16}];doc.state.layers={vehicles:{visible:true,locked:true}};
  const w=workspace({doc});await w.click('select','0');await w.click('delete');assert.equal(w.doc.items.length,1);
  await w.click('layer-lock','vehicles');await w.click('delete');assert.equal(w.doc.items.length,0);
});
test('layer visibility and locks participate in undo history and autosave',async()=>{
  const w=workspace();await w.click('layer-visible','vehicles');assert.equal(w.doc.state.layers.vehicles.visible,false);
  await w.click('layer-lock','workshop');assert.equal(w.doc.state.layers.workshop.locked,true);
  await w.click('undo');assert.equal(w.doc.state.layers.workshop.locked,false);assert.equal(w.doc.state.layers.vehicles.visible,false);
  await w.click('undo');assert.equal(w.doc.state.layers.vehicles.visible,true);
});
test('previewing a starter does not alter work and applying is undoable',async()=>{
  const w=workspace();const initial=JSON.stringify(w.doc);await w.click('preview-template','lake-toy-barn');assert.equal(JSON.stringify(w.doc),initial);
  await w.click('apply-preview');assert.notEqual(JSON.stringify(w.doc),initial);assert.ok(w.doc.items.some(o=>o.t==='wakeboat'));
  await w.click('undo');assert.equal(JSON.stringify(w.doc),initial);
});
test('the sizing wizard previews a validated layout before it replaces current work',async()=>{
  const w=workspace(),initial=JSON.stringify(w.doc);w.submit('wizard',{cars:'4',boatLength:'30',lift:'on',office:'on'});
  assert.equal(JSON.stringify(w.doc),initial);await w.click('apply-preview');assert.equal(w.doc.items.filter(o=>o.t==='car').length,4);
  assert.ok(w.doc.items.some(o=>o.t==='wakeboat'));assert.ok(w.doc.items.some(o=>o.t==='office'));
});
test('measurement deletion and clearing can be undone',async()=>{
  const doc=M.defaults();doc.state.measurements=[{id:'m1',x1:0,y1:0,x2:3,y2:4,label:'Aisle'}];
  const w=workspace({doc});await w.click('measurement-delete','m1');assert.equal(w.doc.state.measurements.length,0);
  await w.click('undo');assert.equal(w.doc.state.measurements[0].id,'m1');await w.click('measurement-clear');assert.equal(w.doc.state.measurements.length,0);
});
test('object stacking changes persist and undo restores original order',async()=>{
  const w=workspace();const initial=JSON.stringify(w.doc.items);await w.click('select','4');await w.click('bring-front');assert.equal(w.doc.items.at(-1).t,'car');
  await w.click('undo');assert.equal(JSON.stringify(w.doc.items),initial);
});
function planPoint(x,y){const scale=480/70;return[500-20*scale+x*scale,350-30*scale+y*scale];}
function tap(w,x,y){const [px,py]=planPoint(x,y);w.pointer('pointerdown',px,py);w.pointer('pointerup',px,py);}
test('two plan taps create one saved measurement and Escape cancels a partial measurement',async()=>{
  const w=workspace({doc:M.defaults()});await w.click('measure-toggle');tap(w,0,0);assert.equal(w.saved.state.measurements.length,0);
  tap(w,3,4);assert.equal(w.saved.state.measurements.length,1);assert.equal(w.saved.state.measurements[0].x2,3);assert.equal(w.saved.state.measurements[0].y2,4);
  tap(w,10,10);w.key('Escape');assert.equal(w.saved.state.measurements.length,1);
  await w.click('undo');assert.equal(w.saved.state.measurements.length,0);
});
test('hidden plan objects cannot be picked, while locked visible items can be inspected without dragging',async()=>{
  const doc=M.defaults();doc.items=[{t:'car',x:5,y:5,w:8,h:16}];doc.state.layers.vehicles.visible=false;
  const w=workspace({doc});await w.click('mode','plan');tap(w,8,10);assert.equal(w.elements.get('selection-chip').hidden,true);
  await w.click('layer-visible','vehicles');await w.click('layer-lock','vehicles');tap(w,8,10);assert.equal(w.elements.get('selection-name').textContent,'Car');
  const [x,y]=planPoint(8,10);w.pointer('pointerdown',x,y);w.pointer('pointermove',x+20,y+20);w.pointer('pointerup',x+20,y+20);
  assert.equal(w.saved.items[0].x,5);assert.equal(w.saved.items[0].y,5);
});
test('locking the dimensions layer during measurement cancels the transient gesture',async()=>{
  const w=workspace({doc:M.defaults()});await w.click('measure-toggle');tap(w,0,0);await w.click('layer-lock','dimensions');tap(w,3,4);assert.equal(w.saved.state.measurements.length,0);
});
test('undo restoring a dimensions lock cannot finish an earlier measurement',async()=>{
  const doc=M.defaults();doc.state.layers.dimensions.locked=true;
  const w=workspace({doc});await w.click('layer-lock','dimensions');await w.click('measure-toggle');tap(w,0,0);await w.click('undo');
  assert.equal(w.saved.state.layers.dimensions.locked,true);tap(w,3,4);assert.equal(w.saved.state.measurements.length,0);
});
test('Escape while holding the measuring pointer cancels before pointer-up',async()=>{
  const w=workspace({doc:M.defaults()});await w.click('measure-toggle');const [x,y]=planPoint(0,0);w.pointer('pointerdown',x,y);w.key('Escape');w.pointer('pointerup',x,y);
  assert.equal(w.elements.get('measure-status').hidden,true);assert.doesNotMatch(w.elements.get('measure-status').textContent,/second point/);
});
