// Run from repository root. Dry run by default; no credentials read until upload.
import {readdir,readFile,writeFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {join,relative,resolve,sep} from 'node:path';
import {MEDIA_EXT,mediaObjectKey,publicMediaPath} from '../src/lib/mediaCdn.js';
const exec=promisify(execFile),root=resolve('public/images');
const args=new Set(process.argv.slice(2)),upload=args.has('--upload');
const digest=b=>createHash('sha256').update(b).digest('hex');
async function* walk(dir){
 for(const e of await readdir(dir,{withFileTypes:true})){
  const p=join(dir,e.name);
  if(e.isSymbolicLink())continue;
  if(e.isDirectory())yield* walk(p);
  else if(e.isFile()&&MEDIA_EXT.test(e.name))yield p;
 }
}
const objects={},unique=new Map();
let bytes=0;
for await(const file of walk(root)){
 const path='/images/'+relative(root,file).split(sep).join('/');
 if(publicMediaPath(path.split('/').map(encodeURIComponent).join('/'))!==path)throw Error('Unsupported path '+path);
 const data=await readFile(file),hash=digest(data),key=mediaObjectKey(hash,path);
 objects[path]=hash;bytes+=data.length;if(!unique.has(key))unique.set(key,{file,hash,size:data.length});
}
if(!unique.size)throw Error('No public media found');
console.log(JSON.stringify({paths:Object.keys(objects).length,uniqueObjects:unique.size,bytes,upload},null,2));
if(!upload)process.exit(0);
const bucket=process.env.R2_BUCKET,account=process.env.R2_ACCOUNT_ID,origin=new URL(process.env.MEDIA_CDN_ORIGIN||'');
if(!/^[a-z0-9][a-z0-9-]{1,61}[a-z0-9]$/.test(bucket||'')||!/^[a-f0-9]{32}$/i.test(account||''))throw Error('Set R2_BUCKET and R2_ACCOUNT_ID');
if(origin.protocol!=='https:'||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||origin.hostname.endsWith('.r2.dev'))throw Error('Use a production HTTPS custom domain');
const endpoint='https://'+account+'.r2.cloudflarestorage.com';
const mime={'.webp':'image/webp','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.avif':'image/avif','.gif':'image/gif'};
const jobs=[...unique.entries()];let cursor=0,done=0;
async function worker(){
 for(;;){
  const index=cursor++;if(index>=jobs.length)return;
  const [key,{file,hash,size}]=jobs[index];
  // Verify existing public content first, making reruns incremental.
  const url=new URL('/'+key,origin);
  async function valid(){
   try{const r=await fetch(url,{redirect:'error',signal:AbortSignal.timeout(30000)});
    if(!r.ok)return false;
    const b=Buffer.from(await r.arrayBuffer());
    return b.length===size&&digest(b)===hash;
   }catch{return false;}
  }
  if(!await valid()){
   await exec('aws',['s3','cp',file,'s3://'+bucket+'/'+key,'--endpoint-url',endpoint,'--content-type',mime[key.match(MEDIA_EXT)[0]],'--cache-control','public, max-age=31536000, immutable','--only-show-errors'],{timeout:120000});
   if(!await valid())throw Error('Public byte verification failed: '+key+' (check domain, cache and credentials)');
  }
  if(++done%100===0)console.log('Verified '+done+'/'+jobs.length);
 }
}
await Promise.all(Array.from({length:6},worker));
// Manifest is written only after ALL objects are verified. Preserve local originals for rollback.
const sorted=Object.fromEntries(Object.entries(objects).sort(([a],[b])=>a<b?-1:a>b?1:0));
await writeFile('src/data/media-cdn.json',JSON.stringify({origin:origin.origin,objects:sorted},null,2)+'\n');
console.log('Verified all '+done+' unique objects; manifest is ready for review.');
