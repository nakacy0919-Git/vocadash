import {validateLibraryManifest} from './libraryFormat.js';
export const MANIFEST_LIMIT=16*1024*1024;
export function libraryOrigin(value,{pilot=false}={}){
  if(!value)return null;
  try{
    const u=new URL(value);
    if(u.protocol!=='https:'||u.username||u.password||u.pathname!=='/'||u.search||u.hash||
       /(?:^|\.)vercel\.app$/i.test(u.hostname)||/(?:^|\.)r2\.cloudflarestorage\.com$/i.test(u.hostname)||
       (!pilot&&/(?:^|\.)r2\.dev$/i.test(u.hostname))||u.origin===globalThis.location?.origin)return null;
    return u.origin;
  }catch{return null;}
}
export async function sha256(bytes){
  const hash=await globalThis.crypto.subtle.digest('SHA-256',bytes);
  return Array.from(new Uint8Array(hash),b=>b.toString(16).padStart(2,'0')).join('');
}
function cancelled(signal){if(signal?.aborted)throw signal.reason||new DOMException('Aborted','AbortError');}
async function boundedFetch(url,{limit,expected,signal,fetcher=fetch,onBytes=()=>{},cache='no-store'}){
  cancelled(signal);
  const response=await fetcher(url,{signal,credentials:'omit',redirect:'error',cache});
  if(!response.ok)throw Error('教材配信エラー ('+response.status+')');
  if(!response.body)throw Error('ストリーム取得に対応していません。');
  const reader=response.body.getReader();
  const chunks=[];let received=0;
  // One bounded pack at a time; never allocate the complete library in memory.
  try{
    while(true){cancelled(signal);const {done,value}=await reader.read();if(done)break;
      received+=value.byteLength;if(received>limit)throw Error('教材ファイルが上限を超えています。');
      chunks.push(value);onBytes(received);
    }
    if(expected!==undefined&&received!==expected)throw Error('教材ファイルのサイズが一致しません。');
  }finally{try{await reader.cancel();}catch{/* network already closed */}reader.releaseLock();}
  const joined=new Uint8Array(received);let offset=0;
  for(const chunk of chunks){joined.set(chunk,offset);offset+=chunk.byteLength;}
  return joined;
}
export async function loadLibraryRelease(origin,opts={}){
  const bytes=await boundedFetch(origin+'/release.json',{...opts,limit:4096,cache:'no-store'});
  const r=JSON.parse(new TextDecoder().decode(bytes));
  if(r?.schema!==1||typeof r.version!=='string'||!(/^[a-f0-9]{64}$/).test(r.version))throw Error('教材バージョン情報が不正です。');
  return {schema:1,version:r.version};
}
export async function loadLibraryManifest(origin,opts={}){
  const wanted=opts.version;
  if(wanted&&!(/^[a-f0-9]{64}$/).test(wanted))throw Error('Invalid release version');
  const path=wanted?'/manifests/'+wanted+'.json':'/manifest.json';
  const bytes=await boundedFetch(origin+path,{...opts,limit:MANIFEST_LIMIT,cache:wanted?'default':'no-store'});
  const m=validateLibraryManifest(JSON.parse(new TextDecoder().decode(bytes)));
  const {version,...payload}=m;
  if(wanted&&wanted!==version)throw Error('教材バージョンが一致しません。');
  if(await sha256(new TextEncoder().encode(JSON.stringify(payload)))!==version)throw Error('教材一覧の整合性を確認できません。');
  return m;
}
export function planPackInstall(manifest,savedKeys){
  validateLibraryManifest(manifest);
  const entries=Object.entries(manifest.packs);
  const missing=entries.filter(([key])=>!savedKeys.has(key));
  const total=entries.reduce((sum,[,p])=>sum+p.bytes,0);
  const needed=missing.reduce((sum,[,p])=>sum+p.bytes,0);
  return {missing,total,needed,saved:total-needed,count:entries.length,completed:entries.length-missing.length};
}
export async function savedPackKeys(store,manifest,options={}){
  return store.validPackKeys?store.validPackKeys(manifest,options):store.keys();
}
export async function installLibrary({origin,store,manifest,signal,fetcher=fetch,storage=globalThis.navigator?.storage,onProgress=()=>{},verifyExisting=false}){
  const plan=planPackInstall(manifest,await savedPackKeys(store,manifest,{verifyHash:verifyExisting,signal}));
  const estimate=await storage?.estimate?.().catch(()=>null);
  if(plan.needed&&estimate?.quota!=null&&estimate?.usage!=null&&estimate.quota-estimate.usage<plan.needed+5*1024*1024)throw Error('端末の保存容量が不足しています。空き容量を増やしてください。');
  const byPack=new Map();
  for(const f of Object.values(manifest.files)){
    if(!byPack.has(f.pack))byPack.set(f.pack,new Map());
    byPack.get(f.pack).set(f.offset+':'+f.bytes+':'+f.sha256,f);
  }
  let saved=plan.saved,completed=plan.completed;
  onProgress({saved,total:plan.total,received:0,completed,count:plan.count,needed:plan.needed});
  for(const [key,p] of plan.missing){
    cancelled(signal);
    const bytes=await boundedFetch(origin+'/'+key,{limit:p.bytes,expected:p.bytes,signal,fetcher,cache:verifyExisting?'reload':'default',
      onBytes:received=>onProgress({saved,total:plan.total,received,completed,count:plan.count,needed:plan.needed})});
    if(await sha256(bytes)!==p.sha256)throw Error('教材の整合性エラー。再試行してください。');
    for(const f of byPack.get(key).values()){
      cancelled(signal);
      if(await sha256(bytes.subarray(f.offset,f.offset+f.bytes))!==f.sha256)throw Error('教材内のファイルが破損しています。');
    }
    cancelled(signal);
    await store.putPack(key,bytes);
    saved+=p.bytes;completed++;
    onProgress({saved,total:plan.total,received:0,completed,count:plan.count,needed:plan.needed});
  }
  cancelled(signal);
  await store.activate(manifest);
  return {saved,total:plan.total,received:0,completed,count:plan.count,needed:plan.needed};
}
