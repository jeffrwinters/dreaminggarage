const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const M=require('../designer-model.js');
const S=fs.existsSync(require.resolve('../designer-model.js').replace('designer-model.js','designer-starters.js'))?require('../designer-starters.js'):{};
const opening=o=>['door','window'].includes(o.t);
const overlaps=(a,b)=>a.x<b.x+b.w&&b.x<a.x+a.w&&a.y<b.y+b.h&&b.y<a.y+a.h;
function fits(doc){
  assert.deepEqual(M.normalize(doc),doc);
  const items=doc.items.filter(o=>!opening(o));
  for(const o of items){assert.ok(o.x>=1&&o.y>=4,`${o.name} has front/wall clearance`);assert.ok(o.x+o.w<=doc.state.shopW-1,`${o.name} fits width`);assert.ok(o.y+o.h<=doc.state.shopD-1,`${o.name} fits depth`);}
  for(let i=0;i<items.length;i++)for(let j=i+1;j<items.length;j++)assert.equal(overlaps(items[i],items[j]),false,`${items[i].name} overlaps ${items[j].name}`);
  const openings=doc.items.filter(opening);
  for(let i=0;i<openings.length;i++)for(let j=i+1;j<openings.length;j++){const a=openings[i],b=openings[j];if(a.wall===b.wall)assert.ok(a.offset+a.openingWidth<=b.offset||b.offset+b.openingWidth<=a.offset,'openings do not overlap');}
}
test('five named curated starters validate, fit and match metadata',()=>{
  assert.equal(typeof S.list,'function');assert.equal(typeof S.get,'function');
  const list=S.list();assert.equal(list.length,5);assert.equal(new Set(list.map(v=>v.id)).size,5);
  for(const entry of list){assert.ok(entry.title&&entry.description&&entry.tags.length);const doc=S.get(entry.id);fits(doc);assert.equal(doc.state.shopW,entry.width);assert.equal(doc.state.shopD,entry.depth);}
});
test('curated documents and metadata are independent and unknown ids reject',()=>{
  const first=S.list()[0],a=S.get(first.id);a.state.colors.wall='#000000';a.items[0].name='Changed';
  assert.notEqual(S.get(first.id).items[0].name,'Changed');assert.notEqual(S.get(first.id).state.colors.wall,'#000000');
  first.tags.push('Changed');first.title='Changed';assert.notEqual(S.list()[0].title,'Changed');assert.equal(S.list()[0].tags.includes('Changed'),false);
  assert.throws(()=>S.get('missing'),/starter/i);
});
test('blank requirements yield a 30 by 40 shell with reasons and assumptions',()=>{
  const result=S.suggest({cars:0,boatLength:0,lift:false,woodshop:false,office:false,bath:false,lounge:false});
  fits(result.document);assert.equal(result.document.state.shopW,30);assert.equal(result.document.state.shopD,40);assert.ok(result.title&&result.reasons.length&&result.assumptions.length);
  assert.equal(result.document.items.filter(o=>!opening(o)).length,0);
});
test('wizard meets requested capacity and keeps all combinations within a comfortable shell',()=>{
  for(const cars of [0,1,2,8])for(const boatLength of [0,.01,30,50])for(let mask=0;mask<32;mask++){
    const requirements={cars,boatLength,...Object.fromEntries(['lift','woodshop','office','bath','lounge'].map((k,i)=>[k,!!(mask&(1<<i))]))};
    const before=JSON.stringify(requirements),result=S.suggest(requirements),doc=result.document;fits(doc);
    assert.equal(doc.state.shopW%10,0);assert.equal(doc.state.shopD%10,0);assert.equal(doc.items.filter(o=>o.t==='car').length,cars);
    assert.equal(doc.items.filter(o=>o.t==='wakeboat').length,boatLength>0?1:0);
    for(const [flag,type] of [['lift','lift'],['woodshop','tablesaw'],['office','office'],['bath','bath'],['lounge','couch']])assert.equal(doc.items.some(o=>o.t===type),requirements[flag]);
    assert.ok(result.reasons.length&&result.assumptions.length);assert.equal(JSON.stringify(requirements),before);
  }
});
test('wizard rejects malformed values instead of coercing or silently dropping requirements',()=>{
  for(const invalid of [null,[],2,{cars:-1},{cars:9},{cars:1.5},{cars:'2'},{boatLength:-1},{boatLength:51},{boatLength:Infinity},{boatLength:NaN},{boatLength:'30'},...['lift','woodshop','office','bath','lounge'].map(k=>({[k]:'yes'}))])assert.throws(()=>S.suggest(invalid),Error);
});
test('suggestions are deterministic and returned documents do not share defaults',()=>{
  const r={cars:2,lift:true,boatLength:25,office:true},a=S.suggest(r),b=S.suggest(r);assert.deepEqual(a,b);a.document.items[0].name='Changed';a.assumptions.push('Changed');assert.deepEqual(S.suggest(r),b);
});
