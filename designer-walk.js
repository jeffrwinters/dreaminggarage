/* First-person camera, collision and perspective rendering. World units are feet. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./designer-model.js'),require('./designer-scene.js'));
  else root.GarageWalk=factory(root.GarageModel,root.GarageScene);
})(typeof globalThis==='object'?globalThis:this,function(Model,Scene){
  'use strict';
  const RADIUS=.65,EYE_HEIGHT=5.5,SPEED=5,NEAR=.1,EPS=1e-8;
  const nonSolid=new Set(['door','window','driveway','parking','patio','sign']);
  const meshes=new WeakMap();
  function finite(value,label){
    if(typeof value!=='number'||!Number.isFinite(value))throw new Error(`${label} must be a finite number.`);
    return value;
  }
  function validateDoc(doc){
    if(!doc||!doc.state||!Array.isArray(doc.items))throw new Error('Choose a valid design for the walkthrough.');
    if(finite(doc.state.shopW,'Building width')<=RADIUS*2||finite(doc.state.shopD,'Building length')<=RADIUS*2)
      throw new Error('Building must be large enough to stand inside.');
    return doc;
  }
  function cameraValue(camera){
    if(!camera||typeof camera!=='object')throw new Error('Walkthrough camera is missing.');
    for(const key of ['x','y','z','yaw','pitch'])finite(camera[key],`Camera ${key}`);
    return camera;
  }
  function isVisible(doc,item){
    if(Model&&Model.isVisible)return Model.isVisible(doc,item);
    return true;
  }
  function obstacles(doc){
    const items=doc.items.slice(),loft=Model.loftLayout(doc);if(loft&&doc.state.layers?.rooms?.visible!==false){items.push({t:'custom',...loft.stairs,layer:'building',group:'rooms'});for(const p of loft.posts)items.push({t:'custom',x:p[0]-.2,y:p[1]-.2,w:.4,h:.4,layer:'building',group:'rooms'});}
    return items.filter(o=>{
      if(!o||o.floor==='upper'||nonSolid.has(o.t)||!isVisible(doc,o))return false;
      for(const key of ['x','y','w','h'])finite(o[key],`Object ${key}`);
      if(o.w<=0||o.h<=0)throw new Error('Object dimensions must be positive.');
      // Walk meshes include only items whose centers lie inside the main shell.
      // Use the identical inclusion rule so omitted outdoor meshes cannot leave
      // an invisible collision barrier along an interior wall.
      const cx=o.x+o.w/2,cy=o.y+o.h/2;
      return cx>0&&cx<doc.state.shopW&&cy>0&&cy<doc.state.shopD;
    });
  }
  function blockedAt(state,blocks,x,y){
    if(x<RADIUS-EPS||y<RADIUS-EPS||x>state.shopW-RADIUS+EPS||y>state.shopD-RADIUS+EPS)return true;
    return blocks.some(o=>{
      const dx=x-Math.max(o.x,Math.min(o.x+o.w,x)),dy=y-Math.max(o.y,Math.min(o.y+o.h,y));
      return dx*dx+dy*dy<RADIUS*RADIUS-EPS;
    });
  }
  function canStand(doc,position){
    validateDoc(doc);
    if(!position||typeof position!=='object')throw new Error('Standing position is missing.');
    finite(position.x,'Standing x');finite(position.y,'Standing y');
    return !blockedAt(doc.state,obstacles(doc),position.x,position.y);
  }
  function start(doc){
    validateDoc(doc);
    const state=doc.state,blocks=obstacles(doc),center={x:state.shopW/2,y:state.shopD/2};
    const result=(x,y,blocked=false)=>({x,y,z:EYE_HEIGHT,yaw:0,pitch:0,blocked});
    if(!blockedAt(state,blocks,center.x,center.y))return result(center.x,center.y);
    // Sweep critical x coordinates and merge their occupied y intervals. This
    // finds narrow free aisles without an expensive uniform full-floor scan.
    const xs=[RADIUS,state.shopW-RADIUS,center.x];
    for(const o of blocks)for(const x of [o.x-RADIUS-.001,o.x,o.x+o.w,o.x+o.w+RADIUS+.001])
      if(x>=RADIUS&&x<=state.shopW-RADIUS)xs.push(x);
    const ordered=[...new Set(xs)].sort((a,b)=>a-b);
    const candidates=ordered.concat(ordered.slice(1).map((x,i)=>(x+ordered[i])/2)).sort((a,b)=>Math.abs(a-center.x)-Math.abs(b-center.x));
    for(const x of candidates){
      const intervals=[];
      for(const o of blocks){
        const dx=x-Math.max(o.x,Math.min(o.x+o.w,x));
        if(Math.abs(dx)>=RADIUS)continue;
        const reach=Math.sqrt(Math.max(0,RADIUS*RADIUS-dx*dx));
        intervals.push([o.y-reach,o.y+o.h+reach]);
      }
      intervals.sort((a,b)=>a[0]-b[0]);
      let low=RADIUS;
      for(const [a,b] of intervals.concat([[state.shopD-RADIUS,state.shopD+1]])){
        if(a>low+EPS){
          const high=Math.min(a,state.shopD-RADIUS),y=Math.max(low,Math.min(high,center.y));
          if(y>=RADIUS&&y<=state.shopD-RADIUS&&!blockedAt(state,blocks,x,y))return result(x,y);
        }
        low=Math.max(low,b);
        if(low>state.shopD-RADIUS)break;
      }
    }
    return result(center.x,center.y,true);
  }
  function move(doc,camera,input,dt){
    validateDoc(doc);cameraValue(camera);
    if(!input||typeof input!=='object')throw new Error('Movement input is missing.');
    let forward=finite(input.forward===undefined?0:input.forward,'Forward movement');
    let strafe=finite(input.strafe===undefined?0:input.strafe,'Sideways movement');
    const elapsed=Math.max(0,Math.min(.2,finite(dt,'Frame time'))),length=Math.hypot(forward,strafe);
    if(length>1){forward/=length;strafe/=length;}
    const distance=SPEED*elapsed,dx=(Math.sin(camera.yaw)*forward+Math.cos(camera.yaw)*strafe)*distance;
    const dy=(Math.cos(camera.yaw)*forward-Math.sin(camera.yaw)*strafe)*distance;
    const count=Math.max(1,Math.ceil(Math.hypot(dx,dy)/.12)),blocks=obstacles(doc);
    let x=camera.x,y=camera.y;
    for(let i=0;i<count;i++){
      const nx=x+dx/count;if(!blockedAt(doc.state,blocks,nx,y))x=nx;
      const ny=y+dy/count;if(!blockedAt(doc.state,blocks,x,ny))y=ny;
    }
    return{...camera,x,y,blocked:blockedAt(doc.state,blocks,x,y)};
  }
  function look(camera,dx,dy){
    cameraValue(camera);finite(dx,'Horizontal look');finite(dy,'Vertical look');
    const yaw=((camera.yaw+dx*.005+Math.PI)%(Math.PI*2)+Math.PI*2)%(Math.PI*2)-Math.PI;
    return{...camera,yaw,pitch:Math.max(-.6,Math.min(.6,camera.pitch-dy*.005))};
  }
  function vector(point){
    if(!Array.isArray(point)||point.length!==3)throw new Error('A perspective point needs three coordinates.');
    point.forEach(n=>finite(n,'Perspective coordinate'));return point;
  }
  function clipPlane(points,distance){
    if(!points.length)return[];
    const result=[];
    for(let i=0;i<points.length;i++){
      const a=points[i],b=points[(i+1)%points.length],da=distance(a),db=distance(b),insideA=da>=0,insideB=db>=0;
      if(insideA)result.push(a.slice());
      if(insideA!==insideB){
        const t=da/(da-db);result.push(a.map((n,k)=>n+(b[k]-n)*t));
      }
    }
    return result;
  }
  function clipNear(points,near=NEAR){
    if(!Array.isArray(points))throw new Error('A polygon must be a coordinate list.');
    points.forEach(vector);finite(near,'Near clipping distance');
    if(near<=0)throw new Error('Near clipping distance must be positive.');
    return clipPlane(points,p=>p[2]-near);
  }
  function project(point,width,height,fov=Math.PI/2){
    vector(point);finite(width,'Viewport width');finite(height,'Viewport height');finite(fov,'Field of view');
    if(width<=0||height<=0||fov<=0||fov>=Math.PI)throw new Error('Viewport and field of view must be positive.');
    if(point[2]<=0)return null;
    const focal=width/(2*Math.tan(fov/2));
    return{x:width/2+point[0]*focal/point[2],y:height/2-point[1]*focal/point[2],depth:point[2]};
  }
  function toCamera(point,camera){
    const dx=point[0]-camera.x,dy=point[1]-camera.y,dz=point[2]-camera.z;
    const forward=dx*Math.sin(camera.yaw)+dy*Math.cos(camera.yaw),right=dx*Math.cos(camera.yaw)-dy*Math.sin(camera.yaw);
    return[right,dz*Math.cos(camera.pitch)-forward*Math.sin(camera.pitch),forward*Math.cos(camera.pitch)+dz*Math.sin(camera.pitch)];
  }
  function mesh(doc){
    if(meshes.has(doc))return meshes.get(doc);
    if(!Scene||typeof Scene.geometry!=='function')throw new Error('Walkthrough geometry is unavailable.');
    const scene=Scene.geometry(doc,{visibility:'walk'});
    meshes.set(doc,scene);return scene;
  }
  function render(ctx,canvas,doc,camera){
    validateDoc(doc);cameraValue(camera);
    const width=finite(canvas.width,'Canvas width'),height=finite(canvas.height,'Canvas height');
    if(width<=0||height<=0)return{faces:0,blocked:!!camera.blocked};
    const scene=mesh(doc),time=doc.state.lighting?.time||'day';
    const gradient=ctx.createLinearGradient(0,0,0,height);
    gradient.addColorStop(0,time==='night'?'#111b28':time==='dusk'?'#675864':'#c7d7dc');
    gradient.addColorStop(1,time==='night'?'#111a1e':'#687a76');
    ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
    const groups=new Map(),shell=[],props=[];let count=0;
    const depth=points=>points.reduce((sum,p)=>sum+p[2],0)/points.length;
    function prepare(type,value){
      if(/^(porch-|extension-|lean-)/.test(value.kind||''))return;
      const points=value.points.map(p=>toCamera(p,camera));
      const clipped=type==='face'?clipNear(points):null;
      if(type==='face'&&clipped.length<3)return;
      const command={type,value,points:type==='face'?clipped:points,depth:depth(type==='face'?clipped:points)};
      if(value.surface){
        if(!groups.has(value.surface))groups.set(value.surface,{parts:[],depth:command.depth});
        const group=groups.get(value.surface);group.parts.push(command);group.depth=Math.max(group.depth,command.depth);
      }else if(['slab','foundation','roof','gable','wall','wainscot'].includes(value.kind))shell.push({parts:[command],depth:command.depth});
      else props.push({parts:[command],depth:command.depth});
    }
    scene.faces.forEach(f=>prepare('face',f));
    scene.lines.forEach(l=>prepare('line',l));
    function draw(command){
      const {type,value}=command;
      if(type==='face'){
        const points=command.points.map(p=>project(p,width,height));
        ctx.beginPath();points.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));ctx.closePath();
        ctx.fillStyle=value.color;ctx.fill();
        if(value.stroke){ctx.strokeStyle=value.stroke;ctx.lineWidth=1;ctx.stroke();}
        count++;return;
      }
      for(let i=1;i<command.points.length;i++){
        let a=command.points[i-1],b=command.points[i];
        if(a[2]<NEAR&&b[2]<NEAR)continue;
        if(a[2]<NEAR||b[2]<NEAR){
          const t=(NEAR-a[2])/(b[2]-a[2]),cross=a.map((v,k)=>v+(b[k]-v)*t);
          if(a[2]<NEAR)a=cross;else b=cross;
        }
        const pa=project(a,width,height),pb=project(b,width,height);
        ctx.beginPath();ctx.moveTo(pa.x,pa.y);ctx.lineTo(pb.x,pb.y);ctx.strokeStyle=value.color;ctx.lineWidth=Math.min(3,value.width||1);ctx.stroke();
      }
    }
    // A camera contained by the shell sees every furnishing in front of its
    // host boundary. Composite each wall's openings after its panel, then paint
    // interior meshes far-to-near, avoiding centroid-hidden doorway details.
    for(const group of groups.values()){
      group.parts.sort((a,b)=>(a.value.layer||0)-(b.value.layer||0));shell.push(group);
    }
    shell.sort((a,b)=>b.depth-a.depth);props.sort((a,b)=>b.depth-a.depth);
    for(const group of shell.concat(props))group.parts.forEach(draw);
    // Soft fixture halos use the same validated geometry/light palette as 3D.
    for(const light of scene.lights||[]){
      if(!['interior','sign','fire'].includes(light.kind))continue;
      const p=toCamera(light.position,camera);if(p[2]<NEAR)continue;
      const q=project(p,width,height),radius=Math.min(90,Math.max(3,(light.radius||2)*width/(p[2]*8)));
      if(q.x+radius<0||q.x-radius>width||q.y+radius<0||q.y-radius>height)continue;
      const glow=ctx.createRadialGradient(q.x,q.y,0,q.x,q.y,radius);
      glow.addColorStop(0,'rgba(255,217,148,.20)');glow.addColorStop(1,'rgba(255,217,148,0)');
      ctx.fillStyle=glow;ctx.fillRect(q.x-radius,q.y-radius,radius*2,radius*2);
    }
    return{faces:count,blocked:!!camera.blocked};
  }
  return{start,move,look,canStand,clipNear,project,render};
});
