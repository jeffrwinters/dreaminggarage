const {test}=require('node:test');
const assert=require('node:assert/strict');
const M=require('../designer-model.js');
const Scene=require('../designer-scene.js');
let Walk={};
try{Walk=require('../designer-walk.js');}catch(error){if(error.code!=='MODULE_NOT_FOUND')throw error;}
const doc=()=>M.defaults();
const object=(t,x,y,w,h,extra={})=>({t,x,y,w,h,layer:'building',...extra});
const camera=(extra={})=>({x:20,y:30,z:5.5,yaw:0,pitch:0,...extra});
function context(){
  const calls=[];
  const ctx={calls,beginPath(){},closePath(){},fill(){calls.push(['fill',this.fillStyle]);},stroke(){},save(){},restore(){},fillText(){},
    moveTo(...v){assert.ok(v.every(Number.isFinite));calls.push(['point',...v]);},lineTo(...v){assert.ok(v.every(Number.isFinite));calls.push(['point',...v]);},
    fillRect(...v){assert.ok(v.every(Number.isFinite));calls.push(['rect',...v]);},arc(...v){assert.ok(v.every(Number.isFinite));},
    createLinearGradient(){return{addColorStop(){}};},createRadialGradient(){return{addColorStop(){}};}};
  return ctx;
}

test('walk starts inside a free building at human eye height',()=>{
  assert.equal(typeof Walk.start,'function');
  const d=doc(),c=Walk.start(d);
  assert.ok(c.x>=.65&&c.x<=39.35&&c.y>=.65&&c.y<=59.35);assert.equal(c.z,5.5);assert.equal(c.pitch,0);assert.ok(Walk.canStand(d,c));
});
test('start searches for available space and flags a fully packed building',()=>{
  const d=doc();d.items=[object('car',10,15,20,30)];
  const c=Walk.start(d);assert.equal(c.blocked,false);assert.ok(Walk.canStand(d,c));
  d.items=[object('custom',0,0,40,60)];
  const packed=Walk.start(d);assert.equal(packed.blocked,true);assert.ok([packed.x,packed.y,packed.z,packed.yaw,packed.pitch].every(Number.isFinite));
});
test('movement follows forward and strafe vectors with normalized diagonals',()=>{
  const d=doc(),c=camera(),forward=Walk.move(d,c,{forward:1,strafe:0},.2),right=Walk.move(d,c,{forward:0,strafe:1},.2);
  assert.equal(forward.x,20);assert.ok(Math.abs(forward.y-31)<1e-9);assert.ok(Math.abs(right.x-21)<1e-9);assert.equal(right.y,30);
  const diagonal=Walk.move(d,c,{forward:1,strafe:1},.2);assert.ok(Math.abs(Math.hypot(diagonal.x-20,diagonal.y-30)-1)<1e-9);
  const turned=Walk.move(d,camera({yaw:Math.PI/2}),{forward:1,strafe:0},.2);assert.ok(Math.abs(turned.x-21)<1e-9);
  assert.deepEqual(c,camera());
});
test('movement clamps long frame delays and ignores negative elapsed time',()=>{
  const d=doc(),c=camera();
  const moved=Walk.move(d,c,{forward:1,strafe:0},500);assert.ok(Math.abs(moved.y-31)<1e-9);
  const stopped=Walk.move(d,c,{forward:1,strafe:0},-2);assert.equal(stopped.y,c.y);
});
test('building radius prevents passing through every wall',()=>{
  const d=doc();
  for(const [c,input] of [[camera({x:.65}),{forward:0,strafe:-1}],[camera({x:39.35}),{forward:0,strafe:1}],[camera({y:.65}),{forward:-1,strafe:0}],[camera({y:59.35}),{forward:1,strafe:0}]]){
    const moved=Walk.move(d,c,input,.2);assert.ok(moved.x>=.65-1e-8&&moved.x<=39.35+1e-8&&moved.y>=.65-1e-8&&moved.y<=59.35+1e-8);assert.ok(Walk.canStand(d,moved));
  }
});
test('equipment blocks movement, allows sliding and cannot be tunneled through',()=>{
  const d=doc();d.items=[object('bench',21,20,.1,20)];
  const c=camera(),moved=Walk.move(d,c,{forward:1,strafe:1},.2);
  assert.ok(moved.x<=20.35+1e-7);assert.ok(moved.y>30);assert.ok(Walk.canStand(d,moved));
  let current=c;for(let i=0;i<30;i++)current=Walk.move(d,current,{forward:0,strafe:1},.2);
  assert.ok(current.x<=20.35+1e-7);
});
test('hidden objects do not leave invisible collision barriers; floor elements stay walkable',()=>{
  const d=doc();d.items=[object('car',21,20,8,16)];d.state.layers.vehicles.visible=false;
  assert.ok(Walk.move(d,camera(),{forward:0,strafe:1},.2).x>20.9);
  for(const t of ['door','window','driveway','parking','patio','sign']){
    d.items=[object(t,21,20,8,16)];assert.ok(Walk.move(d,camera(),{forward:0,strafe:1},.2).x>20.9,t);
  }
});
test('pixel look is finite, wraps yaw and clamps pitch without mutating camera',()=>{
  const c=camera(),looked=Walk.look(c,100,-1000);assert.ok(Math.abs(looked.yaw-.5)<1e-9);assert.equal(looked.pitch,.6);
  assert.equal(Walk.look(c,0,1000).pitch,-.6);assert.ok(Number.isFinite(Walk.look(c,1e9,0).yaw));assert.deepEqual(c,camera());
});
test('near-plane clipping retains visible polygon intersections instead of dropping walls',()=>{
  const square=[[-1,-1,-1],[1,-1,1],[1,1,1],[-1,1,-1]],before=JSON.stringify(square),clipped=Walk.clipNear(square,.1);
  assert.equal(clipped.length,4);assert.ok(clipped.every(p=>p[2]>=.1-1e-9&&p.every(Number.isFinite)));assert.equal(JSON.stringify(square),before);
  assert.deepEqual(Walk.clipNear([[-1,0,-2],[1,0,-2],[0,1,-1]],.1),[]);
  assert.deepEqual(Walk.clipNear([[0,0,1],[1,0,1],[0,1,1]],.1),[[0,0,1],[1,0,1],[0,1,1]]);
});
test('perspective projection centers forward points and handles points behind camera',()=>{
  assert.deepEqual(Walk.project([0,0,10],800,600),{x:400,y:300,depth:10});
  assert.ok(Walk.project([1,1,2],800,600).x>400);assert.ok(Walk.project([1,1,2],800,600).y<300);
  assert.equal(Walk.project([0,0,-1],800,600),null);
});
test('renderer draws real nonempty geometry with finite coordinates at extreme sizes',()=>{
  for(const shell of [{shopW:12,shopD:12,wallHeight:8},{shopW:200,shopD:300,wallHeight:30}]){
    const d=M.updateBuilding(doc(),shell);d.items=[object('bench',2,2,3,4)];const before=JSON.stringify(d);
    for(const yaw of [0,Math.PI/2,Math.PI,Math.PI*1.5]){
      const ctx=context(),result=Walk.render(ctx,{width:800,height:600},d,{...Walk.start(d),yaw});
      assert.ok(result.faces>0);assert.ok(ctx.calls.some(c=>c[0]==='point'));
    }
    assert.equal(JSON.stringify(d),before);
  }
});
test('renderer caches static scene geometry by document identity across camera frames',()=>{
  const original=Scene.geometry;let count=0;Scene.geometry=(...args)=>{count++;return original(...args);};
  try{const d=doc(),ctx=context();Walk.render(ctx,{width:800,height:600},d,camera());Walk.render(ctx,{width:800,height:600},d,camera({yaw:1}));assert.equal(count,1);
    Walk.render(ctx,{width:800,height:600},structuredClone(d),camera());assert.equal(count,2);
  }finally{Scene.geometry=original;}
});
test('invalid camera and geometry inputs reject with readable errors',()=>{
  const d=doc();
  for(const fn of [()=>Walk.look(camera(),NaN,0),()=>Walk.move(d,camera({x:NaN}),{forward:1,strafe:0},.2),()=>Walk.move(d,camera(),{forward:1,strafe:0},Infinity),()=>Walk.clipNear([[0,0,Infinity]],.1),()=>Walk.clipNear([[0,0,1]],0),()=>Walk.start({...d,state:{shopW:0,shopD:40}})])assert.throws(fn,Error);
});

