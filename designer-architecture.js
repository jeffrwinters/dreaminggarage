/* Shared architectural meshes. Feet, Z up; boxes use center positions. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./designer-model.js'));
  else root.GarageArchitecture=factory(root.GarageModel);
})(typeof globalThis==='object'?globalThis:this,function(Model){
  'use strict';
  const WALLS=['north','east','south','west'];
  function build(input,options={}){
    const doc=Model.normalize(input),s=doc.state,W=s.shopW,D=s.shopD,H=s.wallHeight;
    const finish=options.wallFinish||'steel',framing=options.framing||'timber';
    if(!['steel','timber','drywall'].includes(finish)||!['timber','steel'].includes(framing))throw new Error('Choose a supported wall finish and framing material.');
    const meshes=[],lights=[],shellVisible=s.layers?.shell?.visible!==false;
    const roofVisible=options.roofVisible!==false,doorsOpen=options.doorsOpen!==false;
    const pitch=s.roofPitch/12,single=s.roofType==='single',peak=H+W*pitch/(single?1:2);
    const roofZ=x=>single?H+(W-x)*pitch:H+Math.max(0,Math.min(x,W-x))*pitch;
    const innerWallColor=finish==='timber'?'#a68057':finish==='drywall'?'#dedbd3':s.colors.wall;
    const innerWallMaterial=finish==='timber'?'timber':finish==='drywall'?'plaster':'wall',frameColor=framing==='steel'?'#58636b':'#a37445';
    const lengths={north:W,south:W,east:D,west:D};
    const point=(wall,u,out,z)=>wall==='north'?[u,-out||0,z]:wall==='south'?[u,D+out,z]:wall==='west'?[-out||0,u,z]:[W+out,u,z];
    const box=(id,kind,material,position,size,color)=>meshes.push({id,kind,material,color,type:'box',position,size});
    const polygon=(id,kind,material,points,color)=>meshes.push({id,kind,material,color,type:'polygon',points});
    let beamCount=0;
    function beam(id,a,b,width=.32,depth=.4,material=framing,color=frameColor){
      if(beamCount>=200||Math.hypot(...a.map((v,i)=>v-b[i]))<.001)return;
      meshes.push({id,kind:'framing',material,color,type:'beam',a,b,width,depth});beamCount++;
    }
    function wallBox(id,kind,material,wall,u,z,width,height,thickness,color,out=0){
      if(width<=.00001||height<=.00001)return;
      box(id,kind,material,point(wall,u,out,z),wall==='north'||wall==='south'?[width,thickness,height]:[thickness,width,height],color);
    }
    const openings=doc.items.map((o,index)=>({o,index})).filter(({o})=>(o.t==='door'||o.t==='window')&&Model.isVisible(doc,o));
    const wallOpenings=wall=>openings.filter(({o})=>o.wall===wall);
    box('shell-slab','slab','concrete',[W/2,D/2,-.25],[W,D,.5],'#b9bfba');

    if(shellVisible){
      for(const wall of WALLS){
        const len=lengths[wall],holes=wallOpenings(wall).map(({o})=>({left:o.offset,right:o.offset+o.openingWidth,bottom:o.sill,top:o.sill+o.openingHeight}));
        const cuts=[...new Set([0,len,...holes.flatMap(h=>[h.left,h.right])])].filter(v=>v>=0&&v<=len).sort((a,b)=>a-b);
        const cells=[],last=new Map();
        function solid(a,b,lo,hi){
          const split=s.wainscotHeight;
          if(lo<split&&hi>split){solid(a,b,lo,split);solid(a,b,split,hi);return;}
          if(hi-lo<.00001)return;
          const key=`${lo}/${hi}`;const previous=last.get(key);
          if(previous&&Math.abs(previous.b-a)<.00001)previous.b=b;
          else{const cell={a,b,lo,hi};cells.push(cell);last.set(key,cell);}
        }
        for(let i=1;i<cuts.length;i++){
          const a=cuts[i-1],b=cuts[i],mid=(a+b)/2;
          const occupied=holes.filter(h=>h.left<mid&&h.right>mid).map(h=>[h.bottom,h.top]).sort((a,b)=>a[0]-b[0]);
          let lower=0;
          for(const [bottom,top] of occupied){if(bottom>lower)solid(a,b,lower,Math.min(bottom,H));lower=Math.max(lower,top);}
          if(lower<H)solid(a,b,lower,H);
        }
        cells.forEach((cell,i)=>{
          // Exterior steel and the interior lining share the exact opening
          // cell boundaries, but have independent materials and colors.
          wallBox(`shell-${wall}-cell-${i}`,'wall','wall',wall,(cell.a+cell.b)/2,(cell.lo+cell.hi)/2,cell.b-cell.a,cell.hi-cell.lo,.1,cell.hi<=s.wainscotHeight?s.colors.wainscot:s.colors.wall);
          wallBox(`interior-${wall}-cell-${i}`,'wall',innerWallMaterial,wall,(cell.a+cell.b)/2,(cell.lo+cell.hi)/2,cell.b-cell.a,cell.hi-cell.lo,.04,innerWallColor,-.15);
        });
        if(wall==='north'||wall==='south'){
          const points=single?[point(wall,0,0,H),point(wall,W,0,H),point(wall,0,0,peak)]:[point(wall,0,0,H),point(wall,W,0,H),point(wall,W/2,0,peak)];
          polygon(`shell-${wall}-gable`,'wall','wall',points,s.colors.wall);
          const innerPoints=single?[point(wall,0,-.15,H),point(wall,W,-.15,H),point(wall,0,-.15,peak)]:[point(wall,0,-.15,H),point(wall,W,-.15,H),point(wall,W/2,-.15,peak)];
          polygon(`interior-${wall}-gable`,'wall',innerWallMaterial,innerPoints,innerWallColor);
        }else if(single&&wall==='west'){
          wallBox('shell-west-upper','wall','wall',wall,D/2,(H+peak)/2,D,peak-H,.1,s.colors.wall);
          wallBox('interior-west-upper','wall',innerWallMaterial,wall,D/2,(H+peak)/2,D,peak-H,.04,innerWallColor,-.15);
        }
      }
      if(roofVisible){
        const e=.7;
        if(single)polygon('shell-roof-single','roof','roof',[[-e,-e,roofZ(-e)+.15],[W+e,-e,roofZ(W+e)+.15],[W+e,D+e,roofZ(W+e)+.15],[-e,D+e,roofZ(-e)+.15]],s.colors.roof);
        else{
          polygon('shell-roof-west','roof','roof',[[-e,-e,H],[W/2,-e,peak+.15],[W/2,D+e,peak+.15],[-e,D+e,H]],s.colors.roof);
          polygon('shell-roof-east','roof','roof',[[W/2,-e,peak+.15],[W+e,-e,H],[W+e,D+e,H],[W/2,D+e,peak+.15]],s.colors.roof);
        }
      }
      // Presentation framing has a fixed complexity budget even on large shells.
      const count=Math.max(3,Math.min(10,Math.ceil(D/12)+1));
      const postClear=(wall,u)=>!wallOpenings(wall).some(({o})=>u>o.offset-.25&&u<o.offset+o.openingWidth+.25);
      for(let i=0;i<count;i++){
        const y=D*i/(count-1),id=`frame-truss-${i}`;
        if(single){
          beam(`${id}-rafter`,[0,y,peak-.25],[W,y,H-.25],.38,.65);
          beam(`${id}-tie`,[0,y,H-.55],[W,y,H-.55],.3,.45);
          for(let j=1;j<=4;j++){
            const x=W*j/5;beam(`${id}-web-${j}`,[x-W/10,y,H-.55],[x,y,roofZ(x)-.25],.25,.32);
          }
        }else{
          beam(`${id}-left`,[0,y,H-.15],[W/2,y,peak-.2],.4,.65);
          beam(`${id}-right`,[W/2,y,peak-.2],[W,y,H-.15],.4,.65);
          beam(`${id}-tie`,[0,y,H-.35],[W,y,H-.35],.35,.55);
          beam(`${id}-king`,[W/2,y,H-.35],[W/2,y,peak-.2],.3,.4);
          for(let j=0;j<4;j++){
            const a=W*j/4,b=W*(j+1)/4,topX=j<2?b:a;
            beam(`${id}-web-${j}`,[j<2?a:b,y,H-.35],[topX,y,roofZ(topX)-.3],.25,.35);
          }
        }
        if(postClear('west',y))beam(`${id}-west-post`,[0,y,0],[0,y,single?peak:H],.5,.5);
        if(postClear('east',y))beam(`${id}-east-post`,[W,y,0],[W,y,H],.5,.5);
      }
      // Roof purlins and wall girts make the exposed construction read at eye level.
      for(let i=0;i<=8;i++){const x=W*i/8;beam(`frame-purlin-${i}`,[x,0,roofZ(x)-.12],[x,D,roofZ(x)-.12],.22,.3);}
      for(const wall of ['east','west'])for(let i=1;i<=Math.min(4,Math.floor(H/3));i++){
        const z=H*i/(Math.min(4,Math.floor(H/3))+1);
        const wallHoles=wallOpenings(wall).filter(({o})=>z>=o.sill&&z<=o.sill+o.openingHeight).map(({o})=>[o.offset,o.offset+o.openingWidth]).sort((a,b)=>a[0]-b[0]);
        let u=0,j=0;for(const [a,b]of wallHoles){if(a>u)beam(`frame-${wall}-girt-${i}-${j++}`,point(wall,u,-.17,z),point(wall,a,-.17,z),.16,.2);u=Math.max(u,b);}
        if(u<D)beam(`frame-${wall}-girt-${i}-${j}`,point(wall,u,-.17,z),point(wall,D,-.17,z),.16,.2);
      }
      for(const wall of ['north','south'])for(const u of [0,W])beam(`frame-${wall}-corner-${u}`,point(wall,u,-.12,0),point(wall,u,-.12,single?roofZ(u):H),.45,.45);
    }

    for(const {o,index}of openings){
      const wall=o.wall,id=`opening-${index}`,w=o.openingWidth,h=o.openingHeight,z=o.sill,u=o.offset;
      wallBox(`${id}-jamb-left`,'opening-frame','trim',wall,u-.1,z+h/2,.2,h+.2,.4,s.colors.trim,.015);
      wallBox(`${id}-jamb-right`,'opening-frame','trim',wall,u+w+.1,z+h/2,.2,h+.2,.4,s.colors.trim,.015);
      wallBox(`${id}-header`,'opening-frame','trim',wall,u+w/2,z+h+.1,w+.4,.2,.4,s.colors.trim,.015);
      if(o.t==='window'){
        wallBox(`${id}-sill`,'opening-frame','trim',wall,u+w/2,z-.1,w+.4,.2,.4,s.colors.trim,.015);
        wallBox(`${id}-glass`,'window','glass',wall,u+w/2,z+h/2,w,h,.035,o.color);
        wallBox(`${id}-mullion-v`,'window-frame','trim',wall,u+w/2,z+h/2,.07,h,.12,s.colors.trim);
        wallBox(`${id}-mullion-h`,'window-frame','trim',wall,u+w/2,z+h/2,w,.07,.12,s.colors.trim);
      }else{
        const trackZ=Math.min(H-.3,h+.35);
        if(doorsOpen){
          const p=point(wall,u+w/2,-h/2,trackZ-.22);
          box(`${id}-door`,'overhead-door','door',p,wall==='north'||wall==='south'?[w,h,.18]:[h,w,.18],o.color);
          for(let j=1;j<Math.ceil(h/2);j++){
            const seam=point(wall,u+w/2,-j*2,trackZ-.32);
            box(`${id}-panel-seam-${j}`,'door-detail','steel',seam,wall==='north'||wall==='south'?[w,.035,.025]:[.035,w,.025],'#7d898c');
          }
        }else{
          wallBox(`${id}-door`,'overhead-door','door',wall,u+w/2,h/2,w,h,.18,o.color);
          for(let j=1;j<Math.ceil(h/2);j++)wallBox(`${id}-panel-seam-${j}`,'door-detail','steel',wall,u+w/2,j*2,w,.035,.035,'#8c9698',.11);
          if(h>=7)for(let j=0;j<Math.max(1,Math.floor(w/3));j++)wallBox(`${id}-door-glass-${j}`,'door-window','glass',wall,u+.7+j*3,h*.7,Math.min(1.8,w-.7),.75,.04,'#819aa3',.12);
        }
        for(const [side,offset]of [['left',u+.1],['right',u+w-.1]]){
          box(`${id}-track-${side}-vertical`,'door-track','steel',point(wall,offset,-.35,h/2),wall==='north'||wall==='south'?[.09,.12,h]:[.12,.09,h],'#818b8f');
          const a=point(wall,offset,-.35,trackZ),b=point(wall,offset,-(h+.7),trackZ);
          meshes.push({id:`${id}-track-${side}-horizontal`,kind:'door-track',material:'steel',color:'#818b8f',type:'beam',a,b,width:.09,depth:.12});
          const suspension=point(wall,offset,-(h+.4),trackZ);
          if(H>trackZ+.1)meshes.push({id:`${id}-track-${side}-hanger`,kind:'door-track',material:'steel',color:'#818b8f',type:'beam',a:suspension,b:[suspension[0],suspension[1],H],width:.065,depth:.065});
        }
      }
    }

    if(shellVisible){
      const lightState=s.lighting||{interior:true,exterior:true};
      const nx=Math.min(5,Math.max(1,Math.round(W/20))),ny=Math.min(6,Math.max(2,Math.round(D/18)));
      for(let x=0;x<nx;x++)for(let y=0;y<ny;y++){
        const px=W*(x+.5)/nx,py=D*(y+.5)/ny,pz=H-.65,id=`fixture-interior-${x}-${y}`;
        box(`${id}-body`,'fixture','steel',[px,py,pz+.08],[2.2,.7,.18],'#49545b');
        box(`${id}-diffuser`,'fixture',lightState.interior?'emissive':'glass',[px,py,pz-.03],[2,.55,.035],lightState.interior?'#ffe1b5':'#b6bdc0');
        if(lightState.interior)lights.push({id,kind:'interior',position:[px,py,pz-.12],target:[px,py,0],color:'#ffdfb2',intensity:150});
      }
      for(const [wall,u]of [['north',W*.25],['north',W*.75],['east',D*.3],['east',D*.7]]){
        const id=`fixture-exterior-${wall}-${u}`,p=point(wall,u,.4,H-.8);
        wallBox(`${id}-body`,'fixture','steel',wall,u,H-.75,.7,.4,.65,s.colors.trim,.25);
        wallBox(`${id}-lens`,'fixture',lightState.exterior?'emissive':'glass',wall,u,H-.95,.55,.1,.5,lightState.exterior?'#ffe5c6':'#86949c',.4);
        if(lightState.exterior)lights.push({id,kind:'exterior',position:p,target:point(wall,u,8,0),color:'#ffe1ba',intensity:100});
      }
    }
    return{meshes,lights};
  }
  return{build};
});
