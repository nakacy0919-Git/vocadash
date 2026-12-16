import {sha256} from './libraryInstaller.js';
import {shellType,validateShell,shellCacheName} from './libraryShellFormat.js';
import {shellPackPlan} from './libraryShellPacks.js';
const MAX_INVENTORY=1024*1024;
async function readBounded(response,limit,signal){
 if(!response.ok||response.status!==200||!response.body)throw Error('アプリの取得に失敗しました。');
 const reader=response.body.getReader();const parts=[];let count=0;
 try{for(;;){signal?.throwIfAborted();const {done,value}=await reader.read();if(done)break;count+=value.byteLength;if(count>limit)throw Error('アプリファイルが上限を超えています。');parts.push(value);}}
 finally{try{await reader.cancel();}catch{}reader.releaseLock();}
 const b=new Uint8Array(count);let offset=0;for(const p of parts){b.set(p,offset);offset+=p.byteLength;}return b;
}
export async function saveAppShell({origin,mediaOrigin=null,store,signal,fetcher=fetch,cacheStorage=globalThis.caches,storage=globalThis.navigator?.storage,onProgress=()=>{}}){
 if(!cacheStorage)throw Error('アプリ本体の端末保存に対応していません。');
 const get=path=>fetcher(origin+path,{signal,cache:'no-store',redirect:'error',credentials:'same-origin'});
 const inventory=validateShell(JSON.parse(new TextDecoder().decode(await readBounded(await get('/complete-library-shell.json'),MAX_INVENTORY,signal))));
 const {version,...payload}=inventory;
 if(await sha256(new TextEncoder().encode(JSON.stringify(payload)))!==version)throw Error('アプリ一覧の整合性エラー。');
 const name=shellCacheName(version),cache=await cacheStorage.open(name),old=await store.shellState();
 const total=inventory.files.reduce((n,f)=>n+f.bytes,0);
 let saved=0;
 const missing=[];
 const prior=old?.version&&old.version!==version?await cacheStorage.open(shellCacheName(old.version)):null;
 for(const f of inventory.files){
  signal?.throwIfAborted();
  const valid=r=>r&&r.headers.get('X-VocaDash-SHA256')===f.sha256&&r.headers.get('Content-Length')===String(f.bytes);
  const hit=await cache.match(origin+f.path);
  if(valid(hit)){saved+=f.bytes;continue;}
  const previous=prior&&await prior.match(origin+f.path);
  if(valid(previous)){await cache.put(origin+f.path,previous);saved+=f.bytes;}
  else missing.push(f);
 }
 const estimate=await storage?.estimate?.().catch(()=>null);
 if(missing.length&&estimate?.quota!=null&&estimate?.usage!=null&&estimate.quota-estimate.usage<total-saved+5*1024*1024)throw Error('アプリを保存する空き容量が不足しています。');
 onProgress({saved,total});
 const missingPaths=new Set(missing.map(f=>f.path));
 if(mediaOrigin){
  for(const p of shellPackPlan(inventory)){
   const needed=p.files.filter(f=>missingPaths.has(f.path));
   if(!needed.length)continue;
   signal?.throwIfAborted();
   const response=await fetcher(mediaOrigin+'/'+p.key,{signal,cache:'default',redirect:'error',credentials:'omit'});
   const bytes=await readBounded(response,p.bytes,signal);
   if(bytes.byteLength!==p.bytes)throw Error('アプリパッケージの整合性エラー。');
   // Verify EVERY slice against the same-origin inventory before trusting executable bytes.
   for(const f of p.files){
    if(await sha256(bytes.subarray(f.offset,f.offset+f.bytes))!==f.sha256)throw Error('アプリパッケージの整合性エラー。');
   }
   for(const f of needed){
    signal?.throwIfAborted();
    const headers={'Content-Type':shellType(f.path),'Content-Length':String(f.bytes),'X-VocaDash-SHA256':f.sha256,'Cache-Control':'no-store','X-Content-Type-Options':'nosniff'};
    await cache.put(origin+f.path,new Response(bytes.slice(f.offset,f.offset+f.bytes),{headers,status:200}));
    saved+=f.bytes;onProgress({saved,total});
   }
  }
 }
 for(const f of missing.filter(f=>!mediaOrigin||!f.path.startsWith('/assets/'))){
  signal?.throwIfAborted();
  const response=await get(f.path);
  const bytes=await readBounded(response,f.bytes,signal);
  if(bytes.byteLength!==f.bytes||await sha256(bytes)!==f.sha256)throw Error('アプリの更新中です。再度お試しください。');
  // Preserve response security headers; remove transfer metadata for decoded bytes.
  const headers=new Headers(response.headers);
  for(const h of ['Content-Encoding','Transfer-Encoding','Content-Length','Vary','Set-Cookie'])headers.delete(h);
  headers.set('Content-Type',shellType(f.path));headers.set('Content-Length',String(f.bytes));headers.set('X-VocaDash-SHA256',f.sha256);
  await cache.put(origin+f.path,new Response(bytes,{headers,status:200}));
  saved+=f.bytes;onProgress({saved,total});
 }
 signal?.throwIfAborted();
 // Do not activate a partial cache. Retain the previous release for older open tabs.
 const previous=old?.version&&old.version!==version?old.version:old?.previous||null;
 await store.setShellState({version,previous,bytes:total,files:inventory.files.length});
 return {version,bytes:total,files:inventory.files.length};
}
