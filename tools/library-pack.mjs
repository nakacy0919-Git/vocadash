import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile, mkdir, lstat } from 'node:fs/promises';
import { resolve, relative, join, sep } from 'node:path';
import { pathToFileURL } from 'node:url';
import { validateLibraryManifest, mediaType, safeMediaPath } from '../src/lib/libraryFormat.js';

const digest = bytes => createHash('sha256').update(bytes).digest('hex');
const compare = (a,b) => a < b ? -1 : a > b ? 1 : 0;
export const DEFAULT_PACK_BYTES = 24 * 1024 * 1024;
async function walk(root, folder) {
  const result = [];
  let entries;
  try { entries = await readdir(join(root,folder), {withFileTypes:true}); }
  catch(e) { if(e.code==='ENOENT') return result; throw e; }
  for(const e of entries.sort((a,b)=>compare(a.name,b.name))) {
    const p = folder+'/'+e.name;
    if(e.isSymbolicLink()) throw Error('Symlink forbidden: '+p);
    if(e.isDirectory()) result.push(...await walk(root,p));
    else if(e.isFile() && safeMediaPath('/'+p)) result.push('/'+p);
  }
  return result;
}
export async function buildLibrary({publicDir, outputDir, previous=null, maxPackBytes=DEFAULT_PACK_BYTES}) {
  if(!Number.isSafeInteger(maxPackBytes)||maxPackBytes<1||maxPackBytes>32*1024*1024) throw Error('Invalid pack size');
  const root=resolve(publicDir), out=resolve(outputDir);
  const rel=relative(root,out);
  if(!rel||(!rel.startsWith('..'+sep)&&rel!=='..'&&!rel.startsWith(sep))) throw Error('Output must be outside public');
  if(previous) validateLibraryManifest(previous);
  for(const folder of ['images','audio']) {
    const info=await lstat(join(root,folder)).catch(e=>{if(e.code==='ENOENT')return null;throw e;});
    if(info&&!info.isDirectory()) throw Error('Invalid media folder: '+folder);
  }
  const paths=(await Promise.all(['images','audio'].map(folder=>walk(root,folder)))).flat().sort(compare);
  if(!paths.length) throw Error('No public media found');
  const previousByHash=new Map();
  for(const entry of Object.values(previous?.files||{})) previousByHash.set(entry.sha256,entry);
  const descriptors=new Map(), objects=new Map(), files=Object.create(null), pending=[];
  let pendingBytes=0, newBytes=0, newPacks=0;
  await mkdir(out,{recursive:true});
  async function flush() {
    if(!pending.length)return;
    const bytes=Buffer.concat(pending.map(x=>x.bytes),pendingBytes);
    const sha256=digest(bytes);
    const pack='packs/'+sha256+'.bin';
    await mkdir(join(out,'packs'),{recursive:true});
    await writeFile(join(out,pack),bytes);
    descriptors.set(pack,{bytes:bytes.length,sha256});
    let offset=0;
    for(const item of pending) {
      objects.set(item.sha256,{pack,offset,bytes:item.bytes.length,sha256:item.sha256});
      offset+=item.bytes.length;
    }
    newBytes+=bytes.length;newPacks++;
    pending.length=0;pendingBytes=0;
  }
  // Hash content once, and reuse previously published immutable objects.
  const rows=[];
  const pendingHashes=new Set();
  for(const path of paths) {
    const bytes=await readFile(join(root,path.slice(1)));
    if(!bytes.length||bytes.length>maxPackBytes) throw Error('Invalid media size: '+path);
    const sha256=digest(bytes);
    rows.push({path,sha256,type:mediaType(path)});
    if(objects.has(sha256)||pendingHashes.has(sha256)) continue;
    const old=previousByHash.get(sha256);
    if(old&&old.bytes===bytes.length) {
      const {pack,offset,bytes:size}=old;
      descriptors.set(pack,previous.packs[pack]);
      objects.set(sha256,{pack,offset,bytes:size,sha256});
      continue;
    }
    if(pendingBytes+bytes.length>maxPackBytes) await flush();
    pending.push({bytes,sha256});pendingHashes.add(sha256);pendingBytes+=bytes.length;
  }
  await flush();
  for(const row of rows) files[row.path]={...objects.get(row.sha256),type:row.type};
  const packs=Object.fromEntries([...descriptors.entries()].sort((a,b)=>compare(a[0],b[0])));
  const payload={schema:1,files,packs};
  const manifest={...payload,version:digest(Buffer.from(JSON.stringify(payload)))};
  validateLibraryManifest(manifest);
  const statistics={files:paths.length,uniqueObjects:objects.size,packs:Object.keys(packs).length,
    logicalBytes:Object.values(files).reduce((n,f)=>n+f.bytes,0),
    downloadBytes:Object.values(packs).reduce((n,p)=>n+p.bytes,0),newBytes,newPacks,
    reusedPacks:Object.keys(packs).length-newPacks};
  await writeFile(join(out,'manifest.json'),JSON.stringify(manifest));
  await mkdir(join(out,'manifests'),{recursive:true});
  await writeFile(join(out,'manifests',manifest.version+'.json'),JSON.stringify(manifest));
  // Upload release.json last after remote verification.
  await writeFile(join(out,'release.json'),JSON.stringify({schema:1,version:manifest.version}));
  return {manifest,statistics};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href) {
  const args=process.argv.slice(2);
  const get=flag=>{const i=args.indexOf(flag);return i<0?undefined:args[i+1];};
  const outputDir=get('--out');
  if(!outputDir) throw Error('Usage: node tools/library-pack.mjs --out <outside-public-directory> [--previous <published-manifest.json>]');
  const previousPath=get('--previous');
  const previous=previousPath?JSON.parse(await readFile(previousPath,'utf8')):null;
  const {statistics,manifest}=await buildLibrary({publicDir:'public',outputDir,previous});
  console.log(JSON.stringify({version:manifest.version,...statistics},null,2));
}
