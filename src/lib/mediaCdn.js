// Public educational images only. The manifest is activated after byte verification.
export const MEDIA_EXT=/\.(?:webp|png|jpe?g|avif|gif)$/i;
export function publicMediaPath(src){
 if(typeof src!=='string'||!src.startsWith('/images/')||/[?#\\]/.test(src))return null;
 try{const parts=src.slice(1).split('/').map(decodeURIComponent);
 if(parts.some(p=>!p||p==='.'||p==='..'||/[\/\\\u0000-\u001f]/.test(p)))return null;
 const path='/'+parts.join('/');return MEDIA_EXT.test(path)?path:null;
 }catch{return null;}
}
export function mediaObjectKey(hash,path){
 const ext=path.match(MEDIA_EXT)?.[0].toLowerCase();
 return /^[a-f0-9]{64}$/.test(hash)&&ext?'media/'+hash+ext:null;
}
export function cdnImageSource(src,manifest){
 const path=publicMediaPath(src);if(!path||!manifest?.origin||!manifest?.objects||!Object.hasOwn(manifest.objects,path))return src;
 try{const origin=new URL(manifest.origin);if(origin.protocol!=='https:'||origin.username||origin.password||origin.pathname!=='/'||origin.search||origin.hash||origin.hostname.endsWith('.r2.dev'))return src;
 const key=mediaObjectKey(manifest.objects[path],path);return key?new URL('/'+key,origin).href:src;
 }catch{return src;}
}
