const { test } = require('node:test');
const assert = require('node:assert/strict');
let M = {};
try { M = require('../designer-model.js'); } catch (error) { if (error.code !== 'MODULE_NOT_FOUND') throw error; }
const opening = (wall='north', extra={}) => ({t:'door',x:0,y:0,w:14,h:1,wall,offset:3,...extra});

test('new document has independent defaults and current schema', () => {
  assert.equal(typeof M.defaults, 'function');
  const a=M.defaults(), b=M.defaults(); a.state.colors.wall='#000000';
  assert.equal(a.version,2); assert.notEqual(a.state.colors.wall,b.state.colors.wall);
  assert.equal(b.state.wallHeight,12); assert.deepEqual(b.items,[]);
});
test('normalization migrates legacy documents and preserves catalog types',()=>{
  const old={state:{shopW:50,shopD:80},items:[{t:'truck',x:2,y:5,w:8,h:20,color:'#abc'}]};
  const result=M.normalize(old); assert.equal(result.version,2); assert.equal(result.state.shopD,80);
  assert.equal(result.items[0].color,'#aabbcc'); assert.equal(result.items[0].layer,'building');
  assert.equal(old.items[0].color,'#abc'); assert.equal(old.state.wallHeight,undefined);
});
test('invalid or unsupported documents reject before replacement',()=>{
  for(const invalid of [null,[],{}, {version:99,state:{},items:[]},{state:{},items:{}}, {state:{},items:[{t:'script',w:2,h:2,x:0,y:0}] }]) {
    assert.throws(()=>M.normalize(invalid),Error);
  }
});
test('finite dimensions and documented building ranges are enforced',()=>{
  for(const patch of [{shopW:0},{shopW:201},{shopD:301},{wallHeight:7},{roofPitch:13},{shopD:Infinity},{shopW:'40'},{wallHeight:NaN}])
    assert.throws(()=>M.updateBuilding(M.defaults(),patch),Error);
  assert.equal(M.updateBuilding(M.defaults(),{shopW:200,shopD:300,wallHeight:30}).state.shopW,200);
});
test('invalid finishes and enums reject rather than become CSS',()=>{
  for(const patch of [{roofType:'flat'},{environment:'url(x)'},{colors:{wall:'red'}},{colors:{roof:'#zzz'}},{snap:'yes'},{wainscotHeight:20}])
    assert.throws(()=>M.updateBuilding(M.defaults(),patch),Error);
});
test('partial finish updates retain other choices',()=>{
  const d=M.updateBuilding(M.defaults(),{colors:{wall:'#fff'},roofType:'single'});
  assert.equal(d.state.colors.wall,'#ffffff'); assert.equal(d.state.colors.trim,M.defaults().state.colors.trim);
});
test('openings are placed canonically on all four walls',()=>{
  const s=M.defaults().state;
  const expected={north:[3,0,14,1],south:[3,59,14,1],west:[0,3,1,14],east:[39,3,1,14]};
  for(const wall of Object.keys(expected)) {
    const o=M.placeOpening(opening(wall),s);
    assert.deepEqual([o.x,o.y,o.w,o.h],expected[wall]); assert.equal(o.openingWidth,14);
  }
});
test('opening offsets clamp and small explicit sizes reject',()=>{
  const s=M.defaults().state;
  assert.equal(M.placeOpening(opening('north',{offset:999}),s).offset,26);
  assert.equal(M.placeOpening(opening('north',{offset:-9}),s).offset,0);
  for(const extra of [{openingWidth:41},{openingWidth:0},{openingHeight:13},{sill:NaN},{wall:'up'}])
    assert.throws(()=>M.placeOpening(opening('north',extra),s),Error);
});
test('window sill plus height cannot exceed eave height',()=>{
  const s=M.defaults().state;
  assert.equal(M.placeOpening({...opening(),t:'window'},s).sill,3);
  assert.throws(()=>M.placeOpening({...opening(),t:'window',openingHeight:6,sill:7},s),Error);
});
test('legacy openings infer nearest wall and retain footprint width',()=>{
  const doc=M.normalize({state:{shopW:40,shopD:60},items:[{t:'window',x:39,y:10,w:1,h:6},{t:'door',x:4,y:59,w:14,h:1}]});
  assert.equal(doc.items[0].wall,'east'); assert.equal(doc.items[0].offset,10);
  assert.equal(doc.items[1].wall,'south'); assert.equal(doc.items[1].openingWidth,14);
});
test('building resize reconciles existing openings without mutating original',()=>{
  const doc=M.normalize({state:M.defaults().state,items:[opening('north',{openingWidth:30,offset:10}),{...opening('east'),t:'window',openingHeight:6,sill:6}]});
  const next=M.updateBuilding(doc,{shopW:20,shopD:30,wallHeight:8});
  assert.equal(next.items[0].openingWidth,20); assert.equal(next.items[0].offset,0);
  assert.equal(next.items[1].sill+next.items[1].openingHeight,8);
  assert.equal(doc.state.shopW,40); assert.equal(doc.items[0].openingWidth,30);
});
test('lean-to validation catches impossible roof geometry and keeps per-wall choices',()=>{
  const doc=M.updateBuilding(M.defaults(),{leanTos:{north:{enabled:true,depth:12,enclosed:true}}});
  assert.equal(doc.state.leanTos.north.enclosed,true); assert.equal(doc.state.leanTos.east.enabled,false);
  for(const spec of [{depth:3},{inset:22},{pitch:0},{enabled:true,depth:30,pitch:6}])
    assert.throws(()=>M.updateBuilding(M.defaults(),{leanTos:{north:spec}}),Error);
});
test('object input is bounded without interpreting user labels as markup',()=>{
  const valid={t:'custom',x:-12,y:4,w:.1,h:500,name:'<img onerror=bad()>',color:'#ABCDEF',layer:'property'};
  assert.equal(M.normalize({state:{},items:[valid]}).items[0].name,valid.name);
  for(const o of [{...valid,w:0},{...valid,x:Infinity},{...valid,name:'a'.repeat(121)},{...valid,color:'url(x)'},{...valid,layer:'script'}])
    assert.throws(()=>M.normalize({state:{},items:[o]}),Error);
  assert.throws(()=>M.normalize({state:{},items:Array(501).fill(valid)}),Error);
});
test('history undo redo returns defensive copies and discards future after edits',()=>{
  const a=M.defaults(), h=M.createHistory(a); const b=M.updateBuilding(a,{shopW:50});
  assert.equal(h.canUndo,false); h.commit(b); b.state.shopW=70;
  assert.equal(h.current.state.shopW,50); let read=h.current; read.state.shopW=90; assert.equal(h.current.state.shopW,50);
  assert.equal(h.undo().state.shopW,40); assert.equal(h.canRedo,true);
  assert.equal(h.redo().state.shopW,50); h.undo(); h.commit(M.updateBuilding(a,{shopW:60}));
  assert.equal(h.canRedo,false); assert.equal(h.current.state.shopW,60);
});
test('history avoids duplicate entries and bounds memory',()=>{
  const a=M.defaults(), h=M.createHistory(a,3); h.commit(a); assert.equal(h.canUndo,false);
  for(const shopW of [41,42,43,44]) h.commit(M.updateBuilding(a,{shopW}));
  assert.equal(h.undo().state.shopW,43); assert.equal(h.undo().state.shopW,42);
  assert.equal(h.canUndo,false); assert.equal(h.undo().state.shopW,42);
});
test('share encoding roundtrips Unicode and validates malformed tokens',()=>{
  const a=M.normalize({state:{},items:[{t:'sign',x:2,y:3,w:10,h:4,text:'Jeff’s garage 🚙',color:'#abc'}]});
  const token=M.encode(a); assert.match(token,/^[A-Za-z0-9_-]+$/); assert.deepEqual(M.decode(token),a);
  for(const bad of ['','%%%','a'.repeat(300001),'eyJ2ZXJzaW9uIjo5OX0']) assert.throws(()=>M.decode(bad),Error);
});

