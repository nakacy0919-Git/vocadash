// Shared browser/Node format. Paths are decoded public paths, never URLs.
const HASH=/^[a-f0-9]{64}$/;
const PACK=/^packs\/[a-f0-9]{64}\.bin$/;
const TYPES={webp:'image/webp',png:'image/png',jpg:'image/jpeg',jpeg:'image/jpeg',avif:'image/avif',gif:'image/gif',mp3:'audio/mpeg',m4a:'audio/mp4',wav:'audio/wav',ogg:'audio/ogg',aac:'audio/aac',opus:'audio/ogg'};
const MEDIA_FOLDERS=new Set(['adjective','battle','elementary-examples','examples','factbook-slides','highschool-examples','noun','phrasal_verb','verb','word-profiles']);
const ROOT_IMAGES=new Set(['library-study-hd.avif','library-study.webp','vocasheet-banner.jpeg','vocasheet-guide.jpeg']);
export function mediaType(path) {
  return TYPES[String(path).split('.').pop().toLowerCase()]||null;
}
export function safeMediaPath(path) {
  if(typeof path!=='string'||!path.startsWith('/')||/[\\\\?#%\u0000-\u001f]/.test(path))return false;
  const parts=path.slice(1).split('/');
  if(parts.some(p=>!p||p==='.'||p==='..'||p.startsWith('.')))return false;
  const type=mediaType(path);
  if(parts[0]==='audio')return parts.length>=2&&type?.startsWith('audio/')===true;
  return parts[0]==='images'&&type?.startsWith('image/')===true&&
    (parts.length===2?ROOT_IMAGES.has(parts[1]):MEDIA_FOLDERS.has(parts[1]));
}
const own=(obj,key)=>Object.prototype.hasOwnProperty.call(obj,key);
const integer=(value,min=0)=>Number.isSafeInteger(value)&&value>=min;
export function validateLibraryManifest(m) {
  if(!m||m.schema!==1||!HASH.test(m.version)||!m.files||!m.packs||
      Array.isArray(m.files)||Array.isArray(m.packs)||typeof m.files!=='object'||typeof m.packs!=='object') throw Error('Invalid library manifest');
  const packKeys=Object.keys(m.packs), paths=Object.keys(m.files);
  if(!packKeys.length||!paths.length||packKeys.length>10000||paths.length>200000)throw Error('Invalid library size');
  for(const [key,p] of Object.entries(m.packs)){
    if(!PACK.test(key)||!p||!HASH.test(p.sha256)||key!=='packs/'+p.sha256+'.bin'||!integer(p.bytes,1)||p.bytes>32*1024*1024)throw Error('Invalid pack: '+key);
  }
  const used=new Set();
  for(const [path,f] of Object.entries(m.files)){
    if(!safeMediaPath(path)||!f||!own(m.packs,f.pack)||!HASH.test(f.sha256)||!integer(f.offset)||
      !integer(f.bytes,1)||f.offset+f.bytes>m.packs[f.pack].bytes||f.type!==mediaType(path))throw Error('Invalid media: '+path);
    used.add(f.pack);
  }
  if(used.size!==packKeys.length)throw Error('Unreferenced pack');
  return m;
}
// Only missing immutable content needs downloading. A client must check that
// the corresponding local bytes really exist before adding a hash to savedHashes.
export function planMissingPacks(manifest,savedHashes=new Set()) {
  validateLibraryManifest(manifest);
  const grouped=new Map();
  for(const [path,f] of Object.entries(manifest.files)){
    if(savedHashes.has(f.sha256))continue;
    if(!grouped.has(f.pack))grouped.set(f.pack,[]);
    grouped.get(f.pack).push({path,...f});
  }
  return [...grouped].map(([pack,files])=>({pack,...manifest.packs[pack],files}));
}
