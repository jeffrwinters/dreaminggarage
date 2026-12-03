const {test}=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const M=require('../designer-model.js');
const L=fs.existsSync(require.resolve('../designer-model.js').replace('designer-model.js','designer-library.js'))?require('../designer-library.js'):{};
function fixture(){let value=null,writes=0,serial=0,tick=0;const storage={getItem(key){assert.equal(key,'gd_library_v1');return value;},setItem(key,next){assert.equal(key,'gd_library_v1');value=next;writes++;}};return{storage,create:()=>L.create(storage,{id:()=>`design-${++serial}`,now:()=>new Date(Date.UTC(2026,11,3,0,0,tick++)).toISOString()}),get value(){return value;},set value(next){value=next;},get writes(){return writes;}};}
test('named saves use one versioned key and return independent newest-first records',()=>{
  assert.equal(typeof L.create,'function');const f=fixture(),lib=f.create();assert.deepEqual(lib.list(),[]);
  const doc=M.defaults(),a=lib.save('  First garage  ',doc),b=lib.save('Second garage',doc);assert.equal(a.name,'First garage');assert.equal(a.archived,false);assert.equal(f.writes,2);assert.equal(JSON.parse(f.value).version,1);
  assert.deepEqual(lib.list().map(r=>r.id),[b.id,a.id]);doc.state.shopW=90;a.document.state.shopW=100;const list=lib.list();list[0].document.state.shopW=110;
  assert.equal(lib.load(a.id).state.shopW,40);assert.equal(lib.load(b.id).state.shopW,40);const loaded=lib.load(a.id);loaded.state.shopW=70;assert.equal(lib.load(a.id).state.shopW,40);
});
test('names are trimmed, bounded strings and case-insensitive duplicates cannot silently overwrite',()=>{
  const f=fixture(),lib=f.create(),a=lib.save('<img src=x onerror=alert(1)>',M.defaults());assert.equal(a.name,'<img src=x onerror=alert(1)>');
  lib.save('Dream Shop',M.defaults());const before=f.value;
  for(const name of ['dream shop',' DREAM SHOP '])assert.throws(()=>lib.save(name,M.defaults()),/name|rename/i);
  for(const name of ['', '   ',2,null,'a'.repeat(81)])assert.throws(()=>lib.save(name,M.defaults()),/name/i);
  assert.equal(f.value,before);assert.equal(lib.load(a.id).state.shopW,40);
});
test('only an explicit existing id permits overwrite and invalid changes do not write',()=>{
  const f=fixture(),lib=f.create(),a=lib.save('Original',M.defaults()),b=lib.save('Other',M.defaults());
  const doc=M.defaults();doc.state.shopW=50;const saved=lib.save('Renamed',doc,{id:a.id});assert.equal(saved.id,a.id);assert.equal(lib.load(a.id).state.shopW,50);assert.equal(lib.list().length,2);
  const before=f.value;
  for(const action of [()=>lib.save('Other',doc,{id:a.id}),()=>lib.save('New',doc,{id:'missing'}),()=>lib.save('New',doc,{id:''}),()=>lib.save('New',{state:{shopW:0},items:[]},{id:b.id}),()=>lib.rename('missing','X'),()=>lib.load('missing')])assert.throws(action,Error);
  assert.equal(f.value,before);
});
test('rename duplicate archive and restore retain documents and archived names remain reserved',()=>{
  const f=fixture(),lib=f.create(),a=lib.save('Garage',M.defaults()),copy=lib.duplicate(a.id,'Remix');assert.notEqual(copy.id,a.id);assert.deepEqual(copy.document,lib.load(a.id));
  assert.equal(lib.rename(copy.id,'  New direction ').name,'New direction');lib.archive(a.id);assert.deepEqual(lib.list().map(r=>r.id),[copy.id]);assert.deepEqual(lib.list({archived:true}).map(r=>r.id),[a.id]);assert.equal(lib.load(a.id).state.shopW,40);
  assert.throws(()=>lib.save('GARAGE',M.defaults()),/name|rename/i);assert.throws(()=>lib.rename(copy.id,'garage'),/name/i);lib.restore(a.id);assert.equal(lib.list().length,2);assert.equal(lib.list({archived:true}).length,0);
  assert.throws(()=>lib.archive('missing'),Error);assert.throws(()=>lib.restore('missing'),Error);
});
test('read and write failures preserve previous records and expose clear storage errors',()=>{
  const f=fixture(),lib=f.create(),a=lib.save('Safe',M.defaults()),before=f.value;f.storage.setItem=()=>{throw Error('Quota exceeded');};
  for(const action of [()=>lib.save('New',M.defaults()),()=>lib.save('Safe',M.defaults(),{id:a.id}),()=>lib.rename(a.id,'New name'),()=>lib.duplicate(a.id,'Copy'),()=>lib.archive(a.id),()=>lib.restore(a.id)]){assert.throws(action,/storage|save|library/i);assert.equal(f.value,before);}
  f.storage.getItem=()=>{throw Error('Access denied');};assert.throws(()=>lib.list(),/storage|read|library/i);assert.throws(()=>lib.save('New',M.defaults()),/storage|read|library/i);assert.equal(f.value,before);
});
test('malformed stored data is rejected without overwriting it',()=>{
  const f=fixture(),lib=f.create(),a=lib.save('Safe',M.defaults()),valid=JSON.parse(f.value);
  const bad=[ 'not json', 'null', '{}',JSON.stringify({...valid,version:2}),JSON.stringify({...valid,records:[a,a]}),JSON.stringify({...valid,records:[{...a,updatedAt:'yesterday'}]}),JSON.stringify({...valid,records:[{...a,archived:'false'}]}),JSON.stringify({...valid,records:[{...a,document:{state:{shopW:0},items:[]}}]}) ];
  for(const raw of bad){f.value=raw;const writes=f.writes;assert.throws(()=>lib.list(),/library|stored/i);assert.throws(()=>lib.save('New',M.defaults()),/library|stored/i);assert.equal(f.value,raw);assert.equal(f.writes,writes);}
});
test('capacity includes archives and existing records can still be updated',()=>{
  const f=fixture(),lib=f.create();assert.equal(L.MAX_RECORDS,50);for(let i=0;i<L.MAX_RECORDS;i++)lib.save(`Garage ${i}`,M.defaults());const first=lib.list().at(-1);lib.archive(first.id);const before=f.value;
  assert.throws(()=>lib.save('One too many',M.defaults()),/50|capacity|full/i);assert.throws(()=>lib.duplicate(first.id,'One too many'),/50|capacity|full/i);assert.equal(f.value,before);
  lib.rename(first.id,'Updated');lib.save('Updated',M.defaults(),{id:first.id});assert.equal(lib.list({archived:true}).length,1);
  const raw=JSON.parse(f.value);raw.records.push({...raw.records[0],id:'extra',name:'Extra'});f.value=JSON.stringify(raw);assert.throws(()=>lib.list(),/library|stored|50/i);
});
test('legacy saved documents migrate and unexpected prototype fields are discarded',()=>{
  const f=fixture(),lib=f.create();f.value='{"version":1,"__proto__":{"polluted":true},"records":[{"id":"old","name":"Old garage","updatedAt":"2026-12-03T00:00:00.000Z","archived":false,"html":"<script>bad()</script>","document":{"state":{"shopW":30,"shopD":40},"items":[]}}]}';
  assert.equal(lib.load('old').version,2);assert.equal(lib.load('old').state.shopW,30);assert.equal(Object.hasOwn(lib.list()[0],'html'),false);assert.equal({}.polluted,undefined);lib.rename('old','Migrated');assert.equal(JSON.parse(f.value).records[0].document.version,2);
});
test('invalid generated ids or timestamps cannot write partial records',()=>{
  const f=fixture(),lib=f.create();lib.save('Safe',M.defaults());const before=f.value;
  for(const options of [{id:()=>'',now:()=>new Date().toISOString()},{id:()=> 'design-1',now:()=>new Date().toISOString()},{id:()=> 'next',now:()=> 'bad timestamp'}])assert.throws(()=>L.create(f.storage,options).save('Next',M.defaults()),Error);
  assert.equal(f.value,before);
});
test('valid ISO timestamps with timezone offsets or omitted milliseconds normalize consistently',()=>{
  const f=fixture(),lib=L.create(f.storage,{id:()=> 'iso',now:()=> '2026-12-03T01:00:00+01:00'});assert.equal(lib.save('ISO garage',M.defaults()).updatedAt,'2026-12-03T00:00:00.000Z');
  const raw=JSON.parse(f.value);raw.records[0].updatedAt='2026-12-03T00:00:00Z';f.value=JSON.stringify(raw);assert.equal(lib.list()[0].updatedAt,'2026-12-03T00:00:00.000Z');
  raw.records[0].updatedAt='2026-02-30T00:00:00Z';f.value=JSON.stringify(raw);assert.throws(()=>lib.list(),/timestamp|ISO/i);
});