test('failed history commits and building edits preserve the previous document',()=>{
  const current=M.defaults(), before=JSON.stringify(current), history=M.createHistory(current);
  assert.throws(()=>history.commit({...current,state:{...current.state,shopW:0}}),/width/);
  assert.equal(JSON.stringify(history.current),JSON.stringify(M.normalize(current)));
  assert.equal(history.canUndo,false);
  assert.throws(()=>M.updateBuilding(current,{leanTos:{east:{enabled:true,depth:30,pitch:6}}}),/clearance/);
  assert.equal(JSON.stringify(current),before);
});

test('prototype fields in JSON do not pollute normalized documents',()=>{
  const raw=JSON.parse('{"__proto__":{"polluted":true},"state":{"__proto__":{"shopW":0},"colors":{"__proto__":{"wall":"red"}}},"items":[]}');
  const result=M.normalize(raw);
  assert.equal(result.state.shopW,40); assert.equal({}.polluted,undefined);
  assert.equal(Object.hasOwn(result,'__proto__'),false);
  assert.equal(Object.hasOwn(result.state,'__proto__'),false);
  assert.equal(Object.hasOwn(result.state.colors,'__proto__'),false);
});

test('browser share codec produces the same Unicode-safe tokens as Node',()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const context={TextEncoder,TextDecoder,btoa,atob};
  vm.runInNewContext(fs.readFileSync(require.resolve('../designer-model.js'),'utf8'),context);
  const browser=context.GarageModel;
  const doc=M.normalize({state:{},items:[{t:'sign',x:2,y:3,w:12,h:4,text:'車庫 🛠️ café',color:'#abc'}]});
  assert.equal(browser.encode(doc),M.encode(doc));
  assert.equal(JSON.stringify(browser.decode(M.encode(doc))),JSON.stringify(doc));
  assert.throws(()=>browser.decode('_w'),/share link/);
});

