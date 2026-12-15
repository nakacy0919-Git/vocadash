import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { wordImageIndex,wordImageGalleryIndex } from './tools/word-image-index.mjs'
import { readFileSync,readdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { CATEGORY_WORDS } from './src/lib/category.js'
import { buildCategoryPlan } from './src/lib/categoryPlan.js'
const dataRoot=new URL('./data/vocabulary-drafts/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',dataRoot),'utf8'));
const readDraftPart=path=>JSON.parse(readFileSync(new URL(path,dataRoot),'utf8'));
const batchParts=manifest.batchFiles.map(readDraftPart);
const records=batchParts.flatMap(part=>part.records||[]);
const translationPaths=readdirSync(new URL('collocations/',dataRoot)).filter(name=>name.endsWith('.json')).sort().map(name=>'collocations/'+name);
const translationParts=translationPaths.map(readDraftPart);
// Voice search historically includes alternative batches too. Reuse canonical
// batches and ship only the additional files when voice search needs them.
const activePaths=new Set(manifest.batchFiles);
const voiceExtraPaths=readdirSync(new URL('batches/',dataRoot)).filter(name=>name.endsWith('.json')).map(name=>'batches/'+name).filter(path=>!activePaths.has(path)).sort();
const voiceExtraParts=voiceExtraPaths.map(readDraftPart);
// Both consumers already require their entire respective dataset. Emit one lazy,
// content-hashed module per dataset instead of one HTTP request per JSON batch.
// Keep the full JSON, including metadata, and preserve the original file order.
const transferDatasets={
 'virtual:vocadash-draft-batches':{paths:manifest.batchFiles,parts:batchParts},
 'virtual:vocadash-voice-extra-batches':{paths:voiceExtraPaths,parts:voiceExtraParts},
 'virtual:vocadash-translated-collocations':{paths:translationPaths,parts:translationParts}
};
let isBuild=false;
const vocabularyTransferPlugin={
 name:'vocadash-vocabulary-transfer',
 configResolved(config){isBuild=config.command==='build';},
 resolveId(id){if(Object.hasOwn(transferDatasets,id))return '\0'+id;},
 load(id){
  if(!id.startsWith('\0'))return;
  const dataset=transferDatasets[id.slice(1)];
  if(!dataset)return;
  this.addWatchFile(fileURLToPath(new URL('manifest.json',dataRoot)));
  for(const path of dataset.paths)this.addWatchFile(fileURLToPath(new URL(path,dataRoot)));
  // Read again in development to avoid retaining stale data after edits.
  const parts=isBuild?dataset.parts:dataset.paths.map(readDraftPart);
  return 'export const paths='+JSON.stringify(dataset.paths)+';export default JSON.parse('+JSON.stringify(JSON.stringify(parts))+');';
 }
};
// One on-demand compact chunk instead of downloading every draft/example batch for the graph.
const collocationsBySense=new Map();
for(const part of translationParts){
 for(const r of part.records||[]){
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
// Reuse explicitly authored word-family POS metadata without inventing word classes.
const familyPos={動詞:'verb',名詞:'noun',形容詞:'adjective',副詞:'adverb'};
const metadataRows=new Map();
for(const name of readdirSync(new URL('./src/data/',import.meta.url)).filter(n=>n.startsWith('universe-word-families-')&&n.endsWith('.json'))){
 const families=JSON.parse(readFileSync(new URL('./src/data/'+name,import.meta.url),'utf8')).families||[];
 for(const group of families)for(const w of group){
  const pos=familyPos[w.partOfSpeech];if(w.word&&pos&&w.meaning)metadataRows.set([w.word,pos,w.meaning].join('\u0000'),[w.word,pos,w.meaning,'',[]]);
 }
}
for(const w of CATEGORY_WORDS){const pos={v:'verb',n:'noun',a:'adjective',r:'adverb'}[w.pos];if(pos)metadataRows.set([w.word,pos,w.meaning].join('\u0000'),[w.word,pos,w.meaning,'',[]]);}
universeCardRows.push(...metadataRows.values());
const universeCardPlugin={name:'vocadash-universe-card-index',resolveId(id){if(id==='virtual:universe-card-data')return '\0'+id;},load(id){if(id==='\0virtual:universe-card-data')return 'export default '+JSON.stringify(universeCardRows);}};
const examLegacy={};const examRoot=new URL('./src/data/',import.meta.url);
for(const name of readdirSync(examRoot)){const m=name.match(/^(eiken_(?:4|3|pre2|2|pre1|1))_stage\d+\.json$/);if(!m)continue;const rows=JSON.parse(readFileSync(new URL(name,examRoot),'utf8'));for(const r of rows){const word=r.targetWord||r.choices?.[r.correct];if(word)(examLegacy[m[1]]??=[]).push(word);}}
const bookExamLegacy={...examLegacy,eiken_1:[...(examLegacy.eiken_1||[])]};
for(const name of readdirSync(examRoot).filter(n=>/^eiken(?:1_(?:noun|verb|adjective)|_phrasal_verb)\.json$/.test(n))){
 for(const row of JSON.parse(readFileSync(new URL(name,examRoot),'utf8'))){
  const word=row.targetWord||row.choices?.[row.correct];if(word)bookExamLegacy.eiken_1.push(word);
 }
}
const categoryPlan=buildCategoryPlan(records,CATEGORY_WORDS,manifest.editorialHoldWordIds||[],examLegacy);
console.log('[category curriculum] '+Object.values(categoryPlan).map(c=>c.id+':'+c.wordCount+' words/'+c.units.length+' units').join(' | '));

export default defineConfig({
  plugins: [react(), universeCardPlugin, vocabularyTransferPlugin],
  define: { __VOCADASH_WORD_IMAGES__: JSON.stringify(wordImageIndex()), __VOCADASH_WORD_GALLERIES__: JSON.stringify(wordImageGalleryIndex()), __VOCADASH_CATEGORY_PLAN__: JSON.stringify(categoryPlan), __VOCADASH_BOOK_EXAM_LEGACY__: JSON.stringify(bookExamLegacy) },
  server: {proxy: {'/api/classroom': 'http://127.0.0.1:8787'}},
  // ▼ ここを '/' に戻す
  base: '/', 
})