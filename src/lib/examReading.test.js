import test from 'node:test';
import assert from 'node:assert/strict';
import {examReadingEntries,examReadingPassed,EXAM_READING_GOAL} from './examReading.js';
import {scoreReading} from './reading.js';
test('course reading preserves vocabulary order, exact example and translation',()=>{
 const words=[{id:'a',word:'add',meaning:'加える',english:'Add some milk to the soup.',japanese:'スープに牛乳を加えなさい。',audio:'/add.mp3'},{id:'b',word:'pool',english:'The pool is open.',japanese:'プールは開いています。',examples:[{en:'We swim in the pool.',ja:'私たちはプールで泳ぎます。'}]},{id:'c',word:'empty'}];
 const entries=examReadingEntries(words);assert.equal(entries.length,2);
 assert.equal(entries[0].w.word,'add');assert.equal(entries[0].ex.en,words[0].english);assert.equal(entries[0].ex.ja,words[0].japanese);
 assert.equal(entries[1].ex.en,words[1].examples[0].en);assert.equal(entries[1].ex.ja,words[1].examples[0].ja);
 assert.equal(entries[1].w.bookNumber,2);assert.ok(entries[0].key.startsWith('vd-exam-reading-v1:'));
 assert.notEqual(entries[0].key,examReadingEntries([{...words[0],english:'Add some water.'}])[0].key);
});
test('only a real recognized result at or above course target unlocks the next sentence',()=>{
 assert.equal(EXAM_READING_GOAL,90);assert.equal(examReadingPassed(null),false);
 assert.equal(examReadingPassed({percent:100,recognizedCount:0}),false);
 assert.equal(examReadingPassed({percent:89,recognizedCount:10}),false);
 assert.equal(examReadingPassed({percent:90,recognizedCount:10}),true);
 const target='Add some milk to the soup.';
 assert.equal(examReadingPassed(scoreReading(target,'')),false);
 assert.equal(examReadingPassed(scoreReading(target,'Add milk soup')),false);
 assert.equal(examReadingPassed(scoreReading(target,target)),true);
});
