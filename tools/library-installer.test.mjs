import test from 'node:test';
import assert from 'node:assert/strict';
import {sha256,installLibrary,loadLibraryManifest,loadLibraryRelease,libraryOrigin} from '../src/lib/libraryInstaller.js';
const b=s=>new TextEncoder().encode(s);
async function fixture(){
  const bodies=[b('one'),b('two')],packs={},files={},responses={};
  for(let i=0;i<bodies.length;i++){const bytes=bodies[i],hash=await sha256(bytes),key='packs/'+hash+'.bin';packs[key]={bytes:bytes.length,sha256:hash};files['/images/word-profiles/'+i+'.webp']={pack:key,offset:0,bytes:bytes.length,sha256:hash,type:'image/webp'};responses[key]=bytes;}
  const payload={schema:1,files,packs},manifest={...payload,version:await sha256(b(JSON.stringify(payload)))};
  responses['manifest.json']=b(JSON.stringify(manifest));
  const saved=new Map();let active=null;const requested=[];
  const store={keys:async()=>new Set(saved.keys()),putPack:async(k,v)=>saved.set(k,v),activate:async m=>{active=m;}};
  const fetcher=async url=>{const k=url.split('https://assets.example.com/')[1];requested.push(k);return new Response(responses[k]||'',{status:responses[k]?200:404});};
  return {manifest,responses,store,requested,saved,fetcher,active:()=>active};
}
test('verified packs resume after failure and activate only when complete',async()=>{
  const f=await fixture(),origin='https://assets.example.com',keys=Object.keys(f.manifest.packs);
  const m=await loadLibraryManifest(origin,{fetcher:f.fetcher});
  const original=f.responses[keys[1]];f.responses[keys[1]]=b('BAD');
  const opts={origin,store:f.store,manifest:m,fetcher:f.fetcher,storage:null};
  await assert.rejects(installLibrary(opts),/整合性/);assert.equal(f.saved.size,1);assert.equal(f.active(),null);
  f.responses[keys[1]]=original;f.requested.length=0;
  await installLibrary(opts);assert.deepEqual(f.requested,[keys[1]]);assert.equal(f.active().version,m.version);
  f.requested.length=0;await installLibrary(opts);assert.deepEqual(f.requested,[]);
});
test('storage budget, manifest integrity and pilot origin controls',async()=>{
  const f=await fixture(),origin='https://assets.example.com';
  await assert.rejects(installLibrary({origin,store:f.store,manifest:f.manifest,fetcher:f.fetcher,storage:{estimate:async()=>({quota:3,usage:2})}}),/容量/);
  assert.equal(f.requested.length,0);
  f.responses['manifest.json']=b(JSON.stringify({...f.manifest,version:'a'.repeat(64)}));
  await assert.rejects(loadLibraryManifest(origin,{fetcher:f.fetcher}),/整合性/);
  assert.equal(libraryOrigin('https://vocadash.vercel.app'),null);
  assert.equal(libraryOrigin('https://abc.r2.dev'),null);
  assert.equal(libraryOrigin('https://abc.r2.dev',{pilot:true}),'https://abc.r2.dev');
  assert.equal(libraryOrigin('https://assets.example.com/secret'),null);
});
test('repair only downloads invalid existing packs instead of trusting key presence',async()=>{
 const f=await fixture(),keys=Object.keys(f.manifest.packs),origin='https://assets.example.com';
 const opts={origin,store:f.store,manifest:f.manifest,fetcher:f.fetcher,storage:null};
 await installLibrary(opts);
 f.saved.set(keys[1],b('BAD'));
 f.store.validPackKeys=async(m,{verifyHash})=>{assert.equal(verifyHash,true);const valid=new Set();for(const [key,p] of Object.entries(m.packs)){const bytes=f.saved.get(key);if(bytes?.length===p.bytes&&await sha256(bytes)===p.sha256)valid.add(key);}return valid;};
 f.requested.length=0;
 await installLibrary({...opts,verifyExisting:true});
 assert.deepEqual(f.requested,[keys[1]]);
 assert.equal(await sha256(f.saved.get(keys[1])),f.manifest.packs[keys[1]].sha256);
});

test('mutable release bypasses browser cache; immutable manifests and media reuse it; repair reloads missing packs',async()=>{
 const f=await fixture(),origin='https://assets.example.com',requests=[];
 f.responses['release.json']=b(JSON.stringify({schema:1,version:f.manifest.version}));
 f.responses['manifests/'+f.manifest.version+'.json']=f.responses['manifest.json'];
 const fetcher=async(url,opts)=>{requests.push({key:url.slice(origin.length+1),cache:opts.cache,credentials:opts.credentials});return f.fetcher(url);};
 const release=await loadLibraryRelease(origin,{fetcher});
 const manifest=await loadLibraryManifest(origin,{version:release.version,fetcher});
 await installLibrary({origin,store:f.store,manifest,fetcher,storage:null});
 assert.deepEqual(requests.map(r=>r.cache),['no-store','default','default','default']);
 assert.ok(requests.every(r=>r.credentials==='omit'));
 const key=Object.keys(manifest.packs)[0];f.saved.delete(key);
 requests.length=0;
 await installLibrary({origin,store:f.store,manifest,fetcher,storage:null,verifyExisting:true});
 assert.deepEqual(requests.map(r=>[r.key,r.cache]),[[key,'reload']]);
});
