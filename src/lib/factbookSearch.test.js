import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGrammarCommand} from './grammarCommand.js';
import {parseVoice,extractWake} from './voice.js';
import {FACTBOOK_COVERAGE,FACTBOOK_BROWSE_CHAPTERS,browseFactbook,searchFactbook} from './factbookSearch.js';
import {matchedVideoIds} from './factbookSearch.js';
import {DETAIL_LESSON_TOPICS,lessonTitlePriorities} from './grammarLessonTopics.js';
test('every curated detailed grammar topic prioritizes the registered primary lesson',()=>{
 for(const [name,chapter,,numbers] of DETAIL_LESSON_TOPICS){
  const r=searchFactbook(name).results[0];
  if(numbers.length){assert.equal(r?.number,numbers[0],name);assert.equal(r?.chapter,chapter,name);}
  else assert.equal(r?.title,lessonTitlePriorities.get(name)?.[0],name);
 }
});
test('natural spoken queries prioritize the precise lesson without stealing standalone vocabulary',()=>{
 for(const [q,number] of [
 ['関係代名詞の所有格を教えて',165],['関係副詞 where の動画を見せて',170],
 ['関係代名詞の省略がわからないんだけど関連の動画欲しい',169],
 ['関係代名詞の非制限用法のwhichを教えて',176],['関係代名詞の制限用法を教えて',163],
 ['不定詞の形容詞的用法を解説して',111],['動名詞の受動態がわからない',131],
 ['現在完了形の経験',54],['助動詞 must の動画が欲しい',65],
 ['受動態の完了形',95],['現在形を教えて',35],['比較級を教えて',153],
 ['最上級',159],['形式主語の動画',109],['付加疑問文',199],
 ['前置詞 in の使い方',293],['接続詞 because の動画',313],
 ['冠詞の不定冠詞',229],['独立分詞構文',143],['explain non-defining relative clause',175]]){
  const parsed=parseVoice(q);assert.equal(parsed.kind,'grammar',q);
  assert.equal(searchFactbook(parsed.value).results[0]?.number,number,q);
 }
 for(const q of ['show me who','show me must','show me because','show me subject'])assert.equal(parseVoice(q).kind,'search',q);
});
test('specific spoken Japanese and English requests outrank generic relative pronoun lessons',()=>{
 for(const q of ['関係代名詞の非制限用法がわからないんだけど関連の動画欲しい','関係代名詞の継続用法を教えて','non-defining relative clause']){
  const r=searchFactbook(q);
  assert.equal(r.results[0].number,175,q);
  assert.equal(r.results[1].number,176,q);
  assert.equal(r.results[0].directTopic,'非制限用法');
 }
 assert.equal(searchFactbook('現在分詞を教えて').results[0].chapter,7);
});
test('only visually verified, explicit matching chapter and video numbers are attached',()=>{
 const videos=[{id:'a',number:1,chapter:1,kind:'numbered'},{id:'b',number:2,chapter:1,kind:'numbered'},{id:'c',number:1,chapter:2,kind:'numbered'}];
 const example={textVerification:'visual',videoIds:['a','b','c'],number:1,chapter:1};
 assert.deepEqual(matchedVideoIds(example,videos),['a']);
 assert.deepEqual(matchedVideoIds({...example,videoIds:[]},videos),[]);
 assert.deepEqual(matchedVideoIds({...example,textVerification:'ocr'},videos),[]);
});

test('supplemental videos attach only the manually reviewed exact ID and title',()=>{
 const videos=[{id:'s',kind:'Shorts',title:'前置詞in'},{id:'t',kind:'Shorts',title:'前置詞in'}];
 const example={textVerification:'visual',videoIds:['s','t'],supplementalMatches:[{id:'s',kind:'Shorts',title:'前置詞in'}]};
 assert.deepEqual(matchedVideoIds(example,videos),['s']);
 assert.deepEqual(matchedVideoIds(example,[{...videos[0],title:'前置詞on'}]),[]);
 assert.deepEqual(matchedVideoIds({...example,textVerification:'ocr'},videos),[]);
});

test('grammar requests have their own voice route',()=>{
 for(const q of ['関係詞がわからない','家庭法を教えて','主語は何か','現在分詞','形容詞','副詞','show me present participle','英文法動画で natto']){
  assert.equal(parseVoice(q).kind,'grammar',q);
 }
 assert.equal(parseVoice('show me happy').kind,'search');
 assert.equal(parseGrammarCommand('show me subject'),null);
 assert.equal(extractWake('ダッシュ、関係詞を教えて')?.command,'関係詞を教えて');
});
test('grammar catalogue keeps real IDs and ranks basic chapters first',()=>{
 assert.equal(FACTBOOK_COVERAGE.videos,351);
 assert.ok(FACTBOOK_COVERAGE.examples>=150);
 assert.equal(FACTBOOK_COVERAGE.renderedPages,1851);
 assert.equal(FACTBOOK_COVERAGE.fullReviewComplete,false);
 for(const [q,chapter] of [['仮定法',10],['家庭法',10],['関係詞',9],['形容詞',15],['副詞',16]]){
  const result=searchFactbook(q);
  assert.ok(result.total>0,q);
  assert.equal(result.results[0].chapter,chapter,q);
 }
 assert.equal(searchFactbook('主語は何か').results[0].number,1);
});
test('visually reviewed variants, phrases and morphology are searchable',()=>{
 const r=searchFactbook('I know the girl Dave likes.');
 assert.equal(r.results[0].number,169);
 assert.ok(r.results[0].examples.some(e=>e.en==='I know the girl Dave likes.'));
 assert.ok(searchFactbook('call back').results.some(v=>v.number===23));
 assert.ok(searchFactbook('present participle').results.some(v=>v.chapter===7));
 const noMatch=searchFactbook('The movie made me cry.');
 assert.ok(noMatch.unlinkedExamples.some(e=>e.pages.includes(157)));
});
test('source example queries work without inventing examples',()=>{
 const r=searchFactbook('My American friend loves natto.');
 assert.equal(r.results[0].number,3);
 assert.ok(r.results[0].examples.some(e=>e.pages.includes(18)&&e.tokens.some(t=>t.lemma==='love')));
 assert.equal(searchFactbook('natto').results[0].number,3);
 assert.equal(searchFactbook('zzzz_unregistered_search').total,0);
});
test('category browser includes every indexed video exactly once and every numbered lesson has a topic',()=>{
 const all=FACTBOOK_BROWSE_CHAPTERS.flatMap(c=>browseFactbook(c.chapter));
 assert.equal(FACTBOOK_BROWSE_CHAPTERS.length,19);
 assert.equal(all.length,351);
 assert.equal(new Set(all.map(v=>v.id)).size,351);
 for(const chapter of FACTBOOK_BROWSE_CHAPTERS.filter(c=>c.chapter)){
  const chapterVideos=browseFactbook(chapter.chapter);
  assert.equal(chapter.count,chapterVideos.length);
  const topicVideos=chapter.topics.flatMap(t=>browseFactbook(chapter.chapter,t));
  assert.deepEqual(new Set(topicVideos.map(v=>v.id)),new Set(chapterVideos.map(v=>v.id)));
 }
 const relation=browseFactbook(9,FACTBOOK_BROWSE_CHAPTERS.find(c=>c.chapter===9).topics[1]);
 assert.ok(relation.every(v=>v.number===169));
 assert.ok(relation.some(v=>v.examples.length>=3));
});
