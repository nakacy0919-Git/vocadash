import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {assertApproved,publishVocabularyPack,verifyPublicVocabularyPack} from './vocabulary-r2-publish.mjs';
const body='[{"senseId":"a","headword":"apple","meaningJa":"りんご"}]';
const hash=createHash('sha256').update(body).digest('hex');
const pack={body,hash,count:1,bytes:Buffer.byteLength(body),path:'/vocabulary-packs/'+hash+'.json'};
const approval={bucket:'vocadash-media',hash,bytes:pack.bytes,count:1};
test('release rejects different hash, count, bucket or contents',()=>{
 assert.equal(assertApproved(pack,approval),pack.path.slice(1));
 for(const bad of [{...approval,bucket:'different'},{...approval,count:2},{...approval,hash:'0'.repeat(64)}])assert.throws(()=>assertApproved(pack,bad));
 assert.throws(()=>assertApproved({...pack,body:'modified'},approval));
});
test('publish one object, re-read and verify; reuse exact object without overwriting',async()=>{
 let stored=null,writes=0;const remote={get:async()=>stored,put:async(k,b)=>{assert.equal(k,pack.path.slice(1));writes++;stored=b;}};
 assert.equal((await publishVocabularyPack(pack,approval,remote)).status,'uploaded and verified');
 assert.equal((await publishVocabularyPack(pack,approval,remote)).status,'already verified');assert.equal(writes,1);
 stored=Buffer.from('wrong');await assert.rejects(publishVocabularyPack(pack,approval,remote));assert.equal(writes,1);
});
test('public delivery requires CORS, immutable cache and exact hash',async()=>{
 const headers={'access-control-allow-origin':'https://vocadash.pic-speak-story.com','cache-control':'public, max-age=31536000, immutable'};
 assert.equal((await verifyPublicVocabularyPack(pack,{fetcher:async()=>new Response(body,{headers})})).hash,hash);
 await assert.rejects(verifyPublicVocabularyPack(pack,{fetcher:async()=>new Response(body)}));
 await assert.rejects(verifyPublicVocabularyPack(pack,{fetcher:async()=>new Response('wrong',{headers})}));
 await assert.rejects(verifyPublicVocabularyPack(pack,{fetcher:async()=>new Response(null,{status:404})}));
});
