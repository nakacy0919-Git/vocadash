import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { wordImageIndex } from './tools/word-image-index.mjs'
import { readFileSync,readdirSync } from 'node:fs'
import { CATEGORY_WORDS } from './src/lib/category.js'
import { buildCategoryPlan } from './src/lib/categoryPlan.js'
const dataRoot=new URL('./data/vocabulary-drafts/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',dataRoot),'utf8'));
const records=manifest.batchFiles.flatMap(path=>JSON.parse(readFileSync(new URL(path,dataRoot),'utf8')).records||[]);
// One on-demand compact chunk instead of downloading every draft/example batch for the graph.
const collocationsBySense=new Map();
for(const name of readdirSync(new URL('collocations/',dataRoot)).sort()){
 if(!name.endsWith('.json'))continue;
 for(const r of JSON.parse(readFileSync(new URL('collocations/'+name,dataRoot),'utf8')).records||[]){
  const pairs=collocationsBySense.get(r.senseId)||new Map();
  for(const c of r.collocations||[]){if(c.en&&c.ja)pairs.set(c.en,c.ja);}
  collocationsBySense.set(r.senseId,pairs);
 }
}
const universeCardRows=records.map(r=>{
 const pairs=new Map(collocationsBySense.get(r.senseId)||[]);
 for(const c of r.collocations||[]){if(c.en&&c.ja)pairs.set(c.en,c.ja);}
 return [r.headword,r.partOfSpeech,r.meaningJa,r.synonyms||'', [...pairs]];
});
const universeCardPlugin={name:'vocadash-universe-card-index',resolveId(id){if(id==='virtual:universe-card-data')return '\0'+id;},load(id){if(id==='\0virtual:universe-card-data')return 'export default '+JSON.stringify(universeCardRows);}};
const examLegacy={};const examRoot=new URL('./src/data/',import.meta.url);
for(const name of readdirSync(examRoot)){const m=name.match(/^(eiken_(?:4|3|pre2|2|pre1|1))_stage\d+\.json$/);if(!m)continue;const rows=JSON.parse(readFileSync(new URL(name,examRoot),'utf8'));for(const r of rows){const word=r.targetWord||r.choices?.[r.correct];if(word)(examLegacy[m[1]]??=[]).push(word);}}
const categoryPlan=buildCategoryPlan(records,CATEGORY_WORDS,manifest.editorialHoldWordIds||[],examLegacy);
console.log('[category curriculum] '+Object.values(categoryPlan).map(c=>c.id+':'+c.wordCount+' words/'+c.units.length+' units').join(' | '));

export default defineConfig({
  plugins: [react(), universeCardPlugin],
  define: { __VOCADASH_WORD_IMAGES__: JSON.stringify(wordImageIndex()), __VOCADASH_CATEGORY_PLAN__: JSON.stringify(categoryPlan) },
  server: {proxy: {'/api/classroom': 'http://127.0.0.1:8787'}},
  // ▼ ここを '/' に戻す
  base: '/', 
})