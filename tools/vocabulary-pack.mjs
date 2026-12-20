import {createHash} from 'node:crypto';
import {readFileSync,mkdirSync,writeFileSync} from 'node:fs';
import {resolve,dirname} from 'node:path';
import {fileURLToPath,pathToFileURL} from 'node:url';
const ROOT=new URL('../data/vocabulary-drafts/',import.meta.url);
export function createVocabularyPack(root=ROOT){
 const manifest=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
 const records=new Map();
 for(const path of manifest.batchFiles){
  const part=JSON.parse(readFileSync(new URL(path,root),'utf8'));
  for(const r of part.records||[]){
   if(!r.senseId||!r.headword||!r.meaningJa)continue;
   if(records.has(r.senseId))throw Error('Duplicate active sense '+r.senseId);
   records.set(r.senseId,r);
  }
 }
 const body=JSON.stringify([...records.values()]);
 const hash=createHash('sha256').update(body).digest('hex');
 return {body,hash,count:records.size,bytes:Buffer.byteLength(body),path:'/vocabulary-packs/'+hash+'.json'};
}
export function vocabularyPackPlugin(pack=createVocabularyPack()){
 const virtual='virtual:vocabulary-pack',id='\0'+virtual;
 return {name:'vocadash-vocabulary-pack',resolveId(source){if(source===virtual)return id;},load(source){if(source===id){const {body,...metadata}=pack;return 'export default '+JSON.stringify(metadata);}},
  configureServer(server){server.middlewares.use((req,res,next)=>{if(req.url!==pack.path)return next();res.setHeader('Content-Type','application/json');res.setHeader('Cache-Control','public, max-age=31536000, immutable');res.end(pack.body);});},
  generateBundle(){this.emitFile({type:'asset',fileName:pack.path.slice(1),source:pack.body});}};
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
 const pack=createVocabularyPack(),out=resolve(process.argv[2]||'dist',pack.path.slice(1));mkdirSync(dirname(out),{recursive:true});writeFileSync(out,pack.body);
 console.log(JSON.stringify({file:out,key:pack.path.slice(1),hash:pack.hash,count:pack.count,bytes:pack.bytes},null,2));
}