test('large valid designs export to JSON but cannot exceed share-link budget',()=>{
  const large=M.normalize({state:{},items:Array.from({length:500},(_,i)=>({t:'sign',x:i,y:2,w:10,h:4,text:'🚗'.repeat(250)}))});
  assert.equal(large.items.length,500);
  assert.throws(()=>M.encode(large),/too large/);
  assert.equal(M.normalize(JSON.parse(JSON.stringify(large))).items.length,500);
});

test('minimum and maximum shells render finite nonmutating geometry',()=>{
  const S=require('../designer-scene.js');
  for(const shell of [{shopW:12,shopD:12,wallHeight:8,roofPitch:1},{shopW:200,shopD:300,wallHeight:30,roofPitch:12}]) {
    for(const roofType of ['gabled','single']) {
      const doc=M.updateBuilding(M.defaults(),{...shell,roofType});
      for(const wall of ['north','south','east','west'])doc.items.push(M.placeOpening({t:'window',wall,openingWidth:6,openingHeight:4,sill:3},doc.state));
      const normalized=M.normalize(doc),before=JSON.stringify(normalized);
      for(const visibility of ['exterior','roof-off','frame','inside'])for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
        const scene=S.geometry(normalized,{visibility,yaw});
        for(const shape of [...scene.faces,...scene.lines])for(const point of shape.points)
          assert.ok(point.every(Number.isFinite),`${roofType}/${visibility}/${yaw} has finite geometry`);
      }
      assert.equal(JSON.stringify(normalized),before);
    }
  }
});

