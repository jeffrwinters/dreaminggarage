/* Original procedural vehicles; the saved plan footprint owns every transform. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./designer-model.js'));
  else root.GarageVehicles=factory(root.GarageModel);
})(typeof globalThis==='object'?globalThis:this,function(Model){
  'use strict';
  const replacedTypes=['car','truck','motorcycle','sxs'];
  function build(input){
    const doc=Model.normalize(input),meshes=[];
    doc.items.forEach((o,index)=>{
      if(!replacedTypes.includes(o.t)||!Model.isVisible(doc,o))return;
      const vertical=o.h>=o.w,B=vertical?o.w:o.h,L=vertical?o.h:o.w;
      const scale=Math.max(.03,Math.min(1.5,Math.sqrt(B*L/(o.t==='motorcycle'?24:128))));
      const H=(o.t==='truck'?6:o.t==='sxs'?5.6:o.t==='motorcycle'?3.8:4.25)*scale;
      const id=`vehicle-${index}`,paint=o.color,glass='#243740',dark='#171e22',chrome='#a7b2b7';
      const point=(u,v,z)=>vertical?[o.x+u*B,o.y+v*L,z*H]:[o.x+v*L,o.y+(1-u)*B,z*H];
      const size=(w,d,h)=>vertical?[w*B,d*L,h*H]:[d*L,w*B,h*H];
      const polygon=(name,points,material='paint',color=paint)=>meshes.push({id:`${id}-${name}`,kind:'vehicle',type:'polygon',material,color,points:points.map(p=>point(...p))});
      const box=(name,u,v,z,w,d,h,material='paint',color=paint)=>meshes.push({id:`${id}-${name}`,kind:'vehicle',type:'box',material,color,position:point(u,v,z),size:size(w,d,h)});
      const beam=(name,a,b,width=.07,material='chrome',color=chrome)=>meshes.push({id:`${id}-${name}`,kind:'vehicle',type:'beam',material,color,a:point(...a),b:point(...b),width:width*scale,depth:width*scale});
      const cylinder=(name,u,v,z,radius,width,material,color)=>meshes.push({id:`${id}-${name}`,kind:'vehicle',type:'cylinder',material,color,position:point(u,v,z),radius,height:width,axis:vertical?'x':'y'});
      const sphere=(name,u,v,z,w,d,h,material,color)=>meshes.push({id:`${id}-${name}`,kind:'vehicle',type:'sphere',material,color,position:point(u,v,z),size:size(w,d,h)});
      if(o.t==='motorcycle'){
        const r=Math.min(L*.14,B*.4),wheelZ=r/H;
        for(const [name,v]of [['front',.19],['rear',.81]]){
          cylinder(`${name}-tire`,.5,v,wheelZ,r,B*.21,'rubber',dark);
          cylinder(`${name}-hub`,.5,v,wheelZ,r*.62,B*.23,'chrome',chrome);
          cylinder(`${name}-brake`,.5,v,wheelZ,r*.43,B*.25,'steel','#606c71');
        }
        for(const side of [.34,.66]){
          beam(`fork-${side}`,[side,.2,wheelZ],[side,.36,.9],.11);
          beam(`swing-${side}`,[side,.81,wheelZ],[side,.57,.48],.12,'steel',dark);
          beam(`frame-front-${side}`,[side,.36,.8],[side,.59,.33],.12,'steel',dark);
          beam(`frame-upper-${side}`,[side,.36,.8],[side,.69,.7],.1,'steel',dark);
        }
        sphere('fuel-tank',.5,.44,.79,.52,.25,.3,'paint',paint);
        box('seat',.5,.63,.76,.42,.25,.1,'leather',dark);
        box('engine',.5,.53,.4,.37,.21,.3,'steel','#68757b');
        beam('handlebar',[.16,.33,.98],[.84,.33,.98],.085);
        box('headlight',.5,.27,.76,.3,.045,.19,'emissive','#ffe7bb');
        box('tail-light',.5,.78,.78,.22,.025,.07,'emissive','#a6241d');
        beam('exhaust',[.78,.48,.3],[.78,.88,.35],.14);
        sphere('front-fender',.5,.19,wheelZ*2+.025,.3,.27,.08,'paint',paint);
        sphere('rear-fender',.5,.81,wheelZ*2+.025,.3,.27,.08,'paint',paint);
        return;
      }
      const truck=o.t==='truck',sxs=o.t==='sxs';
      const base=truck?.14:.12;
      // Six-point rounded cross sections create a continuous tapered body,
      // including sloped shoulders rather than a stack of rectangular blocks.
      const sections=truck?[[.025,.33,.38],[.17,.43,.45],[.36,.45,.45],[.7,.28,.45],[.975,.28,.39]]:
        sxs?[[.035,.3,.31],[.2,.4,.43],[.43,.37,.4],[.74,.4,.43],[.965,.31,.34]]:
        [[.025,.3,.29],[.15,.48,.4],[.38,.54,.44],[.74,.5,.43],[.975,.32,.32]];
      const rings=sections.map(([v,z,w])=>[[.5-w*.82,v,base],[.5-w,v,z-.12],[.5-w*.8,v,z],[.5+w*.8,v,z],[.5+w,v,z-.12],[.5+w*.82,v,base]]);
      for(let i=1;i<rings.length;i++)for(let j=0;j<6;j++)polygon(`body-${i}-${j}`,[rings[i-1][j],rings[i-1][(j+1)%6],rings[i][(j+1)%6],rings[i][j]]);
      polygon('body-front',rings[0]);polygon('body-rear',rings[rings.length-1]);
      // Cabin glazing, curved roof and original unbranded interior.
      const front=truck?.26:.32,rear=truck?.61:.77,roofFront=truck?.34:.44,roofRear=truck?.54:.65,belt=truck?.49:.54;
      if(sxs){
        for(const [side,u]of [['left',.15],['right',.85]]){
          beam(`cage-${side}-front`,[u,.3,.4],[u,.4,.96],.13,'steel',dark);
          beam(`cage-${side}-top`,[u,.4,.96],[u,.69,.96],.13,'steel',dark);
          beam(`cage-${side}-rear`,[u,.69,.96],[u,.8,.4],.13,'steel',dark);
        }
        beam('cage-front-cross',[.15,.4,.96],[.85,.4,.96],.13,'steel',dark);
        beam('cage-rear-cross',[.15,.69,.96],[.85,.69,.96],.13,'steel',dark);
        polygon('windscreen',[[.17,.3,.48],[.83,.3,.48],[.83,.4,.92],[.17,.4,.92]],'glass',glass);
        box('roof',.5,.55,.98,.77,.34,.035,'steel',dark);
      }else{
        polygon('windscreen',[[.14,front,belt],[.86,front,belt],[.77,roofFront,.94],[.23,roofFront,.94]],'glass',glass);
        polygon('rear-glass',[[.23,roofRear,.94],[.77,roofRear,.94],[.86,rear,belt],[.14,rear,belt]],'glass',glass);
        for(const [side,u,ur]of [['left',.14,.23],['right',.86,.77]]){
          polygon(`${side}-glass`,[[u,front,belt],[ur,roofFront,.94],[ur,roofRear,.94],[u,rear,belt]],'glass',glass);
          beam(`${side}-a-pillar`,[u,front,belt],[ur,roofFront,.95],.095,'paint',paint);
          beam(`${side}-c-pillar`,[ur,roofRear,.95],[u,rear,belt],.12,'paint',paint);
          beam(`${side}-window-sill`,[u,front,belt],[u,rear,belt],.065,'chrome',chrome);
        }
        polygon('roof-left',[[.23,roofFront,.945],[.5,roofFront-.012,1],[.5,roofRear+.012,1],[.23,roofRear,.945]]);
        polygon('roof-right',[[.5,roofFront-.012,1],[.77,roofFront,.945],[.77,roofRear,.945],[.5,roofRear+.012,1]]);
      }
      for(const [name,u]of [['left',.28],['right',.72]]){
        box(`${name}-seat-base`,u,.52,.48,.25,.15,.09,'leather',dark);
        box(`${name}-seat-back`,u,.59,.65,.25,.045,.3,'leather',dark);
      }
      box('dashboard',.5,front+.035,.58,.66,.065,.09,'leather','#222b30');
      if(truck){
        box('bed-floor',.5,.79,.32,.74,.3,.04,'rubber','#273036');
        box('bed-left',.11,.79,.52,.065,.32,.3);box('bed-right',.89,.79,.52,.065,.32,.3);
        box('tailgate',.5,.95,.5,.8,.04,.32);
      }
      const wheelR=Math.min(L*(sxs?.098:truck?.078:.071),B*(sxs?.18:.16));
      const wz=wheelR/H,wheelWidth=B*(sxs?.12:.075);
      for(const [side,u]of [['left',.09],['right',.91]])for(const [axle,v]of [['front',.2],['rear',.8]]){
        cylinder(`${side}-${axle}-tire`,u,v,wz,wheelR,wheelWidth,'rubber','#151b1d');
        cylinder(`${side}-${axle}-hub`,side==='left'?.045:.955,v,wz,wheelR*.6,B*.025,'chrome',chrome);
      }
      box('front-grille',.5,.024,.21,.42,.025,.1,'rubber',dark);
      for(const [name,u]of [['left',.24],['right',.76]]){
        box(`${name}-headlight`,u,.034,.265,.19,.025,.065,'emissive','#f3e7d0');
        box(`${name}-tail-light`,u,.967,truck?.48:.25,.12,.025,.07,'emissive','#a22b25');
      }
      if(!sxs){
        for(const [side,u]of [['left',.055],['right',.945]])box(`${side}-mirror`,u,front+.04,.65,.06,.055,.07,'paint',paint);
        beam('front-bumper',[.2,.025,.17],[.8,.025,.17],.08,'chrome',chrome);
      }
    });
    return{meshes,lights:[],replacedTypes:replacedTypes.slice()};
  }
  return{build};
});
