const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const M=require('../designer-model.js');
const T=require('../designer-tools.js');
// Minimal DOM host: exercise the real workspace command handlers and model,
// with only the canvas/OS boundary replaced. No test hooks in production code.
function workspace({doc,hash='',storageError=false}={}){
  const elements=new Map(),handlers={};let saved=doc?JSON.stringify(doc):null,lastView,lastDoc;
  const classes=()=>{const set=new Set();return{add:k=>set.add(k),remove:k=>set.delete(k),toggle(k,v){if(v===undefined)v=!set.has(k);v?set.add(k):set.delete(k);},contains:k=>set.has(k)};};
  function element(id){if(!elements.has(id))elements.set(id,{id,innerHTML:'',textContent:'',hidden:false,value:'',style:{},dataset:{},classList:classes(),handlers:{},addEventListener(k,fn){this.handlers[k]=fn;},querySelector(){return null;},getBoundingClientRect(){return{width:1000,height:700,left:0,top:0};},getContext(){return{};},focus(){},setAttribute(){},setPointerCapture(){}});return elements.get(id);}
  const location={hash,href:'http://localhost/dreamer.html'+hash};
  const browserHistory={replaceState(_a,_b,url){const u=new URL(url,location.href);location.href=u.href;location.hash=u.hash;}};
  const context={GarageModel:M,GarageTools:T,GarageScene:{render(_ctx,_cv,_doc,view){lastView={...view};lastDoc=JSON.parse(JSON.stringify(_doc));return{hits:[]};}},document:{getElementById:element,querySelectorAll(){return[];},addEventListener(k,fn){handlers[k]=fn;}},localStorage:{getItem(){return saved;},setItem(_key,value){if(storageError)throw Error('No storage');saved=value;}},location,history:browserHistory,URL,URLSearchParams,ResizeObserver:class{observe(){}},setTimeout(){return 0;},clearTimeout(){},FormData:class{constructor(form){this.data=form.values;}get(k){return this.data[k]??null;}has(k){return Object.hasOwn(this.data,k);}}};
  vm.runInNewContext(fs.readFileSync('designer.js','utf8'),context);
  return{elements,location,input(name,value){element(name).value=value;},async importFile(file){await element('import-file').handlers.change({target:{files:[file],value:'selected'}});},get saved(){return saved&&JSON.parse(saved);},get doc(){return lastDoc;},get view(){return lastView;},async click(action,value){await handlers.click({target:{closest(selector){return selector==='[data-action]'?{dataset:{action,value}}:null;}}});},submit(type,values){element('panel').handlers.submit({preventDefault(){},target:{dataset:{form:type},values}});}};
}
test('a saved edit to a shared document survives reload instead of replaying the original URL',async()=>{
  const w=workspace({hash:'#design='+M.encode(M.defaults())});
  await w.click('footprint','50,80');
  assert.equal(w.saved.state.shopW,50);
  assert.equal(new URLSearchParams(w.location.hash.slice(1)).has('design'),false);
  const reloaded=workspace({doc:w.saved,hash:w.location.hash});
  assert.match(reloaded.elements.get('dimensions').textContent,/50′ × 80′/);
});
test('failed storage keeps shared source URL and reports the design is not saved',async()=>{
  const hash='#design='+M.encode(M.defaults()),w=workspace({hash,storageError:true});
  await w.click('footprint','50,80');assert.equal(w.location.hash,hash);
  assert.match(w.elements.get('save-status').textContent,/Not saved/);
  assert.match(w.elements.get('dimensions').textContent,/50′ × 80′/);
});
test('named camera presets face their corresponding building wall',async()=>{
  const w=workspace();
  for(const [name,yaw]of [['front',Math.PI],['right',Math.PI/2],['back',0],['left',Math.PI*1.5]]){
    await w.click('preset',name);assert.equal(w.view.yaw,yaw,name);
  }
});
test('opening inspector default numeric values satisfy their native step constraints',async()=>{
  const w=workspace();await w.click('select','0');const html=w.elements.get('panel').innerHTML;
  const fields=[...html.matchAll(/<input\b([^>]+)>/g)];let count=0;
  for(const [,attrs]of fields){if(!attrs.includes('type="number"'))continue;const attr=k=>new RegExp(`${k}="([^"]*)"`).exec(attrs)?.[1],step=attr('step');if(!step||step==='any')continue;count++;const ratio=(Number(attr('value'))-Number(attr('min')||0))/Number(step);assert.ok(Math.abs(ratio-Math.round(ratio))<1e-8,attrs);}
  assert.ok(fields.length>=5);
});
test('label preference is reflected immediately and restored with the saved document',()=>{
  const w=workspace();w.submit('building',{shopW:'40',shopD:'60',wallHeight:'12',roofType:'gabled',roofPitch:'4',snap:'on',labels:'on'});
  assert.equal(w.saved.state.labels,true);assert.equal(w.view.labels,true);
  assert.match(w.elements.get('panel').innerHTML,/name="labels" type="checkbox" checked/);
  assert.equal(workspace({doc:w.saved}).view.labels,true);
});
test('opening changes are atomic and preserve precise wall placement through undo and redo',async()=>{
  const w=workspace();await w.click('select','0');
  const input={name:'Left door',color:'#aabbcc',wall:'west',openingWidth:'14',openingHeight:'10',offset:'12'};
  w.submit('item',input);assert.equal(w.doc.items[0].wall,'west');assert.equal(w.doc.items[0].y,12);assert.equal(w.doc.items[0].h,14);
  w.submit('item',{...input,openingWidth:'800'});assert.equal(w.doc.items[0].h,14);
  await w.click('undo');assert.equal(w.doc.items[0].wall,'north');
  await w.click('redo');assert.equal(w.doc.items[0].wall,'west');
});
test('duplicating rotating and deleting an object can each be undone',async()=>{
  const w=workspace();await w.click('select','4');
  await w.click('duplicate');assert.equal(w.doc.items.length,9);assert.match(w.doc.items[8].name,/copy/);
  await w.click('rotate');assert.equal(w.doc.items[8].w,16);assert.equal(w.doc.items[8].h,8);
  await w.click('delete');assert.equal(w.doc.items.length,8);
  await w.click('undo');assert.equal(w.doc.items.length,9);assert.equal(w.doc.items[8].w,16);
  await w.click('undo');assert.equal(w.doc.items[8].w,8);
});
test('hostile item names stay text and never become executable inspector markup',async()=>{
  const w=workspace();await w.click('select','4');w.submit('item',{name:'<img src=x onerror=alert(1)>',color:'#112233',w:'8',h:'16',x:'5',y:'5',layer:'building'});
  assert.doesNotMatch(w.elements.get('panel').innerHTML,/<img src=x/);assert.match(w.elements.get('panel').innerHTML,/&lt;img/);
});
test('paste import migrates a legacy design and malformed input leaves work untouched',async()=>{
  const w=workspace(),legacy=fs.readFileSync('tests/fixtures/legacy-layout.json','utf8');
  w.input('import-text',legacy);await w.click('import-paste');assert.equal(w.doc.state.shopW,50);assert.equal(w.doc.items[0].name,'Legacy car');
  w.input('import-text','{"state":');await w.click('import-paste');assert.equal(w.doc.state.shopW,50);
  await w.click('undo');assert.equal(w.doc.state.shopW,40);
});
test('file import validates before replacement and rejects oversized uploads',async()=>{
  const w=workspace(),previous=JSON.stringify(w.doc);
  await w.importFile({size:50,text:async()=>'{"bad":true}'});assert.equal(JSON.stringify(w.doc),previous);
  await w.importFile({size:1500001,text:async()=>{throw Error('Must not read')}});assert.equal(JSON.stringify(w.doc),previous);
  await w.importFile({size:500,text:async()=>fs.readFileSync('tests/fixtures/legacy-layout.json','utf8')});assert.equal(w.doc.state.shopW,50);
});
test('a rejected duplicate at the object limit keeps the original selection editable',async()=>{
  const doc=M.defaults();doc.items=Array.from({length:500},()=>({t:'car',x:5,y:5,w:8,h:16}));
  const w=workspace({doc});await w.click('select','0');await w.click('duplicate');assert.equal(w.doc.items.length,500);
  await w.click('rotate');assert.equal(w.doc.items[0].w,16);
});
