import test from 'node:test';
import assert from 'node:assert/strict';
import {examUnitQuestions,contextReadingWords,examScope,completedExamStage} from './grade3Course.js';
import {examReadingEntries} from './examReading.js';
import {GRADE3_SETS} from './grade3Cloze.js';
import {GRADE3_INTERVIEW_PASSAGES,interviewReadingWords} from './grade3InterviewReading.js';
test('unit vocabulary includes every registered entry in stable order, including alternate senses and short units',()=>{
 const words=Array.from({length:20},(_,i)=>({id:'id'+i,word:'word'+(i%19),meaning:'meaning'+i,english:'This is sentence '+i+'.',image:'/image'+i+'.webp'}));
 const q=examUnitQuestions(words);
 assert.deepEqual(q.map(x=>x.word.id),words.map(x=>x.id));
 assert.equal(examReadingEntries(q.map(x=>x.word)).length,20);
 for(const x of [...q,...examUnitQuestions(words.slice(0,1))]){assert.equal(new Set(x.question[1]).size,4);assert.equal(x.question[1][x.question[2]],x.word.meaning);}
 assert.deepEqual(examUnitQuestions([]),[]);
});
test('all 75 context examples have the correct filled answer, translation and distinct histories',()=>{
 const all=GRADE3_SETS.flatMap((set,i)=>contextReadingWords(i).map((w,j)=>{
 const [prompt,opts,answer]=set[j].question;
 assert.equal(w.english,prompt.replace('( )',opts[answer]));assert.ok(w.japanese);assert.equal(w.word,opts[answer]);return w;
 }));
 assert.equal(all.length,75);assert.equal(new Set(examReadingEntries(all).map(x=>x.key)).size,75);
});
test('unit/set progress does not mark unrelated content as completed',()=>{
 const day='2026-12-14',p={done:{[day]:['vocab','listening']},completed:{'vocab:2':{score:10},'grammar:0':{score:15},'speak:context:4':{score:15}}};
 assert.equal(completedExamStage(p,day,'vocab',examScope('vocab','1',0,'unit')),false);
 assert.equal(completedExamStage(p,day,'vocab',examScope('vocab','2',0,'unit')),true);
 assert.equal(completedExamStage(p,day,'grammar',examScope('grammar','2',1,'unit')),false);
 assert.equal(completedExamStage(p,day,'speak',examScope('speak','2',4,'context')),true);
 assert.equal(completedExamStage(p,day,'speak',examScope('speak','2',4,'unit')),false);
 assert.equal(completedExamStage(p,day,'listening','listening'),true);
});

test('interview-style reading includes ten distinct passages, each around 30 words',()=>{
 assert.equal(GRADE3_INTERVIEW_PASSAGES.length,10);
 const all=GRADE3_SETS.flatMap((_,i)=>interviewReadingWords(i));
 assert.equal(new Set(all.map(w=>w.id)).size,10);
 for(const w of all){assert.ok(w.passage.split(/\s+/).length>=25&&w.passage.split(/\s+/).length<=35);assert.ok(w.english.startsWith(w.word+'. '));assert.ok(w.japanese);}
 assert.equal(examReadingEntries(all).length,10);
 assert.equal(examScope('speak','2',4,'interview'),'speak:interview:4');
});
