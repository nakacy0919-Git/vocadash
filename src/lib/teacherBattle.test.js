import test from 'node:test';
import assert from 'node:assert/strict';
import {parseTeacherWords,matchTeacherWords,selectedTeacherRows,teacherQuestionCounts,courseTeacherRecord} from './teacherBattle.js';
import {meaningQuestions} from './meaningQuestions.js';
import {createRoom,joinRoom,startRound,reveal,publicRoom} from './battleRoom.js';
const row=(headword,meaningJa,id)=>({headword,meaningJa,senseId:id,wordId:headword,partOfSpeech:'noun',definitionEn:'definition '+id});
const records=[row('book','本','b1'),row('book','予約','b2'),row('take care of','世話をする','t'),row('apple','りんご','a'),row('river','川','r'),row('mountain','山','m'),row('computer','コンピューター','c'),row('flower','花','f')];
test('paste preserves multiword phrases and deduplicates normalized terms',()=>{
 const p=parseTeacherWords('1. BOOK\r\nbook\n- take care of\nApple,river\nflower\t花');
 assert.deepEqual(p.words.map(w=>w.key),['book','take care of','apple','river','flower']);
 assert.equal(p.overflow,false);
 assert.equal(parseTeacherWords(Array.from({length:201},(_,i)=>'word'+i).join('\n')).overflow,true);
});
test('multiple senses need explicit selection and missing words are not invented',()=>{
 const matches=matchTeacherWords(parseTeacherWords('book\nAPPLE\nmissing\ntake care of').words,records);
 assert.deepEqual(matches.map(m=>m.senses.length),[2,1,0,1]);
 assert.deepEqual(selectedTeacherRows(matches).map(r=>r.senseId),['a','t']);
 assert.deepEqual(selectedTeacherRows(matches,{book:'b2'}).map(r=>r.senseId),['b2','a','t']);
});
test('correct question targets stay scoped while distractors can use the registered corpus',()=>{
 const matches=matchTeacherWords(parseTeacherWords('book,apple,river,mountain').words,records);
 const targets=selectedTeacherRows(matches,{book:'b1'});
 const q=meaningQuestions(targets,records,{allowSingle:true});
 assert.equal(new Set(q.map(q=>q.wordId)).size,4);
 assert.ok(q.every(q=>targets.some(r=>r.senseId===q.senseId)&&q.options.length===4));
 assert.deepEqual(teacherQuestionCounts(4),[4]);assert.deepEqual(teacherQuestionCounts(18),[10,18]);assert.deepEqual(teacherQuestionCounts(60),[10,20,30]);
});
test('online teacher example and image are not sent until answers are revealed',()=>{
 const room=createRoom('123456','Host');joinRoom(room,'guest','Guest');
 room.questions=[{prompt:'word?',options:['a','b','c','d'],correct:0,example:'An apple.',exampleJa:'りんご。',image:'/images/a.webp'}];
 assert.equal(startRound(room),true);assert.equal(publicRoom(room,'guest').question.example,undefined);
 reveal(room);assert.equal(publicRoom(room,'guest').question.example,'An apple.');
 assert.equal(publicRoom(room,'guest').question.image,'/images/a.webp');
});

test('course fallback retains existing image, meaning and completed example',()=>{
 const r=courseTeacherRecord({id:'course:1',word:'take care of',meaning:'世話をする',image:'/images/care.webp',english:'I take care of my dog.',japanese:'私は犬の世話をする。'});
 assert.equal(r.headword,'take care of');assert.equal(r.image,'/images/care.webp');assert.equal(r.examples[0].en,'I take care of my dog.');
 assert.equal(courseTeacherRecord({id:'bad',word:'missing'}),null);
});
