import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { wordImageIndex } from './tools/word-image-index.mjs'
import { readFileSync } from 'node:fs'
import { CATEGORY_WORDS } from './src/lib/category.js'
import { buildCategoryPlan } from './src/lib/categoryPlan.js'
const dataRoot=new URL('./data/vocabulary-drafts/',import.meta.url);
const manifest=JSON.parse(readFileSync(new URL('manifest.json',dataRoot),'utf8'));
const records=manifest.batchFiles.flatMap(path=>JSON.parse(readFileSync(new URL(path,dataRoot),'utf8')).records||[]);
const categoryPlan=buildCategoryPlan(records,CATEGORY_WORDS,manifest.editorialHoldWordIds||[]);
console.log('[category curriculum] '+Object.values(categoryPlan).map(c=>c.id+':'+c.wordCount+' words/'+c.units.length+' units').join(' | '));

export default defineConfig({
  plugins: [react()],
  define: { __VOCADASH_WORD_IMAGES__: JSON.stringify(wordImageIndex()), __VOCADASH_CATEGORY_PLAN__: JSON.stringify(categoryPlan) },
  server: {proxy: {'/api/classroom': 'http://127.0.0.1:8787'}},
  // ▼ ここを '/' に戻す
  base: '/', 
})