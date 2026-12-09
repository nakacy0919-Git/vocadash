import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { wordImageIndex,wordImageGalleryIndex } from './tools/word-image-index.mjs'
import { readFileSync,readdirSync } from 'node:fs'
import { CATEGORY_WORDS } from './src/lib/category.js'
import { buildCategoryPlan } from './src/lib/categoryPlan.js'
const dataRoot=new URL('./data/vocabulary-drafts/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',dataRoot),'utf8'));
const records=manifest.batchFiles.flatMap(path=>JSON.parse(readFileSync(new URL(path,dataRoot),'utf8')).records||[]);
const examLegacy={};const examRoot=new URL('./src/data/',import.meta.url);
for(const name of readdirSync(examRoot)){const m=name.match(/^(eiken_(?:4|3|pre2|2|pre1|1))_stage\d+\.json$/);if(!m)continue;const rows=JSON.parse(readFileSync(new URL(name,examRoot),'utf8'));for(const r of rows){const word=r.targetWord||r.choices?.[r.correct];if(word)(examLegacy[m[1]]??=[]).push(word);}}
const categoryPlan=buildCategoryPlan(records,CATEGORY_WORDS,manifest.editorialHoldWordIds||[],examLegacy);
console.log('[category curriculum] '+Object.values(categoryPlan).map(c=>c.id+':'+c.wordCount+' words/'+c.units.length+' units').join(' | '));

export default defineConfig({
  plugins: [react()],
  define: { __VOCADASH_WORD_IMAGES__: JSON.stringify(wordImageIndex()), __VOCADASH_WORD_GALLERIES__: JSON.stringify(wordImageGalleryIndex()), __VOCADASH_CATEGORY_PLAN__: JSON.stringify(categoryPlan) },
  server: {proxy: {'/api/classroom': 'http://127.0.0.1:8787'}},
  // ▼ ここを '/' に戻す
  base: '/', 
})