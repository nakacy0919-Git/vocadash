import test from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp,mkdir,writeFile,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {buildLibrary} from './library-pack.mjs';
import {readRelease,publishRelease} from './library-r2-publish.mjs';
async function fixture(t){
 const root=await mkdtemp(join(tmpdir(),'vd-publish-'));t.after(()=>rm(root,{recursive:true,force:true}));
 const publicDir=join(root,'public'),dir=join(root,'out');await mkdir(join(publicDir,'images/word-profiles'),{recursive:true});
 await writeFile(join(publicDir,'images/word-profiles/a.webp'),'first');
 const first=await buildLibrary({publicDir,outputDir:dir});
 const release=await readRelease(dir);
 const objects=new Map(),calls=[];let seq=0,failPublic=false;
 const remote={
 get:async key=>objects.get(key)||null,
 put:async(key,bytes,o)=>{calls.push(key);const old=objects.get(key);if(o.ifNoneMatch&&old||o.ifMatch&&old?.etag!==o.ifMatch)throw Error('condition failed');objects.set(key,{bytes:Buffer.from(bytes),etag:String(++seq)});},
 publicGet:async key=>{if(failPublic)throw Error('CORS');const o=objects.get(key);if(!o)throw Error('not found');return o.bytes;}
 };
 return {root,publicDir,first,release,objects,calls,remote,fail:()=>{failPublic=true;}};
}
test('dry-run validates generated files; publisher verifies immutable objects then switches pointer',async t=>{
 const f=await fixture(t),opts={release:f.release,remote:f.remote,approvedVersion:f.first.manifest.version,expectedPrevious:null};
 assert.equal(f.release.stats.initialReads,3);
 await publishRelease(opts);assert.equal(f.calls.at(-1),'release.json');
 assert.equal(JSON.parse(f.objects.get('release.json').bytes).version,f.first.manifest.version);
 await assert.rejects(publishRelease(opts),/Remote release changed/);
 const count=f.calls.length;await publishRelease({...opts,expectedPrevious:f.first.manifest.version});assert.equal(f.calls.length,count);
 await writeFile(join(f.publicDir,'images/word-profiles/b.webp'),'second');
 const dir=join(f.root,'delta');const next=await buildLibrary({publicDir:f.publicDir,outputDir:dir,previous:f.first.manifest});
 const delta=await readRelease(dir);assert.equal(delta.local.size,1);
 const r=await publishRelease({release:delta,remote:f.remote,approvedVersion:next.manifest.version,expectedPrevious:f.first.manifest.version});
 assert.equal(r.uploaded,1);assert.equal(r.reused,1);assert.equal(f.calls.at(-1),'release.json');
});
test('wrong approval, damaged local pack or public CORS failure never advances pointer',async t=>{
 const f=await fixture(t);
 const opts={release:f.release,remote:f.remote,approvedVersion:f.first.manifest.version,expectedPrevious:null};
 await assert.rejects(publishRelease({...opts,approvedVersion:'wrong'}),/Approval/);assert.equal(f.calls.length,0);
 f.fail();await assert.rejects(publishRelease(opts),/CORS/);assert.equal(f.objects.has('release.json'),false);
 const path=[...f.release.local.values()][0];await writeFile(path,'corrupt');await assert.rejects(readRelease(join(f.root,'out')),/Checksum/);
});
