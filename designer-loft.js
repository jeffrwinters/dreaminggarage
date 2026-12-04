/* Upper-floor architecture and furnishings share the validated saved layout. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./designer-model.js'),require('./designer-furnishings.js'));
  else root.GarageLoft=factory(root.GarageModel,root.GarageFurnishings);
})(typeof globalThis==='object'?globalThis:this,function(Model,Furnishings){
  'use strict';
  function build(doc){
    const meshes=[],lights=[],assetItems=[];
    if(!doc.state.loft?.enabled||doc.state.layers?.rooms?.visible===false)return{meshes,lights,assetItems};
    if(typeof Model.loftLayout!=='function')throw new Error('Loft layout is unavailable.');
    const layout=Model.loftLayout(doc);if(!layout)return{meshes,lights,assetItems};
    const {x,y,w,d,elevation:E,roomHeight:RH,room,railing,stairs}=layout;
    const steel=doc.state.presentation?.framing==='steel',frame=steel?'steel':'timber',frameColor=steel?'#55636b':'#a67a49';
    let serial=0;
    const box=(id,kind,material,position,size,color)=>meshes.push({id,kind,material,type:'box',position,size,color});
    const beam=(id,kind,a,b,width=.13,depth=width,material='steel',color='#45545e')=>meshes.push({id,kind,material,color,type:'beam',a,b,width,depth});
    box('loft-floor','loft-floor','timber',[x+w/2,y+d/2,E-.225],[w,d,.45],'#ad956b');
    // Support geometry stays below the floor surface, never changing its elevation.
    const underside=E-.45;
    for(const [i,p]of layout.posts.entries())box(`loft-post-${i}`,'loft-support',frame,[p[0],p[1],(underside-.3)/2],[.4,.4,underside-.3],frameColor);
    for(const [name,a,b]of [
      ['front',[x,y,E-.65],[x+w,y,E-.65]],['back',[x,y+d,E-.65],[x+w,y+d,E-.65]],
      ['left',[x,y,E-.65],[x,y+d,E-.65]],['right',[x+w,y,E-.65],[x+w,y+d,E-.65]]
    ])beam(`loft-beam-${name}`,'loft-support',a,b,.4,.6,frame,frameColor);
    const joists=Math.max(3,Math.min(14,Math.ceil(w/2)));
    for(let i=1;i<joists;i++){const px=x+w*i/joists;beam(`loft-joist-${i}`,'loft-support',[px,y,E-.53],[px,y+d,E-.53],.15,.3,frame,frameColor);}
    for(let i=0;i<2;i++){
      const px=x+w*(i?.73:.27),py=y+d*.5,pz=E-.8,id=`loft-under-light-${i}`,on=doc.state.lighting?.interior!==false;
      box(`${id}-body`,'loft-fixture','steel',[px,py,pz],[1.8,.65,.12],'#51616a');
      box(`${id}-diffuser`,'loft-fixture',on?'emissive':'glass',[px,py,pz-.08],[1.6,.5,.035],on?'#ffe3ba':'#a9b8bd');
      if(on)lights.push({id,kind:'interior',group:'lower',position:[px,py,pz-.13],target:[px,py,0],color:'#ffe0b4',intensity:130});
    }
    // Open-riser stairs: treads and stringers, with two continuous handrails.
    const rise=E/stairs.steps,going=stairs.d/stairs.steps;
    for(let i=0;i<stairs.steps;i++){
      const z=rise*(i+1);
      box(`loft-stair-tread-${i}`,'loft-stair-tread',frame,[stairs.x+stairs.w/2,stairs.y+going*(i+.5),z-.06],[stairs.w,going,.12],frameColor);
    }
    for(const [side,px]of [['left',stairs.x+.11],['right',stairs.x+stairs.w-.11]]){
      beam(`loft-stair-${side}-stringer`,'loft-stair-structure',[px,stairs.y,.08],[px,stairs.y+stairs.d,E-.13],.16,.32,frame,frameColor);
      beam(`loft-stair-${side}-handrail`,'loft-stair-rail',[px,stairs.y,rise+3.2],[px,stairs.y+stairs.d,E+3.2],.11,.11,'steel','#3a4c57');
      for(let i=0;i<stairs.steps;i+=2){
        const py=stairs.y+going*(i+.5),z=rise*(i+1),top=rise+3.2+(E-rise)*(py-stairs.y)/stairs.d;
        beam(`loft-stair-${side}-baluster-${i}`,'loft-stair-rail',[px,py,z],[px,py,top],.055,.055,'steel','#43545d');
      }
    }
    function rail(name,a,b){
      const length=Math.hypot(b[0]-a[0],b[1]-a[1]);if(length<.1)return;
      const n=Math.max(1,Math.ceil(length/4)),along=t=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
      for(let i=0;i<=n;i++){const p=along(i/n);beam(`loft-rail-${name}-post-${i}`,'loft-rail',[p[0],p[1],E],[p[0],p[1],E+3.5],.085,.085);}
      beam(`loft-rail-${name}-top`,'loft-rail',[a[0],a[1],E+3.5],[b[0],b[1],E+3.5],.11,.11);
      if(railing==='glass')for(let i=0;i<n;i++){
        const p=along((i+.025)/n),q=along((i+.975)/n);
        meshes.push({id:`loft-rail-${name}-glass-${i}`,kind:'loft-rail',material:'glass',color:'#a9c7cc',type:'polygon',points:[[p[0],p[1],E+.2],[q[0],q[1],E+.2],[q[0],q[1],E+3.4],[p[0],p[1],E+3.4]]});
      }else{
        beam(`loft-rail-${name}-mid`,'loft-rail',[a[0],a[1],E+1.7],[b[0],b[1],E+1.7],.055,.055);
        const pickets=Math.ceil(length/1.25);for(let i=1;i<pickets;i++){const p=along(i/pickets);beam(`loft-rail-${name}-picket-${i}`,'loft-rail',[p[0],p[1],E+.15],[p[0],p[1],E+3.4],.04,.04);}
      }
    }
    if(room!=='office'){
      rail('left',[x+.05,y+.05],[x+.05,y+d-.05]);rail('right',[x+w-.05,y+.05],[x+w-.05,y+d-.05]);rail('back',[x+.05,y+d-.05],[x+w-.05,y+d-.05]);
      // Only the stair's landing width is interrupted; all remaining front edge is guarded.
      rail('front-left',[x+.05,y+.05],[stairs.x,y+.05]);rail('front-right',[stairs.x+stairs.w,y+.05],[x+w-.05,y+.05]);
    }
    function furnishing(type,fx,fy,fw,fd,color,mirror=false){
      const item={t:type,x:fx,y:fy,w:fw,h:fd,layer:'building',group:'rooms',color},assetGroup=`loft-${type}`;
      if(doc.state.loft.furnishingMode!=='custom')assetItems.push({id:assetGroup,item:{...item},elevation:E,mirror});
      const virtual={state:{...doc.state,wallHeight:RH+.4},items:[item]};
      const built=Furnishings.build(virtual),baseHeight=Math.min(8,RH),heightScale=RH/baseHeight;
      const partitions=new Set(['office-partition','office-glazing','partition-cap','glazing-mullion','door-header','front-transom']);
      for(const mesh of built.meshes){
        if(doc.state.loft.furnishingMode==='custom'&&!partitions.has(mesh.kind)&&mesh.kind!=='room-floor')continue;
        const scale=partitions.has(mesh.kind)?heightScale:1,copy={...mesh,id:`loft-furnishing-${serial++}-${mesh.kind}`,assetGroup};
        const transform=p=>[mirror?fx+fw-(p[0]-fx):p[0],p[1],E+p[2]*scale];
        if(mesh.position)copy.position=transform(mesh.position);
        if(mesh.size)copy.size=[mesh.size[0],mesh.size[1],mesh.size[2]*scale];
        if(mesh.points)copy.points=mesh.points.map(transform);
        if(mesh.a){copy.a=transform(mesh.a);copy.b=transform(mesh.b);}
        meshes.push(copy);
      }
    }
    if(room==='office'){
      furnishing('office',x+.25,y+.25,w-.5,d-.5,'#9c8b6a',layout.stairs.x===x);
      box('loft-office-ceiling','loft-room-ceiling','wall',[x+w/2,y+d/2,E+RH-.075],[w,d,.15],'#dfddd3');
      // The room's front glazing is the guard, with its door aligned to the stairs.
    }else if(room==='lounge'&&doc.state.loft.furnishingMode!=='custom'){
      furnishing('couch',x+.5,y+d*.28,Math.min(8,w*.52),Math.min(4,d*.3),'#886a50');
      furnishing('bar',x+w*.52,y+d*.7,w*.43,d*.25,'#8c7352');
      box('loft-coffee-table','loft-lounge','timber',[x+w*.38,y+d*.47,E+1.35],[Math.min(4,w*.28),Math.min(2,d*.15),.25],'#a18a66');
      for(const dx of [-1,1])for(const dy of [-.55,.55])box(`loft-table-leg-${dx}-${dy}`,'loft-lounge','steel',[x+w*.38+dx*Math.min(1.5,w*.09),y+d*.47+dy*Math.min(1,d*.06),E+.63],[.12,.12,1.26],'#40515c');
    }
    if(doc.state.lighting?.interior!==false&&room==='office'){
      for(let i=0;i<2;i++){
        const px=x+w*(i?.72:.28),py=y+d*.5,pz=E+RH-.2;
        box(`loft-fixture-${i}-body`,'loft-fixture','steel',[px,py,pz+.05],[1.6,.6,.12],'#51616a');
        box(`loft-fixture-${i}-diffuser`,'loft-fixture','emissive',[px,py,pz-.025],[1.45,.48,.035],'#ffe3ba');
        lights.push({id:`loft-light-${i}`,kind:'interior',group:'upper',position:[px,py,pz-.1],target:[px,py,E],color:'#ffe0b4',intensity:100});
      }
    }else if(doc.state.lighting?.interior!==false&&room==='lounge'){
      const px=x+.7,py=y+d-.7;
      box('loft-floor-lamp-base','loft-fixture','steel',[px,py,E+.06],[.7,.7,.12],'#40515c');
      beam('loft-floor-lamp-stem','loft-fixture',[px,py,E+.12],[px,py,E+5.5],.07,.07,'steel','#40515c');
      box('loft-floor-lamp-shade','loft-fixture','fabric',[px,py,E+5.5],[1.2,1.2,.65],'#d9c8a6');
      box('loft-floor-lamp-diffuser','loft-fixture','emissive',[px,py,E+5.15],[1,1,.025],'#ffdda3');
      lights.push({id:'loft-lounge-light',kind:'interior',group:'upper',position:[px,py,E+5.1],target:[px+1,py-1,E],color:'#ffdda3',intensity:75});
    }
    return{meshes,lights,assetItems};
  }
  return{build};
});
