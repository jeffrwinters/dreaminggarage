const test = require('node:test');
const assert = require('node:assert/strict');
const scene = require('../designer-scene.js');

function doc() {
  return {state:{shopW:40,shopD:60,wallHeight:12,roofType:'gabled',roofPitch:4,wainscotHeight:3,
    colors:{wall:'#c9c7bd',roof:'#555f68',trim:'#202d38',wainscot:'#35434b'},environment:'meadow',leanTos:{}},items:[]};
}

test('yaw changes projection and height moves points up',()=>{
  const a=scene.project(10,0,0,{yaw:0});
  const b=scene.project(10,0,0,{yaw:Math.PI/2});
  assert.equal(a.x,10); assert.ok(Math.abs(b.x)<1e-10); assert.ok(b.y>a.y);
  assert.ok(scene.project(10,0,12,{yaw:0}).y<a.y);
});
test('gabled shell has a ridge of the configured pitch',()=>{
  const g=scene.geometry(doc(),{yaw:.6,visibility:'exterior'});
  assert.equal(g.roofPeak,12+20*4/12);
  assert.equal(g.faces.filter(f=>f.kind==='roof').length,2);
  assert.ok(g.faces.every(f=>f.points.every(p=>p.every(Number.isFinite))));
});
test('single slope uses one roof surface and expected rise',()=>{
  const d=doc();d.state.roofType='single';
  const g=scene.geometry(d,{yaw:.6,visibility:'exterior'});
  assert.equal(g.faces.filter(f=>f.kind==='roof').length,1);
  assert.equal(g.roofPeak,12+40*4/12);
});
test('cutaways expose objects without changing the input',()=>{
  const d=doc();d.items=[{t:'car',x:5,y:5,w:8,h:16,color:'#ff5522'}];
  const copy=JSON.stringify(d);
  assert.equal(scene.geometry(d,{yaw:.6,visibility:'exterior'}).objects.length,0);
  for(const visibility of ['roof-off','frame','inside']) {
    const g=scene.geometry(d,{yaw:.6,visibility});
    assert.equal(g.objects[0].index,0);
    assert.equal(g.faces.filter(f=>f.kind==='roof').length,0);
  }
  assert.equal(JSON.stringify(d),copy);
});
test('openings keep original indices and use their actual wall and sill',()=>{
  const d=doc();d.items=[{t:'car',x:5,y:5,w:8,h:16},
    {t:'window',wall:'east',offset:10,x:39,y:10,w:1,h:6,sill:4,openingHeight:3}];
  const g=scene.geometry(d,{yaw:.6,visibility:'exterior'});
  assert.equal(g.objects.length,1);assert.equal(g.objects[0].index,1);
  assert.ok(g.objects[0].points.every(p=>p[0]===40.04));
  assert.equal(Math.min(...g.objects[0].points.map(p=>p[2])),4);
});
test('lean-tos on all four walls expand the correct footprint',()=>{
  for(const wall of ['north','east','south','west']) {
    const d=doc(); d.state.leanTos[wall]={enabled:true,depth:14,drop:1,pitch:2,inset:2,enclosed:true};
    const g=scene.geometry(d,{yaw:.6,visibility:'exterior'});
    const pts=g.faces.filter(f=>f.kind==='lean-roof').flatMap(f=>f.points);
    assert.equal(pts.length,4);
    assert.ok(pts.every(p=>p.every(Number.isFinite)));
    if(wall==='north')assert.equal(Math.min(...pts.map(p=>p[1])),-14);
    if(wall==='east')assert.equal(Math.max(...pts.map(p=>p[0])),54);
    if(wall==='south')assert.equal(Math.max(...pts.map(p=>p[1])),74);
    if(wall==='west')assert.equal(Math.min(...pts.map(p=>p[0])),-14);
  }
});
test('point hit testing distinguishes polygon interior from bounding box',()=>{
  const p=[{x:0,y:0},{x:10,y:0},{x:0,y:10}];
  assert.equal(scene.contains(p,2,2),true);
  assert.equal(scene.contains(p,9,9),false);
});
test('render returns screen hit polygons within a finite fitted model',()=>{
  const d=doc();d.items=[{t:'car',x:4,y:8,w:8,h:16}];
  const gradient={addColorStop(){}};
  const ctx=new Proxy({}, {get(o,k){ if(k==='createLinearGradient'||k==='createRadialGradient')return()=>gradient;
    if(k==='measureText')return()=>({width:40});return o[k]||(()=>{});},set(o,k,v){o[k]=v;return true;}});
  const result=scene.render(ctx,{width:900,height:650},d,{yaw:.7,visibility:'inside',zoom:1,panX:0,panY:0,labels:true});
  assert.equal(result.hits.length,1);
  assert.ok(result.hits[0].points.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.y)));
});
test('view can explicitly hide labels even when the document enables them',()=>{
  const d=doc();d.state.labels=true;d.items=[{t:'car',name:'Label to hide',x:4,y:8,w:8,h:16}];
  const text=[];const gradient={addColorStop(){}};
  const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient')return()=>gradient;
    if(k==='measureText')return()=>({width:40});if(k==='fillText')return s=>text.push(s);
    return o[k]||(()=>{});},set(o,k,v){o[k]=v;return true;}});
  scene.render(ctx,{width:900,height:650},d,{yaw:.7,visibility:'inside',labels:false});
  assert.equal(text.includes('Label to hide'),false);
});
test('a car hit region includes its visible side, not only the roof footprint',()=>{
  const d=doc();d.items=[{t:'car',x:4,y:8,w:8,h:16}];
  const gradient={addColorStop(){}};
  const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient')return()=>gradient;
    if(k==='measureText')return()=>({width:40});return o[k]||(()=>{});},set(o,k,v){o[k]=v;return true;}});
  const view={yaw:.7,visibility:'inside',labels:false};
  const r=scene.render(ctx,{width:900,height:650},d,view);
  const p=scene.project(8,24,1,view);
  assert.equal(scene.contains(r.hits[0].points,p.x*r.scale+r.origin.x,p.y*r.scale+r.origin.y),true);
});
function paintLog(d,view){
  const log=[],gradient={addColorStop(){}};
  const ctx=new Proxy({}, {get(o,k){
    if(k==='createLinearGradient')return()=>gradient;
    if(k==='measureText')return()=>({width:40});
    if(k==='fill')return()=>log.push(['fill',o.fillStyle]);
    if(k==='stroke')return()=>log.push(['stroke',o.strokeStyle]);
    return o[k]||(()=>{});},set(o,k,v){o[k]=v;return true;}});
  scene.render(ctx,{width:900,height:650},d,{...view,labels:false});return log;
}
test('both widely separated far-wall doors paint after their entire host wall',()=>{
  const d=doc();d.items=[2,26].map((offset,i)=>({t:'door',wall:'north',offset,x:offset,y:0,w:10,h:1,openingHeight:10,color:['#fafaf1','#fafaf2'][i]}));
  const log=paintLog(d,{yaw:Math.PI/4,visibility:'roof-off'});
  const wall=log.findIndex(([op,color])=>op==='fill'&&color===d.state.colors.wall);
  for(const color of ['#fafaf1','#fafaf2'])assert.ok(log.findIndex(([op,c])=>op==='fill'&&c===color)>wall,`${color} must composite over the host wall`);
});
test('wall panel seams paint below opening faces rather than crossing doors',()=>{
  const d=doc();d.items=[{t:'door',wall:'north',offset:2,x:2,y:0,w:10,h:1,openingHeight:10,color:'#fafaf1'}];
  const log=paintLog(d,{yaw:Math.PI,visibility:'exterior'});
  const seam=log.map(([op,c],i)=>op==='stroke'&&c==='rgba(0,0,0,.10)'?i:-1).filter(i=>i>=0);
  const door=log.findIndex(([op,c])=>op==='fill'&&c==='#fafaf1');
  assert.ok(seam.length>0);
  assert.ok(seam.every(i=>i<door),'panel seams must be composed before the door fill');
});
test('cutaway far wall cannot hide equipment in the corner nearest that wall',()=>{
  const d=doc();d.items=[{t:'car',x:1,y:1,w:8,h:16,color:'#ff5522'}];
  const log=paintLog(d,{yaw:Math.PI/4,visibility:'roof-off'});
  const wall=log.findIndex(([op,c])=>op==='fill'&&c===d.state.colors.wall);
  const car=log.findIndex(([op,c])=>op==='fill'&&c==='#ff5522');
  assert.ok(car>wall,'interior equipment must paint after the far wall');
});
test('hidden layers omit objects and preserve the original visible hit indices',()=>{
  const d=doc();d.state.layers={vehicles:{visible:false,locked:false}};
  d.items=[{t:'car',x:5,y:5,w:8,h:16},{t:'bench',x:20,y:25,w:8,h:3},{t:'truck',x:15,y:5,w:8,h:20}];
  const g=scene.geometry(d,{yaw:.7,visibility:'inside'});
  assert.deepEqual(g.objects.map(o=>o.index),[1]);
  d.items[1].group='vehicles';assert.equal(scene.geometry(d,{yaw:.7,visibility:'inside'}).objects.length,0);
});
test('hidden shell removes roof walls extensions and framing but reveals furniture',()=>{
  const d=doc();d.state.layers={shell:{visible:false,locked:false}};
  d.state.leanTos.east={enabled:true,depth:12,drop:1,pitch:2,inset:0,enclosed:true};
  d.items=[{t:'car',x:4,y:5,w:8,h:16}];
  for(const visibility of ['exterior','frame']){
    const g=scene.geometry(d,{yaw:.7,visibility});
    assert.ok(g.faces.some(f=>f.kind==='slab'));
    assert.ok(g.faces.every(f=>!['wall','gable','roof','lean-roof','extension-wall','post','wainscot'].includes(f.kind)));
    assert.equal(g.objects.length,1);
  }
});
test('dimension visibility suppresses dimension labels without hiding scale objects',()=>{
  const d=doc();d.state.layers={dimensions:{visible:false,locked:false}};
  const log=[],gradient={addColorStop(){}};
  const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient')return()=>gradient;
    if(k==='measureText')return()=>({width:40});if(k==='fillText')return s=>log.push(s);
    return o[k]||(()=>{});},set(o,k,v){o[k]=v;return true;}});
  scene.render(ctx,{width:900,height:650},d,{yaw:.7,visibility:'inside',labels:false});
  assert.equal(log.some(s=>s.endsWith(' ft')),false);
});
test('hidden distant objects do not alter camera fitting and visible locked objects remain pickable',()=>{
  const d=doc();d.items=[{t:'bench',x:4,y:4,w:8,h:3}];
  d.state.layers={vehicles:{visible:false,locked:false},workshop:{visible:true,locked:true}};
  const gradient={addColorStop(){}};
  const ctx=new Proxy({}, {get(o,k){if(k==='createLinearGradient')return()=>gradient;
    if(k==='measureText')return()=>({width:40});return o[k]||(()=>{});},set(o,k,v){o[k]=v;return true;}});
  const a=scene.render(ctx,{width:900,height:650},d,{yaw:.7,visibility:'inside',labels:false});
  d.items.push({t:'truck',x:900,y:900,w:8,h:20});
  const b=scene.render(ctx,{width:900,height:650},d,{yaw:.7,visibility:'inside',labels:false});
  assert.equal(a.scale,b.scale);assert.deepEqual(a.origin,b.origin);
  assert.deepEqual(b.hits.map(h=>h.index),[0]);
});
