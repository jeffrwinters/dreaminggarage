const fs=require('node:fs');
const vm=require('node:vm');
const M=require('../designer-model.js');
const T=require('../designer-tools.js');
// Minimal DOM host: exercise the real workspace command handlers and model,
// with only the canvas/OS boundary replaced. No test hooks in production code.
function workspace({doc,hash='',storageError=false}={}){
  const elements=new Map(),handlers={};const context2d=new Proxy({}, {get(obj,key){if(key==='measureText')return text=>({width:String(text).length*6});if(key==='createLinearGradient')return()=>({addColorStop(){}});return obj[key]||(()=>{});},set(obj,key,value){obj[key]=value;return true;}});let saved=doc?JSON.stringify(doc):null,lastView,lastDoc;
  const classes=()=>{const set=new Set();return{add:k=>set.add(k),remove:k=>set.delete(k),toggle(k,v){if(v===undefined)v=!set.has(k);v?set.add(k):set.delete(k);},contains:k=>set.has(k)};};
  function element(id){if(!elements.has(id))elements.set(id,{id,innerHTML:'',textContent:'',hidden:false,value:'',style:{},dataset:{},classList:classes(),handlers:{},addEventListener(k,fn){this.handlers[k]=fn;},querySelector(){return null;},getBoundingClientRect(){return{width:1000,height:700,left:0,top:0};},getContext(){return context2d;},focus(){},setAttribute(){},setPointerCapture(){}});return elements.get(id);}
  const location={hash,href:'http://localhost/dreamer.html'+hash};
  const browserHistory={replaceState(_a,_b,url){const u=new URL(url,location.href);location.href=u.href;location.hash=u.hash;}};
  const context={GarageModel:M,GarageTools:T,GaragePlanning:require('../designer-planning.js'),GarageStarters:require('../designer-starters.js'),GaragePanels:require('../designer-panels.js'),GarageScene:{render(_ctx,_cv,_doc,view){lastView={...view};lastDoc=JSON.parse(JSON.stringify(_doc));return{hits:[]};}},document:{getElementById:element,querySelectorAll(){return[];},addEventListener(k,fn){handlers[k]=fn;}},localStorage:{getItem(){return saved;},setItem(_key,value){if(storageError)throw Error('No storage');saved=value;}},location,history:browserHistory,URL,URLSearchParams,ResizeObserver:class{observe(){}},setTimeout(){return 0;},clearTimeout(){},FormData:class{constructor(form){this.data=form.values;}get(k){return this.data[k]??null;}has(k){return Object.hasOwn(this.data,k);}}};
  vm.runInNewContext(fs.readFileSync('designer.js','utf8'),context);
  return{elements,location,pointer(type,x,y,id=1){element('canvas').handlers[type]({pointerId:id,clientX:x,clientY:y,button:0});},key(key){handlers.keydown({key,target:{tagName:'CANVAS'},preventDefault(){}});},input(name,value){element(name).value=value;},async importFile(file){await element('import-file').handlers.change({target:{files:[file],value:'selected'}});},get saved(){return saved&&JSON.parse(saved);},get doc(){return lastDoc;},get view(){return lastView;},async click(action,value){await handlers.click({target:{closest(selector){return selector==='[data-action]'?{dataset:{action,value}}:null;}}});},submit(type,values){element('panel').handlers.submit({preventDefault(){},target:{dataset:{form:type},values}});}};
}

module.exports={workspace};
