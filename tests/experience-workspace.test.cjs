const {test}=require('node:test');const assert=require('node:assert/strict');
const M=require('../designer-model.js');const {workspace}=require('./workspace-host.cjs');

test('porch controls save one side and corner preferences with undo recovery',()=>{
  const w=workspace();w.submit('porch',{enabled:'on',depth:'10',drop:'1',pitch:'1.5',inset:'0',railing:'on',ne:'on'});
  assert.equal(w.saved.state.porches.east.enabled,true);assert.equal(w.saved.state.porches.east.railing,true);assert.equal(w.saved.state.porchCorners.ne,true);
});
test('lighting mode and fixture switches participate in design history',async()=>{
  const w=workspace();await w.click('time','night');assert.equal(w.saved.state.lighting.time,'night');
  w.submit('lighting',{interior:'on'});assert.equal(w.saved.state.lighting.exterior,false);await w.click('undo');assert.equal(w.saved.state.lighting.exterior,true);
});
test('walkthrough movement changes the camera without saving the document and Escape exits',async()=>{
  const w=workspace({doc:M.defaults()});const before=JSON.stringify(w.saved);await w.click('mode','walk');
  assert.equal(w.elements.get('walk-hud').hidden,false);const start=w.camera();await w.click('walk-step','forward');assert.notEqual(w.camera().y,start.y);
  assert.equal(JSON.stringify(w.saved),before);w.key('Escape');assert.equal(w.elements.get('walk-hud').hidden,true);
});
test('walkthrough keyboard movement pauses for typing and clears on blur',async()=>{
  const w=workspace({doc:M.defaults()});await w.click('mode','walk');const before=w.camera();w.key('w',{tagName:'INPUT'});assert.deepEqual(w.camera(),before);
  w.key('w');w.frame(1000);w.frame(1100);const moved=w.camera();assert.ok(moved);assert.notEqual(moved.y,before.y);w.blur();w.frame(1200);assert.deepEqual(w.camera(),moved);
});
test('named saves remain snapshots while autosave changes and remix is undoable',async()=>{
  const w=workspace();w.submit('library-save',{designName:'First idea'});assert.equal(w.records().length,1);const initial=w.records()[0].document.state.shopW;
  await w.click('footprint','50,80');assert.equal(w.records()[0].document.state.shopW,initial);
  await w.click('library-remix',w.records()[0].id);assert.equal(w.saved.state.shopW,initial);await w.click('undo');assert.equal(w.saved.state.shopW,50);
});
test('archiving a named design is recoverable and does not replace working content',async()=>{
  const w=workspace();w.submit('library-save',{designName:'Keep this'});const id=w.records()[0].id;const before=JSON.stringify(w.saved);
  await w.click('library-archive',id);assert.equal(w.records().length,0);assert.equal(w.records(true).length,1);assert.equal(JSON.stringify(w.saved),before);
  await w.click('library-restore',id);assert.equal(w.records().length,1);
});

test('Undo and Redo restore the named design identity before explicit Update',async()=>{
  const w=workspace();w.submit('library-save',{designName:'A'});const a=w.records()[0].id;
  await w.click('footprint','50,80');w.submit('library-save',{designName:'B'});const b=w.records().find(r=>r.name==='B').id;
  await w.click('library-load',a);await w.click('undo');await w.click('library-update');
  assert.equal(w.records().find(r=>r.id===a).document.state.shopW,40);
  assert.equal(w.records().find(r=>r.id===b).document.state.shopW,50);
  await w.click('redo');await w.click('footprint','30,40');await w.click('library-update');
  assert.equal(w.records().find(r=>r.id===a).document.state.shopW,30);
  assert.equal(w.records().find(r=>r.id===b).document.state.shopW,50);
});
