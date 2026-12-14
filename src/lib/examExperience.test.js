import test from 'node:test';
import assert from 'node:assert/strict';
import {wordImageIndex} from '../../tools/word-image-index.mjs';
globalThis.__VOCADASH_WORD_IMAGES__=wordImageIndex();
const {examWordVisual,examAutoAdvance,EXAM_ADVANCE_MS}=await import('./examExperience.js');
test('reported add vocabulary example resolves its actual registered image without legacy image field',()=>{
 const path=globalThis.__VOCADASH_WORD_IMAGES__.add;
 assert.ok(path,'registered add image must be indexed');
 assert.equal(examWordVisual({word:'add',meaning:'加える・足す',image:''}).src,path);
});
test('preserve explicit legacy image fallback and avoid fake registered image',()=>{
 assert.equal(examWordVisual({word:'not-a-registered-example-zz',image:'/images/unit/12 photo.jpg'}).src,'/images/unit/12.webp');
 assert.equal(examWordVisual({word:'not-a-registered-example-zz',image:''}),null);
});
test('correct vocabulary automatically advances but mistakes and instructional explanations remain for review',()=>{
 assert.equal(examAutoAdvance('vocab',true,'Example sentence'),true);
 assert.equal(examAutoAdvance('vocab',false,''),false);
 assert.equal(examAutoAdvance('grammar',true,'文法の説明'),false);
 assert.equal(examAutoAdvance('grammar',true,''),true);
 assert.ok(EXAM_ADVANCE_MS>=1050);
});
