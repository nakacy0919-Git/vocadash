import test from 'node:test';
import assert from 'node:assert/strict';
import {sha256} from '../src/lib/libraryInstaller.js';
import {checkLibraryUpdate,CHECK_INTERVAL,allowAutomaticDownload,canStartInitialDownload,automaticUpdateLimit,AUTO_UPDATE_LIMIT,FOREGROUND_DOWNLOAD_LIMIT} from '../src/lib/libraryUpdates.js';
const b=s=>new TextEncoder().encode(s),origin='https://assets.example.com';
async function fixture(){
 const responses=new Map(),packs={},files={};
 async function add(i,text){const bytes=b(text),sha=await sha256(bytes),key='packs/'+sha+'.bin';packs[key]={bytes:bytes.length,sha256:sha};files['/images/word-profiles/'+i+'.webp']={pack:key,offset:0,bytes:bytes.length,sha256:sha,type:'image/webp'};responses.set(key,bytes);return key;}
 async function manifest(){const p={schema:1,files:structuredClone(files),packs:structuredClone(packs)};return {...p,version:await sha256(b(JSON.stringify(p)))};}
 const oldKey=await add(1,'old'),old=await manifest(),newKey=await add(2,'new'),next=await manifest();
 let active=old,state=null;const keys=new Set([oldKey]),requests=[];
 const store={active:async()=>active,keys:async()=>new Set(keys),updateState:async()=>state,setUpdateState:async(_,v)=>{state=v;},putPack:async key=>{keys.add(key);},activate:async m=>{active=m;}};
 const publish=m=>{responses.set('release.json',b(JSON.stringify({schema:1,version:m.version})));responses.set('manifests/'+m.version+'.json',b(JSON.stringify(m)));};
 publish(next);
 const fetcher=async url=>{const key=url.slice(origin.length+1);requests.push(key);return new Response(responses.get(key)||'',{status:responses.has(key)?200:404});};
 return {old,next,newKey,oldKey,store,keys,requests,publish,fetcher,active:()=>active};
}
test('unchanged release needs one small request and daily checks are throttled',async()=>{
 const f=await fixture();f.publish(f.old);const opts={origin,store:f.store,fetcher:f.fetcher,now:100};
 assert.equal((await checkLibraryUpdate(opts)).status,'current');
 assert.equal((await checkLibraryUpdate({...opts,now:200})).status,'skipped');
 assert.deepEqual(f.requests,['release.json']);
 await checkLibraryUpdate({...opts,now:100+CHECK_INTERVAL});assert.equal(f.requests.length,2);
});
test('opt-in automatic update requests only release, new manifest and new pack',async()=>{
 const f=await fixture();const r=await checkLibraryUpdate({origin,store:f.store,fetcher:f.fetcher,automatic:true,now:100,storage:null});
 assert.equal(r.status,'updated');assert.equal(f.active().version,f.next.version);
 assert.deepEqual(f.requests,['release.json','manifests/'+f.next.version+'.json',f.newKey]);
});
test('manual mode, metered connection, missing local packs and failed requests avoid full downloads',async()=>{
 const f=await fixture();const opts={origin,store:f.store,fetcher:f.fetcher,now:100};
 assert.equal((await checkLibraryUpdate(opts)).status,'available');
 assert.deepEqual(f.requests,['release.json']);
 assert.equal((await checkLibraryUpdate({...opts,now:200})).status,'available');assert.equal(f.requests.length,1);
 const g=await fixture();assert.equal((await checkLibraryUpdate({...opts,store:g.store,fetcher:g.fetcher,automatic:true,connection:{saveData:true}})).status,'available');
 assert.equal(g.requests.length,1);g.keys.clear();assert.equal((await checkLibraryUpdate({...opts,store:g.store})).status,'repair');
 const h=await fixture();let attempts=0;
 const failure={...opts,store:h.store,fetcher:async()=>{attempts++;throw Error('offline');}};
 await assert.rejects(checkLibraryUpdate(failure));assert.equal((await checkLibraryUpdate({...failure,now:200})).status,'skipped');assert.equal(attempts,1);
 assert.equal(allowAutomaticDownload({type:'cellular'}),false);
});

test('foreground initial download requires known Wi-Fi or explicit consent on unknown connections',()=>{
 assert.equal(canStartInitialDownload(undefined,null),false);
 assert.equal(canStartInitialDownload({type:'wifi'},null),true);
 assert.equal(canStartInitialDownload(undefined,'true'),true);
 assert.equal(canStartInitialDownload({type:'wifi'},'false'),false);
 assert.equal(canStartInitialDownload({type:'cellular'},'true'),false);
 assert.equal(canStartInitialDownload({type:'wifi',saveData:true},'true'),false);
 assert.equal(automaticUpdateLimit(undefined,null),AUTO_UPDATE_LIMIT);
 assert.equal(automaticUpdateLimit(undefined,'true'),FOREGROUND_DOWNLOAD_LIMIT);
});
test('automatic download respects the selected byte limit',async()=>{
 const f=await fixture();
 const result=await checkLibraryUpdate({origin,store:f.store,fetcher:f.fetcher,automatic:true,now:100,storage:null,maxAutomaticBytes:1});
 assert.equal(result.status,'available');assert.equal(f.active().version,f.old.version);
 assert.deepEqual(f.requests,['release.json','manifests/'+f.next.version+'.json']);
});
