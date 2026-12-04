/* Dependency-free axonometric scene. The renderer never mutates the design. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./designer-model.js'));
  else root.GarageScene=factory(root.GarageModel);
})(typeof globalThis!=='undefined'?globalThis:this,function(Model){
  'use strict';
  const palette={wall:'#d2d0c5',roof:'#596773',trim:'#263746',wainscot:'#354b52'};
  const names={desk:'Desk',chair:'Chair',table:'Table',car:'Car',truck:'Truck',motorcycle:'Motorcycle',sxs:'Side by side',wakeboat:'Wake boat',bassboat:'Bass boat',lift:'Vehicle lift',bench:'Workbench',toolbox:'Toolbox',tablesaw:'Table saw',bandsaw:'Band saw',door:'Overhead door',window:'Window',office:'Office',bath:'Bathroom',sim:'Golf simulator',bar:'Bar',couch:'Couch',sign:'Sign',tree:'Tree',bush:'Bush',bed:'Flower bed',firepit:'Fire pit',grill:'Grill',driveway:'Driveway',parking:'Parking pad',patio:'Patio',custom:'Custom object'};
  const heights={desk:2.7,chair:3.3,table:2.7,car:4.5,truck:6,motorcycle:3.5,sxs:6,wakeboat:6,bassboat:4,lift:10,bench:3,toolbox:4,tablesaw:3,bandsaw:6,office:8,bath:8,sim:9,bar:3.5,couch:3,sign:5,tree:14,bush:4,bed:.5,firepit:1.5,grill:4,driveway:.04,parking:.04,patio:.12,custom:4};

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
    const exterior=mode==='exterior',frame=mode==='frame',walk=mode==='walk';
    const shellVisible=state.layers?.shell?.visible!==false;
    const lighting={time:'day',interior:true,exterior:true,landscape:true,...state.lighting};
    const dark=lighting.time!=='day';
    const faces=[],lines=[],objects=[],lights=[];
    const face=(points,color,kind='body',stroke,surface,layer=0)=>{
      const result={points,color,kind,stroke,surface,layer};faces.push(result);return result;
    };
    const line=(points,color,width=1,surface,layer=0)=>lines.push({points,color,width,surface,layer});
    const addLight=light=>{if(lights.length<64)lights.push(light);};
    function luminous(points,kind,category,radius=12){
      const active=dark&&lighting[category];
      const f=face(points,active?'#ffe4ad':'#c5c9c1',kind,'#485957');f.emissive=!!active;
      if(active)addLight({position:[0,1,2].map(axis=>points.reduce((sum,p)=>sum+p[axis],0)/points.length),color:'#ffdca0',radius,kind:category==='landscape'?'landscape':category});
      return f;
    }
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
      const full=exterior||walk||!near;
      const h0=full?heightsAt[0]:cutHeight,h1=full?heightsAt[1]:cutHeight;
      const wallColor=shade(colors.wall,wall==='east'||wall==='west'?-12:0);
      if(!frame&&(near||!exterior)){
        face([transform(0,0),transform(len,0),transform(len,h1),transform(0,h0)],wallColor,'wall',colors.trim,wall,0);
        const wc=Math.min(state.wainscotHeight||0,h0,h1);
        if(wc>0)face([transform(0,0,.015),transform(len,0,.015),transform(len,wc,.015),transform(0,wc,.015)],colors.wainscot,'wainscot',undefined,wall,1);
        // Vertical panel seams are drawn on the visible exterior surface.
        if((near||walk)&&full)for(let u=2;u<len;u+=Math.max(2,len/70)){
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
    if(exterior||walk){
      const e=.75;
      if(state.roofType==='single'){
        face([[-e,-e,top(-e)+.14],[W+e,-e,top(W+e)+.14],[W+e,D+e,top(W+e)+.14],[-e,D+e,top(-e)+.14]],colors.roof,'roof',colors.trim);
      }else{
        face([[-e,-e,H],[W/2,-e,peak+.1],[W/2,D+e,peak+.1],[-e,D+e,H]],shade(colors.roof,12),'roof',colors.trim);
        face([[W/2,-e,peak+.1],[W+e,-e,H],[W+e,D+e,H],[W/2,D+e,peak+.1]],colors.roof,'roof',colors.trim);
      }
      // Bounded standing-seam cues follow the slope; no texture downloads.
      for(let y=0;y<=D;y+=Math.max(3,D/60)){
        const ps=state.roofType==='single'?[[0,y,top(0)+.17],[W,y,top(W)+.17]]:[[0,y,H+.04],[W/2,y,peak+.17],[W,y,H+.04]];
        line(ps,'rgba(30,46,51,.19)',.6);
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

    // Porches are independent attached outdoor spaces, with explicit corner
    // joins so a wraparound can be opened up without replacing either side.
    const porches=state.porches||{};
    function porchHeights(p){const inner=H-(p.drop||0);return{inner,outer:inner-p.depth*(p.pitch||1.5)/12};}
    for(const wall of ['north','east','south','west']){
      const porch=porches[wall];if(!porch?.enabled)continue;
      const len=wallLengths[wall],a=porch.inset||0,b=len-a,dep=porch.depth;
      const {inner,outer}=porchHeights(porch),p=(u,v,z)=>wallPoint(wall,u,v,z,state);
      face([p(a,0,.12),p(b,0,.12),p(b,dep,.12),p(a,dep,.12)],'#b8a58a','porch-deck','#8c826f');
      if(exterior||walk)face([p(a,0,inner),p(b,0,inner),p(b,dep,outer),p(a,dep,outer)],colors.roof,'porch-roof',colors.trim);
      const n=Math.max(1,Math.ceil((b-a)/10));
      for(let i=0;i<=n;i++){
        const u=a+(b-a)*i/n,point=p(u,dep,0);
        box(point[0]-.2,point[1]-.2,.4,.4,outer,colors.trim,'porch-post');
      }
      if(porch.railing){
        const p0=p(a,dep,.25),p1=p(b,dep,.25);
        box(Math.min(p0[0],p1[0])-.08,Math.min(p0[1],p1[1])-.08,Math.max(.16,Math.abs(p1[0]-p0[0])),Math.max(.16,Math.abs(p1[1]-p0[1])),.2,colors.trim,'porch-railing',3);
        const pickets=Math.min(80,Math.ceil((b-a)/1.5));
        for(let i=1;i<pickets;i++){
          const q=p(a+(b-a)*i/pickets,dep,.2);
          box(q[0]-.06,q[1]-.06,.12,.12,2.8,colors.trim,'porch-railing',.2);
        }
      }
      for(let v=1;v<dep;v+=1.5)line([p(a,v,.13),p(b,v,.13)],'rgba(81,69,52,.20)',.6);
    }
    const corners={ne:['north','east',W,0,1,-1],nw:['north','west',0,0,-1,-1],se:['south','east',W,D,1,1],sw:['south','west',0,D,-1,1]};
    for(const [corner,[horizontal,vertical,cx,cy,sx,sy]] of Object.entries(corners)){
      const a=porches[horizontal],b=porches[vertical];
      if(!a?.enabled||!b?.enabled||(a.inset||0)!==0||(b.inset||0)!==0||state.porchCorners?.[corner]===false)continue;
      const ah=porchHeights(a),bh=porchHeights(b);
      const points=[[cx,cy,.12],[cx+sx*b.depth,cy,.12],[cx+sx*b.depth,cy+sy*a.depth,.12],[cx,cy+sy*a.depth,.12]];
      face(points,'#b8a58a','porch-corner-deck','#8c826f').corner=corner;
      if(exterior||walk){
        const zs=[Math.min(ah.inner,bh.inner),bh.outer,Math.min(ah.outer,bh.outer),ah.outer];
        face(points.map((p,i)=>[p[0],p[1],zs[i]]),colors.roof,'porch-corner-roof',colors.trim).corner=corner;
        // A joined roof uses the lower inner eave. Close the triangular step
        // along the higher porch so permitted independent drops cannot leave
        // an open gap between that porch and the connected corner surface.
        for(const [eave,edge] of [[ah,points[3]],[bh,points[1]]]){
          if(eave.inner<=zs[0]+1e-9)continue;
          face([[cx,cy,zs[0]],[cx,cy,eave.inner],[edge[0],edge[1],eave.outer]],colors.trim,'porch-corner-transition',colors.roof).corner=corner;
        }
      }
      const outer=points[2];box(outer[0]-.2,outer[1]-.2,.4,.4,Math.min(ah.outer,bh.outer),colors.trim,'porch-post');
      if(a.railing||b.railing)for(const [start,end] of [[points[1],points[2]],[points[2],points[3]]]){
        const before=faces.length;
        box(Math.min(start[0],end[0])-.08,Math.min(start[1],end[1])-.08,Math.max(.16,Math.abs(end[0]-start[0])),Math.max(.16,Math.abs(end[1]-start[1])),.2,colors.trim,'porch-railing',3);
        const n=Math.ceil(Math.hypot(end[0]-start[0],end[1]-start[1])/1.5);
        for(let i=1;i<n;i++){
          const px=start[0]+(end[0]-start[0])*i/n,py=start[1]+(end[1]-start[1])*i/n;
          box(px-.06,py-.06,.12,.12,2.8,colors.trim,'porch-railing',.2);
        }
        for(let i=before;i<faces.length;i++)faces[i].corner=corner;
      }
    }

    if(!exterior){
      const nx=Math.min(3,Math.max(1,Math.ceil(W/22))),ny=Math.min(4,Math.max(1,Math.ceil(D/24)));
      for(let i=0;i<nx;i++)for(let j=0;j<ny;j++){
        const x=W*(i+.5)/nx,y=D*(j+.5)/ny;
        luminous([[x-1,y-.3,H-.4],[x+1,y-.3,H-.4],[x+1,y+.3,H-.4],[x-1,y+.3,H-.4]],'interior-fixture','interior',22);
      }
    }
    for(const wall of ['north','east','south','west']){
      if(exterior&&!visibleWall(wall,view))continue;
      const len=wallLengths[wall],p=(u,z)=>wallPoint(wall,u,.12,z,state);
      const fixtureHeight=Math.min(8,H-1);
      const f=luminous([p(len/2-.45,fixtureHeight),p(len/2+.45,fixtureHeight),p(len/2+.45,fixtureHeight+.6),p(len/2-.45,fixtureHeight+.6)],'exterior-fixture','exterior',16);
      f.surface=wall;f.layer=8;
    }
    if(!walk)for(const [x,y] of [[-3,-3],[W+3,-3],[-3,D+3],[W+3,D+3]]){
      if(dark&&lighting.landscape)luminous([[x-.2,y,.3],[x+.2,y,.3],[x+.2,y,.7],[x-.2,y,.7]],'landscape-fixture','landscape',12);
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
        const outward=walk?-.04:visibleWall(wall,view)?.04:-.04;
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
      if(walk&&!centerInside)return;
      const faceStart=faces.length,lineStart=lines.length,x=o.x,y=o.y,w=o.w,d=o.h,z=heights[o.t]||4,col=o.color||'#82a4ad';
      let points;
      if(['car','truck','sxs'].includes(o.t)){
        const vertical=d>=w;
        const q=(u,v,h)=>vertical?[x+u*w,y+v*d,h]:[x+v*w,y+u*d,h];
        const localBox=(u,v,uw,vd,height,color,kind,base=0)=>{
          const a=q(u,v,0),b=q(u+uw,v+vd,0);
          return box(a[0],a[1],b[0]-a[0],b[1]-a[1],height,color,kind,base);
        };
        const belt=Math.min(z*.57,3),cabinEnd=o.t==='truck'?.54:.7;
        localBox(.02,.02,.96,.96,belt,col,'vehicle-body',.4);
        // A sloped cabin profile makes roof, windshield and side glazing read
        // as an automobile rather than a stack of rectangular furniture.
        const cabin=[q(.17,.27,belt),q(.83,.27,belt),q(.81,.36,z),q(.19,.36,z)];
        face(cabin,'#466471','vehicle-window');
        face([q(.19,.36,z),q(.81,.36,z),q(.81,cabinEnd-.08,z),q(.19,cabinEnd-.08,z)],shade(col,15),'vehicle-roof');
        face([q(.19,cabinEnd-.08,z),q(.81,cabinEnd-.08,z),q(.83,cabinEnd,belt),q(.17,cabinEnd,belt)],'#476675','vehicle-window');
        for(const u of [.17,.83]){
          face([q(u,.29,belt+.1),q(u,.37,z-.12),q(u,cabinEnd-.09,z-.12),q(u,cabinEnd-.015,belt+.1)],'#5c7c89','vehicle-window');
          line([q(u,.48,belt+.15),q(u,.48,z-.15)],colors.trim,.8);
        }
        face([q(.22,.012,1),q(.78,.012,1),q(.78,.012,belt-.2),q(.22,.012,belt-.2)],'#26363d','vehicle-grille');
        for(const u of [.08,.73]){
          const f=face([q(u,.009,belt-.65),q(u+.19,.009,belt-.65),q(u+.19,.009,belt-.15),q(u,.009,belt-.15)],'#f2e8ca','vehicle-headlight');
          f.emissive=!!(dark&&lighting.exterior);
        }
        const length=vertical?d:w,across=vertical?w:d,rr=Math.min(1.1,length*.065,across*.16);
        for(const u of [-.025,1.025])for(const v of [.22,.77]){
          const tire=[];for(let k=0;k<10;k++){const angle=k*Math.PI/5;tire.push(q(u,v+Math.cos(angle)*rr/length,rr+Math.sin(angle)*rr));}
          face(tire,'#202c32','vehicle-wheel','#111b20');
          const hub=[];for(let k=0;k<8;k++){const angle=k*Math.PI/4;hub.push(q(u,v+Math.cos(angle)*rr*.45/length,rr+Math.sin(angle)*rr*.45));}
          face(hub,'#9eaeb1','vehicle-hub');
        }
        if(o.t==='truck'){
          localBox(.14,.6,.72,.34,.18,'#34494f','truck-bed',belt+.02);
          localBox(.03,.59,.1,.39,.45,col,'truck-bed',belt);
          localBox(.87,.59,.1,.39,.45,col,'truck-bed',belt);
        }
        points=[[x,y,z],[x+w,y,z],[x+w,y+d,z],[x,y+d,z]];
      }else if(['wakeboat','bassboat'].includes(o.t)){
        const hull=d>=w?[[x+w/2,y,z],[x+w,y+d*.28,z],[x+w*.85,y+d,z],[x+w*.15,y+d,z],[x,y+d*.28,z]]:
          [[x+w,y+d/2,z],[x+w*.72,y+d,z],[x,y+d*.85,z],[x,y+d*.15,z],[x+w*.72,y,z]];
        const keel=hull.map(p=>[x+w/2+(p[0]-x-w/2)*.72,y+d/2+(p[1]-y-d/2)*.85,Math.max(.2,p[2]-3)]);
        for(let i=0;i<hull.length;i++)face([hull[i],hull[(i+1)%hull.length],keel[(i+1)%hull.length],keel[i]],shade(col,i%2?-14:-26),'boat-hull');
        face(hull,'#ece8d9','boat-deck',col);
        const vertical=d>=w,q=(u,v,h)=>vertical?[x+u*w,y+v*d,h]:[x+v*w,y+u*d,h];
        const cockpit=[q(.23,.38,z+.025),q(.77,.38,z+.025),q(.77,.83,z+.025),q(.23,.83,z+.025)];
        face(cockpit,'#47626a','boat-cockpit');
        for(const v of [.47,.7])for(const u of [.25,.59]){
          const p=q(u,v,0),p2=q(u+.16,v+.1,0);
          box(p[0],p[1],p2[0]-p[0],p2[1]-p[1],.5,'#e5dfcd','boat-seat',z+.06);
        }
        face([q(.2,.38,z+.05),q(.8,.38,z+.05),q(.72,.43,z+1.2),q(.28,.43,z+1.2)],'#8caeb8','boat-windshield');
        points=hull;
      }else if(o.t==='tree'||o.t==='bush'){
        box(x+w*.45,y+d*.45,w*.12,d*.12,z*.7,'#79563b');
        const r=Math.min(w,d)*.65,cx=x+w/2,cy=y+d/2;
        const crown=[[cx-r,cy,z*.65],[cx,cy-r,z*.8],[cx+r,cy,z*.65],[cx,cy+r,z*.8],[cx,cy,z*1.2]];
        for(let k=0;k<4;k++)face([crown[k],crown[(k+1)%4],crown[4]],shade(col||'#609b65',k%2?0:14),'foliage');
        points=crown.slice(0,4);
      }else if(o.t==='lift'){
        points=[[x,y,0],[x+w,y,0],[x+w,y+d,0],[x,y+d,0]];
        const post=Math.min(.8,w*.12,d*.12),yy=y+d*.43;
        box(x,yy,post,post,z,col,'lift-column');box(x+w-post,yy,post,post,z,col,'lift-column');
        for(const xx of [x,x+w-post]){
          box(xx-.15,yy-.15,post+.3,post+.3,.2,'#566169','lift-base');
          for(const dy of [-d*.13,d*.13]){
            const endX=xx===x?x+w*.42:x+w*.58;
            const arm=[[xx+post/2,yy+post/2,1.4],[endX,yy+dy,1.4],[endX,yy+dy+.25,1.4],[xx+post/2,yy+post/2+.25,1.4]];
            face(arm,'#798687','lift-arm','#34484f');
          }
        }
      }else if(o.t==='bench'||o.t==='tablesaw'||o.t==='bar'){
        const topH=o.t==='bar'?3.5:3;
        points=box(x,y,w,d,.3,o.t==='tablesaw'?'#aeb9b7':'#b6a17d',o.t==='bench'?'bench-top':'worktop',topH-.3);
        const leg=Math.min(.35,w*.12,d*.12);
        for(const xx of [x+.15,x+w-leg-.15])for(const yy of [y+.15,y+d-leg-.15])box(xx,yy,leg,leg,topH-.3,'#566c70','bench-leg');
        if(o.t==='tablesaw'){
          const blade=[];for(let i=0;i<12;i++){const a=i*Math.PI/6;blade.push([x+w/2,y+d/2+Math.cos(a)*Math.min(1,d*.2),topH+Math.sin(a)*.8]);}
          face(blade,'#d6dddd','saw-blade','#7d8a8c');
          box(x+w*.7,y+.1,.12,d-.2,.15,'#62797e','saw-fence',topH);
        }
      }else if(o.t==='toolbox'){
        points=box(x,y,w,d,z,col,'toolbox-body');
        for(let zz=.45;zz<z-.35;zz+=.6){
          face([[x+.15,y+d+.025,zz],[x+w-.15,y+d+.025,zz],[x+w-.15,y+d+.025,zz+.45],[x+.15,y+d+.025,zz+.45]],shade(col,-10),'toolbox-drawer','#614d45');
          line([[x+w*.35,y+d+.04,zz+.3],[x+w*.65,y+d+.04,zz+.3]],'#cdd4d1',1.5);
        }
      }else if(o.t==='couch'){
        points=box(x,y,w,d,1.2,col,'couch-base');
        box(x,y,w,d*.2,2.1,shade(col,-12),'couch-back',1.1);
        box(x,y,w*.12,d,1.2,shade(col,-7),'couch-arm',1.1);box(x+w*.88,y,w*.12,d,1.2,shade(col,-7),'couch-arm',1.1);
        const n=Math.max(2,Math.min(4,Math.round(w/3)));
        for(let i=0;i<n;i++)box(x+w*.14+i*w*.72/n,y+d*.25,w*.72/n-.08,d*.67,.45,shade(col,9),'couch-cushion',1.2);
      }else{
        points=box(x,y,w,d,z,col);
        if(o.t==='bench'||o.t==='tablesaw'||o.t==='bar')box(x-.1,y-.1,w+.2,d+.2,.3,'#b4a17e','object',z);
        if(o.t==='couch')box(x,y,w,d*.22,1.3,shade(col,-12),'object',z);
        if(o.t==='toolbox')for(let zz=.8;zz<z;zz+=.7)line([[x+.25,y+d+.02,zz],[x+w-.25,y+d+.02,zz]],'#d0d7d4',1);
        if(o.t==='firepit'){
          const fire=face([[x+w*.2,y+d*.2,z+.1],[x+w*.8,y+d*.2,z+.1],[x+w*.8,y+d*.8,z+.1],[x+w*.2,y+d*.8,z+.1]],'#ffb75c','fire');
          fire.emissive=!!(dark&&lighting.landscape);
          if(fire.emissive)addLight({position:[x+w/2,y+d/2,z+1],color:'#ffb35a',radius:14,kind:'fire'});
        }
        if(o.t==='sign'&&dark&&lighting[o.layer==='property'?'landscape':'interior']){
          const sign=face([[x+.2,y+d+.03,1],[x+w-.2,y+d+.03,1],[x+w-.2,y+d+.03,z-.3],[x+.2,y+d+.03,z-.3]],'#ffce8a','sign-glow');
          sign.emissive=true;addLight({position:[x+w/2,y+d/2,z/2],color:'#ffbf72',radius:10,kind:'sign'});
        }
      }
      if(dark&&lighting.landscape&&['tree','bush','bed'].includes(o.t)){
        luminous([[x+w*.4,y+d,.1],[x+w*.6,y+d,.1],[x+w*.6,y+d,.4],[x+w*.4,y+d,.4]],'landscape-fixture','landscape',10);
      }
      const hitHeight=(o.t==='tree'||o.t==='bush')?z*1.2:z;
      const pickPoints=[...points,[x,y,0],[x+w,y,0],[x+w,y+d,0],[x,y+d,0],
        [x,y,hitHeight],[x+w,y,hitHeight],[x+w,y+d,hitHeight],[x,y+d,hitHeight]];
      objects.push({index,points,pickPoints,...(o.t==='lift'?{hitParts:faces.slice(faceStart).map(f=>f.points)}:{}),label:o.name||o.text||names[o.t]||o.t});
      if(o.floor==='upper'){const elevation=Model.itemElevation(doc,o),shift=p=>[p[0],p[1],p[2]+elevation];for(let i=faceStart;i<faces.length;i++)faces[i].points=faces[i].points.map(shift);for(let i=lineStart;i<lines.length;i++)lines[i].points=lines[i].points.map(shift);const hit=objects[objects.length-1];hit.points=hit.points.map(shift);hit.pickPoints=hit.pickPoints.map(shift);}
    });
    if(dark){
      const ambient=lighting.time==='dusk'?.64:.31;
      function illuminate(hex,points,emissive){
        if(emissive||!/^#[0-9a-f]{6}$/i.test(hex||''))return hex;
        const center=[0,1,2].map(axis=>points.reduce((sum,p)=>sum+p[axis],0)/points.length);
        let strength=0;
        for(const light of lights){
          const distance=Math.hypot(...center.map((v,i)=>v-light.position[i]));
          strength=Math.max(strength,Math.max(0,1-distance/light.radius)*.5);
        }
        const n=parseInt(hex.slice(1),16),factor=Math.min(.95,ambient+strength);
        return '#'+[n>>16&255,n>>8&255,n&255].map((v,i)=>Math.min(255,Math.round(v*factor+[4,9,18][i])).toString(16).padStart(2,'0')).join('');
      }
      for(const f of faces){f.color=illuminate(f.color,f.points,f.emissive);if(f.stroke)f.stroke=illuminate(f.stroke,f.points,false);}
      for(const l of lines)l.color=illuminate(l.color,l.points,false);
    }
    const loft=Model.loftLayout(doc);
    if(loft&&state.layers?.rooms?.visible!==false){const l=loft,E=l.elevation,col='#a28b66';box(l.x,l.y,l.w,l.d,.45,col,'loft-deck',E-.45);for(const p of l.posts)box(p[0]-.2,p[1]-.2,.4,.4,E-.45,col,'loft-post');const a=l.stairs,step=a.d/a.steps,rise=E/a.steps;for(let i=0;i<a.steps;i++)box(a.x,a.y+i*step,a.w,step,.12,col,'loft-stair',(i+1)*rise-.12);if(l.room==='office'){box(l.x,l.y+l.d-.15,l.w,.15,l.roomHeight,'#c7c2b4','loft-wall',E);box(l.x,l.y,.15,l.d,l.roomHeight,'#c7c2b4','loft-wall',E);box(l.x+l.w-.15,l.y,.15,l.d,l.roomHeight,'#c7c2b4','loft-wall',E);face([[l.x,l.y-.03,E+.4],[l.x+l.w,l.y-.03,E+.4],[l.x+l.w,l.y-.03,E+l.roomHeight],[l.x,l.y-.03,E+l.roomHeight]],'#809ba3','loft-glazing');box(l.x,l.y-.07,l.w,.1,.15,'#344650','loft-trim',E+l.roomHeight);}else{for(const y of [l.y,l.y+l.d])box(l.x,y,l.w,.12,.12,'#40555d','loft-rail',E+3.4);}}
    return{faces,lines,objects,lights,roofPeak:peak};
  }

  function render(ctx,canvas,doc,view={}){
    const width=canvas.width,height=canvas.height,state=doc.state;
    const scene=geometry(doc,view),environment=state.environment||'meadow';
    const environments={meadow:{sky:'#e7eee8',ground:'#92a38b',grid:'#7f9478'},desert:{sky:'#f4eee3',ground:'#c9b391',grid:'#b7a17f'},studio:{sky:'#e7edf0',ground:'#b7c4c7',grid:'#9fb0b6'}};
    const time=state.lighting?.time||'day';
    const env=time==='night'?{sky:'#101e33',ground:'#344b46',grid:'#53675d'}:time==='dusk'?{sky:'#8d8191',ground:'#677c68',grid:'#81917c'}:environments[environment]||environments.meadow;
    const gradient=ctx.createLinearGradient(0,0,0,height);
    gradient.addColorStop(0,env.sky);gradient.addColorStop(1,env.ground);
    ctx.fillStyle=gradient;ctx.fillRect(0,0,width,height);
    const all=scene.faces.flatMap(f=>f.points).concat(scene.lines.flatMap(l=>l.points));
    const p=all.map(v=>project(...v,view));
    let minX=Infinity,maxX=-Infinity,minY=Infinity,maxY=-Infinity;
    for(const v of p){minX=Math.min(minX,v.x);maxX=Math.max(maxX,v.x);minY=Math.min(minY,v.y);maxY=Math.max(maxY,v.y);}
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
        if(f.emissive){ctx.save();ctx.shadowColor='#ffc877';ctx.shadowBlur=15;}
        polygon(f.points.map(screen),f.color,f.stroke||'rgba(32,53,55,.20)',f.kind==='roof'?1.5:.65);
        if(f.emissive)ctx.restore();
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
    const hits=scene.objects.slice().sort((a,b)=>depth(a.points)-depth(b.points)).map(o=>({index:o.index,points:hull((o.pickPoints||o.points).map(screen)),...(o.hitParts?{regions:o.hitParts.map(part=>part.map(screen))}:{})}));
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
