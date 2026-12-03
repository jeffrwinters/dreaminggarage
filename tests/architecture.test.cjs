const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../designer-model.js');
let A={};try{A=require('../designer-architecture.js');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}

test('shell leaves true wall holes and preserves saved opening transforms in open and closed states',()=>{
  assert.equal(typeof A.build,'function');
  const doc=M.defaults();doc.items=[M.placeOpening({t:'door',wall:'north',offset:4,openingWidth:12,openingHeight:10,color:'#ffffff'},doc.state),M.placeOpening({t:'window',wall:'east',offset:12,openingWidth:6,openingHeight:4,sill:3,color:'#8db4c0'},doc.state)];
  const before=JSON.stringify(doc),closed=A.build(doc,{doorsOpen:false}),open=A.build(doc,{doorsOpen:true});
  const north=closed.meshes.filter(m=>m.kind==='wall'&&m.type==='box'&&m.id.startsWith('shell-north-'));
  assert.ok(north.length>0);assert.ok(!north.some(m=>m.position[0]-m.size[0]/2<10&&m.position[0]+m.size[0]/2>10&&m.position[2]-m.size[2]/2<5&&m.position[2]+m.size[2]/2>5));
  const east=closed.meshes.filter(m=>m.kind==='wall'&&m.type==='box'&&m.id.startsWith('shell-east-'));
  assert.ok(!east.some(m=>m.position[1]-m.size[1]/2<15&&m.position[1]+m.size[1]/2>15&&m.position[2]-m.size[2]/2<5&&m.position[2]+m.size[2]/2>5));
  const cd=closed.meshes.find(m=>m.id==='opening-0-door'),od=open.meshes.find(m=>m.id==='opening-0-door');
  assert.deepEqual(cd.position,[10,0,5]);assert.equal(cd.size[2],10);assert.equal(od.size[2],.18);assert.equal(od.size[1],10);
  assert.ok(open.meshes.some(m=>m.id==='opening-0-track-left-horizontal'));assert.ok(closed.meshes.some(m=>m.material==='glass'));assert.equal(JSON.stringify(doc),before);
  for(const [finish,material,color] of [['timber','timber','#a68057'],['drywall','plaster','#dedbd3']]){
    const lined=A.build(doc,{wallFinish:finish});
    for(const wall of ['north','east','south','west']){
      const outer=lined.meshes.filter(m=>m.type==='box'&&m.id.startsWith(`shell-${wall}-cell-`));
      const inner=lined.meshes.filter(m=>m.type==='box'&&m.id.startsWith(`interior-${wall}-cell-`));
      assert.equal(inner.length,outer.length);
      assert.ok(outer.every(m=>m.material==='wall'&&[doc.state.colors.wall,doc.state.colors.wainscot].includes(m.color)),'outside finish is independent');
      assert.ok(inner.every(m=>m.material===material&&m.color===color),'inside receives selected finish');
      for(let i=0;i<outer.length;i++){
        const axis=wall==='north'||wall==='south'?1:0,sign=wall==='north'||wall==='west'?1:-1;
        assert.ok(Math.abs(inner[i].position[axis]-outer[i].position[axis]-.15*sign)<1e-8);
        const lengthAxis=axis===0?1:0;
        assert.equal(inner[i].position[lengthAxis],outer[i].position[lengthAxis]);
        assert.equal(inner[i].size[lengthAxis],outer[i].size[lengthAxis]);
        assert.equal(inner[i].position[2],outer[i].position[2]);assert.equal(inner[i].size[2],outer[i].size[2]);
      }
    }
    const outerGable=lined.meshes.find(m=>m.id==='shell-north-gable');
    const innerGable=lined.meshes.find(m=>m.id==='interior-north-gable');
    assert.equal(outerGable.color,doc.state.colors.wall);assert.equal(outerGable.material,'wall');
    assert.equal(innerGable.color,color);assert.equal(innerGable.material,material);
    assert.ok(innerGable.points.every(p=>Math.abs(p[1]-.15)<1e-8));
  }
});

test('architecture is deterministic, finite and structurally bounded at maximum shell dimensions',()=>{
  for(const roofType of ['gabled','single']){
    const doc=M.updateBuilding(M.defaults(),{shopW:200,shopD:300,wallHeight:30,roofPitch:12,roofType});
    const a=A.build(doc,{framing:'steel'}),b=A.build(doc,{framing:'steel'});
    assert.deepEqual(a,b);assert.equal(new Set(a.meshes.map(m=>m.id)).size,a.meshes.length);
    const beams=a.meshes.filter(m=>m.type==='beam');assert.ok(beams.length>30&&beams.length<=200);assert.ok(beams.every(m=>m.material==='steel'));
    for(const mesh of a.meshes){for(const v of mesh.type==='box'?[...mesh.position,...mesh.size]:mesh.type==='beam'?[...mesh.a,...mesh.b,mesh.width,mesh.depth]:mesh.points.flat())assert.ok(Number.isFinite(v));if(mesh.type==='box')assert.ok(mesh.size.every(v=>v>0));}
    assert.ok(a.meshes.some(m=>m.kind==='roof'));assert.ok(!A.build(doc,{roofVisible:false}).meshes.some(m=>m.kind==='roof'));assert.ok(A.build(doc,{roofVisible:false}).meshes.some(m=>m.type==='beam'));
  }
});

test('lighting and layer visibility produce no ghost openings or fixture lights',()=>{
  const doc=M.defaults();doc.items=[M.placeOpening({t:'door',wall:'south',offset:3,openingWidth:12},doc.state)];
  const lit=A.build(doc);assert.ok(lit.lights.some(l=>l.kind==='interior'));assert.ok(lit.lights.some(l=>l.kind==='exterior'));assert.ok(lit.meshes.some(m=>m.material==='emissive'));
  doc.state.lighting.interior=false;doc.state.lighting.exterior=false;assert.equal(A.build(doc).lights.length,0);
  doc.state.layers.openings.visible=false;assert.ok(!A.build(doc).meshes.some(m=>m.id.startsWith('opening-')));
  doc.state.layers.shell.visible=false;const hidden=A.build(doc);assert.ok(!hidden.meshes.some(m=>['wall','roof','framing','fixture'].includes(m.kind)));assert.equal(hidden.lights.length,0);
});
