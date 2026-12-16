import { createHash } from 'node:crypto';
import { readFile,writeFile,mkdtemp,rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve,join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { validateLibraryManifest } from '../src/lib/libraryFormat.js';
import { libraryOrigin } from '../src/lib/libraryInstaller.js';
const exec=promisify(execFile);
const hash=b=>createHash('sha256').update(b).digest('hex');
const HASH=/^[a-f0-9]{64}$/;
const IMMUTABLE='public, max-age=31536000, immutable';
const POINTER='no-store, max-age=0';
function exact(b,expected,label){if(b.length!==expected.bytes||hash(b)!==expected.sha256)throw Error('Checksum or length mismatch: '+label);}
function parseRelease(bytes){
 const r=JSON.parse(bytes.toString('utf8'));
 if(r?.schema!==1||!HASH.test(r.version))throw Error('Invalid release pointer');
 return r.version;
}
export async function readRelease(dir){
 const bytes=await readFile(join(dir,'manifest.json'));
 if(bytes.length>16*1024*1024)throw Error('Manifest too large');
 const manifest=validateLibraryManifest(JSON.parse(bytes.toString('utf8')));
 const {version,...payload}=manifest;
 if(hash(Buffer.from(JSON.stringify(payload)))!==version)throw Error('Invalid manifest checksum');
 const versioned=await readFile(join(dir,'manifests',version+'.json'));
 if(!versioned.equals(bytes))throw Error('Versioned manifest differs');
 const pointer=await readFile(join(dir,'release.json'));
 if(pointer.length>4096||parseRelease(pointer)!==version)throw Error('Release pointer differs');
 const local=new Map(),byPack=new Map();
 for(const f of Object.values(manifest.files)){
  if(!byPack.has(f.pack))byPack.set(f.pack,new Map());
  byPack.get(f.pack).set(f.offset+':'+f.bytes+':'+f.sha256,f);
 }
 function verifyPack(key,b){
  exact(b,manifest.packs[key],key);
  for(const f of byPack.get(key).values())exact(b.subarray(f.offset,f.offset+f.bytes),f,key+' slice');
 }
 for(const [key,p] of Object.entries(manifest.packs)){
  const path=join(dir,key);
  const b=await readFile(path).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
  if(b){verifyPack(key,b);local.set(key,path);}
 }
 const downloadBytes=Object.values(manifest.packs).reduce((n,p)=>n+p.bytes,0);
 return {manifest,bytes,pointer,local,verifyPack,stats:{version,files:Object.keys(manifest.files).length,
  packs:Object.keys(manifest.packs).length,newLocalPacks:local.size,downloadBytes,
  localBytes:[...local.keys()].reduce((n,k)=>n+manifest.packs[k].bytes,0),
  initialReads:Object.keys(manifest.packs).length+2}};
}
// remote.get returns null only for an explicit object-not-found; all other errors fail closed.
// No deletes. Immutable writes use If-None-Match; release pointer uses compare-and-swap.
export async function publishRelease({release,remote,expectedPrevious,approvedVersion}){
 const {manifest,bytes,pointer,local,verifyPack}=release;
 if(approvedVersion!==manifest.version)throw Error('Approval must match reviewed manifest version');
 if(expectedPrevious!==null&&!HASH.test(expectedPrevious))throw Error('Explicit previous version required');
 const old=await remote.get('release.json');
 const previous=old?parseRelease(old.bytes):null;
 if(previous!==expectedPrevious)throw Error('Remote release changed: expected '+expectedPrevious+', found '+previous);
 let uploaded=0,reused=0;
 for(const [key,p] of Object.entries(manifest.packs)){
  const existing=await remote.get(key);
  if(existing){verifyPack(key,existing.bytes);reused++;}
  else{
   if(!local.has(key))throw Error('Referenced previous pack missing: '+key);
   const b=await readFile(local.get(key));verifyPack(key,b);
   await remote.put(key,b,{ifNoneMatch:'*',cache:IMMUTABLE,type:'application/octet-stream'});uploaded++;
  }
  // Confirm actual public route, exact bytes, and browser CORS before switching pointer.
  verifyPack(key,await remote.publicGet(key,p.bytes));
 }
 const manifestKey='manifests/'+manifest.version+'.json';
 const existingManifest=await remote.get(manifestKey);
 if(existingManifest){if(!existingManifest.bytes.equals(bytes))throw Error('Immutable manifest collision');}
 else await remote.put(manifestKey,bytes,{ifNoneMatch:'*',cache:IMMUTABLE,type:'application/json'});
 exact(await remote.publicGet(manifestKey,bytes.length),{bytes:bytes.length,sha256:hash(bytes)},manifestKey);
 if(previous!==manifest.version){
  await remote.put('release.json',pointer,{...(old?{ifMatch:old.etag}:{ifNoneMatch:'*'}),cache:POINTER,type:'application/json'});
 }
 // If this last check fails the pointer may already have changed; do not roll back automatically.
 const published=await remote.publicGet('release.json',4096);
 if(parseRelease(published)!==manifest.version)throw Error('Pointer may have been published; verify cache and R2 state before retrying');
 return {version:manifest.version,uploaded,reused};
}
export function awsRemote({account,bucket,origin,appOrigin,fetcher=fetch}){
 if(!/^[a-f0-9]{32}$/i.test(account||'')||bucket!=='vocadash-media')throw Error('Set R2_ACCOUNT_ID and R2_BUCKET=vocadash-media');
 const endpoint='https://'+account+'.r2.cloudflarestorage.com';
 const args=['--endpoint-url',endpoint,'--region','auto','--no-cli-pager','--output','json'];
 async function run(cmd){try{return JSON.parse((await exec('aws',['s3api',...cmd,...args],{timeout:120000,maxBuffer:1024*1024,env:{...process.env,AWS_PAGER:'',AWS_REQUEST_CHECKSUM_CALCULATION:'when_required',AWS_RESPONSE_CHECKSUM_VALIDATION:'when_required'}})).stdout);}
 catch(e){if(/\((NoSuchKey|NotFound|404)\)/.test(e.stderr||''))return null;throw Error('R2 API failed: '+cmd[0]+' (check bucket credentials, network and AWS CLI version)');}}
 return {
  async get(key){
   const d=await mkdtemp(join(tmpdir(),'vd-r2-get-'));try{
    const path=join(d,'object');const meta=await run(['get-object','--bucket',bucket,'--key',key,path]);
    return meta?{bytes:await readFile(path),etag:meta.ETag}:null;
   }finally{await rm(d,{recursive:true,force:true});}
  },
  async put(key,b,options){
   const d=await mkdtemp(join(tmpdir(),'vd-r2-put-'));try{
    const path=join(d,'object');await writeFile(path,b);
    const condition=options.ifNoneMatch?['--if-none-match',options.ifNoneMatch]:options.ifMatch?['--if-match',options.ifMatch]:null;
    if(!condition)throw Error('Missing conditional write');
    const res=await run(['put-object','--bucket',bucket,'--key',key,'--body',path,'--content-type',options.type,'--cache-control',options.cache,'--storage-class','STANDARD',...condition]);
    if(!res)throw Error('R2 put failed');
   }finally{await rm(d,{recursive:true,force:true});}
  },
  async publicGet(key,max){
   const response=await fetcher(origin+'/'+key,{redirect:'error',cache:'no-store',headers:{Origin:appOrigin},signal:AbortSignal.timeout(120000)});
   if(response.status!==200||!response.body)throw Error('Public delivery failed: '+key+' ('+response.status+')');
   const cors=response.headers.get('access-control-allow-origin');
   if(cors!==appOrigin&&cors!=='*')throw Error('CORS verification failed: '+key);
   const reader=response.body.getReader();const chunks=[];let n=0;
   try{for(;;){const {value,done}=await reader.read();if(done)break;n+=value.byteLength;if(n>max)throw Error('Public object too large: '+key);chunks.push(Buffer.from(value));}}
   finally{try{await reader.cancel();}catch{}reader.releaseLock();}
   return Buffer.concat(chunks,n);
  }
 };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2),get=flag=>{const i=args.indexOf(flag);return i<0?undefined:args[i+1];};
 const dir=get('--dir');if(!dir)throw Error('Usage: npm run library:r2 -- --dir <pack-directory> [--publish --approve <version> --previous <version|none> --pilot]');
 const release=await readRelease(resolve(dir));
 console.log(JSON.stringify({mode:args.includes('--publish')?'publish':'local dry-run',...release.stats},null,2));
 if(args.includes('--publish')){
  const approvedVersion=get('--approve'),prev=get('--previous');
  if(!prev||approvedVersion!==release.manifest.version)throw Error('Review dry run; pass --approve <exact version> and --previous <version|none>');
  const origin=libraryOrigin(process.env.R2_LIBRARY_ORIGIN,{pilot:args.includes('--pilot')});
  const app=process.env.LIBRARY_APP_ORIGIN;let appOrigin;try{const u=new URL(app);if(u.protocol==='https:'&&u.origin===app)appOrigin=u.origin;}catch{}
  if(!origin||!appOrigin||origin===appOrigin)throw Error('Set distinct HTTPS R2_LIBRARY_ORIGIN and LIBRARY_APP_ORIGIN; r2.dev only with --pilot');
  const remote=awsRemote({account:process.env.R2_ACCOUNT_ID,bucket:process.env.R2_BUCKET,origin,appOrigin});
  console.log(JSON.stringify(await publishRelease({release,remote,approvedVersion,expectedPrevious:prev==='none'?null:prev}),null,2));
 }
}
