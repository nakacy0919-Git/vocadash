import test from 'node:test';
import assert from 'node:assert/strict';
import {normalizeGrammarSpeech,grammarSpeechAlternatives,isGrammarReturnCommand,applyGrammarSpeechBias,disableGrammarSpeechBias} from './grammarSpeech.js';
import {parseVoice} from './voice.js';
import {searchFactbook} from './factbookSearch.js';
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
test('return phrases are commands only, not arbitrary sentences',()=>{
 for(const q of ['バック','バックして戻れ','戻って','元の画面に戻って','ダッシュに戻ってください','Back','Go back','Return to Dash'])assert.ok(isGrammarReturnCommand(q),q);
 for(const q of ['バックグラウンド','戻ってくるという例文','関係詞の動画'])assert.equal(isGrammarReturnCommand(q),false,q);
});
test('native speech hints gracefully disable when unavailable or rejected',()=>{
 class Phrase{constructor(phrase,boost){this.phrase=phrase;this.boost=boost;}}
 const r={phrases:[]};assert.equal(applyGrammarSpeechBias(r,'ja-JP',Phrase),true);assert.ok(r.phrases.some(p=>p.phrase==='冠詞 the'));
 disableGrammarSpeechBias(r);assert.deepEqual(r.phrases,[]);assert.equal(applyGrammarSpeechBias(r,'ja-JP',Phrase),false);assert.equal(applyGrammarSpeechBias({},'ja-JP',Phrase),false);
});
