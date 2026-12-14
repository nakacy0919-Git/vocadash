import test from 'node:test';
import assert from 'node:assert/strict';
import {stageMeter} from './examStageMeter.js';
import {GRADE3_CLOZE,GRADE3_SETS} from './grade3Cloze.js';
import {BANK} from './examQuest.js';
import {FINAL_ITEMS} from './finalChallenge.js';
test('75 contextual cloze questions cover vocabulary phrases and grammar; same bank in final',()=>{
 assert.equal(GRADE3_CLOZE.length,75);assert.equal(GRADE3_SETS.length,5);assert.ok(GRADE3_SETS.every(s=>s.length===15));assert.equal(new Set(GRADE3_CLOZE.map(q=>q.id)).size,75);assert.equal(new Set(GRADE3_CLOZE.map(q=>q.question[0])).size,75);
 assert.deepEqual(GRADE3_CLOZE.reduce((a,q)=>(a[q.kind]=(a[q.kind]||0)+1,a),{}),{vocabulary:35,phrase:20,grammar:20});
 assert.deepEqual(BANK.eiken_3.grammar,GRADE3_CLOZE.map(q=>q.question));
 assert.deepEqual(FINAL_ITEMS.filter(q=>q.section==='grammar').map(q=>q.id),GRADE3_CLOZE.map(q=>q.id));
 for(const {question:[prompt,choices,answer,explanation]} of GRADE3_CLOZE){
  assert.equal(prompt.split('( )').length,2);assert.ok(prompt.length>=55);
  assert.ok(choices.length===4&&new Set(choices).size===4&&choices[answer]&&explanation);
 }
 for(const set of GRADE3_SETS){const counts=[0,0,0,0];for(const q of set)counts[q.question[2]]++;assert.ok(counts.every(n=>n>=3&&n<=4));}
});
test('stage meter advances at 5 and 10 completed items and clears at 15',()=>{
 assert.deepEqual(stageMeter(15,0).ends,[5,10,15]);
 assert.equal(stageMeter(15,4).stage,0);
 assert.equal(stageMeter(15,5).stage,1);
 assert.equal(stageMeter(15,10).stage,2);
 assert.equal(stageMeter(15,15).clear,true);
 assert.deepEqual(stageMeter(15,7).segments.map(s=>s.fill),[1,.4,0]);
});
test('stage meter handles small and uneven sessions and clamps values',()=>{
 assert.deepEqual(stageMeter(1,0).ends,[1]);
 assert.deepEqual(stageMeter(2,1).ends,[1,2]);
 assert.deepEqual(stageMeter(8,4).ends,[3,6,8]);
 assert.equal(stageMeter(8,99).done,8);assert.equal(stageMeter(8,-3).done,0);
});
