const {test}=require('node:test');
const assert=require('node:assert/strict');
const Model=require('../designer-model.js');
let Furnishings={};try{Furnishings=require('../designer-furnishings.js');}catch(e){if(e.code!=='MODULE_NOT_FOUND')throw e;}

test('furnishings produce recognizable room fixtures within saved footprints without mutation',()=>{
  assert.equal(typeof Furnishings.build,'function');
  for(const [t,kinds] of Object.entries({office:['office-glazing','desk-top','desk-chair','office-shelf'],bath:['toilet-bowl','basin','bath-partition'],bar:['bar-cabinet','bar-sink','refrigerator'],couch:['couch-seat','couch-back','couch-arm']})){
    const doc=Model.normalize({state:{},items:[{t,x:5,y:7,w:12,h:10,color:'#a0643b'}]});
    const before=JSON.stringify(doc),result=Furnishings.build(doc);
    assert.ok(result.replacedTypes.includes(t));assert.ok(result.meshes.length>8&&result.meshes.length<120);
    for(const kind of kinds)assert.ok(result.meshes.some(m=>m.kind===kind),`${t}: ${kind}`);
    for(const mesh of result.meshes){
      assert.ok(['timber','steel','trim','wall','concrete','glass','leather','fabric','paint','chrome','rubber','emissive'].includes(mesh.material));
      if(mesh.position){
        assert.ok(mesh.position.every(Number.isFinite));
        const size=mesh.type==='cylinder'?[mesh.radius*2,mesh.radius*2,mesh.height]:mesh.size;
        assert.ok(size.every(v=>Number.isFinite(v)&&v>0));
        assert.ok(mesh.position[0]-size[0]/2>=5-1e-8&&mesh.position[0]+size[0]/2<=17+1e-8,mesh.id);
        assert.ok(mesh.position[1]-size[1]/2>=7-1e-8&&mesh.position[1]+size[1]/2<=17+1e-8,mesh.id);
      }
    }
    assert.equal(JSON.stringify(doc),before);
  }
  const rotated=Furnishings.build(Model.normalize({state:{},items:[{t:'couch',x:0,y:0,w:4,h:8}]}));
  const back=rotated.meshes.find(m=>m.kind==='couch-back');
  assert.ok(back.size[0]<back.size[1],'a rotated sofa keeps its long back on the long footprint axis');
});

test('hidden furnishings emit no geometry and returned meshes are independent snapshots',()=>{
  const doc=Model.normalize({state:{layers:{rooms:{visible:false}}},items:[{t:'office',x:0,y:0,w:12,h:12},{t:'car',x:0,y:0,w:8,h:16}]});
  assert.equal(Furnishings.build(doc).meshes.length,0);
  doc.state.layers.rooms.visible=true;
  const a=Furnishings.build(doc),b=Furnishings.build(doc);
  assert.equal(new Set(a.meshes.map(m=>m.id)).size,a.meshes.length);
  a.meshes[0].position[0]=900;
  assert.notEqual(b.meshes[0].position[0],900);assert.deepEqual(b.lights,[]);
});
