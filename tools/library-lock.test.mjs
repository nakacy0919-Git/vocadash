import test from 'node:test';
import assert from 'node:assert/strict';
import {withLibraryLock} from '../src/lib/libraryLock.js';
const fake=(available=true)=>({request:async(name,options,callback)=>{
 assert.equal(name,'vocadash-library-install');
 assert.equal(options.ifAvailable,true);
 assert.equal(options.mode,'exclusive');
 assert.equal('signal' in options,false,'WebKit rejects signal with ifAvailable');
 return callback(available?{}:null);
}});
test('manual install uses legal Web Locks options with cancellable work',async()=>{
 const controller=new AbortController();
 assert.equal(await withLibraryLock({locks:fake(),signal:controller.signal},()=>42),42);
 await assert.rejects(withLibraryLock({locks:fake(false),signal:controller.signal},()=>assert.fail('must not run')),/別のタブ/);
 assert.equal(await withLibraryLock({locks:fake(false),required:false},()=>assert.fail('must not run')),undefined);
});
test('cancelled requests never enter installer; cancellation during work releases lock',async()=>{
 const controller=new AbortController();controller.abort();
 await assert.rejects(withLibraryLock({locks:fake(),signal:controller.signal},()=>assert.fail('must not run')),{name:'AbortError'});
 const next=new AbortController();
 await assert.rejects(withLibraryLock({locks:fake(),signal:next.signal},async()=>{next.abort();next.signal.throwIfAborted();}),{name:'AbortError'});
});
