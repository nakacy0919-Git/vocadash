import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildShell} from './library-shell-build.mjs';
import {shellRequest,routeShell} from '../public/complete-library-shell.js';
import {saveAppShell} from '../src/lib/libraryShellInstaller.js';
const origin='https://app.example.com';
async function fixture(t){
 const dir=await mkdtemp(join(tmpdir(),'vocadash-shell-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 await mkdir(join(dir,'assets'));await writeFile(join(dir,'assets','app-abc.js'),'export const x=1');
 for(const path of ['index.html','vocadash-brand-icon-20261203.png','apple-touch-icon.PNG'])await writeFile(join(dir,path),path);
 const summary=await buildShell(dir);
 const inventory=JSON.parse(await readFile(join(dir,'complete-library-shell.json'),'utf8'));
 const requests=[],caches=new Map();let state=null,corrupt=false;
 const cacheStorage={open:async name=>{if(!caches.has(name))caches.set(name,new Map());const m=caches.get(name);return{match:async k=>m.get(k)?.clone(),put:async(k,r)=>{m.set(k,r.clone());}};}};
 const store={shellState:async()=>state,setShellState:async v=>{state=v;}};
 const fetcher=async url=>{const path=url.slice(origin.length+1);requests.push(path);return new Response(corrupt&&path.startsWith('assets/')?'bad':await readFile(join(dir,path)));};
 return {inventory,summary,requests,store,cacheStorage,fetcher,state:()=>state,corrupt:()=>{corrupt=true;}};
}
test('browser and worker share the same shell format',async()=>{
 assert.equal(await readFile(new URL('../public/complete-library-shell.js',import.meta.url),'utf8'),await readFile(new URL('../src/lib/libraryShellFormat.js',import.meta.url),'utf8'));
});
test('build lists exact public assets; shell save verifies and reuses complete files',async t=>{
 const f=await fixture(t),opts={origin,store:f.store,cacheStorage:f.cacheStorage,fetcher:f.fetcher,storage:null};
 assert.equal(f.summary.files,4);
 const saved=await saveAppShell(opts);assert.equal(saved.version,f.summary.version);
 assert.equal(f.state().version,saved.version);
 f.requests.length=0;await saveAppShell(opts);assert.deepEqual(f.requests,['complete-library-shell.json']);
});
test('damaged asset does not activate incomplete shell',async t=>{
 const f=await fixture(t);f.corrupt();
 await assert.rejects(saveAppShell({origin,store:f.store,cacheStorage:f.cacheStorage,fetcher:f.fetcher,storage:null}));assert.equal(f.state(),null);
});
test('shell routing excludes private routes and uses verified cache offline',async()=>{
 const req=(path,mode='cors')=>({url:origin+path,method:'GET',mode});
 for(const p of ['/?assignment=secret','/?classroom=1','/?join=abc','/?copeakVocabulary=direct','/api/classroom','/assets/app-abc.js?x=1'])assert.equal(shellRequest(req(p,p.startsWith('/?')?'navigate':'cors'),origin),null);
 assert.equal(shellRequest({...req('/assets/app-abc.js'),cache:'no-store'},origin),null);
 const navigation=shellRequest(req('/','navigate'),origin);
 assert.deepEqual(navigation,{kind:'navigation',path:'/index.html'});
 const saved=()=>Promise.resolve(new Response('offline'));
 assert.equal(await (await routeShell(req('/','navigate'),navigation,{cache:saved,online:async()=>{throw Error('offline');}})).text(),'offline');
 const asset=shellRequest(req('/assets/app-abc.js'),origin);
 let calls=0;assert.equal(await (await routeShell(req('/assets/app-abc.js'),asset,{cache:saved,online:async()=>{calls++;return new Response('net');}})).text(),'offline');assert.equal(calls,0);
 assert.equal((await routeShell(req('/','navigate'),navigation,{cache:saved,online:async()=>new Response('denied',{status:403})})).status,403);
});
