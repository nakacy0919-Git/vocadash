import test from 'node:test';
import assert from 'node:assert/strict';
import {FINAL_ITEMS,GRADED,grade,miniItems,updateMissed,reviewItems,wordCount} from './finalChallenge.js';
test('Grade 3 bank has distinct IDs and correct counts',()=>{
 assert.equal(FINAL_ITEMS.length,54);assert.equal(GRADED.length,52);
 assert.equal(new Set(FINAL_ITEMS.map(q=>q.id)).size,54);
 assert.equal(miniItems().length,17);
 for(const q of GRADED){assert.ok(Number.isInteger(q.answer));assert.ok(q.answer>=0&&q.answer<q.options.length)}
 assert.equal(GRADED.filter(q=>q.section==='listening'&&q.part===2).length,0);
});
test('writing excluded from scored totals',()=>{
 const a=Object.fromEntries(GRADED.map(q=>[q.id,q.answer]));
 const result=grade(FINAL_ITEMS,a);assert.equal(result.total,52);assert.equal(result.correct,52);
 assert.equal(result.sections.listening.total,20);assert.equal(result.sections.reading.total,12);
 assert.equal(grade(FINAL_ITEMS,{}).correct,0);
});
test('missed answers persist across sessions and clear only on correct retry',()=>{
 const [a,b]=GRADED;const wrong=(a.answer+1)%a.options.length;
 const ids=updateMissed([b.id],[a],{[a.id]:wrong});
 assert.deepEqual(ids,[b.id,a.id]);
 assert.deepEqual(updateMissed(ids,[a],{}),ids);
 assert.deepEqual(updateMissed(ids,[a],{[a.id]:a.answer}),[b.id]);
 assert.deepEqual(reviewItems([b.id]).map(q=>q.id),[b.id]);
});
test('writing word count handles whitespace',()=>{
 assert.equal(wordCount('  I like\n English.  '),3);assert.equal(wordCount(' '),0);
});
