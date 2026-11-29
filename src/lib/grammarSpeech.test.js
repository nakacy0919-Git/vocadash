import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeGrammarSpeech,grammarSpeechAlternatives,isGrammarReturnCommand,applyGrammarSpeechBias,disableGrammarSpeechBias} from './grammarSpeech.js';
import {parseVoice} from './voice.js';
import {searchFactbook} from './factbookSearch.js';
import {grammarSpeechVariants,spokenEnglish} from './grammarSpeechLexicon.js';
import {matchGrammarTopics} from './grammarCommand.js';
test('bulk curated recognition variants produce the same top lesson as the canonical phrase',()=>{
 let checked=0;
 for(const [canonical,...aliases] of grammarSpeechVariants){
  if(!matchGrammarTopics(canonical).length)continue;
  const expected=searchFactbook(canonical+'の動画').results[0]?.id;
  assert.ok(expected,canonical);
  for(const alias of aliases){
   const corrected=normalizeGrammarSpeech(alias+'の動画');
   assert.ok(corrected.includes(canonical),alias);
   assert.equal(searchFactbook(corrected).results[0]?.id,expected,alias);
   checked++;
  }
 }
 assert.ok(checked>=299);
});
test('all qualified sounds convert to English without altering standalone vocabulary',()=>{
 for(const [qualifier,words] of Object.entries(spokenEnglish))for(const [word,readings] of Object.entries(words))for(const reading of readings.split(' ')){
  assert.ok(normalizeGrammarSpeech(qualifier+'の'+reading+'の動画').includes(qualifier+' '+word),qualifier+reading);
 }
 for(const text of ['show me bee','show me across','就職活動の動画','名刺交換の動画','監視カメラの動画','家庭科の動画'])assert.equal(normalizeGrammarSpeech(text),text);
});
test('Japanese grammar homophones and mixed-language article sounds resolve to actual indexed lessons',()=>{
 for(const [raw,number] of [['漢詩のあの動画が欲しい',229],['監視のざを教えて',228],['漢詩のさんの関連動画',229],['冠詞の「the」の動画',228],['関係大名詞の非制限用方の動画',175],['現在分子の動画',132],['関係代名詞のフーズを教えて',165]]){
  const corrected=normalizeGrammarSpeech(raw),parsed=parseVoice(corrected);assert.equal(parsed.kind,'grammar',raw);assert.equal(searchFactbook(parsed.value).results[0].number,number,raw);
 }
 assert.equal(normalizeGrammarSpeech('かんし'),'冠詞');
 for(const raw of ['漢詩を読みたい','監視カメラの動画','漢字の書き練習','show me beautiful'])assert.equal(normalizeGrammarSpeech(raw),raw);
});
test('speech hypotheses prefer an identified specific grammar term in context',()=>{
 assert.equal(grammarSpeechAlternatives(['冠詞の動画','漢詩のざの動画'])[0],'冠詞 theの動画');
 assert.equal(grammarSpeechAlternatives(['show me happy','冠詞の動画'])[0],'show me happy');
});
test('English letter sounds mixed with Japanese verb terminology resolve to the intended lesson',()=>{
 for(const [raw,n] of [['B動詞',5],['B 動詞の動画',5],['ビー動詞',5],['ビードウシ',5],['美動詞の動画',5],['bee同士を教えて',5],['B動詞のアム',7],['B動詞のイズ',7],['ビー動詞のワズ',9],['B動詞の否定文',184],['一般同士の否定文',183],['一般動子の過去形',10]]){
  const p=parseVoice(normalizeGrammarSpeech(raw));assert.equal(p.kind,'grammar',raw);assert.equal(searchFactbook(p.value).results[0]?.number,n,raw);
 }
 assert.equal(normalizeGrammarSpeech('show me bee'),'show me bee');
 assert.equal(parseVoice('show me bee').kind,'search');
});
test('expanded Japanese grammar correction covers modifiers, case, verb forms and mixed English',()=>{
 const cases=[
 ['就職の動画',255],['後置就職を教えて',258],['前置就職の動画',255],['名詞を就職する動画',255],
 ['現在分子の後置就職',132],['名詞を就職する関係代名詞',163],
 ['関係代名詞の主角',163],['関係大名詞の所有角',165],['目的角の解説',244],
 ['先行詩の動画',163],['形式主護の動画',109],['名刺的用法の動画',106],
 ['不定詞の名詞的用法の目的語',107],['前置詞の目的語',275],
 ['負荷疑問文の動画',199],['比較球を教えて',153],['最上球の動画',159],
 ['間接和法の動画',215],['再起代名詞の動画',246],['限定子の動画',227],
 ['前置詞のイン',293],['前置詞のオン',296],['助動詞のマスト',65],
 ['関係代名詞のウィッチ',164],['関係代名詞のザット',167],['関係代名詞のフーム',164],
 ['関係副詞のウェン',171],['関係副詞のホワイ',172],
 ['しゅうしょくの動画',255],['かんけいだいめいしのしょゆうかく',165],
 ['ケイシキシュゴの動画',109],['フカギモンブンの動画',199],
 ];
 for(const [raw,number] of cases){const parsed=parseVoice(normalizeGrammarSpeech(raw));assert.equal(parsed.kind,'grammar',raw);assert.equal(searchFactbook(parsed.value).results[0]?.number,number,raw);}
 for(const raw of ['就職活動の動画','就職面接の解説','保護者の動画','名刺交換の動画','監視カメラの動画','名詞同士','show me complement'])assert.equal(normalizeGrammarSpeech(raw),raw);
 assert.equal(parseVoice('show me complement').kind,'search');
});
test('return phrases are commands only, not arbitrary sentences',()=>{
 for(const q of ['バック','バックして戻れ','戻って','元の画面に戻って','ダッシュに戻ってください','Back','Go back','Return to Dash'])assert.ok(isGrammarReturnCommand(q),q);
 for(const q of ['バックグラウンド','戻ってくるという例文','関係詞の動画'])assert.equal(isGrammarReturnCommand(q),false,q);
});
test('native speech hints gracefully disable when unavailable or rejected',()=>{
 class Phrase{constructor(phrase,boost){this.phrase=phrase;this.boost=boost;}}
 const r={phrases:[]};assert.equal(applyGrammarSpeechBias(r,'ja-JP',Phrase),true);assert.ok(r.phrases.some(p=>p.phrase==='冠詞 the'));
 disableGrammarSpeechBias(r);assert.deepEqual(r.phrases,[]);assert.equal(applyGrammarSpeechBias(r,'ja-JP',Phrase),false);assert.equal(applyGrammarSpeechBias({},'ja-JP',Phrase),false);
});
