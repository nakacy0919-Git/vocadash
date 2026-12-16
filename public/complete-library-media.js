// Shared pure request/response logic for the service worker and Node tests.
const MEDIA=/\.(webp|png|jpe?g|avif|gif|mp3|m4a|wav|ogg|aac|opus)$/i;
const HASH=/^[a-f0-9]{64}$/;
export function mediaPath(request,origin){
  if(!['GET','HEAD'].includes(request.method)||request.mode==='navigate')return null;
  const u=new URL(request.url);
  if(u.origin!==origin||u.search||u.hash||!/^\/(images|audio)\//.test(u.pathname)||/%2f|%5c/i.test(u.pathname))return null;
  let path;try{path=decodeURIComponent(u.pathname);}catch{return null;}
  if(/[\\\\?#%\u0000-\u001f]/.test(path)||path.slice(1).split('/').some(p=>!p||p==='.'||p==='..'||p.startsWith('.'))||!MEDIA.test(path))return null;
  return path;
}
export function mediaRange(value,size){
  if(!value)return null;
  // Multiple ranges are deliberately ignored (full 200 response).
  if(value.includes(','))return null;
  const m=/^bytes=(\d*)-(\d*)$/i.exec(value.trim());
  if(!m||(!m[1]&&!m[2]))return null;
  const a=m[1]?Number(m[1]):null,b=m[2]?Number(m[2]):null;
  if((a!==null&&!Number.isSafeInteger(a))||(b!==null&&!Number.isSafeInteger(b)))return false;
  if(a===null){if(!b)return false;return {start:Math.max(0,size-b),end:size-1};}
  if(a>=size||(b!==null&&b<a))return false;
  return {start:a,end:Math.min(size-1,b===null?size-1:b)};
}
export function unavailable(){
  return new Response(null,{status:503,headers:{'Cache-Control':'no-store','X-VocaDash-Library':'repair-required'}});
}
export function localMediaResponse(request,entry,pack,expectedPackBytes){
  if(!(pack instanceof Blob)||pack.size!==expectedPackBytes||!entry||!HASH.test(entry.sha256)||
    !Number.isSafeInteger(entry.offset)||entry.offset<0||!Number.isSafeInteger(entry.bytes)||entry.bytes<1||
    entry.offset+entry.bytes>pack.size||!/^(image|audio)\/[a-z0-9.+-]+$/i.test(entry.type))return unavailable();
  const etag='"'+entry.sha256+'"';
  const headers=new Headers({'Content-Type':entry.type,'Cache-Control':'no-store','Accept-Ranges':'bytes','ETag':etag,'X-VocaDash-Library':'local'});
  // Do not let a partial response be mistaken for a complete file.
  const range=request.method==='GET'&&(!request.headers.has('If-Range')||request.headers.get('If-Range')===etag)?mediaRange(request.headers.get('Range'),entry.bytes):null;
  if(range===false){headers.set('Content-Range','bytes */'+entry.bytes);return new Response(null,{status:416,headers});}
  if(range){headers.set('Content-Range','bytes '+range.start+'-'+range.end+'/'+entry.bytes);headers.set('Content-Length',String(range.end-range.start+1));
    return new Response(pack.slice(entry.offset+range.start,entry.offset+range.end+1,entry.type),{status:206,headers});}
  headers.set('Content-Length',String(entry.bytes));
  return new Response(request.method==='HEAD'?null:pack.slice(entry.offset,entry.offset+entry.bytes,entry.type),{status:200,headers});
}
export async function routeMedia(request,path,{manifest,getPack,online,onMissing=()=>{}}){
  if(!manifest||!Object.hasOwn(manifest.files||{},path))return online(request);
  const entry=manifest.files[path];
  let response;
  try{response=localMediaResponse(request,entry,await getPack(entry.pack),manifest.packs?.[entry.pack]?.bytes);}
  catch{response=unavailable();}
  // A known missing pack never silently triggers thousands of Vercel image requests.
  if(response.status===503)try{onMissing();}catch{/* notification is optional */}
  return response;
}
