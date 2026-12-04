/* Planning guidance, measurements and alignment. Coordinates and distances are feet. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./designer-model.js'));
  else root.GaragePlanning=factory(root.GarageModel);
})(typeof globalThis==='object'?globalThis:this,function(Model){
  'use strict';
  const EPS=1e-8;
  const WALLS=['north','east','south','west'];
  const outside=new Set('tree bush bed firepit grill driveway parking patio'.split(' '));
  const groups={car:'vehicles',truck:'vehicles',motorcycle:'vehicles',sxs:'vehicles',wakeboat:'vehicles',bassboat:'vehicles',door:'openings',window:'openings',lift:'workshop',bench:'workshop',toolbox:'workshop',tablesaw:'workshop',bandsaw:'workshop',custom:'workshop',office:'rooms',bath:'rooms',sim:'rooms',bar:'rooms',couch:'rooms',sign:'rooms',tree:'landscaping',bush:'landscaping',bed:'landscaping',firepit:'landscaping',grill:'landscaping',driveway:'property',parking:'property',patio:'property'};
  const vehicleTypes=new Set(['car','truck','sxs']);
  const opening=o=>o.t==='door'||o.t==='window';
  const property=o=>o.layer==='property'||outside.has(o.t);
  function layerKey(o){return o.group||(o.t==='custom'&&o.layer==='property'?'property':groups[o.t]||'workshop');}
  function visible(doc,o){return Model.isVisible(doc,o);}
  function finite(v,label){if(typeof v!=='number'||!Number.isFinite(v))throw new Error(`${label} must be a finite number.`);return v;}
  function point(p,label){if(!p||typeof p!=='object')throw new Error(`${label} must contain x and y.`);finite(p.x,`${label} x`);finite(p.y,`${label} y`);return p;}
  function validate(doc){
    if(!doc||!doc.state||!Array.isArray(doc.items))throw new Error('Choose a valid design.');
    if(finite(doc.state.shopW,'Building width')<=0||finite(doc.state.shopD,'Building length')<=0)throw new Error('Building dimensions must be positive.');
    if(doc.items.length>500)throw new Error('Planning supports at most 500 objects.');
    for(const o of doc.items){
      point(o,'Object');
      if(finite(o.w,'Object width')<=0||finite(o.h,'Object length')<=0)throw new Error('Object dimensions must be positive.');
    }
    return doc;
  }
  function selection(doc,index){validate(doc);if(!Number.isInteger(index)||index<0||index>=doc.items.length)throw new Error('Choose an object in this design.');return doc.items[index];}
  function intersection(a,b){
    const x=Math.max(a.x,b.x),y=Math.max(a.y,b.y),right=Math.min(a.x+a.w,b.x+b.w),bottom=Math.min(a.y+a.h,b.y+b.h);
    return right-x>EPS&&bottom-y>EPS?{x,y,w:right-x,h:bottom-y}:null;
  }
  function contains(a,b){return b.x>=a.x-EPS&&b.y>=a.y-EPS&&b.x+b.w<=a.x+a.w+EPS&&b.y+b.h<=a.y+a.h+EPS;}
  function inside(o,state){return o.x>=-EPS&&o.y>=-EPS&&o.x+o.w<=state.shopW+EPS&&o.y+o.h<=state.shopD+EPS;}
  function intentional(a,b){return(a.t==='lift'&&vehicleTypes.has(b.t)&&contains(a,b))||(b.t==='lift'&&vehicleTypes.has(a.t)&&contains(b,a));}
  function title(o,index){return typeof o.name==='string'&&o.name.trim()?o.name:`${String(o.t||'Object').replace(/_/g,' ')} ${index+1}`;}
  function interval(o){
    const wall=WALLS.includes(o.wall)?o.wall:(o.w>=o.h?'north':'west');
    const horizontal=wall==='north'||wall==='south';
    const width=o.openingWidth===undefined?(horizontal?o.w:o.h):finite(o.openingWidth,'Opening width');
    const offset=o.offset===undefined?(horizontal?o.x:o.y):finite(o.offset,'Opening offset');
    const height=o.openingHeight===undefined?(o.t==='door'?10:4):finite(o.openingHeight,'Opening height');
    const sill=o.sill===undefined?(o.t==='door'?0:3):finite(o.sill,'Window sill');
    if(width<=0||height<=0||sill<0)throw new Error('Opening dimensions must be positive and sill cannot be negative.');
    return{wall,offset,width,height,sill};
  }
  function doorZone(o,state,clearance){
    const {wall,offset,width}=interval(o);
    if(wall==='north')return{x:offset,y:0,w:width,h:Math.min(clearance,state.shopD)};
    if(wall==='south')return{x:offset,y:Math.max(0,state.shopD-clearance),w:width,h:Math.min(clearance,state.shopD)};
    if(wall==='west')return{x:0,y:offset,w:Math.min(clearance,state.shopW),h:width};
    return{x:Math.max(0,state.shopW-clearance),y:offset,w:Math.min(clearance,state.shopW),h:width};
  }
  function analyze(doc,options={}){
    validate(doc);
    if(!options||typeof options!=='object')throw new Error('Planning options must be an object.');
    const clearance=options.clearance===undefined?3:finite(options.clearance,'Door clearance');
    if(clearance<0||clearance>1000)throw new Error('Door clearance must be between 0 and 1000 ft.');
    const warnings=[],active=[];
    doc.items.forEach((o,index)=>{if(visible(doc,o))active.push({o,index});});
    for(const {o,index} of active){
      if(!opening(o)&&!property(o)&&!inside(o,doc.state))
        warnings.push({kind:'boundary',indices:[index],message:`${title(o,index)} extends outside the building.`,rect:{x:o.x,y:o.y,w:o.w,h:o.h}});
    }
    const loft=Model.loftLayout(doc);
    if(loft&&doc.state.layers?.rooms?.visible!==false){for(const {o,index} of active){if(o.floor==='upper'||opening(o)||property(o))continue;if(loft.posts.some(p=>intersection(o,{x:p[0]-.2,y:p[1]-.2,w:.4,h:.4})))warnings.push({kind:'loft-support',indices:[index],message:title(o,index)+' overlaps a loft support post.'});if(intersection(o,loft.stairs))warnings.push({kind:'loft-stairs',indices:[index],message:title(o,index)+' blocks the loft stair footprint.',rect:loft.stairs});const high={lift:10,office:8,bath:8,sim:9,truck:6,bandsaw:6}[o.t]||4;if(high>loft.elevation-.75&&intersection(o,{x:loft.x,y:loft.y,w:loft.w,h:loft.d}))warnings.push({kind:'loft-headroom',indices:[index],message:title(o,index)+' needs more space below the loft.',rect:{x:loft.x,y:loft.y,w:loft.w,h:loft.d}});}}
    for(let i=0;i<active.length;i++)for(let j=i+1;j<active.length;j++){
      const a=active[i].o,b=active[j].o,indices=[active[i].index,active[j].index];if((a.floor==='upper')!==(b.floor==='upper'))continue;
      if(opening(a)||opening(b)){
        if(!opening(a)||!opening(b))continue;
        const aa=interval(a),bb=interval(b);
        if(aa.wall!==bb.wall||Math.min(aa.offset+aa.width,bb.offset+bb.width)-Math.max(aa.offset,bb.offset)<=EPS||Math.min(aa.sill+aa.height,bb.sill+bb.height)-Math.max(aa.sill,bb.sill)<=EPS)continue;
        const rect=intersection(a,b);
        warnings.push({kind:'overlap',indices,message:`${title(a,indices[0])} and ${title(b,indices[1])} overlap on the ${aa.wall} wall.`,...(rect?{rect}:{})});
        continue;
      }
      if(property(a)!==property(b)||intentional(a,b))continue;
      const rect=intersection(a,b);
      if(rect)warnings.push({kind:'overlap',indices,message:`${title(a,indices[0])} and ${title(b,indices[1])} have overlapping footprints.`,rect});
    }
    if(clearance>0)for(const {o:door,index:doorIndex} of active){
      if(door.t!=='door')continue;
      const rect=doorZone(door,doc.state,clearance);
      for(const {o,index} of active){
        if(o.floor==='upper'||index===doorIndex||opening(o)||property(o)||!intersection(rect,o))continue;
        warnings.push({kind:'door-access',indices:[doorIndex,index],message:`${title(o,index)} blocks the ${clearance} ft inside approach to ${title(door,doorIndex)}.`,rect:{...rect}});
      }
    }
    return warnings;
  }
  function clearances(doc,index){
    const o=selection(doc,index),s=doc.state;if(opening(o)||property(o)||!visible(doc,o)||!inside(o,s))return[];
    const l=o.floor==='upper'?Model.loftLayout(doc):null,b=l||{x:0,y:0,w:s.shopW,d:s.shopD},cx=o.x+o.w/2,cy=o.y+o.h/2;
    return[
      {wall:'north',distance:Math.max(0,o.y-b.y),from:{x:cx,y:o.y},to:{x:cx,y:b.y}},
      {wall:'east',distance:Math.max(0,b.x+b.w-o.x-o.w),from:{x:o.x+o.w,y:cy},to:{x:b.x+b.w,y:cy}},
      {wall:'south',distance:Math.max(0,b.y+b.d-o.y-o.h),from:{x:cx,y:o.y+o.h},to:{x:cx,y:b.y+b.d}},
      {wall:'west',distance:Math.max(0,o.x-b.x),from:{x:o.x,y:cy},to:{x:b.x,y:cy}}
    ];
  }
  function measure(a,b){point(a,'Start point');point(b,'End point');return Math.hypot(b.x-a.x,b.y-a.y);}
  function snap(doc,index,candidate,tolerance=.5){
    const o=selection(doc,index);point(candidate,'Position');finite(tolerance,'Snap tolerance');
    if(tolerance<0||tolerance>1000)throw new Error('Snap tolerance must be between 0 and 1000 ft.');
    const loft=o.floor==='upper'?Model.loftLayout(doc):null,bounds=loft||{x:0,y:0,w:doc.state.shopW,d:doc.state.shopD};
    const targets={x:[bounds.x,bounds.x+bounds.w/2,bounds.x+bounds.w],y:[bounds.y,bounds.y+bounds.d/2,bounds.y+bounds.d]};
    doc.items.forEach((target,i)=>{
      if(i===index||!visible(doc,target)||(target.floor==='upper')!==(o.floor==='upper'))return;
      targets.x.push(target.x,target.x+target.w/2,target.x+target.w);
      targets.y.push(target.y,target.y+target.h/2,target.y+target.h);
    });
    const result={x:candidate.x,y:candidate.y,guides:[]};
    for(const axis of ['x','y']){
      const size=axis==='x'?o.w:o.h,anchors=[0,size/2,size];let best=null;
      for(const target of targets[axis])for(const anchor of anchors){
        const delta=target-(candidate[axis]+anchor),distance=Math.abs(delta);
        if(distance>tolerance+EPS||best&&distance>=best.distance-EPS)continue;
        best={distance,delta,value:target};
      }
      if(best){result[axis]=candidate[axis]+best.delta;result.guides.push({axis,value:best.value});}
    }
    return result;
  }
  return{analyze,clearances,measure,snap};
});
