const {test}=require('node:test'),assert=require('node:assert/strict');const M=require('../designer-model.js'),{workspace}=require('./workspace-host.cjs');
const design=()=>M.updateBuilding(M.defaults(),{wallHeight:20,loft:{enabled:true,x:2,y:42,width:20,depth:16}});
function screen(x,y){const scale=480/70;return{x:500-20*scale+x*scale,y:350-30*scale+y*scale,scale};}
test('explicit loft footprint action enables move and corner resize with one undo in either plan level',async()=>{
  for(const level of ['ground','upper']){
    const w=workspace({doc:design()});await w.click('loft-level',level);await w.click('loft-edit');assert.match(w.elements.get('panel').innerHTML,/Done editing footprint/);
    const p=screen(12,42);p.y+=23;w.pointer('pointerdown',p.x,p.y);w.pointer('pointermove',p.x+p.scale*2,p.y-p.scale*4);w.pointer('pointerup',p.x+p.scale*2,p.y-p.scale*4);
    assert.equal(w.saved.state.loft.x,4);assert.equal(w.saved.state.loft.y,38);await w.click('undo');assert.equal(w.saved.state.loft.x,2);assert.equal(w.saved.state.loft.y,42);
    await w.click('loft-edit');const corner=screen(22,58);w.pointer('pointerdown',corner.x,corner.y);w.pointer('pointermove',corner.x+1000,corner.y+1000);w.pointer('pointerup',corner.x+1000,corner.y+1000);
    assert.equal(w.saved.state.loft.width,38);assert.equal(w.saved.state.loft.depth,18);await w.click('undo');assert.equal(w.saved.state.loft.width,20);assert.equal(w.saved.state.loft.depth,16);
  }
});
test('loft handles respect room locks and cancelling a drag restores the original footprint',async()=>{
  for(const cancel of ['pointercancel','escape','blur','pinch']){
    const w=workspace({doc:design()});await w.click('loft-edit');const p=screen(2,42);w.pointer('pointerdown',p.x,p.y);w.pointer('pointermove',p.x+50,p.y+50);
    if(cancel==='pointercancel')w.pointer('pointercancel',p.x+50,p.y+50);else if(cancel==='escape')w.key('Escape');else if(cancel==='blur')w.blur();else{w.pointer('pointerdown',p.x+80,p.y+80,2);w.pointer('pointerup',p.x+80,p.y+80,2);}
    await w.click('time','night');assert.equal(w.saved.state.loft.x,2,cancel);assert.equal(w.saved.state.loft.width,20,cancel);w.pointer('pointerup',p.x+50,p.y+50);assert.equal(w.saved.state.loft.x,2,cancel+' release');
  }
  const d=design();d.state.layers.rooms.locked=true;const w=workspace({doc:d});await w.click('loft-edit');const p=screen(22,58);w.pointer('pointerdown',p.x,p.y);w.pointer('pointermove',p.x+60,p.y+60);w.pointer('pointerup',p.x+60,p.y+60);assert.equal(w.saved.state.loft.width,20);
});
