/* Garage Dreaming document model. No browser state or drawing side effects. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.GarageModel = api;
})(typeof globalThis === 'object' ? globalThis : this, function () {
  'use strict';
  const WALLS = ['north', 'east', 'south', 'west'];
  const TYPES = new Set('car truck motorcycle sxs wakeboat bassboat lift bench toolbox tablesaw bandsaw door window office bath sim bar couch desk chair table sign tree bush bed firepit grill driveway parking patio custom'.split(' '));
  const UPPER_TYPES=Object.freeze(['desk','chair','table','couch','bar','bench','toolbox','custom']);
  const OUTSIDE = new Set('tree bush bed firepit grill driveway parking patio'.split(' '));
  const LAYERS = Object.freeze([
    {id:'shell',label:'Building shell'}, {id:'openings',label:'Doors & windows'},
    {id:'vehicles',label:'Vehicles'}, {id:'workshop',label:'Workshop'},
    {id:'rooms',label:'Rooms & lifestyle'}, {id:'landscaping',label:'Landscaping'},
    {id:'property',label:'Property'}, {id:'dimensions',label:'Dimensions & measurements'}
  ].map(layer => Object.freeze(layer)));
  const OBJECT_GROUPS = ['openings','vehicles','workshop','rooms','landscaping','property'];
  const GROUP_TYPES = {
    openings: new Set('door window'.split(' ')),
    vehicles: new Set('car truck motorcycle sxs wakeboat bassboat'.split(' ')),
    workshop: new Set('lift bench toolbox tablesaw bandsaw'.split(' ')),
    rooms: new Set('office bath sim bar couch desk chair table sign'.split(' ')),
    landscaping: new Set('tree bush bed firepit grill'.split(' ')),
    property: new Set('driveway parking patio'.split(' '))
  };
  function layerKey(item) {
    if (OBJECT_GROUPS.includes(item.group)) return item.group;
    if (item.t === 'custom') return item.layer === 'property' ? 'property' : 'workshop';
    for (const [key,types] of Object.entries(GROUP_TYPES)) if (types.has(item.t)) return key;
    return 'workshop';
  }
  function isVisible(doc,item) { return (item.floor!=='upper'||(doc.state.loft?.enabled&&doc.state.layers?.rooms?.visible!==false))&&doc.state.layers?.[layerKey(item)]?.visible !== false; }
  function isLocked(doc,item) { return (item.floor==='upper'&&doc.state.layers?.rooms?.locked===true)||doc.state.layers?.[layerKey(item)]?.locked === true; }
  function itemElevation(doc,item){return item.floor==='upper'?doc.state.loft.elevation:0;}
  function placeUpper(doc,item){
    if(!UPPER_TYPES.includes(item.t))throw new Error('Only furniture and small workshop items can be placed upstairs.');
    const l=doc.state.loft;if(!l)throw new Error('Add a loft before placing upper furniture.');
    if(![item.x,item.y,item.w,item.h].every(Number.isFinite)||item.w<=0||item.h<=0)throw new Error('Upper item dimensions and position must be valid numbers.');
    if(item.w>l.width||item.h>l.depth)throw new Error('This item is too large to fit the loft. Resize or remove it first.');
    const clean=(value,min,max)=>Math.max(min,Math.min(max,Math.round(value*1e6)/1e6));
    return{...item,floor:'upper',layer:'building',x:clean(item.x,l.x,l.x+l.width-item.w),y:clean(item.y,l.y,l.y+l.depth-item.h)};
  }
  const MAX_TOKEN = 300000;
  const clone = value => JSON.parse(JSON.stringify(value));
  const plain = value => value !== null && typeof value === 'object' && !Array.isArray(value);
  function object(value, label) {
    if (!plain(value)) throw new Error(`${label} must be an object.`);
    return value;
  }
  function number(value, fallback, min, max, label) {
    if (value === undefined) return fallback;
    if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max)
      throw new Error(`${label} must be a number from ${min} to ${max}.`);
    return value;
  }
  function boolean(value, fallback, label) {
    if (value === undefined) return fallback;
    if (typeof value !== 'boolean') throw new Error(`${label} must be on or off.`);
    return value;
  }
  function choice(value, fallback, choices, label) {
    if (value === undefined) return fallback;
    if (!choices.includes(value)) throw new Error(`${label} must be ${choices.join(', ')}.`);
    return value;
  }
  function color(value, fallback, label) {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || !/^#(?:[0-9a-f]{3}|[0-9a-f]{6})$/i.test(value)) throw new Error(`${label} must be a hex color.`);
    return (value.length === 4 ? '#' + value.slice(1).split('').map(v => v + v).join('') : value).toLowerCase();
  }
  function text(value, fallback, max, label) {
    if (value === undefined) return fallback;
    if (typeof value !== 'string' || value.length > max) throw new Error(`${label} must contain at most ${max} characters.`);
    return value;
  }
  function defaults() {
    return {
      version: 2,
      state: {
        shopW: 40, shopD: 60, lotW: 120, lotD: 160, wallHeight: 12,
        roofType: 'gabled', roofPitch: 4,
        colors: { wall: '#dedbd2', roof: '#687681', trim: '#25323e', wainscot: '#354451' },
        wainscotHeight: 3, environment: 'meadow', labels: true, snap: true,
        cost: { slab: 9, construction: 35, insulation: 7, hvac: 6, electrical: 8, door: 1800, window: 650, contingency: 15, cooling: 18 },
        leanTos: Object.fromEntries(WALLS.map(wall => [wall, { enabled: false, depth: 12, drop: 1, pitch: 2, inset: 0, enclosed: false }])),
        layers: Object.fromEntries(LAYERS.map(layer => [layer.id, {visible:true,locked:false}])),
        measurements: [],
        porches: Object.fromEntries(WALLS.map(wall => [wall, {enabled:false,depth:8,drop:1,pitch:1.5,inset:0,railing:false}])),
        porchCorners: {ne:true,nw:true,se:true,sw:true},
        lighting: {time:'day',interior:true,exterior:true,landscape:true},
        loft: {enabled:false,x:2,y:42,width:20,depth:16,elevation:9,roomHeight:7.5,room:'office',stairs:'right',railing:'glass',furnishingMode:'automatic'},
        presentation: {wallFinish:'steel',framing:'timber',floor:'polished',doorsOpen:true,roofVisible:true,exposure:1,lightTemperature:3200,lightIntensity:1,shadowSoftness:'soft',assets:'detailed',cameras:[]}
      },
      items: []
    };
  }
  const wallLength = (state, wall) => wall === 'north' || wall === 'south' ? state.shopW : state.shopD;
  function nearestWall(item, state) {
    const x = number(item.x, 0, -1000, 1000, 'Opening x');
    const y = number(item.y, 0, -1000, 1000, 'Opening y');
    const w = number(item.w, 14, 0.1, 500, 'Opening width');
    const h = number(item.h, 1, 0.1, 500, 'Opening depth');
    return [['north', Math.abs(y)], ['south', Math.abs(state.shopD - y - h)], ['west', Math.abs(x)], ['east', Math.abs(state.shopW - x - w)]]
      .sort((a, b) => a[1] - b[1])[0][0];
  }
  function placeOpening(item, state) {
    object(item, 'Opening'); object(state, 'Building');
    if (item.t !== 'door' && item.t !== 'window') throw new Error('Opening must be a door or window.');
    const wall = choice(item.wall, nearestWall(item, state), WALLS, 'Opening wall');
    const width = number(item.openingWidth, Math.max(item.w === undefined ? 0 : item.w, item.h === undefined ? 0 : item.h) || (item.t === 'door' ? 14 : 6), 0.1, 500, 'Opening width');
    const length = wallLength(state, wall);
    if (width > length) throw new Error(`Opening width cannot exceed the ${length} ft wall.`);
    const height = number(item.openingHeight, Math.min(item.t === 'door' ? 10 : 4, state.wallHeight), 0.1, state.wallHeight, 'Opening height');
    const sill = number(item.sill, item.t === 'door' ? 0 : Math.min(3, state.wallHeight - height), 0, state.wallHeight, 'Window sill');
    if (item.t === 'door' && sill !== 0) throw new Error('Doors must start at ground level.');
    if (sill + height > state.wallHeight + 1e-9) throw new Error('Opening height plus sill must fit below the wall height.');
    const horizontal = wall === 'north' || wall === 'south';
    const rawOffset = number(item.offset, horizontal ? (item.x || 0) : (item.y || 0), -1000, 1000, 'Opening offset');
    const offset = Math.max(0, Math.min(length - width, rawOffset));
    return {
      ...item, wall, offset, openingWidth: width, openingHeight: height, sill,
      w: horizontal ? width : 1, h: horizontal ? 1 : width,
      x: horizontal ? offset : wall === 'west' ? 0 : state.shopW - 1,
      y: horizontal ? wall === 'north' ? 0 : state.shopD - 1 : offset
    };
  }
  function normalize(input) {
    object(input, 'Design');
    if (input.version !== undefined && input.version !== 2) throw new Error('This design version is not supported.');
    if (!Object.hasOwn(input, 'state') || !Object.hasOwn(input, 'items')) throw new Error('Design must contain state and items.');
    const raw = object(input.state, 'Building settings');
    if (!Array.isArray(input.items) || input.items.length > 500) throw new Error('Design must contain an object list of at most 500 items.');
    const base = defaults().state;
    const state = {
      shopW: number(raw.shopW, base.shopW, 12, 200, 'Building width'),
      shopD: number(raw.shopD, base.shopD, 12, 300, 'Building length'),
      lotW: number(raw.lotW, base.lotW, 12, 1000, 'Property width'),
      lotD: number(raw.lotD, base.lotD, 12, 1000, 'Property length'),
      wallHeight: number(raw.wallHeight, base.wallHeight, 8, 30, 'Wall height'),
      roofType: choice(raw.roofType, base.roofType, ['gabled', 'single'], 'Roof style'),
      roofPitch: number(raw.roofPitch, base.roofPitch, 1, 12, 'Roof pitch'),
      environment: choice(raw.environment, base.environment, ['meadow', 'desert', 'studio'], 'Environment'),
      labels: boolean(raw.labels, base.labels, 'Labels'), snap: boolean(raw.snap, base.snap, 'Snap'),
      colors: {}, cost: {}, leanTos: {}, layers: {}, measurements: [],porches:{},porchCorners:{},lighting:{},presentation:{},loft:{}
    };
    state.wainscotHeight = number(raw.wainscotHeight, Math.min(base.wainscotHeight, state.wallHeight), 0, state.wallHeight, 'Wainscot height');
    const colors = raw.colors === undefined ? {} : object(raw.colors, 'Colors');
    for (const key of Object.keys(base.colors)) state.colors[key] = color(colors[key], base.colors[key], `${key} color`);
    const costs = raw.cost === undefined ? {} : object(raw.cost, 'Cost assumptions');
    for (const key of Object.keys(base.cost)) state.cost[key] = number(costs[key], base.cost[key], 0, 1000000, `${key} cost`);
    const lighting=raw.lighting===undefined?{}:object(raw.lighting,'Lighting');
    state.lighting.time=choice(lighting.time,'day',['day','dusk','night'],'Lighting time');
    for(const key of ['interior','exterior','landscape'])state.lighting[key]=boolean(lighting[key],true,`${key} lighting`);
    const presentation=raw.presentation===undefined?{}:object(raw.presentation,'Presentation');
    state.presentation={wallFinish:choice(presentation.wallFinish,'steel',['steel','timber','drywall'],'Wall finish'),framing:choice(presentation.framing,'timber',['timber','steel'],'Framing material'),floor:choice(presentation.floor,'polished',['polished','matte'],'Floor finish'),doorsOpen:boolean(presentation.doorsOpen,true,'Open doors'),roofVisible:boolean(presentation.roofVisible,true,'Show roof'),exposure:number(presentation.exposure,1,.3,2.5,'Exposure'),lightTemperature:number(presentation.lightTemperature,3200,2700,6500,'Light temperature'),lightIntensity:number(presentation.lightIntensity,1,.25,2.5,'Light intensity'),shadowSoftness:choice(presentation.shadowSoftness,'soft',['soft','crisp'],'Shadow softness'),assets:choice(presentation.assets,'detailed',['detailed','procedural'],'Asset detail'),cameras:[]};
    if(presentation.cameras!==undefined&&!Array.isArray(presentation.cameras))throw Error('Saved cameras must be a list.');
    if((presentation.cameras||[]).length>8)throw Error('Keep at most 8 saved cameras.');
    state.presentation.cameras=(presentation.cameras||[]).map(c=>{object(c,'Saved camera');const vector=(v,label)=>{if(!Array.isArray(v)||v.length!==3||v.some(n=>typeof n!=='number'||!Number.isFinite(n)))throw Error(label+' must have three coordinates.');return v.map(n=>number(n,undefined,-5000,5000,label));};return{name:text(c.name,'Camera',50,'Camera name'),position:vector(c.position,'Camera position'),target:vector(c.target,'Camera target'),fov:number(c.fov,50,20,100,'Camera lens')};});
    const layers = raw.layers === undefined ? {} : object(raw.layers, 'Layers');
    for (const {id} of LAYERS) {
      const source = layers[id] === undefined ? {} : object(layers[id], `${id} layer`);
      state.layers[id] = {
        visible: boolean(source.visible, true, `${id} layer visibility`),
        locked: boolean(source.locked, false, `${id} layer lock`)
      };
    }
    const measurements = raw.measurements === undefined ? [] : raw.measurements;
    if (!Array.isArray(measurements) || measurements.length > 100) throw new Error('Measurements must be a list of at most 100 entries.');
    const measurementIds = new Set();
    state.measurements = measurements.map((entry,i) => {
      object(entry, `Measurement ${i + 1}`);
      const id = text(entry.id, '', 60, 'Measurement ID');
      if (!id.trim() || measurementIds.has(id)) throw new Error('Measurement IDs must be nonempty and unique.');
      measurementIds.add(id);
      const measurement = {id};
      for (const key of ['x1','y1','x2','y2']) {
        if (entry[key] === undefined) throw new Error(`Measurement ${key} is required.`);
        measurement[key] = number(entry[key], 0, -1000, 1000, `Measurement ${key}`);
      }
      measurement.label = text(entry.label, '', 100, 'Measurement label');
      return measurement;
    });
    const leanTos = raw.leanTos === undefined ? {} : object(raw.leanTos, 'Extensions');
    for (const wall of WALLS) {
      const source = leanTos[wall] === undefined ? {} : object(leanTos[wall], `${wall} extension`);
      const ref = base.leanTos[wall];
      const lean = {
        enabled: boolean(source.enabled, ref.enabled, `${wall} extension enabled`),
        depth: number(source.depth, ref.depth, 4, 30, `${wall} extension depth`),
        drop: number(source.drop, ref.drop, 0, 5, `${wall} extension drop`),
        pitch: number(source.pitch, ref.pitch, 1, 6, `${wall} extension pitch`),
        inset: number(source.inset, ref.inset, 0, wallLength(state, wall) / 2 - 2, `${wall} extension inset`),
        enclosed: boolean(source.enclosed, ref.enclosed, `${wall} extension enclosure`)
      };
      if (lean.enabled && state.wallHeight - lean.drop - lean.depth * lean.pitch / 12 < 4)
        throw new Error(`${wall} extension roof must leave at least 4 ft of outer clearance. Reduce depth, pitch, or drop.`);
      state.leanTos[wall] = lean;
    }
    const porches=raw.porches===undefined?{}:object(raw.porches,'Porches');
    for(const wall of WALLS){
      const source=porches[wall]===undefined?{}:object(porches[wall],`${wall} porch`),ref=base.porches[wall];
      const porch={enabled:boolean(source.enabled,false,`${wall} porch enabled`),depth:number(source.depth,ref.depth,4,20,`${wall} porch depth`),drop:number(source.drop,ref.drop,0,4,`${wall} porch drop`),pitch:number(source.pitch,ref.pitch,1,4,`${wall} porch pitch`),inset:number(source.inset,0,0,wallLength(state,wall)/2-2,`${wall} porch inset`),railing:boolean(source.railing,false,`${wall} porch railing`)};
      if(porch.enabled&&state.leanTos[wall].enabled)throw new Error(`${wall} porch and lean-to cannot share the same wall. Disable one first.`);
      if(porch.enabled&&state.wallHeight-porch.drop-porch.depth*porch.pitch/12<6.5)throw new Error(`${wall} porch roof must leave at least 6.5 ft of outer headroom. Reduce depth, pitch, or drop.`);
      state.porches[wall]=porch;
    }
    const corners=raw.porchCorners===undefined?{}:object(raw.porchCorners,'Porch corners');
    for(const key of ['ne','nw','se','sw'])state.porchCorners[key]=boolean(corners[key],true,`${key} porch corner`);
    const loft=raw.loft===undefined?{}:object(raw.loft,'Loft');
    const loftWidth=Math.min(20,state.shopW-4),loftDepth=Math.min(16,state.shopD-4);
    state.loft={enabled:boolean(loft.enabled,false,'Enable loft'),x:number(loft.x,2,0,200,'Loft X'),y:number(loft.y,state.shopD-loftDepth-2,0,300,'Loft Y'),width:number(loft.width,loftWidth,8,200,'Loft width'),depth:number(loft.depth,loftDepth,8,300,'Loft depth'),elevation:number(loft.elevation,9,8,16,'Loft elevation'),roomHeight:number(loft.roomHeight,7.5,6.5,12,'Upper room height'),room:choice(loft.room,'office',['office','lounge','open'],'Upper room'),stairs:choice(loft.stairs,'right',['left','right'],'Stair side'),railing:choice(loft.railing,'glass',['glass','steel'],'Loft railing'),furnishingMode:choice(loft.furnishingMode,'automatic',['automatic','custom'],'Loft furnishings')};
    if(state.loft.enabled){const l=state.loft,run=Math.ceil(l.elevation/.6)*.8;if(l.x+l.width>state.shopW||l.y+l.depth>state.shopD||l.y-run<0)throw Error('Loft platform and stairs must fit inside the building. Move it back or reduce its size.');if(l.elevation+l.roomHeight+.8>state.wallHeight)throw Error('Raise the wall height to at least '+(l.elevation+l.roomHeight+.8).toFixed(1)+' ft for the loft and upper room.');}
    const items = input.items.map((rawItem, i) => {
      object(rawItem, `Object ${i + 1}`);
      if (!TYPES.has(rawItem.t)) throw new Error(`Object ${i + 1} has an unknown type.`);
      let item = {
        t: rawItem.t,
        x: number(rawItem.x, 2, -1000, 1000, 'Object x'), y: number(rawItem.y, 2, -1000, 1000, 'Object y'),
        w: number(rawItem.w, 10, .1, 500, 'Object width'), h: number(rawItem.h, 10, .1, 500, 'Object length'),
        layer: choice(rawItem.layer, OUTSIDE.has(rawItem.t) ? 'property' : 'building', ['building', 'property'], 'Object layer'),
        text: text(rawItem.text, '', 500, 'Sign text'), name: text(rawItem.name, '', 120, 'Object name'),
        color: color(rawItem.color, '#5fa8ff', 'Object color')
      };
      if (item.t === 'door' || item.t === 'window') {
        item = placeOpening({ ...item, wall: rawItem.wall, offset: rawItem.offset,
          openingWidth: rawItem.openingWidth, openingHeight: rawItem.openingHeight, sill: rawItem.sill }, state);
        item.layer = 'building';
      }
      if(rawItem.floor!==undefined&&rawItem.floor!=='ground'){choice(rawItem.floor,undefined,['upper'],'Item floor');const fitted=placeUpper({state},item),l=state.loft;if(item.x<l.x-1e-7||item.y<l.y-1e-7||item.x+item.w>l.x+l.width+1e-7||item.y+item.h>l.y+l.depth+1e-7)throw new Error('Upper furniture must fit inside the loft footprint.');item=fitted;}
      if (rawItem.group !== undefined) item.group = choice(rawItem.group, undefined, OBJECT_GROUPS, 'Object group');
      return item;
    });
    return { version: 2, state, items };
  }
  function updateBuilding(doc, patch) {
    const previous = normalize(doc);
    object(patch, 'Building changes');
    const raw = { ...previous.state, ...patch };
    if (patch.colors !== undefined) raw.colors = { ...previous.state.colors, ...object(patch.colors, 'Colors') };
    if (patch.cost !== undefined) raw.cost = { ...previous.state.cost, ...object(patch.cost, 'Cost assumptions') };
    if(patch.lighting!==undefined)raw.lighting={...previous.state.lighting,...object(patch.lighting,'Lighting')};
    if(patch.loft!==undefined)raw.loft={...previous.state.loft,...object(patch.loft,'Loft')};
    if(patch.presentation!==undefined)raw.presentation={...previous.state.presentation,...object(patch.presentation,'Presentation')};
    if(patch.porchCorners!==undefined)raw.porchCorners={...previous.state.porchCorners,...object(patch.porchCorners,'Porch corners')};
    if(patch.porches!==undefined){object(patch.porches,'Porches');raw.porches=Object.fromEntries(WALLS.map(wall=>[wall,{...previous.state.porches[wall],...(patch.porches[wall]===undefined?{}:object(patch.porches[wall],`${wall} porch`))}]));}
    if (patch.layers !== undefined) {
      object(patch.layers, 'Layers');
      raw.layers = Object.fromEntries(LAYERS.map(({id}) => [id, {
        ...previous.state.layers[id],
        ...(patch.layers[id] === undefined ? {} : object(patch.layers[id], `${id} layer`))
      }]));
    }
    if (patch.leanTos !== undefined) {
      object(patch.leanTos, 'Extensions');
      raw.leanTos = Object.fromEntries(WALLS.map(wall => [wall, { ...previous.state.leanTos[wall], ...(patch.leanTos[wall] === undefined ? {} : object(patch.leanTos[wall], `${wall} extension`)) }]));
    }
    // Validate the requested shell first, then reconcile openings to the new dimensions.
    const state = normalize({ state: raw, items: [] }).state;
    const items = previous.items.map(item => {
      if(item.floor==='upper')return placeUpper({state},{...item,x:item.x+state.loft.x-previous.state.loft.x,y:item.y+state.loft.y-previous.state.loft.y});
      if (item.t !== 'door' && item.t !== 'window') return item;
      const width = Math.min(item.openingWidth, wallLength(state, item.wall));
      const height = Math.min(item.openingHeight, state.wallHeight);
      return placeOpening({ ...item, openingWidth: width, openingHeight: height, sill: Math.min(item.sill, state.wallHeight - height) }, state);
    });
    return normalize({ version: 2, state, items });
  }
  function loftLayout(doc){const l=doc.state.loft;if(!l?.enabled)return null;const steps=Math.ceil(l.elevation/.6),run=steps*.8;return{x:l.x,y:l.y,w:l.width,d:l.depth,elevation:l.elevation,roomHeight:l.roomHeight,room:l.room,railing:l.railing,stairs:{x:l.stairs==='left'?l.x:l.x+l.width-3.5,y:l.y-run,w:3.5,d:run,h:run,steps},posts:[[l.x+.2,l.y+.2],[l.x+l.width-.2,l.y+.2],[l.x+.2,l.y+l.depth-.2],[l.x+l.width-.2,l.y+l.depth-.2]]};}
  function customizeLoft(doc){
    const next=normalize(doc),l=next.state.loft;if(!l.enabled)throw new Error('Enable a loft before customizing upstairs.');
    if(l.furnishingMode==='custom')return next;l.furnishingMode='custom';
    const add=(t,name,x,y,w,h,color)=>next.items.push(placeUpper(next,{t,name,x,y,w,h,color,layer:'building',group:'rooms',floor:'upper'}));
    if(l.room==='office'){
      const w=Math.min(6,l.width*.4),h=Math.min(3,l.depth*.25),dx=l.x+l.width*.2,dy=l.y+l.depth*.65;
      add('desk','Upstairs desk',dx,dy,w,h,'#a68a64');add('chair','Desk chair',dx+w*.45-1.2,dy-2.8,2.4,2.4,'#405058');
    }else if(l.room==='lounge'){
      add('couch','Upstairs sofa',l.x+.5,l.y+l.depth*.28,Math.min(8,l.width*.52),Math.min(4,l.depth*.3),'#886a50');
      add('bar','Upstairs kitchenette',l.x+l.width*.52,l.y+l.depth*.7,l.width*.43,l.depth*.25,'#8c7352');
      add('table','Coffee table',l.x+l.width*.25,l.y+l.depth*.5,Math.min(4,l.width*.3),Math.min(2,l.depth*.2),'#a18a66');
    }
    return normalize(next);
  }
  function createHistory(initial, limit = 60) {
    if (!Number.isInteger(limit) || limit < 2 || limit > 500) throw new Error('History size must be an integer from 2 to 500.');
    let entries = [normalize(initial)], index = 0;
    return {
      get current() { return clone(entries[index]); },
      get canUndo() { return index > 0; }, get canRedo() { return index < entries.length - 1; },
      commit(doc) {
        const next = normalize(doc);
        if (JSON.stringify(next) === JSON.stringify(entries[index])) return clone(entries[index]);
        entries = entries.slice(0, index + 1); entries.push(next);
        if (entries.length > limit) entries.shift();
        index = entries.length - 1;
        return clone(entries[index]);
      },
      undo() { index = Math.max(0, index - 1); return clone(entries[index]); },
      redo() { index = Math.min(entries.length - 1, index + 1); return clone(entries[index]); }
    };
  }
  function encode(doc) {
    const json = JSON.stringify(normalize(doc));
    let token;
    if (typeof Buffer !== 'undefined') token = Buffer.from(json, 'utf8').toString('base64url');
    else {
      const bytes = new TextEncoder().encode(json);
      let binary = ''; for (const b of bytes) binary += String.fromCharCode(b);
      token = btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
    }
    if (token.length > MAX_TOKEN) throw new Error('Design is too large for a share link. Export a JSON file instead.');
    return token;
  }
  function decode(token) {
    if (typeof token !== 'string' || !token.length || token.length > MAX_TOKEN || !/^[A-Za-z0-9_-]+$/.test(token)) throw new Error('Share link is invalid or too large.');
    try {
      let json;
      if (typeof Buffer !== 'undefined') json = new TextDecoder('utf-8', { fatal: true }).decode(Buffer.from(token, 'base64url'));
      else {
        const binary = atob(token.replace(/-/g, '+').replace(/_/g, '/'));
        json = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(binary, c => c.charCodeAt(0)));
      }
      return normalize(JSON.parse(json));
    } catch (error) { throw new Error(`Cannot open share link: ${error.message}`); }
  }
  return { defaults, normalize, loftLayout, itemElevation, placeUpper, customizeLoft, UPPER_TYPES, placeOpening, updateBuilding, createHistory, encode, decode, LAYERS, layerKey, isVisible, isLocked };
});
