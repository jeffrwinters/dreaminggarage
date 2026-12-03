const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../designer-model.js');

test('older designs migrate to independent day lighting and disabled porches',()=>{
  const a=M.normalize({state:{shopW:40,shopD:60},items:[]}),b=M.defaults();
  assert.equal(a.state.lighting?.time,'day');assert.equal(a.state.porches?.north.enabled,false);
  a.state.porches.north.enabled=true;assert.equal(b.state.porches.north.enabled,false);
});
test('porches and lighting survive normalization sharing and history',()=>{
  const doc=M.defaults();doc.state.porches={north:{enabled:true,depth:10,railing:true},east:{enabled:true,depth:8}};doc.state.lighting={time:'night',interior:true,exterior:false,landscape:true};doc.state.porchCorners={ne:false};
  const next=M.normalize(doc);assert.equal(next.state.porches.north.depth,10);assert.equal(next.state.porches.east.enabled,true);assert.equal(next.state.porchCorners.ne,false);
  const shared=M.decode(M.encode(next));assert.deepEqual(shared,next);
  const history=M.createHistory(M.defaults());history.commit(next);assert.equal(history.undo().state.lighting.time,'day');assert.equal(history.redo().state.lighting.time,'night');
});
test('invalid porch size headroom and shared wall conflicts reject atomically',()=>{
  for(const patch of [{depth:100},{depth:20,pitch:4},{drop:NaN},{inset:21},{railing:'yes'}]){
    const doc=M.defaults();doc.state.porches={north:{enabled:true,...patch}};assert.throws(()=>M.normalize(doc),/porch/i);
  }
  const doc=M.defaults();doc.state.porches={east:{enabled:true}};doc.state.leanTos.east.enabled=true;assert.throws(()=>M.normalize(doc),/porch.*lean|lean.*porch/i);
});
test('building patches merge porch lighting and corner settings without losing neighbors',()=>{
  let doc=M.defaults();doc=M.updateBuilding(doc,{porches:{north:{enabled:true},east:{enabled:true}},lighting:{time:'dusk'},porchCorners:{ne:false}});
  doc=M.updateBuilding(doc,{porches:{north:{depth:12}},lighting:{interior:false}});
  assert.equal(doc.state.porches.east.enabled,true);assert.equal(doc.state.porches.north.enabled,true);assert.equal(doc.state.lighting.time,'dusk');assert.equal(doc.state.lighting.interior,false);assert.equal(doc.state.porchCorners.ne,false);
});
test('invalid light modes and nonboolean switches do not silently coerce',()=>{
  for(const patch of [{time:'midnight'},{interior:1},{exterior:null},{landscape:'yes'}]){const doc=M.defaults();doc.state.lighting=patch;assert.throws(()=>M.normalize(doc),/lighting|light|time/i);}
});