test('legacy designs get independent visible unlocked layers and empty measurements',()=>{
  const a=M.normalize({state:{},items:[]}),b=M.defaults();
  assert.deepEqual(M.LAYERS.map(l=>l.id),['shell','openings','vehicles','workshop','rooms','landscaping','property','dimensions']);
  for(const layer of M.LAYERS)assert.deepEqual(a.state.layers[layer.id],{visible:true,locked:false});
  assert.deepEqual(a.state.measurements,[]);
  a.state.layers.vehicles.visible=false;a.state.measurements.push({id:'one'});
  assert.equal(b.state.layers.vehicles.visible,true);assert.equal(b.state.measurements.length,0);
});
test('layer mapping covers every catalog type and separates group from placement',()=>{
  const groups={openings:'door window',vehicles:'car truck motorcycle sxs wakeboat bassboat',workshop:'lift bench toolbox tablesaw bandsaw custom',rooms:'office bath sim bar couch sign',landscaping:'tree bush bed firepit grill',property:'driveway parking patio'};
  for(const [group,types] of Object.entries(groups))for(const t of types.split(' '))assert.equal(M.layerKey({t}),group,`${t} maps to ${group}`);
  assert.equal(M.layerKey({t:'custom',layer:'property'}),'property');
  assert.equal(M.layerKey({t:'car',layer:'property'}),'vehicles');
  assert.equal(M.layerKey({t:'bench',group:'rooms'}),'rooms');
});
test('group overrides persist and invalid object group assignments reject',()=>{
  const d=M.normalize({state:{},items:[{t:'bench',group:'rooms'}]});
  assert.equal(d.items[0].group,'rooms');
  for(const group of ['shell','dimensions','script',false,null])assert.throws(()=>M.normalize({state:{},items:[{t:'car',group}]}),/group/);
});
test('layer updates merge individual flags and preserve unrelated groups',()=>{
  const d=M.updateBuilding(M.defaults(),{layers:{vehicles:{visible:false},rooms:{locked:true}}});
  assert.equal(M.isVisible(d,{t:'car'}),false);assert.equal(M.isLocked(d,{t:'office'}),true);
  assert.equal(M.isVisible(d,{t:'bench'}),true);assert.equal(M.isLocked(d,{t:'car'}),false);
  const next=M.updateBuilding(d,{layers:{vehicles:{locked:true}},shopW:50});
  assert.deepEqual(next.state.layers.vehicles,{visible:false,locked:true});
  assert.equal(next.state.layers.rooms.locked,true);
  for(const layers of [null,[],{vehicles:null},{vehicles:{visible:'yes'}},{vehicles:{locked:1}}])assert.throws(()=>M.updateBuilding(d,{layers}),/layer/i);
});
test('measurements persist finite bounded coordinates and safe text through history and share',()=>{
  const measurement={id:'m1',x1:-1000,y1:0,x2:1000,y2:12.5,label:'Aisle 🚶 <b>width</b>'};
  const doc=M.updateBuilding(M.defaults(),{measurements:[measurement],layers:{dimensions:{locked:true}}});
  assert.deepEqual(doc.state.measurements,[measurement]);
  assert.deepEqual(M.updateBuilding(doc,{shopW:50}).state.measurements,[measurement]);
  const h=M.createHistory(M.defaults());h.commit(doc);assert.equal(h.undo().state.measurements.length,0);
  assert.deepEqual(h.redo().state.measurements,[measurement]);
  assert.deepEqual(M.decode(M.encode(doc)),doc);
  measurement.x1=99;assert.equal(doc.state.measurements[0].x1,-1000);
});
test('malformed duplicate or excessive measurements reject atomically',()=>{
  const valid={id:'a',x1:0,y1:0,x2:4,y2:5,label:''};
  const invalid=[null,{},[{}],[{...valid,x1:NaN}],[{...valid,x2:1001}],[{...valid,y2:'5'}],[{...valid,id:''}],[{...valid,id:'x'.repeat(61)}],[{...valid,label:'a'.repeat(101)}],[valid,{...valid}],Array.from({length:101},(_,i)=>({...valid,id:String(i)}))];
  const d=M.defaults(),before=JSON.stringify(d);
  for(const measurements of invalid)assert.throws(()=>M.updateBuilding(d,{measurements}),/measurement/i);
  assert.equal(JSON.stringify(d),before);
});
