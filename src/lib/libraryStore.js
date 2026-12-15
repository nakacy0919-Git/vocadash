// Only public media packs and active manifest live here; no student data.
export const LIBRARY_DB='vocadash-complete-library-v1';
export const LIBRARY_LOCK='vocadash-library-install';
function result(request){return new Promise((resolve,reject)=>{request.onsuccess=()=>resolve(request.result);request.onerror=()=>reject(request.error);});}
function done(tx){return new Promise((resolve,reject)=>{tx.oncomplete=resolve;tx.onabort=()=>reject(tx.error||Error('Storage transaction aborted'));tx.onerror=()=>{};});}
export async function openLibraryStore(){
  if(!globalThis.indexedDB)throw Error('端末内保存に対応していないブラウザです。');
  const req=indexedDB.open(LIBRARY_DB,1);
  req.onupgradeneeded=()=>{const db=req.result;db.createObjectStore('packs');db.createObjectStore('meta');};
  const db=await result(req);
  db.onversionchange=()=>db.close();
  return {
    async keys(){const tx=db.transaction('packs');return new Set(await result(tx.objectStore('packs').getAllKeys()));},
    async validPackKeys(manifest,{verifyHash=false,signal}={}){
      const valid=new Set();
      // Read one Blob at a time. Automatic checks read metadata/size only;
      // an explicit repair can rehash existing packs without network traffic.
      for(const [key,p] of Object.entries(manifest.packs)){
        signal?.throwIfAborted();
        const blob=await result(db.transaction('packs').objectStore('packs').get(key));
        if(!(blob instanceof Blob)||blob.size!==p.bytes)continue;
        if(verifyHash){
          const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
          const hash=Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,'0')).join('');
          if(hash!==p.sha256)continue;
        }
        valid.add(key);
      }
      return valid;
    },
    async active(){const tx=db.transaction('meta');return (await result(tx.objectStore('meta').get('active')))||null;},
    async shellState(){return (await result(db.transaction('meta').objectStore('meta').get('active-shell')))||null;},
    async setShellState(value){const tx=db.transaction('meta','readwrite');const complete=done(tx);tx.objectStore('meta').put(value,'active-shell');await complete;},
    async updateState(origin){return (await result(db.transaction('meta').objectStore('meta').get('update:'+origin)))||null;},
    async setUpdateState(origin,value){const tx=db.transaction('meta','readwrite');const complete=done(tx);tx.objectStore('meta').put(value,'update:'+origin);await complete;},
    async putPack(key,buffer){const tx=db.transaction('packs','readwrite');const complete=done(tx);tx.objectStore('packs').put(new Blob([buffer]),key);await complete;},
    async activate(manifest){
      // Verify all immutable pack keys in the same transaction as the active pointer.
      const tx=db.transaction(['packs','meta'],'readwrite'),complete=done(tx);
      const packs=tx.objectStore('packs'),meta=tx.objectStore('meta');
      let remaining=Object.keys(manifest.packs).length,missing=false;
      for(const key of Object.keys(manifest.packs)){
        const request=packs.get(key);
        request.onsuccess=()=>{if(!(request.result instanceof Blob)||request.result.size!==manifest.packs[key].bytes)missing=true;if(--remaining===0){if(missing)tx.abort();else {meta.put(manifest,'active');meta.put(manifest.version,'active-version');}}};
      }
      await complete;
    },
    close(){db.close();}
  };
}
