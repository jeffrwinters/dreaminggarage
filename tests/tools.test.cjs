const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
// These tests fail until the new interaction helpers exist. They exercise real
// coordinate conversion and input routing rather than canvas mocks.
const source=fs.existsSync('designer-tools.js')?fs.readFileSync('designer-tools.js','utf8'):'';
const box={module:{exports:{}}};vm.runInNewContext(source,box);
const T=box.module.exports;
test('pointer position converts through fit, pan and zoom',()=>{
  assert.equal(typeof T.planPoint,'function');
  const p=T.planPoint(260,180,{scale:5,x:110,y:80});
  assert.equal(p.x,30);assert.equal(p.y,20);
});
test('shortcuts never intercept form fields or editable text',()=>{
  assert.equal(typeof T.shortcut,'function');
  assert.equal(T.shortcut({key:'z',ctrlKey:true,target:{tagName:'INPUT'}}),null);
  assert.equal(T.shortcut({key:'Delete',target:{isContentEditable:true}}),null);
  assert.equal(T.shortcut({key:'z',ctrlKey:true,target:{tagName:'CANVAS'}}),'undo');
  assert.equal(T.shortcut({key:'z',ctrlKey:true,shiftKey:true,target:{}}),'redo');
  assert.equal(T.shortcut({key:'s',metaKey:true,target:{}}),'save');
});
test('polygon picking rejects empty space and accepts visible object',()=>{
  assert.equal(typeof T.inPolygon,'function');
  const square=[{x:0,y:0},{x:10,y:0},{x:10,y:10},{x:0,y:10}];
  assert.equal(T.inPolygon({x:5,y:5},square),true);
  assert.equal(T.inPolygon({x:15,y:5},square),false);
});
test('storage exceptions become a visible failure result',()=>{
  assert.equal(typeof T.store,'function');
  const result=T.store({setItem(){throw Error('Quota exceeded')}},'design','data');
  assert.equal(result.ok,false);assert.match(result.error,/Quota exceeded/);
});
