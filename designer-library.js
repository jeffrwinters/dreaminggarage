/* Browser-local named snapshots. Transactions validate fully before one storage write. */
(function(root,factory){
  if(typeof module==='object'&&module.exports)module.exports=factory(require('./designer-model.js'));
  else root.GarageLibrary=factory(root.GarageModel);
})(typeof globalThis==='object'?globalThis:this,function(M){
  'use strict';
  const KEY='gd_library_v1',MAX_RECORDS=50;
  const clone=value=>JSON.parse(JSON.stringify(value));
  const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
  let sequence=0;
  function defaultId(){
    if(typeof globalThis.crypto?.randomUUID==='function')return globalThis.crypto.randomUUID();
    return `local-${Date.now().toString(36)}-${(++sequence).toString(36)}`;
  }
  function name(value){
    if(typeof value!=='string'||!value.trim()||value.trim().length>80)throw Error('Design name must contain 1 to 80 characters.');
    return value.trim();
  }
  function id(value){
    if(typeof value!=='string'||!value.trim()||value.length>120)throw Error('Design library id is invalid.');
    return value;
  }
  function timestamp(value){
    const parts=typeof value==='string'&&value.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2}):(\d{2})(?:\.\d{1,3})?(?:Z|[+-]\d{2}:\d{2})$/);
    const validDay=parts&&Number(parts[2])>=1&&Number(parts[2])<=12&&Number(parts[3])>=1&&Number(parts[3])<=new Date(Date.UTC(Number(parts[1]),Number(parts[2]),0)).getUTCDate();
    if(!validDay||Number(parts[4])>23||Number(parts[5])>59||Number(parts[6])>59||!Number.isFinite(Date.parse(value)))throw Error('Design library timestamp must be a valid ISO date.');
    return new Date(value).toISOString();
  }
  function record(value){
    if(!object(value)||typeof value.archived!=='boolean')throw Error('Design library record is invalid.');
    return{id:id(value.id),name:name(value.name),updatedAt:timestamp(value.updatedAt),archived:value.archived,document:M.normalize(value.document)};
  }
  function validate(records){
    if(!Array.isArray(records)||records.length>MAX_RECORDS)throw Error(`Design library supports at most ${MAX_RECORDS} saved designs, including archives.`);
    const ids=new Set(),names=new Set();
    return records.map(value=>{
      const normalized=record(value),key=normalized.name.toLowerCase();
      if(ids.has(normalized.id)||names.has(key))throw Error('Design library contains duplicate ids or names.');
      ids.add(normalized.id);names.add(key);return normalized;
    });
  }
  function create(storage,options={}){
    if(!storage||typeof storage.getItem!=='function'||typeof storage.setItem!=='function')throw Error('Design library storage is unavailable.');
    if(!object(options))throw Error('Design library options must be an object.');
    const now=options.now===undefined?()=>new Date().toISOString():options.now;
    const nextId=options.id===undefined?defaultId:options.id;
    if(typeof now!=='function'||typeof nextId!=='function')throw Error('Design library clock and id options must be functions.');
    function read(){
      let raw;
      try{raw=storage.getItem(KEY);}catch(error){throw Error(`Could not read the local design library. ${error.message||'Browser storage is unavailable.'}`);}
      if(raw===null)return[];
      try{
        const data=JSON.parse(raw);
        if(!object(data)||data.version!==1||!Object.hasOwn(data,'records'))throw Error('Unsupported library format.');
        return validate(data.records);
      }catch(error){throw Error(`Stored design library could not be opened and was left unchanged. ${error.message}`);}
    }
    function write(records){
      const validated=validate(records);
      try{storage.setItem(KEY,JSON.stringify({version:1,records:validated}));}
      catch(error){throw Error(`Could not save the local design library. Previous saved designs are unchanged. ${error.message||'Browser storage is full or unavailable.'}`);}
    }
    function find(records,key){id(key);const index=records.findIndex(r=>r.id===key);if(index<0)throw Error('That saved design is not in the local library.');return index;}
    function uniqueName(records,value,except){
      const normalized=name(value);
      if(records.some(r=>r.id!==except&&r.name.toLowerCase()===normalized.toLowerCase()))throw Error('That design name is already in use, including archived designs. Rename the existing design or choose another name.');
      return normalized;
    }
    function save(value,document,saveOptions={}){
      if(!object(saveOptions))throw Error('Design save options must be an object.');
      const normalized=M.normalize(document),records=read();
      const overwrite=Object.hasOwn(saveOptions,'id');
      const index=overwrite?find(records,saveOptions.id):-1;
      if(index<0&&records.length>=MAX_RECORDS)throw Error(`The local design library is full (${MAX_RECORDS} designs including archives). Update an existing save instead.`);
      const key=overwrite?records[index].id:id(nextId());
      if(!overwrite&&records.some(r=>r.id===key))throw Error('Generated design library id already exists. Try saving again.');
      const next={id:key,name:uniqueName(records,value,overwrite?key:undefined),updatedAt:timestamp(now()),archived:overwrite?records[index].archived:false,document:normalized};
      if(index<0)records.push(next);else records[index]=next;
      write(records);return clone(next);
    }
    function update(key,fn){const records=read(),index=find(records,key);fn(records[index],records);records[index].updatedAt=timestamp(now());write(records);return clone(records[index]);}
    return{
      list(listOptions={}){
        if(!object(listOptions)||listOptions.archived!==undefined&&typeof listOptions.archived!=='boolean')throw Error('Choose active or archived library designs.');
        const archived=listOptions.archived===true;
        return read().slice().reverse().filter(r=>r.archived===archived).sort((a,b)=>Date.parse(b.updatedAt)-Date.parse(a.updatedAt));
      },
      save,
      load(key){const records=read();return clone(records[find(records,key)].document);},
      rename(key,value){return update(key,(entry,records)=>{entry.name=uniqueName(records,value,key);});},
      duplicate(key,value){const records=read(),source=records[find(records,key)];return save(value,source.document);},
      archive(key){return update(key,entry=>{entry.archived=true;});},
      restore(key){return update(key,entry=>{entry.archived=false;});}
    };
  }
  return{create,MAX_RECORDS,KEY};
});
