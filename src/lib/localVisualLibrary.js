// No fetch, Cache API network fallback, or service worker routing in this module.
// Read only the active verified Complete Library from its existing IndexedDB.
export const VISUAL_DB='vocadash-complete-library-v1';
const result=req=>new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});
export function imagePath(value){
 if(typeof value!=='string'||!value.startsWith('/images/')||/[?#\\]/.test(value)||/%2f|%5c/i.test(value))return null;
 let path;try{path=decodeURIComponent(value);}catch{return null;}
 if(/[?#\\%\u0000-\u001f]/.test(path)||path.slice(1).split('/').some(x=>!x||x==='.'||x==='..'||x.startsWith('.'))||!/\.(webp|png|jpe?g|avif|gif)$/i.test(path))return null;
 return path;
}
export function localImageEntry(manifest,value){
 const path=imagePath(value),e=path&&manifest?.files&&Object.hasOwn(manifest.files,path)?manifest.files[path]:null;
 const p=e&&manifest.packs&&Object.hasOwn(manifest.packs,e.pack)?manifest.packs[e.pack]:null;
 return p&&Number.isSafeInteger(p.bytes)&&p.bytes>0&&p.bytes<=32*1024*1024&&/^image\/(webp|png|jpeg|avif|gif)$/.test(e.type)&&Number.isSafeInteger(e.offset)&&e.offset>=0&&Number.isSafeInteger(e.bytes)&&e.bytes>0&&e.bytes<=2*1024*1024&&e.offset+e.bytes<=p.bytes&&/^[a-f0-9]{64}$/.test(e.sha256)?{...e,path,packBytes:p.bytes}:null;
}
export async function openSavedVisualLibrary(){
 if(!globalThis.indexedDB)return null;
 let db;
 try{
  db=await new Promise((resolve,reject)=>{
   const req=indexedDB.open(VISUAL_DB,1);let blocked=false;
   req.onupgradeneeded=()=>req.transaction.abort(); // Never create or modify installer storage.
   req.onblocked=()=>{blocked=true;reject(Error('Library busy'));};
   req.onerror=()=>reject(req.error);
   req.onsuccess=()=>{if(blocked)req.result.close();else resolve(req.result);};
  });
  db.onversionchange=()=>db.close();
  const read=(store,key)=>result(db.transaction(store,'readonly').objectStore(store).get(key));
  const manifest=await read('meta','active'),version=await read('meta','active-version');
  if(!manifest||manifest.schema!==1||manifest.version!==version||!/^[a-f0-9]{64}$/.test(version)||!manifest.files||!manifest.packs)throw Error('No completed library');
  const packs=Object.entries(manifest.packs);
  if(!packs.length||packs.length>10000)throw Error('Invalid library');
  // All packs must be present; read only one Blob at a time, without hashing the entire library again.
  for(const [key,p] of packs){
   const blob=await read('packs',key);
   if(!(blob instanceof Blob)||!Number.isSafeInteger(p.bytes)||blob.size!==p.bytes)throw Error('Incomplete library');
  }
  if(await read('meta','active-version')!==version)throw Error('Library changed');
  return {manifest,version,close:()=>db.close(),async images(paths){
   const grouped=new Map(),out=new Map();
   for(const path of new Set(paths)){const e=localImageEntry(manifest,path);if(e){const list=grouped.get(e.pack)||[];list.push(e);grouped.set(e.pack,list);}}
   for(const [pack,entries] of grouped){
    const blob=await read('packs',pack);
    if(!(blob instanceof Blob)||blob.size!==entries[0].packBytes)continue;
    for(const e of entries){
     const image=blob.slice(e.offset,e.offset+e.bytes,e.type);
     const hash=await crypto.subtle.digest('SHA-256',await image.arrayBuffer());
     if(Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('')===e.sha256)out.set(e.path,image);
    }
   }
   if(await read('meta','active-version')!==version)return new Map();
   return out;
  }};
 }catch{db?.close();return null;}
}
