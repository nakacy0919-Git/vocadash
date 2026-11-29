import test from 'node:test';
import assert from 'node:assert/strict';
import {SOURCE_PDF_BYTES,SOURCE_PDF_PAGES,exampleSlidePages,isMatchingExamplePDF,boundedPageIndex,slideCrop} from './exampleSlides.js';
test('slides retain verified one-based PDF page order and reject invalid pages',()=>{assert.deepEqual(exampleSlidePages({pages:[7,4,5,4,0,-1,1852,'6',6]}),[4,5,6,7]);assert.deepEqual(exampleSlidePages(null),[]);assert.equal(SOURCE_PDF_PAGES,1851)});
test('PDF source requires exact registered byte size and PDF extension',()=>{assert.ok(isMatchingExamplePDF({name:'Factbook PDF.pdf',size:SOURCE_PDF_BYTES}));assert.equal(isMatchingExamplePDF({name:'wrong.pdf',size:10}),false);assert.equal(isMatchingExamplePDF({name:'wrong.txt',size:SOURCE_PDF_BYTES}),false);assert.equal(isMatchingExamplePDF(null),false)});
test('slide navigation bounds and focus crop keep all content below header',()=>{assert.equal(boundedPageIndex(-3,4),0);assert.equal(boundedPageIndex(8,4),3);assert.equal(boundedPageIndex(1,0),0);assert.deepEqual(slideCrop(1600,900),{x:0,y:0,width:1600,height:900});assert.deepEqual(slideCrop(1600,900,true),{x:0,y:99,width:1600,height:801})});
