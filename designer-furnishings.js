/* Saved-footprint furnishings for the GPU renderer. Dimensions are feet, Z up. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./designer-model.js'));
  else root.GarageFurnishings=factory(root.GarageModel);
})(typeof globalThis==='object'?globalThis:this,function(Model){
  'use strict';
  const handled=Object.freeze(['office','bath','bar','couch','desk','chair','table']);

  function build(doc,options={}){
    const meshes=[];
    (doc.items||[]).forEach((item,index)=>{
      if(!handled.includes(item.t)||(Model&&!Model.isVisible(doc,item)))return;
      const {x,y,w,h:d}=item;
      if(![x,y,w,d].every(Number.isFinite)||w<=0||d<=0)return;
      const scale=Math.min(1,w/3,d/3),roomH=Math.min(8,(doc.state.wallHeight||12)-.4)*scale;
      const rotated=(item.t==='couch'||item.t==='bar')&&d>w;
      let serial=0;
      const tint=item.color||'#98785c';
      // Horizontal values are normalized to the actual saved footprint; no
      // object expands its room or adds staged accessories outside that area.
      function solid(kind,material,u,v,z,uw,vd,height,color,type='box'){
        const mesh={id:`furnishing-${index}-${kind}-${serial++}`,itemIndex:index,kind,material,type,
          position:[x+(rotated?1-v-vd/2:u+uw/2)*w,y+(rotated?u+uw/2:v+vd/2)*d,(z+height/2)*scale],
          size:[(rotated?vd:uw)*w,(rotated?uw:vd)*d,height*scale]};
        if(color)mesh.color=color;
        meshes.push(mesh);return mesh;
      }
      function cylinder(kind,material,u,v,z,radius,height,color){
        const mesh={id:`furnishing-${index}-${kind}-${serial++}`,itemIndex:index,kind,material,type:'cylinder',
          position:[x+(rotated?1-v:u)*w,y+(rotated?u:v)*d,(z+height/2)*scale],radius:radius*Math.min(w,d),height:height*scale,axis:'z'};
        if(color)mesh.color=color;meshes.push(mesh);return mesh;
      }
      function room(partitionKind,glass){
        const thickness=Math.min(.025,.18/w),depth=Math.min(.025,.18/d),height=roomH/scale;
        solid('room-floor','concrete',0,0,.015,1,1,.035,'#c9c5b9');
        solid(partitionKind,'wall',0,1-depth,0,1,depth,height,'#d8d8d0');
        if(glass){
          // Low knee walls and clear upper panes keep the desk visible from
          // either side, while the front has a human-sized doorway.
          for(const u of [0,1-thickness]){
            solid(partitionKind,'wall',u,depth,0,thickness,1-depth,2.5,'#c9cec9');
            solid('office-glazing','glass',u,depth,2.5,thickness,1-depth*2,height-2.8,'#b9d6db');
            solid('partition-cap','trim',u,0,height-.22,thickness,1,.16,'#34434b');
          }
          solid(partitionKind,'wall',thickness,depth*.25,0,.62-thickness,depth*.75,2.5,'#c9cec9');
          solid('office-glazing','glass',thickness,depth*.3,2.5,.62-thickness,depth*.4,height-2.8,'#b9d6db');
          for(const u of [thickness,.31,.62,.96])solid('glazing-mullion','trim',u,0,0,thickness,depth,height,'#34434b');
          solid('door-header','trim',.62,0,height-.25,.34+thickness,depth,.2,'#34434b');
          solid('front-transom','trim',0,0,2.4,.62,depth,.12,'#34434b');
        }else{
          solid(partitionKind,'wall',0,0,0,thickness,1,height,'#d8d8d0');
          solid(partitionKind,'wall',1-thickness,0,0,thickness,1,height,'#d8d8d0');
          solid(partitionKind,'wall',0,0,0,.28,depth,height,'#d8d8d0');
          solid(partitionKind,'wall',.72,0,0,.28,depth,height,'#d8d8d0');
          solid('door-header','trim',.28,0,height-.25,.44,depth,.2,'#34434b');
        }
      }
      if(item.t==='desk'||item.t==='table'){
        solid('desk-top','timber',.015,.015,2.5,.97,.97,.17,tint);
        for(const u of [.05,.89])for(const v of [.06,.87])solid('desk-leg','steel',u,v,0,.045,.055,2.5,'#40525b');
        if(item.t==='desk'){solid('desk-pedestal','paint',.07,.17,0,.24,.66,2.3,'#8b9798');solid('monitor-screen','paint',.44,.82,2.83,.34,.035,1.02,'#263c48');solid('keyboard','paint',.48,.39,2.68,.3,.2,.04,'#263c48');}
      }else if(item.t==='chair'){
        cylinder('chair-base','chrome',.5,.5,0,.33,.12,'#84949a');cylinder('chair-pedestal','chrome',.5,.5,.12,.045,1.22,'#84949a');
        solid('chair-seat','leather',.1,.1,1.35,.8,.78,.3,tint,'sphere');solid('chair-back','leather',.08,.79,1.6,.84,.12,1.5,tint,'sphere');
        for(const u of [.05,.9])solid('chair-arm','steel',u,.22,1.4,.05,.5,.65,'#53666c');
      }else if(item.t==='office'){

        room('office-partition',true);
        solid('desk-top','timber',.16,.64,2.5,.53,.2,.16,'#ac8b60');
        for(const u of [.18,.64])for(const v of [.66,.8])solid('desk-leg','steel',u,v,0,.02,.02,2.5,'#3d4d53');
        solid('desk-pedestal','paint',.18,.67,0,.14,.15,2.32,'#c2c8c4');
        for(const z of [.55,1.1,1.65])solid('desk-drawer','trim',.19,.665,z,.12,.006,.045,'#64787d');
        solid('monitor-stand','steel',.39,.72,2.66,.045,.06,.12,'#35464e');
        solid('monitor-screen','paint',.31,.77,2.86,.24,.018,1.1,'#1b2e3b');
        solid('monitor-display','paint',.32,.765,2.94,.22,.004,.92,'#587480');
        solid('keyboard','paint',.34,.66,2.67,.18,.045,.045,'#2b3b42');
        cylinder('chair-base','chrome',.43,.46,.08,.075,.12,'#839498');
        cylinder('chair-pedestal','chrome',.43,.46,.2,.014,1.22,'#839498');
        solid('desk-chair','leather',.34,.39,1.35,.18,.14,.3,'#405058','sphere');
        solid('desk-chair','leather',.34,.37,1.6,.18,.035,1.15,'#405058');
        for(const u of [.335,.505]){
          solid('chair-arm','steel',u,.4,1.45,.012,.1,.5,'#53666c');
          solid('chair-arm-pad','leather',u-.005,.4,1.9,.024,.11,.09,'#405058');
        }
        // Built-in rear shelving adds a useful workstation cue without any
        // arbitrary objects elsewhere in the garage.
        solid('office-shelf','timber',.77,.82,0,.18,.14,5.8,'#6c6a58');
        for(const z of [.2,1.5,2.9,4.3,5.6])solid('office-shelf','timber',.78,.81,z,.16,.15,.09,'#b6a181');
        for(let i=0;i<6;i++)solid('shelf-book','fabric',.79+i*.022,.84,3,.015,.09,.8+(i%3)*.15,['#80939a','#b3976d','#5b7066'][i%3]);
      }else if(item.t==='bath'){
        room('bath-partition',false);
        const r=Math.min(w,d);
        solid('bath-tile-floor','concrete',.035,.035,.06,.93,.93,.04,'#c5c6c0');
        // White ceramic is rendered with the existing paint material, keeping
        // the material vocabulary shared with the architecture renderer.
        cylinder('toilet-pedestal','paint',.3,.69,.1,.065,.8,'#f0eee6');
        solid('toilet-bowl','paint',.2,.55,.75,.2,.28,.55,'#f4f2e8','sphere');
        solid('toilet-seat','paint',.215,.565,1.28,.17,.23,.1,'#fcfaf0','sphere');
        solid('toilet-seat-opening','trim',.245,.61,1.35,.11,.135,.025,'#53656b','sphere');
        solid('toilet-cistern','paint',.2,.8,.9,.2,.09,1.5,'#eeeae0');
        solid('toilet-flush','chrome',.26,.81,2.4,.06,.05,.035,'#b8c4c2');
        solid('vanity-cabinet','timber',.66,.64,.08,.26,.25,2.4,'#927a5b');
        solid('vanity-counter','concrete',.645,.625,2.48,.29,.28,.13,'#ece9de');
        solid('basin','paint',.69,.67,2.6,.2,.18,.18,'#f8f5e9','sphere');
        solid('basin-waterline','glass',.73,.71,2.73,.12,.1,.03,'#b2c7cc','sphere');
        cylinder('basin-tap','chrome',.8,.86,2.6,Math.min(.012,.06/r),.55,'#b6c2c2');
        solid('tap-spout','chrome',.792,.8,3.07,.016,.08,.07,'#b6c2c2');
        solid('bath-mirror-frame','trim',.665,.96,3.2,.255,.018,2.1,'#677676');
        solid('bath-mirror','chrome',.675,.95,3.3,.235,.008,1.9,'#b7c7ca');
        solid('towel-rail','chrome',.96,.3,3,.012,.24,.065,'#aebbbd');
        solid('bath-towel','fabric',.947,.34,1.8,.012,.16,1.2,'#e0d9c8');
      }else if(item.t==='bar'){
        // A compact kitchenette uses the back of the saved bar footprint;
        // appliance and cabinet fronts face the open aisle at y=0.
        solid('bar-cabinet','timber',.025,.34,.12,.63,.63,2.8,tint);
        solid('bar-plinth','trim',.045,.38,.02,.59,.55,.12,'#3a4140');
        solid('bar-counter','concrete',.015,.32,2.92,.65,.66,.18,'#c8c8bb');
        for(const u of [.04,.24,.44]){
          solid('cabinet-door','timber',u,.325,.32,.185,.018,2.4,tint);
          solid('cabinet-handle','chrome',u+.14,.31,1.9,.016,.015,.42,'#acbab9');
        }
        solid('bar-sink','chrome',.075,.53,3.105,.2,.31,.05,'#aab9b8');
        solid('sink-basin','trim',.095,.565,3.15,.16,.23,.025,'#4e646b');
        cylinder('sink-tap','chrome',.17,.91,3.1,.008,.7,'#aab9b8');
        solid('tap-spout','chrome',.163,.76,3.72,.014,.16,.065,'#aab9b8');
        solid('cooktop','glass',.38,.47,3.11,.22,.38,.055,'#293b43');
        for(const u of [.435,.545])for(const v of [.57,.75])cylinder('hob-ring','steel',u,v,3.17,.025,.018,'#899695');
        solid('refrigerator','steel',.72,.35,.08,.25,.61,5.7,'#b0bab7');
        solid('fridge-door','steel',.727,.335,.16,.236,.014,3.8,'#bbc4c1');
        solid('freezer-door','steel',.727,.335,4.02,.236,.014,1.68,'#aeb9b5');
        solid('fridge-handle','chrome',.925,.31,1.15,.012,.02,2.1,'#e0e4dc');
        solid('bar-backsplash','concrete',.025,.974,3.1,.63,.012,1.25,'#d5d1c1');
        solid('bar-shelf','timber',.04,.78,4.85,.59,.2,.13,tint);
        for(const u of [.09,.19,.29])cylinder('bar-glass','glass',u,.85,4.98,.023,.55,'#d8e5df');
      }else if(item.t==='couch'){
        // Nested padded forms and short feet give the sofa readable upholstery
        // rather than using the object's full volume as one opaque block.
        for(const u of [.09,.86])for(const v of [.12,.81])solid('couch-foot','timber',u,v,0,.045,.055,.35,'#5a5142');
        solid('couch-base','leather',.045,.055,.32,.91,.89,.65,tint);
        solid('couch-back','leather',.035,.79,.85,.93,.18,2.1,tint,'sphere');
        for(const u of [.025,.87])solid('couch-arm','leather',u,.075,.75,.105,.8,1.4,tint,'sphere');
        const n=Math.max(2,Math.min(4,Math.round(w/2.6)));
        for(let i=0;i<n;i++){
          const u=.145+i*.71/n,uw=.71/n-.012;
          solid('couch-seat','fabric',u,.13,.91,uw,.64,.4,tint,'sphere');
          solid('couch-back-cushion','fabric',u,.71,1.3,uw,.13,1.4,tint,'sphere');
        }
      }
    });
    return{meshes,lights:[],replacedTypes:handled.slice()};
  }
  return{build};
});
