import test from 'node:test';
import assert from 'node:assert/strict';
import {mediaPath,mediaRange,routeMedia} from '../public/complete-library-media.js';
const origin='https://vocadash.example.com',path='/audio/a.mp3';
const entry={pack:'p',offset:2,bytes:5,type:'audio/mpeg',sha256:'a'.repeat(64)};
const manifest={files:{[path]:entry},packs:{p:{bytes:9}}};
const pack=new Blob(['xxHELLOyy']);
test('only exact same-origin public media GET and HEAD requests are routed',()=>{
 const req=(p,options)=>new Request(origin+p,options);
 assert.equal(mediaPath(req('/images/word-profiles/watch%20TV.webp'),origin),'/images/word-profiles/watch TV.webp');
 for(const p of ['/api/classroom','/images/a.webp?v=2','/images/a%2fb.webp','/images/a%5cb.webp','/audio/x.json','/images/.private/a.webp'])assert.equal(mediaPath(req(p),origin),null);
 assert.equal(mediaPath(req(path,{method:'POST'}),origin),null);
 assert.equal(mediaPath(new Request('https://other.example.com'+path),origin),null);
});
test('local media serves exact bytes, type, HEAD and Safari-compatible single ranges without network',async()=>{
 let network=0;
 const opts={manifest,getPack:async()=>pack,online:async()=>{network++;return new Response('network');}};
 const req=(headers={},method='GET')=>new Request(origin+path,{headers,method});
 const full=await routeMedia(req(),path,opts);assert.equal(full.status,200);assert.equal(await full.text(),'HELLO');assert.equal(full.headers.get('content-type'),'audio/mpeg');
 const partial=await routeMedia(req({Range:'bytes=1-3'}),path,opts);assert.equal(partial.status,206);assert.equal(partial.headers.get('content-range'),'bytes 1-3/5');assert.equal(await partial.text(),'ELL');
 assert.equal(await (await routeMedia(req({Range:'bytes=-2'}),path,opts)).text(),'LO');
 assert.equal((await routeMedia(req({Range:'bytes=99-'}),path,opts)).status,416);
 const head=await routeMedia(req({},'HEAD'),path,opts);assert.equal(head.headers.get('content-length'),'5');assert.equal(await head.text(),'');
 assert.equal(network,0);
 assert.equal(mediaRange('bytes=0-1,3-4',5),null);
});
test('known missing pack stops network fallback, unknown content keeps existing online behavior',async()=>{
 let calls=0,notices=0;
 const opts={manifest,getPack:async()=>null,online:async()=>{calls++;return new Response('online');},onMissing:()=>notices++};
 assert.equal((await routeMedia(new Request(origin+path),path,opts)).status,503);assert.equal(notices,1);assert.equal(calls,0);
 assert.equal(await (await routeMedia(new Request(origin+'/audio/new.mp3'),'/audio/new.mp3',opts)).text(),'online');assert.equal(calls,1);
 assert.equal((await routeMedia(new Request(origin+path),path,{...opts,getPack:async()=>new Blob(['bad'])})).status,503);
});
