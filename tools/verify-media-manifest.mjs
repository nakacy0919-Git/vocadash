// Fail the build instead of serving stale/mismatched verified images.
import {readFile,lstat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {resolve,sep} from 'node:path';
import {cdnImageSource,publicMediaPath} from '../src/lib/mediaCdn.js';
const manifest=JSON.parse(await readFile('src/data/media-cdn.json','utf8'));
const root=resolve('public');
const entries=Object.entries(manifest.objects||{});
if(!entries.length){console.log('Media CDN disabled; same-origin delivery retained.');process.exit(0);}
let index=0;
async function worker(){
 while(index<entries.length){
  const [path,expected]=entries[index++];
  const encoded=path.split('/').map(encodeURIComponent).join('/');
  if(publicMediaPath(encoded)!==path||cdnImageSource(encoded,manifest)===encoded)throw Error('Invalid media manifest entry: '+path);
  const file=resolve(root,'.'+path);
  if(!file.startsWith(root+sep)||!(await lstat(file)).isFile())throw Error('Missing local fallback: '+path);
  const actual=createHash('sha256').update(await readFile(file)).digest('hex');
  if(actual!==expected)throw Error('Stale CDN manifest: '+path+'; rerun migration or remove this entry to use origin.');
 }
}
await Promise.all(Array.from({length:8},worker));
console.log('Validated '+entries.length+' local image hashes.');
