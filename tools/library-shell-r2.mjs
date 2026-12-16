import {readFile,writeFile,mkdir} from 'node:fs/promises';
import {resolve,join,relative,sep} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {validateShell} from '../src/lib/libraryShellFormat.js';
import {shellPackPlan} from '../src/lib/libraryShellPacks.js';
import {libraryOrigin} from '../src/lib/libraryInstaller.js';
import {awsRemote} from './library-r2-publish.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const cache='public, max-age=31536000, immutable';
export async function prepareShellPacks({distDir,outputDir}){
 const dist=resolve(distDir),out=resolve(outputDir),rel=relative(dist,out);
 if(!rel||(!rel.startsWith('..'+sep)&&rel!=='..'))throw Error('Shell pack output must be outside dist');
 const inventory=validateShell(JSON.parse(await readFile(join(dist,'complete-library-shell.json'),'utf8')));
 const {version,...payload}=inventory;
 if(hash(Buffer.from(JSON.stringify(payload)))!==version)throw Error('Invalid build inventory hash');
 const packs=shellPackPlan(inventory);
 await mkdir(join(out,'shell-packs',version),{recursive:true});
 const descriptors=[];
 for(const p of packs){
  const parts=[];
  for(const f of p.files){
   const b=await readFile(join(dist,f.path.slice(1)));
   if(b.length!==f.bytes||hash(b)!==f.sha256)throw Error('Build asset mismatch: '+f.path);
   parts.push(b);
  }
  const b=Buffer.concat(parts,p.bytes);await writeFile(join(out,p.key),b);
  descriptors.push({key:p.key,bytes:p.bytes,sha256:hash(b)});
 }
 const report={version,packs:descriptors,bytes:descriptors.reduce((n,p)=>n+p.bytes,0),files:packs.reduce((n,p)=>n+p.files.length,0)};
 await writeFile(join(out,'shell-report.json'),JSON.stringify(report));
 return report;
}
export async function publishShellPacks({report,outputDir,remote,approvedVersion}){
 if(approvedVersion!==report.version||!(/^[a-f0-9]{64}$/).test(report.version))throw Error('Exact reviewed shell version required');
 let uploaded=0,reused=0;
 for(const [i,p] of report.packs.entries()){
  if(p.key!=='shell-packs/'+report.version+'/'+i+'.bin'||p.bytes<1||p.bytes>32*1024*1024)throw Error('Invalid shell pack descriptor');
  const b=await readFile(join(outputDir,p.key));
  const verify=x=>{if(x.length!==p.bytes||hash(x)!==p.sha256)throw Error('Shell pack checksum mismatch: '+p.key);};
  verify(b);
  const existing=await remote.get(p.key);
  if(existing){verify(existing.bytes);reused++;}
  else{await remote.put(p.key,b,{ifNoneMatch:'*',cache,type:'application/octet-stream'});uploaded++;}
  verify(await remote.publicGet(p.key,p.bytes));
 }
 return {version:report.version,uploaded,reused};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const args=process.argv.slice(2),get=k=>{const i=args.indexOf(k);return i<0?undefined:args[i+1];};
 const outputDir=get('--out');if(!outputDir)throw Error('Use --dist <dist> --out <outside-dist> [--publish --approve <version> --pilot]');
 const report=await prepareShellPacks({distDir:get('--dist')||'dist',outputDir});
 console.log(JSON.stringify(report,null,2));
 if(args.includes('--publish')){
  const origin=libraryOrigin(process.env.R2_LIBRARY_ORIGIN,{pilot:args.includes('--pilot')});
  const appOrigin=process.env.LIBRARY_APP_ORIGIN;const app=new URL(appOrigin);
  if(!origin||app.protocol!=='https:'||app.origin!==appOrigin||origin===appOrigin)throw Error('Distinct approved HTTPS origins required');
  const remote=awsRemote({account:process.env.R2_ACCOUNT_ID,bucket:process.env.R2_BUCKET,origin,appOrigin});
  console.log(JSON.stringify(await publishShellPacks({report,outputDir,remote,approvedVersion:get('--approve')})));
 }
}
