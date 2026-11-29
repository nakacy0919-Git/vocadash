import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {exampleSlideImage} from './exampleSlides.js';
import exampleData from '../data/factbookExamples.json' with {type:'json'};
import videoData from '../data/factbookVideoIndex.json' with {type:'json'};
import {factbookReferenceExamples} from './factbookReferenceSlides.js';
import audit from '../data/factbookVideoImageAudit.json' with {type:'json'};
test('conditional, negation, tag questions and reported speech retain their additional source examples',()=>{
 for(const [number,min] of [[178,2],[186,4],[191,4],[195,4],[199,5],[207,3],[210,3],[216,6],[219,10]]){
  const row=audit.videos.find(v=>v.number===number);assert.ok(row.exampleIds.length>=min,`${number}: ${row.exampleIds.length}`);
  for(const page of row.pages)assert.ok(existsSync(new URL('../../public'+exampleSlideImage(page),import.meta.url)));
 }
});
test('multi-example review covers participles, comparatives and relative clauses with distinct full sentences',()=>{
 for(const [number,min] of [[139,3],[145,3],[163,3],[169,8],[175,4],[176,2],[177,2]]){
  const row=audit.videos.find(v=>v.number===number);assert.ok(row.exampleIds.length>=min,`${number}: ${row.exampleIds.length}`);
  for(const page of row.pages)assert.ok(existsSync(new URL('../../public'+exampleSlideImage(page),import.meta.url)));
 }
});
test('passive perfect and progressive lesson includes distinct complete sentences and all five slide images',()=>{
 const rows=exampleData.examples.filter(e=>e.videoIds?.includes('4Jm9okwEyzA'));
 assert.ok(rows.some(e=>e.en==="We have been invited to Hiro's New Year's party."));
 assert.ok(rows.some(e=>e.en==='A new cafeteria is being built at our school.'));
 assert.ok(rows.some(e=>e.en==='My house is being renovated.'));
 assert.ok(rows.some(e=>e.en==='We have been invited to their wedding party.'));
 assert.deepEqual([...new Set(rows.flatMap(e=>e.pages))].sort((a,b)=>a-b),[555,556,558,559,566]);
 for(const page of [555,556,558,559,566])assert.ok(existsSync(new URL('../../public'+exampleSlideImage(page),import.meta.url)));
});
test('all previously linked videos contain existing images; all nine untitled videos have reference-only slides',()=>{
 const linked=audit.videos.filter(v=>v.pages.length);
 assert.equal(linked.length,340);
 for(const v of linked)for(const page of v.pages){assert.ok(exampleSlideImage(page),`${v.videoId} ${page}`);assert.ok(existsSync(new URL('../../public'+exampleSlideImage(page),import.meta.url)));}
 const unnamed=videoData.videos.filter(v=>v.title==='題名に詳細なし');
 assert.equal(unnamed.length,9);
 for(const v of unnamed){const refs=factbookReferenceExamples(v);assert.ok(refs.length,v.id);for(const e of refs){assert.ok(e.referenceOnly);for(const page of e.pages)assert.ok(existsSync(new URL('../../public'+exampleSlideImage(page),import.meta.url)));}}
 assert.deepEqual(factbookReferenceExamples({...unnamed[0],chapter:99}),[]);
 assert.deepEqual(factbookReferenceExamples({...unnamed[0],examples:[{}]}),[]);
 assert.deepEqual(factbookReferenceExamples(videoData.videos.find(v=>v.id==='SB5ErLjyngM')),[]);
});
test('every visually verified linked source page has a static cropped image, unknown pages do not',()=>{
 const pages=new Set(exampleData.examples.filter(e=>e.textVerification==='visual'&&e.videoIds?.length).flatMap(e=>e.pages));
 assert.ok(pages.size>=164);
 for(const page of pages){const url=exampleSlideImage(page);assert.ok(url,page);assert.ok(existsSync(new URL('../../public'+url,import.meta.url)),url);}
 assert.equal(exampleSlideImage(1527),'/images/factbook-slides/1527.webp');
 assert.equal(exampleSlideImage(1852),null);
});
test('A4 source crop preserves the complete 16:9 slide; original page remains available',()=>{
 assert.deepEqual(slideCrop(842,595,false,true),{x:0,y:60,width:842,height:474});
 assert.deepEqual(slideCrop(842,595,false,false),{x:0,y:0,width:842,height:595});
 assert.deepEqual(slideCrop(1600,900,false,true),{x:0,y:0,width:1600,height:900});
});
import {SOURCE_PDF_BYTES,SOURCE_PDF_PAGES,exampleSlidePages,isMatchingExamplePDF,boundedPageIndex,slideCrop} from './exampleSlides.js';
test('slides retain verified one-based PDF page order and reject invalid pages',()=>{assert.deepEqual(exampleSlidePages({pages:[7,4,5,4,0,-1,1852,'6',6]}),[4,5,6,7]);assert.deepEqual(exampleSlidePages(null),[]);assert.equal(SOURCE_PDF_PAGES,1851)});
test('PDF source requires exact registered byte size and PDF extension',()=>{assert.ok(isMatchingExamplePDF({name:'Factbook PDF.pdf',size:SOURCE_PDF_BYTES}));assert.equal(isMatchingExamplePDF({name:'wrong.pdf',size:10}),false);assert.equal(isMatchingExamplePDF({name:'wrong.txt',size:SOURCE_PDF_BYTES}),false);assert.equal(isMatchingExamplePDF(null),false)});
test('slide navigation bounds and focus crop keep all content below header',()=>{assert.equal(boundedPageIndex(-3,4),0);assert.equal(boundedPageIndex(8,4),3);assert.equal(boundedPageIndex(1,0),0);assert.deepEqual(slideCrop(1600,900),{x:0,y:0,width:1600,height:900});assert.deepEqual(slideCrop(1600,900,true),{x:0,y:99,width:1600,height:801})});
