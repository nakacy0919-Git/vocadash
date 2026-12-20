// Content-addressed public data: no learner information is stored in this cache.
export const VOCAB_CACHE='vocadash-vocabulary-pack-v1';
const allowedOrigin='https://vocadash-assets.pic-speak-story.com';
export function vocabularyPackUrls(pack,origin,remote){
 const local=new URL(pack.path,origin).href;
 // Only the explicitly configured, owned R2 custom domain is accepted.
 return remote===allowedOrigin?[new URL(pack.path,remote).href,local]:[local];
}
async function decode(response,pack,crypto){
 if(!response.ok)throw Error('Vocabulary pack HTTP '+response.status);
 const bytes=await response.arrayBuffer();
 if(bytes.byteLength!==pack.bytes)throw Error('Vocabulary pack size mismatch');
 if(!crypto?.subtle)throw Error('Secure vocabulary pack verification unavailable');
 const digest=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',bytes)),b=>b.toString(16).padStart(2,'0')).join('');
 if(digest!==pack.hash)throw Error('Vocabulary pack integrity mismatch');
 const rows=JSON.parse(new TextDecoder().decode(bytes));
 if(!Array.isArray(rows)||rows.length!==pack.count||new Set(rows.map(r=>r.senseId)).size!==rows.length||rows.some(r=>!r.senseId||!r.headword||!r.meaningJa))throw Error('Invalid vocabulary pack');
 return {rows,bytes};
}
export function createVocabularyLoader(pack,{origin,remote='',fetcher=globalThis.fetch?.bind(globalThis),storage=globalThis.caches,crypto=globalThis.crypto}={}){
 let pending;
 async function load(){
  const urls=vocabularyPackUrls(pack,origin,remote),key=urls.at(-1);
  let cache;
  try{cache=await storage?.open(VOCAB_CACHE);const hit=await cache?.match(key);if(hit){try{return (await decode(hit,pack,crypto)).rows;}catch{await cache.delete(key);}}}catch{/* private browsing or quota: ordinary HTTP cache still works */}
  let failure;
  for(const url of urls){
   try{
    const result=await decode(await fetcher(url,{cache:'force-cache',credentials:'omit'}),pack,crypto);
    try{if(cache){await cache.put(key,new Response(result.bytes,{headers:{'Content-Type':'application/json'}}));const keys=await cache.keys();await Promise.all(keys.filter(r=>r.url!==key).map(r=>cache.delete(r)));}}catch{/* avoid blocking learning if storage is full */}
    return result.rows;
   }catch(e){failure=e;}
  }
  throw failure||Error('Vocabulary pack could not be loaded');
 }
 return ()=>{if(!pending)pending=load().catch(e=>{pending=null;throw e;});return pending;};
}
