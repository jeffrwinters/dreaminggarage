/* Curated layouts and deterministic planning suggestions. No browser side effects. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./designer-model.js'));
  else root.GarageStarters=factory(root.GarageModel);
})(typeof globalThis==='object'?globalThis:this,function(M){
  'use strict';
  const clone=value=>JSON.parse(JSON.stringify(value));
  const colors={car:'#729ba8',wakeboat:'#86a6bf',lift:'#d88d6c',bench:'#b59772',toolbox:'#c47d64',tablesaw:'#a8b8b0',bandsaw:'#8fa6a3',office:'#c8bd9b',bath:'#b3c9c6',couch:'#aaa68b',bar:'#b79670'};
  const item=(t,name,x,y,w,h)=>({t,name,x,y,w,h,layer:'building',color:colors[t]});
  function shell(width,depth,items,doors){
    const doc=M.defaults();doc.state.shopW=width;doc.state.shopD=depth;
    doc.state.lotW=Math.max(doc.state.lotW,width+40);doc.state.lotD=Math.max(doc.state.lotD,depth+40);
    doc.items=items.concat(doors.map((d,i)=>({t:'door',name:`Overhead door ${i+1}`,wall:'north',offset:d[0],openingWidth:d[1],openingHeight:10,color:'#e6e5dc'})),
      [5,width-9].map((offset,i)=>({t:'window',name:`Rear daylight window ${i+1}`,wall:'south',offset,openingWidth:4,openingHeight:4,sill:4,color:'#9fc5cc'})));
    return M.normalize(doc);
  }
  const entries=[
    {id:'weekend-workshop',title:'Weekend workshop',description:'30 × 40 ft · one car, a workbench and tool storage, with space to tinker.',width:30,depth:40,tags:['One car','Workshop'],build:()=>shell(30,40,[
      item('car','Weekend car',5,7,8,16),item('bench','Project workbench',22,6,3,8),item('toolbox','Tool chest',19,22,6,3)
    ],[[3,12]])},
    {id:'lake-toy-barn',title:'Lake toy barn',description:'50 × 80 ft · a 30 ft boat and trailer footprint, two cars and gear storage.',width:50,depth:80,tags:['Boat','Two cars','Lake life'],build:()=>shell(50,80,[
      item('wakeboat','30 ft boat and trailer',4,9,10,30),item('car','Tow vehicle bay',22,8,8,16),item('car','Second car',36,8,8,16),item('bench','Lake gear workbench',42,52,3,8),item('toolbox','Gear storage',32,63,6,3)
    ],[[3,12],[20,12],[34,12]])},
    {id:'woodworking-studio',title:'Woodworking studio',description:'40 × 60 ft · table saw, band saw, assembly benches and a separate office.',width:40,depth:60,tags:['Woodworking','Office','Assembly space'],build:()=>shell(40,60,[
      item('tablesaw','Table saw working footprint',6,12,8,8),item('bandsaw','Band saw working footprint',24,12,4,4),item('bench','Assembly workbench',7,31,8,3),item('bench','Wall workbench',33,23,3,8),item('toolbox','Tool storage',22,33,6,3),item('office','Design office',4,43,12,12)
    ],[[4,12]])},
    {id:'after-hours-retreat',title:'After-hours retreat',description:'50 × 60 ft · open-front night scene with a red coupe, motorcycles, lounge, kitchenette, upper office and stairs.',width:50,depth:60,tags:['Night render','Lounge','Office'],build:()=>{
      const doc=shell(50,60,[item('car','Weekend coupe',11,13,7.5,16),item('motorcycle','Trail bike',27,14,3,8),item('motorcycle','Road bike',34,16,3,8),item('couch','Leather lounge',4,39,8,4),item('bar','Kitchenette',3,53,13,3),item('bath','Bathroom',20,48,8,8),item('office','Glazed workshop office',32,42,14,14),item('bench','Workshop bench',42,29,3,10)],[[5,40]]);
      doc.items[0].color='#9c3032';doc.items[1].color='#71a538';doc.items[2].color='#303c44';doc.items[3].color='#8a5b35';doc.state.wallHeight=18;doc.state.loft={enabled:true,x:2,y:42,width:26,depth:16,elevation:9,roomHeight:7.5,room:'office',stairs:'right',railing:'glass'};doc.items.find(o=>o.t==='door').openingHeight=12;doc.state.colors={wall:'#3f484d',roof:'#252e35',trim:'#182229',wainscot:'#252f36'};doc.state.lighting.time='night';doc.state.presentation={...doc.state.presentation,wallFinish:'drywall',exposure:.9};return M.normalize(doc);
    }},
    {id:'enthusiast-auto-shop',title:'Enthusiast auto shop',description:'50 × 80 ft · two cars, an independent lift bay, tools and a 12 ft office.',width:50,depth:80,tags:['Two cars','Lift','Office'],build:()=>shell(50,80,[
      item('car','Project car',5,8,8,16),item('car','Daily driver',20,8,8,16),item('lift','Service lift bay',34,8,12,22),item('bench','Mechanic workbench',40,43,3,8),item('toolbox','Mechanic tool chest',29,46,6,3),item('office','Shop office',5,61,12,12)
    ],[[3,12],[18,12],[33,14]])}
  ];
  function list(){return entries.map(({build,...metadata})=>clone(metadata));}
  function get(id){const entry=entries.find(value=>value.id===id);if(!entry)throw Error('Choose a known starter layout.');return entry.build();}
  function requirements(input){
    if(!input||typeof input!=='object'||Array.isArray(input))throw Error('Garage requirements must be an object.');
    const r={cars:0,boatLength:0,lift:false,woodshop:false,office:false,bath:false,lounge:false};
    for(const key of Object.keys(r)){
      if(input[key]===undefined)continue;
      const v=input[key];
      if(key==='cars'){if(!Number.isInteger(v)||v<0||v>8)throw Error('Car count must be a whole number from 0 to 8.');}
      else if(key==='boatLength'){if(typeof v!=='number'||!Number.isFinite(v)||v<0||v>50)throw Error('Boat and trailer length must be a number from 0 to 50 ft.');}
      else if(typeof v!=='boolean')throw Error(`${key} must be on or off.`);
      r[key]=v;
    }
    return r;
  }
  function suggest(input){
    const r=requirements(input),items=[],doors=[],reasons=[],assumptions=[
      'Planning footprints only: confirm actual vehicle, trailer, equipment and construction dimensions.',
      'Cars use 8 × 16 ft footprints in 12 × 24 ft bays; side gaps and a front access strip remain clear.',
      'Suggested shell dimensions round up to 10 ft increments. Access space is guidance, not a clearance guarantee.'
    ];
    let cursor=3,bayDepth=0;
    function bay(width,depth,doorWidth,fill){const x=cursor;fill(x,6);if(doorWidth)doors.push([x+(width-doorWidth)/2,doorWidth]);cursor+=width;bayDepth=Math.max(bayDepth,depth);}
    for(let i=0;i<r.cars;i++)bay(12,24,10,(x,y)=>items.push(item('car',`Car ${i+1}`,x+2,y+3,8,16)));
    if(r.cars)reasons.push(`${r.cars} car${r.cars===1?'':'s'} receive separate 12 × 24 ft parking bays.`);
    if(r.boatLength>0){
      const length=Math.max(1,r.boatLength);
      bay(14,length+12,12,(x,y)=>items.push(item('wakeboat',`${r.boatLength} ft boat and trailer`,x+2,y+6,10,length)));
      reasons.push(`A ${r.boatLength} ft boat/trailer footprint receives a 14 ft wide bay with 12 ft of extra depth.`);
      assumptions.push('Boat length includes the trailer and motor; a 10 ft footprint width is assumed.');
      if(r.boatLength<1)assumptions.push('Boat footprints shorter than 1 ft use a 1 ft minimum planning length.');
    }
    if(r.lift){bay(16,28,12,(x,y)=>items.push(item('lift','Independent service lift',x+2,y+3,12,22)));reasons.push('A dedicated 16 × 28 ft service bay keeps the lift separate from parking.');assumptions.push('Lift footprint is 12 × 22 ft; manufacturer working and ceiling clearances must be verified.');}
    if(r.woodshop){
      bay(20,24,0,(x,y)=>items.push(item('tablesaw','Table saw working footprint',x+3,y+3,8,8),item('bench','Woodworking bench',x+15,y+3,3,8),item('toolbox','Woodworking tool storage',x+3,y+17,6,3)));
      reasons.push('A separate 20 × 24 ft woodworking zone includes a saw, bench and tool storage.');
      assumptions.push('Woodworking space does not model every tool outfeed or dust collection requirement.');
    }
    const roomsY=6+bayDepth+6;let roomX=3;
    if(r.office){items.push(item('office','Planning office',roomX+2,roomsY,12,12));roomX+=16;reasons.push('A 12 × 12 ft office sits behind the main bays.');}
    if(r.bath){items.push(item('bath','Bathroom',roomX+2,roomsY,8,8));roomX+=12;reasons.push('An 8 × 8 ft bathroom has a separate rear footprint.');}
    if(r.lounge){items.push(item('couch','Lounge sofa',roomX+2,roomsY,8,4),item('bar','Lounge counter',roomX+2,roomsY+8,8,4));roomX+=20;reasons.push('A 20 × 12 ft rear lounge zone includes seating and a counter.');}
    const hasRooms=r.office||r.bath||r.lounge;
    if(hasRooms)assumptions.push('Rear rooms sit beyond a 6 ft cross aisle; doorways, plumbing and interior circulation need further design.');
    if(!reasons.length)reasons.push('Start with a flexible 30 × 40 ft shell, then add the activities you want to accommodate.');
    const width=Math.max(30,Math.ceil(Math.max(cursor+3,roomX+3)/10)*10);
    const depth=Math.max(40,Math.ceil((hasRooms?roomsY+12+4:6+bayDepth+4)/10)*10);
    if(!doors.length)doors.push([3,12]);
    const document=shell(width,depth,items,doors);
    return{document,reasons,assumptions,title:`Your ${width} × ${depth} ft garage`};
  }
  return{list,get,suggest};
});
