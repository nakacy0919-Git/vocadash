// Public build output only. No navigation with assignment/auth parameters.
export const SHELL_PREFIX='vocadash-public-shell-v1-';
const HASH=/^[a-f0-9]{64}$/;
const TYPES={js:'text/javascript',mjs:'text/javascript',css:'text/css',json:'application/json',png:'image/png',webp:'image/webp',jpg:'image/jpeg',jpeg:'image/jpeg',avif:'image/avif',gif:'image/gif',svg:'image/svg+xml',woff:'font/woff',woff2:'font/woff2',ttf:'font/ttf',otf:'font/otf',wasm:'application/wasm',mp3:'audio/mpeg'};
const ROOT={'/index.html':'text/html; charset=utf-8','/vocadash-brand-icon-20261203.png':'image/png','/apple-touch-icon.PNG':'image/png'};
export function shellType(path){
 if(Object.hasOwn(ROOT,path))return ROOT[path];
 if(!/^\/assets\/[A-Za-z0-9_.-]+$/.test(path)||path.includes('..'))return null;
 return TYPES[path.split('.').pop().toLowerCase()]||null;
}
export function validateShell(m){
 if(!m||m.schema!==1||!HASH.test(m.version)||!Array.isArray(m.files)||!m.files.length||m.files.length>5000)throw Error('Invalid app inventory');
 const seen=new Set();let total=0;
 for(const f of m.files){
  if(!f||!shellType(f.path)||seen.has(f.path)||!Number.isSafeInteger(f.bytes)||f.bytes<1||f.bytes>32*1024*1024||!HASH.test(f.sha256))throw Error('Invalid app file');
  seen.add(f.path);total+=f.bytes;
 }
 if(!seen.has('/index.html')||!m.files.some(f=>f.path.startsWith('/assets/')&&f.path.endsWith('.js'))||total>256*1024*1024)throw Error('Incomplete app inventory');
 return m;
}
export function shellCacheName(version){if(!HASH.test(version))throw Error('Invalid app version');return SHELL_PREFIX+version;}
export function shellRequest(request,origin){
 if(request.method!=='GET')return null;
 const u=new URL(request.url);if(u.origin!==origin||u.hash)return null;
 if(request.mode==='navigate'){
  if(u.pathname==='/'&&(!u.search||u.search==='?completeLibrary=1'))return {kind:'navigation',path:'/index.html'};
  return null;
 }
 if(request.cache==='no-store'||u.search||u.pathname==='/index.html'||!shellType(u.pathname))return null;
 return {kind:'asset',path:u.pathname};
}
// Never store a server response from navigation. Use only a verified, explicitly installed shell.
export async function routeShell(request,route,{cache,online}){
 if(route.kind==='navigation'){
   try{const response=await online(request);if(response.status<500)return response;const saved=await cache(route.path);return saved||response;}
   catch(e){const saved=await cache(route.path);if(saved)return saved;throw e;}
 }
 return (await cache(route.path))||online(request);
}
