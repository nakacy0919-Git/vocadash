import test from 'node:test';
import assert from 'node:assert/strict';
import {examPosLabel,guidedPlan,guidedTarget,guidedProgress} from './examGuidance.js';
const units=[{id:'1',label:'Unit 1 · 20語'},{id:'2',label:'Unit 2 · 20語'},{id:'3',label:'Unit 3 · 13語'}];
test('show actual registered sense part of speech, including an explicit unregistered label',()=>{
 assert.equal(examPosLabel({word:'action',partOfSpeech:'noun'}),'名詞');
 assert.equal(examPosLabel({word:'run',partOfSpeech:'v.'}),'動詞');
 assert.equal(examPosLabel({word:'run',partOfSpeech:'n.'}),'名詞');
 assert.equal(examPosLabel({partOfSpeech:'contraction'}),'短縮形');
 assert.equal(examPosLabel({word:'action'}),'品詞未登録');
});
test('vocabulary buttons choose next incomplete unit independently of speaking',()=>{
 const plan=guidedPlan('vocab',units,5);
 const completed={'vocab:1':{score:18},'speak:unit:2':{score:20}};
 assert.equal(guidedTarget(plan,completed).unitId,'2');
 assert.equal(guidedTarget(plan,completed,'vocab:2').unitId,'3');
 assert.deepEqual(guidedProgress(plan,completed),{done:1,total:3});
 assert.equal(guidedTarget(plan,{'vocab:1':true,'vocab:2':true,'vocab:3':true}).review,true);
 assert.equal(guidedTarget(plan,{'vocab:1':true,'vocab:2':true,'vocab:3':true},'vocab:3'),null);
});
test('speaking and grammar plans cover independent units and all original reading sources',()=>{
 const speech=guidedPlan('speak',units,5),grammar=guidedPlan('grammar',units,5);
 assert.equal(speech.length,13);assert.equal(grammar.length,5);
 assert.equal(guidedTarget(speech,{'speak:unit:1':true,'vocab:2':true}).scope,'speak:unit:2');
 assert.equal(guidedTarget(speech,{'speak:unit:1':true,'speak:unit:2':true,'speak:unit:3':true}).scope,'speak:context:0');
 assert.equal(guidedTarget(grammar,{'grammar:0':true}).setIndex,1);
 assert.equal(guidedTarget(grammar,{'grammar:0':true,'grammar:2':true},'grammar:1').setIndex,3);
 assert.equal(guidedTarget([],{}),null);
});
