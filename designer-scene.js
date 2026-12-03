/* Dependency-free axonometric scene. The renderer never mutates the design. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./designer-model.js'));
  else root.GarageScene=factory(root.GarageModel);
})(typeof globalThis!=='undefined'?globalThis:this,function(Model){
  'use strict';
  const palette={wall:'#d2d0c5',roof:'#596773',trim:'#263746',wainscot:'#354b52'};
  const names={car:'Car',truck:'Truck',motorcycle:'Motorcycle',sxs:'Side by side',wakeboat:'Wake boat',bassboat:'Bass boat',lift:'Vehicle lift',bench:'Workbench',toolbox:'Toolbox',tablesaw:'Table saw',bandsaw:'Band saw',door:'Overhead door',window:'Window',office:'Office',bath:'Bathroom',sim:'Golf simulator',bar:'Bar',couch:'Couch',sign:'Sign',tree:'Tree',bush:'Bush',bed:'Flower bed',firepit:'Fire pit',grill:'Grill',driveway:'Driveway',parking:'Parking pad',patio:'Patio',custom:'Custom object'};
  const heights={car:4.5,truck:6,motorcycle:3.5,sxs:6,wakeboat:6,bassboat:4,lift:10,bench:3,toolbox:4,tablesaw:3,bandsaw:6,office:8,bath:8,sim:9,bar:3.5,couch:3,sign:5,tree:14,bush:4,bed:.5,firepit:1.5,grill:4,driveway:.04,parking:.04,patio:.12,custom:4};

  function project(x,y,z=0,view={}){
    const yaw=Number.isFinite(view.yaw)?view.yaw:.68;
    const c=Math.cos(yaw),s=Math.sin(yaw);
    return {x:x*c-y*s,y:(x*s+y*c)*.48-z*.88,depth:x*s+y*c};
  }
  function shade(hex,amount){
    const n=parseInt((hex||'#7e9aa6').slice(1),16);
    return '#'+[n>>16&255,n>>8&255,n&255].map(v=>Math.max(0,Math.min(255,v+amount)).toString(16).padStart(2,'0')).join('');
  }
  function contains(points,x,y){
    let inside=false;
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const a=points[i],b=points[j];
      if(((a.y>y)!==(b.y>y))&&(x<(b.x-a.x)*(y-a.y)/(b.y-a.y)+a.x))inside=!inside;
    }
    return inside;
  }
  function hull(points){
    const sorted=points.slice().sort((a,b)=>a.x-b.x||a.y-b.y);
    if(sorted.length<3)return sorted;
    const cross=(o,a,b)=>(a.x-o.x)*(b.y-o.y)-(a.y-o.y)*(b.x-o.x);
    const lower=[],upper=[];
    for(const p of sorted){while(lower.length>1&&cross(lower[lower.length-2],lower[lower.length-1],p)<=0)lower.pop();lower.push(p);}
    for(const p of sorted.slice().reverse()){while(upper.length>1&&cross(upper[upper.length-2],upper[upper.length-1],p)<=0)upper.pop();upper.push(p);}
    lower.pop();upper.pop();return lower.concat(upper);
  }
  function visibleWall(wall,view){
    const yaw=Number.isFinite(view.yaw)?view.yaw:.68;
    const sx=Math.sin(yaw),sy=Math.cos(yaw);
    return {north:-sy,south:sy,east:sx,west:-sx}[wall]>.001;
  }
  function wallPoint(wall,u,out,z,state){
    if(wall==='north')return[u,-out,z];
    if(wall==='south')return[u,state.shopD+out,z];
    if(wall==='west')return[-out,u,z];
    return[state.shopW+out,u,z];
  }

  function geometry(doc,view={}){
    const state=doc.state,W=state.shopW,D=state.shopD,H=state.wallHeight||12;
    const colors={...palette,...state.colors},mode=view.visibility||'exterior';
    const exterior=mode==='exterior',frame=mode==='frame';
    const shellVisible=state.layers?.shell?.visible!==false;
    const faces=[],lines=[],objects=[];
    const face=(points,color,kind='body',stroke,surface,layer=0)=>faces.push({points,color,kind,stroke,surface,layer});
    const line=(points,color,width=1,surface,layer=0)=>lines.push({points,color,width,surface,layer});
    const peak=H+W*(state.roofPitch||4)/12/(state.roofType==='single'?1:2);
    const top=x=>state.roofType==='single'?H+(W-x)*(state.roofPitch||4)/12:H;
    const wallLengths={north:W,south:W,east:D,west:D};
    face([[0,0,-.14],[W,0,-.14],[W,D,-.14],[0,D,-.14]],'#d6d9d5','slab','#a9b6b3');
    face([[0,D,-.14],[W,D,-.14],[W,D,-.6],[0,D,-.6]],'#a6b2ac','foundation');
    face([[W,0,-.14],[W,D,-.14],[W,D,-.6],[W,0,-.6]],'#96a59f','foundation');

    if(shellVisible){
    for(const wall of ['north','east','south','west']){
      const near=visibleWall(wall,view),len=wallLengths[wall];
      const transform=(u,z,out=0)=>wallPoint(wall,u,out,z,state);
      let heightsAt=[H,H];
      if(wall==='north'||wall==='south')heightsAt=[top(0),top(W)];
      if(wall==='west')heightsAt=[top(0),top(0)];
      if(wall==='east')heightsAt=[top(W),top(W)];
      const cutHeight=mode==='inside'?.6:1.1;
      const full=exterior||!near;
      const h0=full?heightsAt[0]:cutHeight,h1=full?heightsAt[1]:cutHeight;
      const wallColor=shade(colors.wall,wall==='east'||wall==='west'?-12:0);
      if(!frame&&(near||!exterior)){
        face([transform(0,0),transform(len,0),transform(len,h1),transform(0,h0)],wallColor,'wall',colors.trim,wall,0);
        const wc=Math.min(state.wainscotHeight||0,h0,h1);
        if(wc>0)face([transform(0,0,.015),transform(len,0,.015),transform(len,wc,.015),transform(0,wc,.015)],colors.wainscot,'wainscot',undefined,wall,1);
        // Vertical panel seams are drawn on the visible exterior surface.
        if(near&&full)for(let u=2;u<len;u+=2){
          const zh=h0+(h1-h0)*u/len;
          line([transform(u,Math.min(wc,zh),.02),transform(u,zh,.02)],'rgba(0,0,0,.10)',.6,wall,3);
        }
        line([transform(0,h0,.03),transform(len,h1,.03)],colors.trim,3,wall,7);
        line([transform(0,0,.03),transform(0,h0,.03)],colors.trim,3,wall,7);
      }
      if(frame){
        for(let u=0;u<=len;u+=8){
          const z=heightsAt[0]+(heightsAt[1]-heightsAt[0])*u/len;
          face([transform(u,0),transform(Math.min(len,u+.45),0),transform(Math.min(len,u+.45),z),transform(u,z)],'#b9986b','post');
        }
        for(let z=2;z<H;z+=3)line([transform(0,z),transform(len,z)],'#bb9c70',2);
        line([transform(0,heightsAt[0]),transform(len,heightsAt[1])],'#987647',4);
      }
      if(state.roofType!=='single'&&(wall==='north'||wall==='south')&&(near||!exterior)&&(full||frame)){
        const tri=[transform(0,H),transform(W,H),transform(W/2,peak)];
        if(!frame)face(tri,wallColor,'gable',colors.trim,wall,2);
        else{
          line([tri[0],tri[2],tri[1]],'#a78556',3);
          line([transform(W/2,H),transform(W/2,peak)],'#b39367',2);
        }
      }
    }
    if(exterior){
      const e=.75;
      if(state.roofType==='single'){
        face([[-e,-e,top(-e)+.14],[W+e,-e,top(W+e)+.14],[W+e,D+e,top(W+e)+.14],[-e,D+e,top(-e)+.14]],colors.roof,'roof',colors.trim);
      }else{
        face([[-e,-e,H],[W/2,-e,peak+.1],[W/2,D+e,peak+.1],[-e,D+e,H]],shade(colors.roof,12),'roof',colors.trim);
        face([[W/2,-e,peak+.1],[W+e,-e,H],[W+e,D+e,H],[W/2,D+e,peak+.1]],colors.roof,'roof',colors.trim);
      }
    }else if(frame){
      for(let y=0;y<=D;y+=8){
        const pts=state.roofType==='single'?[[0,y,top(0)],[W,y,H]]:[[0,y,H],[W/2,y,peak],[W,y,H]];
        line(pts,'#a48355',2.5);
        line([[0,y,H],[W,y,H]],'#b89b70',1.5);
      }
    }

    // Each extension uses wall-local coordinates so identical controls work on all sides.
    for(const wall of ['north','east','south','west']){
      const lt=(state.leanTos||{})[wall];if(!lt||!lt.enabled)continue;
      const len=wallLengths[wall],a=lt.inset||0,b=len-a,depth=lt.depth||10;
      const inner=H-(lt.drop||0),outer=Math.max(2,inner-depth*(lt.pitch||2)/12);
      const p=(u,v,z)=>wallPoint(wall,u,v,z,state);
      face([p(a,0,-.12),p(b,0,-.12),p(b,depth,-.12),p(a,depth,-.12)],'#c5ccc6','slab');
      if(exterior)face([p(a,0,inner),p(b,0,inner),p(b,depth,outer),p(a,depth,outer)],colors.roof,'lean-roof',colors.trim);
      const near=visibleWall(wall,view);
      if(lt.enclosed&&!frame){
        const visibleOuter=exterior||!near;
        const hh=visibleOuter?outer:.7;
        face([p(a,depth,0),p(b,depth,0),p(b,depth,hh),p(a,depth,hh)],shade(colors.wall,-8),'extension-wall',colors.trim);
        if(exterior){
          face([p(a,0,0),p(a,depth,0),p(a,depth,outer),p(a,0,inner)],colors.wall,'extension-wall',colors.trim);
          face([p(b,0,0),p(b,depth,0),p(b,depth,outer),p(b,0,inner)],shade(colors.wall,-15),'extension-wall',colors.trim);
        }
      }
      for(let u=a;u<=b+.01;u+=Math.max(1,(b-a)/Math.ceil((b-a)/12))){
        face([p(u,depth,0),p(u+.3,depth,0),p(u+.3,depth,outer),p(u,depth,outer)],colors.trim,'post');
      }
      line([p(a,depth,outer),p(b,depth,outer)],colors.trim,3);
    }
    }

    function box(x,y,w,d,z,color,kind='object',base=0){
      const p0=[x,y,base+z],p1=[x+w,y,base+z],p2=[x+w,y+d,base+z],p3=[x,y+d,base+z];
      face([[x,y,base],[x+w,y,base],p1,p0],shade(color,-18),kind);
      face([[x+w,y,base],[x+w,y+d,base],p2,p1],shade(color,-30),kind);
      face([[x+w,y+d,base],[x,y+d,base],p3,p2],shade(color,-10),kind);
      face([[x,y+d,base],[x,y,base],p0,p3],shade(color,-22),kind);
      face([p0,p1,p2,p3],color,kind);
      return[p0,p1,p2,p3];
    }
    doc.items.forEach((o,index)=>{
      if(Model&&!Model.isVisible(doc,o))return;
      if(o.t==='door'||o.t==='window'){
        const wall=o.wall||'north';
        if(shellVisible&&exterior&&!visibleWall(wall,view))return;
        const offset=Number.isFinite(o.offset)?o.offset:(wall==='north'||wall==='south'?o.x:o.y);
        const width=wall==='north'||wall==='south'?o.w:o.h;
        const bottom=o.t==='door'?0:(o.sill===undefined?3:o.sill);
        const high=o.openingHeight||(o.t==='door'?10:4);
        const outward=visibleWall(wall,view)?.04:-.04;
        const p=(u,z)=>wallPoint(wall,u,outward,z,state);
        const points=[p(offset,bottom),p(offset+width,bottom),p(offset+width,bottom+high),p(offset,bottom+high)];
        const col=o.t==='door'?(o.color||'#edf0eb'):(o.color||'#89b4c4');
        face(points,col,'opening',colors.trim,wall,4);
        if(o.t==='door'){
          for(let z=bottom+2;z<bottom+high;z+=2)line([p(offset,z),p(offset+width,z)],'#a7b5b8',1,wall,6);
          const z=bottom+high*.7;
          if(high>=7)for(let i=0;i<Math.floor(width/2);i++){
            const x=offset+.4+i*2;
            face([p(x,z),p(x+1.3,z),p(x+1.3,z+.8),p(x,z+.8)],'#536e7c','opening-detail',undefined,wall,5);
          }
        }else{
          line([p(offset+width/2,bottom),p(offset+width/2,bottom+high)],'#e8f0ee',2,wall,6);
          line([p(offset,bottom+high/2),p(offset+width,bottom+high/2)],'#e8f0ee',2,wall,6);
        }
        objects.push({index,points,label:o.name||names[o.t]});
        return;
      }
      const centerInside=o.x+o.w/2>0&&o.x+o.w/2<W&&o.y+o.h/2>0&&o.y+o.h/2<D;
      if(shellVisible&&exterior&&centerInside&&o.layer!=='property')return;
      const x=o.x,y=o.y,w=o.w,d=o.h,z=heights[o.t]||4,col=o.color||'#82a4ad';
      let points;
      if(['car','truck','sxs'].includes(o.t)){
        const vertical=d>=w;
        points=box(x,y,w,d,Math.min(z,2.5),col);
        const cx=x+w*.17,cy=y+d*.28,cw=w*.66,cd=d*.4;
        box(cx,cy,cw,cd,z-2.5,shade(col,15),'object',2.5);
        face([[cx,cy,2.7],[cx+cw,cy,2.7],[cx+cw,cy+cd*.22,z],[cx,cy+cd*.22,z]],'#4f6c78','glass');
        if(vertical){for(const yy of [y+d*.2,y+d*.74]){box(x-.2,yy,.55,d*.12,1.4,'#263339');box(x+w-.35,yy,.55,d*.12,1.4,'#263339');}}
        else for(const xx of [x+w*.2,x+w*.74]){box(xx,y-.2,w*.12,.55,1.4,'#263339');box(xx,y+d-.35,w*.12,.55,1.4,'#263339');}
        points=[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]];
      }else if(['wakeboat','bassboat'].includes(o.t)){
        const hull=d>=w?[[x+w/2,y,z],[x+w,y+d*.28,z],[x+w*.85,y+d,z],[x+w*.15,y+d,z],[x,y+d*.28,z]]:
          [[x+w,y+d/2,z],[x+w*.72,y+d,z],[x,y+d*.85,z],[x,y+d*.15,z],[x+w*.72,y,z]];
        face(hull,col,'boat','#e3e8e4');
        face(hull.map(p=>[p[0],p[1],p[2]-2]),shade(col,-28),'boat');
        box(x+w*.25,y+d*.4,w*.5,d*.35,.5,'#e0ded4','boat',z);
        points=hull;
      }else if(o.t==='tree'||o.t==='bush'){
        box(x+w*.45,y+d*.45,w*.12,d*.12,z*.7,'#79563b');
        const r=Math.min(w,d)*.65,cx=x+w/2,cy=y+d/2;
        const crown=[[cx-r,cy,z*.65],[cx,cy-r,z*.8],[cx+r,cy,z*.65],[cx,cy+r,z*.8],[cx,cy,z*1.2]];
        for(let k=0;k<4;k++)face([crown[k],crown[(k+1)%4],crown[4]],shade(col||'#609b65',k%2?0:14),'foliage');
        points=crown.slice(0,4);
      }else if(o.t==='lift'){
        points=[[x,y,0],[x+w,y,0],[x+w,y+d,0],[x,y+d,0]];
        box(x,y+d*.3,.8,d*.25,z,col);box(x+w-.8,y+d*.3,.8,d*.25,z,col);
        box(x+.8,y+d*.42,w-1.6,.5,.4,'#566169','object',1.5);
      }else{
        points=box(x,y,w,d,z,col);
        if(o.t==='bench'||o.t==='tablesaw'||o.t==='bar')box(x-.1,y-.1,w+.2,d+.2,.3,'#b4a17e','object',z);
        if(o.t==='couch')box(x,y,w,d*.22,1.3,shade(col,-12),'object',z);
        if(o.t==='toolbox')for(let zz=.8;zz<z;zz+=.7)line([[x+.25,y+d+.02,zz],[x+w-.25,y+d+.02,zz]],'#d0d7d4',1);
        if(o.t==='firepit')face([[x+w*.2,y+d*.2,z+.1],[x+w*.8,y+d*.2,z+.1],[x+w*.8,y+d*.8,z+.1],[x+w*.2,y+d*.8,z+.1]],'#ffb75c','fire');
      }
      const hitHeight=(o.t==='tree'||o.t==='bush')?z*1.2:z;
      const pickPoints=[...points,[x,y,0],[x+w,y,0],[x+w,y+d,0],[x,y+d,0],
        [x,y,hitHeight],[x+w,y,hitHeight],[x+w,y+d,hitHeight],[x,y+d,hitHeight]];
      objects.push({index,points,pickPoints,label:o.name||o.text||names[o.t]||o.t});
    });
    return{faces,lines,objects,roofPeak:peak};
  }

  function render(ctx,canvas,doc,view={}){
    const width=canvas.width,height=canvas.height,state=doc.state;
    const scene=geometry(doc,view),environment=state.environment||'meadow';
    const environments={meadow:{sky:'#e7eee8',ground:'#92a38b',grid:'#7f9478'},desert:{sky:'#f4eee3',ground:'#c9b391',grid:'#b7a17f'},studio:{sky:'#e7edf0',ground:'#b7c4c7',grid:'#9fb0b6'}};
    const env=environments[environment]||environments.meadow;
    const gradient=ctx.createLinearGradient(0,0,0,height);
    gradient.addColorStop(0,env.sky);gradient.addColorStop(1,env.ground);
    ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
    const all=scene.faces.flatMap(f=>f.points).concat(scene.lines.flatMap(l=>l.points));
    const p=all.map(v=>project(...v,view));
    const minX=Math.min(...p.map(v=>v.x)),maxX=Math.max(...p.map(v=>v.x));
    const minY=Math.min(...p.map(v=>v.y)),maxY=Math.max(...p.map(v=>v.y));
    const pad=Math.min(85,Math.min(width,height)*.12);
    const scale=Math.max(.1,Math.min((width-pad*2)/Math.max(1,maxX-minX),(height-pad*2)/Math.max(1,maxY-minY)))*(view.zoom||1);
    const ox=width/2-(minX+maxX)*scale/2+(view.panX||0);
    const oy=height/2-(minY+maxY)*scale/2+(view.panY||0)+10;
    const screen=v=>{const q=project(...v,view);return{x:q.x*scale+ox,y:q.y*scale+oy};};
    function polygon(points,fill,stroke,width=1){
      if(!points.length)return;
      ctx.beginPath();points.forEach((v,i)=>i?ctx.lineTo(v.x,v.y):ctx.moveTo(v.x,v.y));ctx.closePath();
      if(fill){ctx.fillStyle=fill;ctx.fill();}if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=width;ctx.stroke();}
    }
    // Ground grid is deliberately subdued; the model owns the visual hierarchy.
    const margin=18;
    polygon([[-margin,-margin,-.7],[state.shopW+margin,-margin,-.7],[state.shopW+margin,state.shopD+margin,-.7],[-margin,state.shopD+margin,-.7]].map(screen),env.ground);
    ctx.globalAlpha=.25;ctx.strokeStyle=env.grid;ctx.lineWidth=.7;
    for(let x=-margin;x<=state.shopW+margin;x+=10){const a=screen([x,-margin,-.7]),b=screen([x,state.shopD+margin,-.7]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
    for(let y=-margin;y<=state.shopD+margin;y+=10){const a=screen([-margin,y,-.7]),b=screen([state.shopW+margin,y,-.7]);ctx.beginPath();ctx.moveTo(a.x,a.y);ctx.lineTo(b.x,b.y);ctx.stroke();}
    ctx.globalAlpha=1;
    ctx.save();ctx.shadowColor='rgba(25,44,39,.24)';ctx.shadowBlur=20;ctx.shadowOffsetY=12;
    polygon([[0,0,-.2],[state.shopW,0,-.2],[state.shopW,state.shopD,-.2],[0,state.shopD,-.2]].map(screen),'#b6c0b4');ctx.restore();
    const depth=points=>points.reduce((a,p)=>a+project(...p,view).depth,0)/points.length;
    function paint(command){
      if(command.type==='face'){
        const f=command.value;
        polygon(f.points.map(screen),f.color,f.stroke||'rgba(32,53,55,.20)',f.kind==='roof'?1.5:.65);
      }else{
        const l=command.value,pts=l.points.map(screen);
        ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p.x,p.y):ctx.moveTo(p.x,p.y));
        ctx.strokeStyle=l.color;ctx.lineWidth=l.width;ctx.stroke();
      }
    }
    // Coplanar wall details must composite as a surface. Sorting each door by
    // its own centroid puts a left-hand door behind its much wider host wall.
    // Keep wall panels, seams and openings together, then depth-sort that whole
    // surface against contents and other opaque geometry.
    const groups=new Map(),commands=[];
    const anchor={north:[state.shopW/2,0,0],east:[state.shopW,state.shopD/2,0],south:[state.shopW/2,state.shopD,0],west:[0,state.shopD/2,0]};
    function surfaceDepth(wall){
      if((view.visibility||'exterior')==='exterior')return project(...anchor[wall],view).depth;
      const len=wall==='north'||wall==='south'?state.shopW:state.shopD;
      const ends=[wallPoint(wall,0,0,0,state),wallPoint(wall,len,0,0,state)].map(p=>project(...p,view).depth);
      // In a cutaway, all interior contents sit in front of each retained far
      // wall and behind the low near-side plinth, including corner objects.
      return visibleWall(wall,view)?Math.max(...ends)+.001:Math.min(...ends)-.001;
    }
    function addCommand(type,value){
      const command={type,value};
      if(value.kind==='slab'){paint(command);return;}
      if(value.surface){
        if(!groups.has(value.surface))groups.set(value.surface,{depth:surfaceDepth(value.surface),parts:[]});
        groups.get(value.surface).parts.push(command);
      }else commands.push({depth:depth(value.points),parts:[command]});
    }
    scene.faces.forEach(f=>addCommand('face',f));
    scene.lines.forEach(l=>addCommand('line',l));
    for(const group of groups.values()){
      group.parts.sort((a,b)=>a.value.layer-b.value.layer);
      commands.push(group);
    }
    commands.sort((a,b)=>a.depth-b.depth);
    for(const command of commands)command.parts.forEach(paint);
    const hits=scene.objects.slice().sort((a,b)=>depth(a.points)-depth(b.points)).map(o=>({index:o.index,points:hull((o.pickPoints||o.points).map(screen))}));
    if(view.labels===undefined?state.labels:view.labels){
      ctx.font='11px system-ui,sans-serif';ctx.textAlign='center';
      for(const o of scene.objects){
        if(o.index!==view.selected&&scene.objects.length>16)continue;
        const pp=o.points.map(screen),x=pp.reduce((s,p)=>s+p.x,0)/pp.length,y=pp.reduce((s,p)=>s+p.y,0)/pp.length;
        const text=String(o.label).slice(0,32),w=ctx.measureText(text).width+14;
        ctx.fillStyle='rgba(248,251,246,.89)';ctx.fillRect(x-w/2,y-9,w,19);
        ctx.fillStyle='#263a3e';ctx.fillText(text,x,y+4);
      }
      ctx.textAlign='left';
    }
    const selected=hits.find(h=>h.index===view.selected);
    if(selected){ctx.save();ctx.shadowColor='#f77c47';ctx.shadowBlur=12;polygon(selected.points,'rgba(255,129,72,.12)','#f4773f',3);ctx.restore();}
    // Dimension anchors explain the scale without competing with object labels.
    ctx.font='600 12px system-ui,sans-serif';ctx.fillStyle='#32483f';ctx.textAlign='center';
    if(state.layers?.dimensions?.visible!==false)for(const [text,v] of [[`${state.shopW} ft`,[state.shopW/2,-4,0]],[`${state.shopD} ft`,[state.shopW+4,state.shopD/2,0]]]){
      const p=screen(v);ctx.fillText(text,p.x,p.y);
    }
    ctx.textAlign='left';
    return{hits,scale,origin:{x:ox,y:oy}};
  }
  return{render,geometry,project,contains};
});
