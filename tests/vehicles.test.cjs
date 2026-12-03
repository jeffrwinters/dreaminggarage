const {test}=require('node:test');const assert=require('node:assert/strict');const M=require('../designer-model.js');
let V={};try{V=require('../designer-vehicles.js');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}
test('detailed vehicles are deterministic, finite, footprint-aligned and hidden with their layer',()=>{
  assert.equal(typeof V.build,'function');const d=M.defaults();d.items=['car','truck','motorcycle','sxs'].map((t,i)=>({t,x:i*15,y:5,w:i%2?20:8,h:i%2?8:16,color:'#cb4422',layer:'building'}));
  const a=V.build(d);assert.deepEqual(a,V.build(d));assert.deepEqual(a.replacedTypes,['car','truck','motorcycle','sxs']);assert.equal(new Set(a.meshes.map(m=>m.id)).size,a.meshes.length);
  for(let i=0;i<4;i++){const ms=a.meshes.filter(m=>m.id.startsWith(`vehicle-${i}-`));assert.ok(ms.length>=12&&ms.length<=80);assert.ok(ms.some(m=>m.type==='cylinder'&&m.material==='rubber'));
    const o=d.items[i],points=ms.flatMap(m=>m.type==='polygon'?m.points:m.type==='beam'?[m.a,m.b]:[m.position]);for(const p of points){assert.ok(p.every(Number.isFinite));assert.ok(p[0]>=o.x-1e-8&&p[0]<=o.x+o.w+1e-8);assert.ok(p[1]>=o.y-1e-8&&p[1]<=o.y+o.h+1e-8);}
  }
  d.state.layers.vehicles.visible=false;assert.equal(V.build(d).meshes.length,0);
});
