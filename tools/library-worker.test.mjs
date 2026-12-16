import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,readFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import vm from 'node:vm';
import {buildLibraryWorker} from './library-worker-build.mjs';
test('standalone classic worker builds without module imports and registers all handlers',async t=>{
 const dir=await mkdtemp(join(tmpdir(),'vd-worker-'));t.after(()=>rm(dir,{recursive:true,force:true}));
 const path=await buildLibraryWorker(join(dir,'worker.js'));
 const source=await readFile(path,'utf8');
 assert.match(source,/classic standalone service worker/);
 assert.doesNotMatch(source,/\bimportScripts\s*\(/);
 const handlers={};
 const self={addEventListener:(name,fn)=>{handlers[name]=fn;}};
 new vm.Script(source).runInNewContext({self});
 assert.deepEqual(Object.keys(handlers).sort(),['activate','fetch','install','message']);
});
test('browser registration uses classic worker, preserving original scope',async()=>{
 const source=await readFile(new URL('../src/lib/libraryWorker.js',import.meta.url),'utf8');
 assert.match(source,/register\(WORKER,\{scope:'\/',type:'classic',updateViaCache:'none'\}\)/);
});
