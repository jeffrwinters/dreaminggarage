const {test}=require('node:test');
const assert=require('node:assert/strict');
let P={};
try{P=require('../designer-planning.js');}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;}
const item=(t,x,y,w,h,extra={})=>({t,x,y,w,h,layer:'building',...extra});
const design=items=>({state:{shopW:40,shopD:60},items});

test('boundary warning identifies visible inside items without mutating the design',()=>{
  assert.equal(typeof P.analyze,'function');
  const d=design([item('truck',-1,4,8,20),item('tree',-5,-5,8,8,{layer:'property'}),item('bench',20,3,3,8)]);
  const before=JSON.stringify(d),warnings=P.analyze(d);
  assert.deepEqual(warnings.map(w=>[w.kind,w.indices]),[['boundary',[0]]]);
  assert.equal(JSON.stringify(d),before);assert.match(warnings[0].message,/building/i);
});
test('touching footprints are allowed, positive overlaps are identified once',()=>{
  const d=design([item('car',2,2,8,16),item('bench',10,2,3,8),item('toolbox',9,8,3,6)]);
  const overlap=P.analyze(d).filter(w=>w.kind==='overlap');
  assert.deepEqual(overlap.map(w=>w.indices),[[0,2],[1,2]]);
  assert.deepEqual(overlap[0].rect,{x:9,y:8,w:1,h:6});
});
test('a vehicle contained by a lift is intentional while a partial intersection warns',()=>{
  const d=design([item('lift',2,2,12,22),item('car',4,4,8,16),item('truck',12,10,8,20)]);
  const pairs=P.analyze(d).filter(w=>w.kind==='overlap').map(w=>w.indices);
  assert.ok(!pairs.some(p=>p[0]===0&&p[1]===1));assert.ok(pairs.some(p=>p[0]===0&&p[1]===2));
});
test('hidden items do not warn or attract snapping; visible locked items do',()=>{
  const d=design([item('car',-2,3,8,16),item('bench',8,4,3,8)]);
  d.state.layers={vehicles:{visible:false},workshop:{visible:true,locked:true}};
  assert.deepEqual(P.analyze(d),[]);
  const sn=P.snap(d,0,{x:8.2,y:25},.5);assert.equal(sn.x,8);assert.ok(sn.guides.some(g=>g.axis==='x'&&g.value===8));
  const other=design([item('bench',30,40,3,8),item('car',8,10,8,16)]);
  other.state.layers={vehicles:{visible:false}};
  assert.equal(P.snap(other,0,{x:8.2,y:40},.5).x,8.2);
});
test('explicit group and property custom mapping control visibility',()=>{
  const d=design([item('car',-2,3,8,16,{group:'rooms'}),item('custom',-2,30,4,4,{layer:'property'})]);
  d.state.layers={rooms:{visible:false},property:{visible:false}};
  assert.deepEqual(P.analyze(d),[]);
});
test('door approach zones face inward on all four walls',()=>{
  for(const [wall,doorRect,blockRect,zone] of [
    ['north',[5,0,10,1],[7,2,2,2],{x:5,y:0,w:10,h:3}],
    ['south',[5,59,10,1],[7,57,2,2],{x:5,y:57,w:10,h:3}],
    ['west',[0,5,1,10],[2,7,2,2],{x:0,y:5,w:3,h:10}],
    ['east',[39,5,1,10],[37,7,2,2],{x:37,y:5,w:3,h:10}],
  ]){
    const d=design([item('door',...doorRect,{wall,offset:5,openingWidth:10}),item('bench',...blockRect)]);
    const warning=P.analyze(d).find(w=>w.kind==='door-access');
    assert.deepEqual(warning.indices,[0,1],wall);assert.deepEqual(warning.rect,zone,wall);
  }
});
test('door zone is configurable; windows and touching approach edges do not block',()=>{
  const d=design([item('door',5,0,10,1,{wall:'north',offset:5}),item('bench',6,3,3,8),item('window',7,0,6,1,{wall:'north',offset:7,sill:5})]);
  assert.equal(P.analyze(d).filter(w=>w.kind==='door-access').length,0);
  assert.equal(P.analyze(d,{clearance:4}).filter(w=>w.kind==='door-access').length,1);
  assert.equal(P.analyze(d,{clearance:0}).filter(w=>w.kind==='door-access').length,0);
});
test('openings compare actual wall intervals and sill elevations',()=>{
  const d=design([item('door',2,0,10,1,{wall:'north',offset:2,openingHeight:8}),item('window',5,0,6,1,{wall:'north',offset:5,sill:3,openingHeight:4}),item('window',5,59,6,1,{wall:'south',offset:5,sill:3})]);
  assert.deepEqual(P.analyze(d).filter(w=>w.kind==='overlap').map(w=>w.indices),[[0,1]]);
  d.items[1].sill=8; assert.deepEqual(P.analyze(d).filter(w=>w.kind==='overlap'),[]);
});
test('wall clearances use object edges and give endpoint coordinates',()=>{
  const d=design([item('car',5,10,8,16)]),c=P.clearances(d,0);
  assert.deepEqual(c.map(v=>[v.wall,v.distance]),[['north',10],['east',27],['south',34],['west',5]]);
  assert.deepEqual(c[0].from,{x:9,y:10});assert.deepEqual(c[0].to,{x:9,y:0});
  assert.deepEqual(c[1].from,{x:13,y:18});assert.deepEqual(c[1].to,{x:40,y:18});
  d.items[0].x=-1;assert.deepEqual(P.clearances(d,0),[]);
  d.items[0].layer='property';assert.deepEqual(P.clearances(d,0),[]);
});
test('measurement computes diagonal and zero distances without mutation',()=>{
  const a={x:1,y:2},b={x:4,y:6};assert.equal(P.measure(a,b),5);assert.equal(P.measure(a,a),0);assert.deepEqual(a,{x:1,y:2});
});
test('snapping aligns shell edges/centers and produces deterministic guides',()=>{
  const d=design([item('bench',3,3,4,6)]),before=JSON.stringify(d);
  assert.deepEqual(P.snap(d,0,{x:18.3,y:27.2},.5),{x:18,y:27,guides:[{axis:'x',value:20},{axis:'y',value:30}]});
  assert.deepEqual(P.snap(d,0,{x:.3,y:54.2},.5),{x:0,y:54,guides:[{axis:'x',value:0},{axis:'y',value:60}]});
  assert.deepEqual(P.snap(d,0,{x:5.5,y:6.5},.1),{x:5.5,y:6.5,guides:[]});
  assert.equal(JSON.stringify(d),before);
});
test('snapping finds visible object edge and center matches without self-attraction',()=>{
  const d=design([item('bench',3,3,4,6),item('car',10,10,8,16)]);
  assert.deepEqual(P.snap(d,0,{x:14.2,y:20.2},.5),{x:14,y:20,guides:[{axis:'x',value:14},{axis:'y',value:26}]});
  assert.equal(P.snap(design([item('bench',3,3,4,6)]),0,{x:3.2,y:3.2},.5).x,3.2);
});
test('geometry helpers reject nonfinite values and invalid selections',()=>{
  const d=design([item('car',3,3,8,16)]);
  for(const run of [()=>P.measure({x:NaN,y:0},{x:1,y:1}),()=>P.snap(d,0,{x:Infinity,y:0}),()=>P.snap(d,0,{x:1,y:1},-1),()=>P.clearances(d,9),()=>P.analyze({...d,state:{shopW:0,shopD:60}}),()=>P.analyze(d,{clearance:NaN})])
    assert.throws(run,Error);
});
