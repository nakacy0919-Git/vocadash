import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash,webcrypto} from 'node:crypto';
import {createVocabularyLoader,vocabularyPackUrls} from './vocabularyPack.js';
const origin='https://vocadash.pic-speak-story.com',remote='https://vocadash-assets.pic-speak-story.com';
const rows=[{senseId:'a',headword:'apple',meaningJa:'りんご'}];
const body=JSON.stringify(rows),hash=createHash('sha256').update(body).digest('hex');
const pack={path:'/vocabulary-packs/'+hash+'.json',hash,bytes:Buffer.byteLength(body),count:1};
function cacheStorage(){
 const data=new Map();
 const cache={match:async k=>data.get(k)?.clone(),put:async(k,v)=>data.set(k,v.clone()),delete:async k=>data.delete(typeof k==='string'?k:k.url),keys:async()=>[...data.keys()].map(url=>({url}))};
 return {data,open:async()=>cache};
}
test('one download for concurrent loads; retained cache survives a fresh loader',async()=>{
 const storage=cacheStorage();let requests=0;
 const options={origin,remote,storage,crypto:webcrypto,fetcher:async()=>{requests++;return new Response(body);}};
 const load=createVocabularyLoader(pack,options);assert.deepEqual(await Promise.all([load(),load(),load()]),[rows,rows,rows]);
 assert.equal(requests,1);assert.deepEqual(await createVocabularyLoader(pack,options)(),rows);assert.equal(requests,1);
});
test('remote missing/corrupt falls back to same-origin, pins hash',async()=>{
 const requests=[];const load=createVocabularyLoader(pack,{origin,remote,storage:cacheStorage(),crypto:webcrypto,fetcher:async url=>{requests.push(url);return new Response(url.startsWith(remote)?body.replace('apple','grape'):body);}});
 assert.deepEqual(await load(),rows);assert.deepEqual(requests,[remote+pack.path,origin+pack.path]);
});
test('invalid payload is not saved and failure is retryable',async()=>{
 let attempts=0;const storage=cacheStorage();
 const load=createVocabularyLoader(pack,{origin,storage,crypto:webcrypto,fetcher:async()=>new Response(++attempts===1?'oops':body)});
 await assert.rejects(load);assert.equal(storage.data.size,0);assert.deepEqual(await load(),rows);assert.equal(attempts,2);
});
test('new version replaces old only after verified download; unapproved origin ignored',async()=>{
 const storage=cacheStorage();storage.data.set(origin+'/old.json',new Response('old'));
 assert.deepEqual(vocabularyPackUrls(pack,origin,'https://elsewhere.example'),[origin+pack.path]);
 await createVocabularyLoader(pack,{origin,storage,crypto:webcrypto,fetcher:async()=>new Response(body)})();
 assert.deepEqual([...storage.data.keys()],[origin+pack.path]);
});
