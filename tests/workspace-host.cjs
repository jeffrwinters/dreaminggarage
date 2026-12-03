const fs=require('node:fs');
const vm=require('node:vm');
const M=require('../designer-model.js'),T=require('../designer-tools.js');
const Library=require('../designer-library.js'),Walk=require('../designer-walk.js');
// Exercise real workspace commands and models with only DOM/OS boundaries replaced.
function workspace({doc,hash='',storageError=false,hitIndex=-1}={}){
  const elements=new Map(),handlers={},windowHandlers={},frames=new Map(),stored=new Map();let frameId=0,lastView,lastDoc,lastCamera;
  if(doc)stored.set('gd_designer_v2',JSON.stringify(doc));
  const storage={getItem:key=>stored.get(key)??null,setItem(key,value){if(storageError)throw Error('No storage');stored.set(key,value);}};
  const context2d=new Proxy({}, {get(obj,key){if(key==='measureText')return text=>({width:String(text).length*6});if(key==='createLinearGradient'||key==='createRadialGradient')return()=>({addColorStop(){}});return obj[key]||(()=>{});},set(obj,key,value){obj[key]=value;return true;}});
  const classes=()=>{const set=new Set();return{add:k=>set.add(k),remove:k=>set.delete(k),toggle(k,v){if(v===undefined)v=!set.has(k);v?set.add(k):set.delete(k);},contains:k=>set.has(k)};};
  function element(id){if(!elements.has(id))elements.set(id,{id,innerHTML:'',textContent:'',hidden:false,value:'',style:{},dataset:{},classList:classes(),handlers:{},addEventListener(k,fn){this.handlers[k]=fn;},querySelector(){return null;},getBoundingClientRect(){return{width:1000,height:700,left:0,top:0};},getContext(){return context2d;},focus(){},setAttribute(){},setPointerCapture(){}});return elements.get(id);}
  const location={hash,href:'http://localhost/dreamer.html'+hash};
  const browserHistory={replaceState(_a,_b,url){const u=new URL(url,location.href);location.href=u.href;location.hash=u.hash;}};
  const context={
    GarageModel:M,GarageTools:T,GaragePlanning:require('../designer-planning.js'),GarageStarters:require('../designer-starters.js'),GaragePanels:require('../designer-panels.js'),GarageExperiencePanels:require('../designer-experience-panels.js'),GarageLibrary:Library,GarageLoft:require('../designer-loft.js'),
    GarageWalk:{...Walk,render(ctx,canvas,doc,camera){lastCamera={...camera};lastDoc=JSON.parse(JSON.stringify(doc));return Walk.render(ctx,canvas,doc,camera);}},
    GarageScene:{render(_ctx,_cv,_doc,view){lastView={...view};lastDoc=JSON.parse(JSON.stringify(_doc));return{scale:10,hits:hitIndex<0?[]:[{index:hitIndex,points:[{x:100,y:100},{x:220,y:100},{x:220,y:220},{x:100,y:220}]}]};}},
    document:{activeElement:{tagName:'BODY'},hidden:false,getElementById:element,querySelectorAll(){return[];},addEventListener(k,fn){handlers[k]=fn;}},localStorage:storage,location,history:browserHistory,URL,URLSearchParams,
    ResizeObserver:class{observe(){}},setTimeout(){return 0;},clearTimeout(){},requestAnimationFrame(fn){frames.set(++frameId,fn);return frameId;},cancelAnimationFrame(id){frames.delete(id);},addEventListener(name,fn){windowHandlers[name]=fn;},
    FormData:class{constructor(form){this.data=form.values;}get(k){return this.data[k]??null;}has(k){return Object.hasOwn(this.data,k);}}
  };
  vm.runInNewContext(fs.readFileSync('designer.js','utf8'),context);
  return{
    elements,location,storage,camera:()=>lastCamera,records:(archived=false)=>Library.create(storage).list({archived}),
    frame(time){const callbacks=[...frames.values()];frames.clear();callbacks.forEach(fn=>fn(time));},blur(){windowHandlers.blur?.();},
    pointer(type,x,y,id=1){element('canvas').handlers[type]({pointerId:id,clientX:x,clientY:y,button:0});},
    key(key,target={tagName:'CANVAS'}){handlers.keydown({key,target,preventDefault(){}});},keyup(key){handlers.keyup?.({key});},input(name,value){element(name).value=value;},
    async importFile(file){await element('import-file').handlers.change({target:{files:[file],value:'selected'}});},
    get saved(){const raw=storage.getItem('gd_designer_v2');return raw&&JSON.parse(raw);},get doc(){return lastDoc;},get view(){return lastView;},
    async click(action,value){await handlers.click({target:{closest(selector){return selector==='[data-action]'?{dataset:{action,value}}:null;}}});},
    submit(type,values,id){element('panel').handlers.submit({preventDefault(){},target:{dataset:{form:type,id},values}});}
  };
}
module.exports={workspace};