test('start finds a narrow off-center aisle without standing inside packed equipment',()=>{
  const d=doc();d.items=[object('custom',0,0,3,60),object('custom',4.4,0,35.6,60)];
  const c=Walk.start(d);assert.equal(c.blocked,false);assert.ok(c.x>=3.65-1e-8&&c.x<=3.75+1e-8);assert.ok(Walk.canStand(d,c));
});
test('walk geometry has a complete shell and wall details paint over their host wall',()=>{
  const d=doc();d.items=[M.placeOpening({t:'door',wall:'north',offset:4,openingWidth:12,openingHeight:10,color:'#a1b2c3'},d.state)];
  const scene=Scene.geometry(d,{visibility:'walk'}),walls=scene.faces.filter(f=>f.kind==='wall');
  assert.equal(walls.length,4);assert.ok(walls.every(f=>Math.max(...f.points.map(p=>p[2]))>=d.state.wallHeight));assert.ok(scene.faces.some(f=>f.kind==='roof'));
  const ctx=context(),wall=walls.find(f=>f.surface==='north'),door=scene.faces.find(f=>f.kind==='opening');
  Walk.render(ctx,{width:800,height:600},d,camera({yaw:Math.PI}));
  const wallPaint=ctx.calls.findIndex(v=>v[0]==='fill'&&v[1]===wall.color),doorPaint=ctx.calls.findIndex(v=>v[0]==='fill'&&v[1]===door.color);
  assert.ok(wallPaint>=0);assert.ok(doorPaint>wallPaint);
});
test('lighting changes preserve a valid camera, and rendering remains finite at night',()=>{
  const d=doc(),c=Walk.start(d),night=M.updateBuilding(d,{lighting:{time:'night',interior:true}});
  assert.ok(Walk.canStand(night,c));const result=Walk.render(context(),{width:800,height:600},night,c);assert.ok(result.faces>0);
});

test('objects whose centers are outside the walkthrough do not create invisible collision barriers',()=>{
  const d=doc();d.items=[object('car',-6,20,8,16)];
  assert.equal(Scene.geometry(d,{visibility:'walk'}).objects.length,0);
  assert.equal(Walk.canStand(d,{x:2,y:25}),true);
  const moved=Walk.move(d,camera({x:2,y:25}),{forward:0,strafe:-1},.2);
  assert.ok(moved.x<1.1);
});
