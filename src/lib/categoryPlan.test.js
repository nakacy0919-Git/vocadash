import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCategoryPlan} from './categoryPlan.js';
const row=(n,level='B1',word='term'+n,pos='verb')=>({wordId:'VD-'+n,senseId:'sense-'+n,headword:word,cefrHeadword:level,partOfSpeech:pos,meaningJa:'語義'+n,examples:[{en:'I use '+word+'.',ja:'例文'}]});
test('category units use actual master entries, 20 words per unit, unique headwords and exclude holds',()=>{
 const rows=Array.from({length:302},(_,i)=>row(i+1));rows.push(row(400,'B1','term1'),row(401,'B1','TERM1'),row(402,'A2','tree','noun'));
 const plan=buildCategoryPlan(rows,[],['VD-302']);
 assert.equal(plan.level_high2.wordCount,301);
 assert.equal(plan.level_high2.units.length,16);
 assert.equal(plan.level_high2.units[14].count,20);
 assert.equal(plan.level_high2.units[15].count,1);
 assert.equal(plan.level_middle.wordCount,1);
 assert.equal(plan.level_high1.wordCount,1);
 assert.equal(plan.pos_v.wordCount,301);
 assert.equal(plan.pos_n.wordCount,1);
 assert.equal(new Set(plan.level_high2.units.flatMap(u=>u.ids)).size,301);
});
test('legacy headwords are preserved without duplicate master copies in the same course',()=>{
 const plan=buildCategoryPlan([row(1,'B1','prepare'),row(2,'B1','recover')],[{word:'prepare',level:3,topic:'d',pos:'v'}]);
 assert.deepEqual(plan.level_high2.units[0].ids,['legacy:prepare','sense-2']);
});

test('CEFR and qualification courses use real headwords, keep authored stages separate and split into units',()=>{
 const rows=[...Array.from({length:45},(_,i)=>row(i+1,'B1')),row(70,'A1','apple','noun'),row(71,'A1','tree','noun'),row(72,'B2','look after','verb')];
 const plan=buildCategoryPlan(rows,[],[],{eiken_2:['term1']});
 assert.equal(plan['draft-b1'].wordCount,45);
 assert.equal(plan['draft-b1'].units.length,3);
 assert.equal(plan.eiken_2.wordCount,45);
 assert.equal(plan.eiken_2.units[0].id,'unit-1');
 assert.equal(plan.eiken_2.units.flatMap(x=>x.ids).includes('sense-1'),false);
 assert.equal(plan.eiken_2.units.flatMap(x=>x.ids).length,44);
 assert.equal(plan.pos_phrase.wordCount,1);
 assert.ok(plan.eiken_5.wordCount>0);
});
