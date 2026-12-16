import {readFile,mkdtemp,rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createHash} from 'node:crypto';
import {libraryOrigin,loadLibraryRelease,loadLibraryManifest} from '../src/lib/libraryInstaller.js';
import {buildLibrary} from './library-pack.mjs';
import {prepareShellPacks} from './library-shell-r2.mjs';
import {estimateR2} from './library-r2-budget.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const HASH=/^[a-f0-9]{64}$/;
export function productionGateConfig(env){
 // Normal online deployments are unaffected. A production library enablement
 // must explicitly point to an approved public R2 release, never r2.dev.
 if(env.VERCEL_ENV!=='production'||!env.VITE_LIBRARY_ORIGIN)return null;
 const origin=libraryOrigin(env.VITE_LIBRARY_ORIGIN);
 if(!origin||env.VITE_LIBRARY_PILOT==='true')throw Error('Production requires a real HTTPS R2 delivery domain, not a pilot');
 const appOrigin=env.LIBRARY_APP_ORIGIN;
 if(appOrigin!=='https://vocadash.pic-speak-story.com'||origin===appOrigin)throw Error('Set the approved production app origin');
 if(!HASH.test(env.LIBRARY_APPROVED_MEDIA_VERSION||''))throw Error('Production library requires LIBRARY_APPROVED_MEDIA_VERSION');
 if(env.VITE_LIBRARY_SHELL_R2!=='true')throw Error('Production bulk installation must use R2 for app assets');
 return {origin,appOrigin,approvedVersion:env.LIBRARY_APPROVED_MEDIA_VERSION};
}
export function matchMediaFiles(expected,remote){
 const a=Object.keys(expected.files),b=Object.keys(remote.files);
 if(a.length!==b.length)throw Error('R2 release file count differs from current build');
 for(const path of a){
  const x=expected.files[path],y=remote.files[path];
  if(!y||x.sha256!==y.sha256||x.bytes!==y.bytes||x.type!==y.type)throw Error('R2 release differs from current build: '+path);
 }
}
export async function verifyRemoteRelease({origin,appOrigin,approvedVersion,expectedMedia,shellReport,fetcher=fetch}){
 const request=async(url,opts={})=>{
  const response=await fetcher(url,{...opts,redirect:'error',credentials:'omit',headers:{Origin:appOrigin},signal:opts.signal||AbortSignal.timeout(120000)});
  const cors=response.headers.get('access-control-allow-origin');
  if(cors!==appOrigin&&cors!=='*')throw Error('Missing delivery CORS: '+new URL(url).pathname);
  return response;
 };
 const release=await loadLibraryRelease(origin,{fetcher:request});
 if(release.version!==approvedVersion)throw Error('R2 published release differs from approved version');
 const manifest=await loadLibraryManifest(origin,{version:release.version,fetcher:request});
 matchMediaFiles(expectedMedia,manifest);
 async function verifyBytes(key,expected){
  const r=await request(origin+'/'+key);
  if(r.status!==200||!r.body)throw Error('Missing public object: '+key);
  const reader=r.body.getReader();const h=createHash('sha256');let n=0;
  try{for(;;){const {done,value}=await reader.read();if(done)break;n+=value.byteLength;if(n>expected.bytes)throw Error('Object length exceeds expected: '+key);h.update(value);}}
  finally{try{await reader.cancel();}catch{}reader.releaseLock();}
  if(n!==expected.bytes||h.digest('hex')!==expected.sha256)throw Error('Public object checksum mismatch: '+key);
 }
 for(const [key,p] of Object.entries(manifest.packs))await verifyBytes(key,p);
 for(const p of shellReport.packs)await verifyBytes(p.key,p);
 return {mediaVersion:manifest.version,shellVersion:shellReport.version,mediaPacks:Object.keys(manifest.packs).length,shellPacks:shellReport.packs.length};
}
export function releaseReport(media,shell){
 const mediaPacks=Object.keys(media.packs).length;
 const mediaBytes=Object.values(media.packs).reduce((n,p)=>n+p.bytes,0);
 const manifestBytes=Buffer.byteLength(JSON.stringify(media));
 const budget=estimateR2({packs:mediaPacks+shell.packs.length,storageGB:(mediaBytes+shell.bytes+manifestBytes)/1e9});
 return {mediaFiles:Object.keys(media.files).length,mediaPacks,mediaBytes,manifestBytes,shellFiles:shell.files,shellPacks:shell.packs.length,shellR2Bytes:shell.bytes,combinedR2Bytes:mediaBytes+shell.bytes+manifestBytes,firstInstallR2Reads:mediaPacks+shell.packs.length+2,budget};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2);
 const config=productionGateConfig(process.env);
 if(args.includes('--report')||config){
  const root=await mkdtemp(join(tmpdir(),'vd-release-gate-'));
  try{
   const {manifest}=await buildLibrary({publicDir:'public',outputDir:join(root,'media')});
   const shellReport=await prepareShellPacks({distDir:'dist',outputDir:join(root,'shell')});
   console.log('VocaDash release report '+JSON.stringify(releaseReport(manifest,shellReport)));
   if(config){
    const verified=await verifyRemoteRelease({...config,expectedMedia:manifest,shellReport});
    console.log('VocaDash production library gate passed '+JSON.stringify(verified));
   }else console.log('VocaDash report only — R2 production not enabled or verified');
  }finally{await rm(root,{recursive:true,force:true});}
 }else console.log('VocaDash library production gate inactive — online mode unchanged');
}
