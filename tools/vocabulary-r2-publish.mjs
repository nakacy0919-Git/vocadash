import {execFile} from 'node:child_process';
import {promisify} from 'node:util';
import {createHash} from 'node:crypto';
import {readFile,mkdtemp,rm,writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createVocabularyPack} from './vocabulary-pack.mjs';
const hash=b=>createHash('sha256').update(b).digest('hex');
const exec=promisify(execFile);
const publicOrigin='https://vocadash-assets.pic-speak-story.com';
const appOrigin='https://vocadash.pic-speak-story.com';
export function assertApproved(pack,approval){
 if(approval.bucket!=='vocadash-media'||approval.hash!==pack.hash||approval.bytes!==pack.bytes||approval.count!==pack.count||!(/^[a-f0-9]{64}$/).test(pack.hash)||pack.path!=='/vocabulary-packs/'+pack.hash+'.json'||Buffer.byteLength(pack.body)!==pack.bytes||hash(pack.body)!==pack.hash)throw Error('Vocabulary release does not match the reviewed approval');
 return pack.path.slice(1);
}
export async function publishVocabularyPack(pack,approval,remote){
 const key=assertApproved(pack,approval),body=Buffer.from(pack.body);
 const verify=bytes=>{if(bytes.length!==pack.bytes||hash(bytes)!==pack.hash)throw Error('R2 object mismatch: '+key);};
 const previous=await remote.get(key);
 if(previous){verify(previous);return {key,status:'already verified',bytes:pack.bytes};}
 await remote.put(key,body);
 const stored=await remote.get(key);if(!stored)throw Error('Published object not found');
 verify(stored);return {key,status:'uploaded and verified',bytes:pack.bytes};
}
export async function verifyPublicVocabularyPack(pack,{fetcher=fetch}={}){
 const response=await fetcher(publicOrigin+pack.path,{headers:{Origin:appOrigin},redirect:'error',signal:AbortSignal.timeout(30000)});
 if(!response.ok)throw Error('Custom domain returned HTTP '+response.status+'; leave application origin unchanged');
 const allow=response.headers.get('access-control-allow-origin');
 if(allow!==appOrigin&&allow!=='*')throw Error('Custom domain CORS does not permit the application origin');
 const bytes=Buffer.from(await response.arrayBuffer());
 if(bytes.length!==pack.bytes||hash(bytes)!==pack.hash)throw Error('Public vocabulary pack integrity mismatch');
 if(!response.headers.get('cache-control')?.includes('immutable'))throw Error('Public pack does not have immutable cache headers');
 return {url:publicOrigin+pack.path,bytes:bytes.length,hash:pack.hash,cors:allow,cache:response.headers.get('cache-control')};
}
function awsRemote(account,bucket){
 if(!/^[a-f0-9]{32}$/i.test(account||'')||bucket!=='vocadash-media')throw Error('Invalid R2 account or bucket');
 async function run(args){
  return exec('aws',['s3api',...args,'--endpoint-url','https://'+account+'.r2.cloudflarestorage.com','--region','auto','--no-cli-pager','--output','json'],{timeout:120000,maxBuffer:1024*1024,env:{...process.env,AWS_PAGER:'',AWS_REQUEST_CHECKSUM_CALCULATION:'when_required',AWS_RESPONSE_CHECKSUM_VALIDATION:'when_required'}});
 }
 async function temporary(fn){const dir=await mkdtemp(join(tmpdir(),'voca-r2-'));try{return await fn(join(dir,'pack.json'));}finally{await rm(dir,{recursive:true,force:true});}}
 return {
  async get(key){return temporary(async file=>{try{await run(['get-object','--bucket',bucket,'--key',key,file]);return await readFile(file);}catch(e){if(/\(NoSuchKey\)|\(404\)|\(NotFound\)/.test(e.stderr||''))return null;throw Error('R2 get-object failed; verify permissions and bucket');}});},
  async put(key,bytes){return temporary(async file=>{await writeFile(file,bytes);try{await run(['put-object','--bucket',bucket,'--key',key,'--body',file,'--content-type','application/json','--cache-control','public, max-age=31536000, immutable','--storage-class','STANDARD','--if-none-match','*']);}catch{throw Error('Conditional R2 write failed; no overwrite attempted');}});}
 };
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const pack=createVocabularyPack(),approval=JSON.parse(await readFile(new URL('../docs/r2-vocabulary-pack-approval.json',import.meta.url),'utf8'));
 const key=assertApproved(pack,approval);
 if(process.argv.includes('--publish'))console.log(JSON.stringify(await publishVocabularyPack(pack,approval,awsRemote(process.env.R2_ACCOUNT_ID,approval.bucket))));
 else if(process.argv.includes('--verify-public'))console.log(JSON.stringify(await verifyPublicVocabularyPack(pack)));
 else console.log(JSON.stringify({key,bucket:approval.bucket,bytes:pack.bytes,hash:pack.hash,count:pack.count}));
}
