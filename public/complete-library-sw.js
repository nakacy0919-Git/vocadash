import {mediaPath,routeMedia,unavailable} from './complete-library-media.js';
import {shellRequest,routeShell,shellCacheName} from './complete-library-shell.js';
const DB='vocadash-complete-library-v1';
let opening=null, cached=null;
function result(req){return new Promise((resolve,reject)=>{req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
function db(){
  if(!opening){
    opening=new Promise((resolve,reject)=>{
      const req=indexedDB.open(DB,1);
      req.onupgradeneeded=()=>{req.result.createObjectStore('packs');req.result.createObjectStore('meta');};
      req.onsuccess=()=>{const d=req.result;d.onversionchange=()=>{d.close();opening=null;cached=null;};resolve(d);};
      req.onerror=()=>reject(req.error);
      req.onblocked=()=>reject(Error('Library database blocked'));
    }).catch(e=>{opening=null;throw e;});
  }
  return opening;
}
async function read(store,key){const d=await db();return result(d.transaction(store).objectStore(store).get(key));}
async function manifest(){
  // Read only a small version marker on each request; large manifests stay in memory.
  const version=await read('meta','active-version');
  if(version&&cached?.version===version)return cached;
  cached=(await read('meta','active'))||null;
  return cached;
}
async function savedShell(path,kind){
  try{
    const state=await read('meta','active-shell');
    if(!state?.version)return null;
    const url=self.location.origin+path;
    // The previous release can serve hashed chunks for tabs already open during an update.
    for(const version of [state.version,...(kind==='asset'&&path.startsWith('/assets/')&&state.previous?[state.previous]:[])]){
      const hit=await caches.match(url,{cacheName:shellCacheName(version)});
      if(hit)return hit;
    }
  }catch{/* Storage unavailable: continue with the original network path. */}
  return null;
}
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil(self.clients.claim()));
self.addEventListener('fetch',event=>{
  const shell=shellRequest(event.request,self.location.origin);
  if(shell){
    event.respondWith(routeShell(event.request,shell,{cache:path=>savedShell(path,shell.kind),online:req=>fetch(req)}));
    return;
  }
  const path=mediaPath(event.request,self.location.origin);
  if(!path)return;
  const notify=()=>{if(!event.clientId)return;self.clients.get(event.clientId).then(c=>c?.postMessage({type:'VOCADASH_LIBRARY_REPAIR'})).catch(()=>{});};
  event.respondWith((async()=>{
    let m;
    try{m=await manifest();}
    catch{if(cached?.files&&Object.hasOwn(cached.files,path)){notify();return unavailable();}return fetch(event.request);}
    return routeMedia(event.request,path,{manifest:m,getPack:key=>read('packs',key),online:request=>fetch(request),onMissing:notify});
  })());
});
// A rollback/disable is explicit and never removes student history or other caches.
self.addEventListener('message',event=>{
  if(event.data?.type==='VOCADASH_LIBRARY_STATUS')event.ports[0]?.postMessage({type:'VOCADASH_LIBRARY_STATUS',schema:1});
});
