import {readFile,readdir,writeFile} from 'node:fs/promises';
import {resolve,join} from 'node:path';
import {createHash} from 'node:crypto';
import {pathToFileURL} from 'node:url';
import {shellType,validateShell} from '../public/complete-library-shell.js';
const hash=b=>createHash('sha256').update(b).digest('hex');
export async function buildShell(distDir){
 const dir=resolve(distDir);
 const names=(await readdir(join(dir,'assets'),{withFileTypes:true})).sort((a,b)=>a.name<b.name?-1:a.name>b.name?1:0);
 const paths=['/index.html','/vocadash-brand-icon-20261203.png','/apple-touch-icon.PNG'];
 for(const e of names){
   if(!e.isFile()||!shellType('/assets/'+e.name))throw Error('Unexpected public build asset: '+e.name);
   paths.push('/assets/'+e.name);
 }
 const files=[];
 for(const path of paths){const b=await readFile(join(dir,path.slice(1)));files.push({path,bytes:b.length,sha256:hash(b)});}
 const payload={schema:1,files};
 const m={...payload,version:hash(Buffer.from(JSON.stringify(payload)))};
 validateShell(m);
 await writeFile(join(dir,'complete-library-shell.json'),JSON.stringify(m));
 return {version:m.version,files:files.length,bytes:files.reduce((n,f)=>n+f.bytes,0)};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log('VocaDash public app shell '+JSON.stringify(await buildShell(process.argv[2]||'dist')));
