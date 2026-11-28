import test from 'node:test';
import assert from 'node:assert/strict';
import {parseGrammarCommand} from './grammarCommand.js';
import {parseVoice,extractWake} from './voice.js';
import {FACTBOOK_COVERAGE,searchFactbook} from './factbookSearch.js';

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
 assert.equal(FACTBOOK_COVERAGE.examples,20);
 for(const [q,chapter] of [['仮定法',10],['家庭法',10],['関係詞',9],['形容詞',15],['副詞',16]]){
  const result=searchFactbook(q);
  assert.ok(result.total>0,q);
  assert.equal(result.results[0].chapter,chapter,q);
 }
 assert.equal(searchFactbook('主語は何か').results[0].number,1);
});
test('source example queries work without inventing examples',()=>{
 const r=searchFactbook('My American friend loves natto.');
 assert.equal(r.results[0].number,3);
 assert.ok(r.results[0].examples.some(e=>e.pages.includes(18)&&e.tokens.some(t=>t.lemma==='love')));
 assert.equal(searchFactbook('natto').results[0].number,3);
 assert.equal(searchFactbook('zzzz_unregistered_search').total,0);
});
