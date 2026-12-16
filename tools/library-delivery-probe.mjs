// Read-only, bounded public CDN smoke probe. No credentials, upload or load testing.
import assert from 'node:assert/strict';
import {loadLibraryRelease,loadLibraryManifest} from '../src/lib/libraryInstaller.js';
const origin='https://vocadash-assets.pic-speak-story.com';
const app='https://vocadash.pic-speak-story.com';
const report=[];
async function fetcher(url,opts={}){
 const {cache,signal,...rest}=opts;
 const r=await fetch(url,{...rest,redirect:'error',credentials:'omit',headers:{Origin:app},signal:AbortSignal.timeout(30000)});
 const entry={path:new URL(url).pathname,status:r.status,cacheControl:r.headers.get('cache-control'),cacheStatus:r.headers.get('cf-cache-status'),cors:r.headers.get('access-control-allow-origin'),length:r.headers.get('content-length')};
 report.push(entry);
 assert.equal(entry.status,200,'Public object unavailable: '+entry.path);
 assert.equal(entry.cors,app,'Expected exact production CORS');
 if(entry.path==='/release.json'){
  assert.match(entry.cacheControl||'',/no-store/i);
  assert.notEqual(entry.cacheStatus,'HIT','Mutable pointer must not be cached');
 }else{
  assert.match(entry.cacheControl||'',/max-age=31536000/i);
  assert.match(entry.cacheControl||'',/immutable/i);
 }
 return r;
}
try{
 const first=await loadLibraryRelease(origin,{fetcher});
 const second=await loadLibraryRelease(origin,{fetcher});
 assert.equal(first.version,second.version,'Release changed during probe; retry after publication');
 const m=await loadLibraryManifest(origin,{version:first.version,fetcher});
 await loadLibraryManifest(origin,{version:first.version,fetcher});
 assert.ok(report.slice(-2).some(r=>r.cacheStatus==='HIT'),'No observed CDN HIT for immutable manifest');
 const pack=Object.entries(m.packs)[0];
 assert.ok(pack,'Expected a media pack');
 const head=await fetcher(origin+'/'+pack[0],{method:'HEAD'});
 assert.equal(Number(head.headers.get('content-length')),pack[1].bytes);
 console.log(JSON.stringify({status:'pass',version:m.version,files:Object.keys(m.files).length,packs:Object.keys(m.packs).length,mediaBytes:Object.values(m.packs).reduce((n,p)=>n+p.bytes,0),requests:report},null,2));
}catch(e){
 console.log(JSON.stringify({status:'blocked-or-failed',reason:e.message,requests:report},null,2));
 process.exitCode=1;
}
