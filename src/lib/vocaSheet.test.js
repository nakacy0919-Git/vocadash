import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {bookWords,bookFilter,bookPage,bookPosition,bookEntry,bookPos} from './vocaSheet.js';
test('book includes every active headword and every sense, with stable serials and matching examples',()=>{
 const root=new URL('../../data/vocabulary-drafts/',import.meta.url),m=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
 const rows=m.batchFiles.flatMap(p=>JSON.parse(readFileSync(new URL(p,root),'utf8')).records);
 const words=bookWords(rows);assert.equal(words.length,m.totals.distinctHeadwords);assert.equal(words.reduce((n,w)=>n+w.senses.length,0),m.totals.senses);
 assert.equal(words.filter(w=>w.headword==='a.m.').length,1);assert.equal(words.find(w=>w.headword==='a.m.').id,'VD-00005');assert.equal(words.find(w=>w.headword==='am').id,'VD-00031');assert.equal(words.find(w=>w.headword==='p.m.').id,'VD-00666');assert.equal(words.find(w=>w.headword==='shorts').id,'VD-02047');
 assert.equal(words.reduce((n,w)=>n+w.senses.reduce((a,s)=>a+(s.examples?.length||0),0),0),m.totals.examples);
 assert.equal(words[0].number,1);assert.equal(words.at(-1).number,words.length);
 for(const size of [4,6]){const pages=bookPage(words,0,size).pages;assert.deepEqual(Array.from({length:pages},(_,i)=>bookPage(words,i,size).items).flat().map(w=>w.id),words.map(w=>w.id));assert.equal(bookPosition(words,words.length,size),pages-1);}
 const multi=words.find(w=>w.senses.length>1);assert.ok(multi);const s=bookEntry(multi,1);assert.equal(s.id,'quiz:'+multi.senses[1].senseId);assert.equal(s.bookNumber,multi.number);assert.equal(s.english,multi.senses[1].examples[0].en);
 for(const l of ['A1','A2','B1','B2','C1','C2'])assert.ok(bookFilter(words,l).length>0);
 assert.equal(bookPos('verb').icon,'V');assert.equal(bookPos('noun').icon,'N');assert.equal(bookPos('adjective').icon,'A');assert.equal(bookPos('').icon,'—');
});

import {bookOrigin,mergeLexical} from './vocaSheet.js';
test('CEFR and POS filter the same sense and preserve serials while ordering',()=>{
 const words=bookWords([{wordId:'1',senseId:'1a',headword:'zeta',meaningJa:'名',partOfSpeech:'noun',cefrHeadword:'A1'},{wordId:'1',senseId:'1b',headword:'zeta',meaningJa:'動',partOfSpeech:'verb',cefrHeadword:'B1'},{wordId:'2',senseId:'2a',headword:'alpha',meaningJa:'形',partOfSpeech:'adjective',cefrHeadword:'A1'}]);
 assert.equal(bookFilter(words,'A1','','verb').length,0);
 const result=bookFilter(words,'B1','','verb');assert.equal(result.length,1);assert.equal(bookEntry(result[0]).partOfSpeech,'verb');assert.equal(result[0].number,1);
 assert.deepEqual(bookFilter(words,'all','','all','alpha').map(w=>w.number),[2,1]);
 assert.equal(bookFilter(words,'all','','adjective')[0].number,2);
 assert.equal(bookOrigin({word:'unknown',sense:{}}),null);assert.ok(bookOrigin({word:'achieve'}).url);
 assert.deepEqual(mergeLexical('attain; reach',[{en:'attain',ja:'達成する'}]),[{word:'attain',meaning:'達成する'},{word:'reach',meaning:''}]);
});

import {pocketPageSize,remapBookPage} from './vocaSheet.js';
test('pocket pagination preserves all words and restores the same reading position across layouts',()=>{const rows=Array.from({length:8653},(_,i)=>({number:i+1}));for(const size of [1,3]){const pages=bookPage(rows,0,size).pages;assert.deepEqual(Array.from({length:pages},(_,i)=>bookPage(rows,i,size).items).flat(),rows);assert.equal(bookPosition(rows,8653,size),pages-1);}assert.equal(pocketPageSize(undefined),1);assert.equal(pocketPageSize(3),3);assert.equal(remapBookPage(5,6,1),30);assert.equal(remapBookPage(31,1,3),10);assert.equal(remapBookPage(10,3,6),5);});

test('registered themes combine with CEFR and POS without renumbering or inventing matches',()=>{
 const words=bookWords([{wordId:'1',senseId:'a',headword:'forest',meaningJa:'森林',partOfSpeech:'noun',cefrHeadword:'A1'},{wordId:'1',senseId:'b',headword:'forest',meaningJa:'植林する',partOfSpeech:'verb',cefrHeadword:'B2'},{wordId:'2',senseId:'c',headword:'algorithm',meaningJa:'アルゴリズム',partOfSpeech:'noun',cefrHeadword:'B2'},{wordId:'3',senseId:'d',headword:'xyz',meaningJa:'未分類',partOfSpeech:'noun',cefrHeadword:'A1'}]);
 assert.deepEqual(bookFilter(words,'A1','','noun','number','e').map(w=>w.number),[1]);
 assert.deepEqual(bookFilter(words,'B2','','verb','number','e').map(w=>w.number),[1]);
 assert.deepEqual(bookFilter(words,'A1','','noun','number','g').map(w=>w.number),[3]);
 assert.deepEqual(bookFilter(words,'B2','','all','number','t').map(w=>w.number),[2]);
 assert.equal(bookFilter(words).length,3);
});

import {ELEMENTARY_WORDS,ELEMENTARY_SOURCE} from '../data/vocasheet-elementary.js';
test('school-stage filters combine with level and POS while preserving global IDs and numbering',()=>{
 const words=bookWords([{wordId:'1',senseId:'a',headword:'apple',meaningJa:'りんご',partOfSpeech:'noun',cefrHeadword:'A1'},{wordId:'2',senseId:'b',headword:'algorithm',meaningJa:'アルゴリズム',partOfSpeech:'noun',cefrHeadword:'B2'},{wordId:'3',senseId:'c',headword:'unlisted-example',meaningJa:'例',partOfSpeech:'verb',cefrHeadword:'A2'},{wordId:'4',senseId:'d',headword:'unlisted-advanced',meaningJa:'例',partOfSpeech:'noun',cefrHeadword:'C2'}]);
 assert.ok(Object.hasOwn(ELEMENTARY_WORDS,'apple'));assert.ok(ELEMENTARY_SOURCE.sourceRows>=Object.keys(ELEMENTARY_WORDS).length);
 assert.deepEqual(bookFilter(words,'all','','all','number','all','elementary').map(w=>w.number),[1]);
 assert.deepEqual(bookFilter(words,'all','','all','number','all','middle').map(w=>w.number),[1,3]);
 assert.deepEqual(bookFilter(words,'B2','','noun','number','t','high').map(w=>w.number),[2]);
 assert.equal(bookFilter(words,'all','','verb','number','all','elementary').length,0);
 assert.equal(bookFilter(words).length,4);
});
test('school-stage counts are backed by the active vocabulary corpus',()=>{
 const root=new URL('../../data/vocabulary-drafts/',import.meta.url),m=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
 const words=bookWords(m.batchFiles.flatMap(p=>JSON.parse(readFileSync(new URL(p,root),'utf8')).records));
 const counts=Object.fromEntries(['elementary','middle','high'].map(id=>[id,bookFilter(words,'all','','all','number','all',id).length]));
 assert.ok(counts.elementary>100);assert.ok(counts.middle>counts.elementary);assert.ok(counts.high>counts.elementary);
 console.log('VocaSheet school counts: '+JSON.stringify(counts)+'; elementary source distinct: '+Object.keys(ELEMENTARY_WORDS).length);
});

import {bookWithElementary,bookScope,bookScopeCounts} from './vocaSheet.js';
import {conceptVisual,bookConceptVisual,exampleVisual} from './profileVisuals.js';
test('elementary supplement retains every source headword without changing existing IDs or numbering',()=>{
 const root=new URL('../../data/vocabulary-drafts/',import.meta.url),m=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
 const records=m.batchFiles.flatMap(p=>JSON.parse(readFileSync(new URL(p,root),'utf8')).records),base=bookWords(records),all=bookWithElementary(records);
 assert.deepEqual(all.slice(0,base.length),base);
 const elementary=bookFilter(all,'all','','all','number','all','elementary');
 assert.deepEqual([...new Set(elementary.map(w=>w.headword.normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ')))].sort(),[...Object.keys(ELEMENTARY_WORDS),'a.m.','p.m.'].sort());
 assert.equal(new Set(all.map(w=>w.id)).size,all.length);
 for(const w of all.slice(base.length).filter(w=>w.senses[0].sourceKind==='picspeak-elementary')){assert.equal(w.senses[0].examples.length,0);assert.equal(w.level,'');}
 const counts=bookScopeCounts(all,'school',['elementary','middle','high']);console.log('VocaSheet complete counts: '+JSON.stringify({all:all.length,added:all.length-base.length,...counts}));
 assert.ok(counts.elementary>=551);assert.ok(counts.middle>counts.elementary);assert.ok(counts.high>counts.elementary);
});

test('a.m. and the be verb am have separate IDs, meanings, examples and filters',()=>{
 const rows=[{wordId:'am-verb',senseId:'am-verb-1',headword:'am',partOfSpeech:'verb',meaningJa:'私は〜です',cefrHeadword:'A1',examples:[{en:'I am happy.'}]},{wordId:'time-am',senseId:'time-am-1',headword:'a.m./A.M./am/AM',partOfSpeech:'adverb',meaningJa:'午前',cefrHeadword:'A1',examples:[{en:'The train leaves at 7 a.m.'}]},{wordId:'time-pm',senseId:'time-pm-1',headword:'p.m./P.M./pm/PM',partOfSpeech:'adverb',meaningJa:'午後',cefrHeadword:'A1'},{wordId:'shorts',senseId:'shorts-1',headword:'short/shorts',partOfSpeech:'noun',meaningJa:'ショートパンツ',cefrHeadword:'A2'},{wordId:'short',senseId:'short-1',headword:'short',partOfSpeech:'adjective',meaningJa:'短い',cefrHeadword:'A1'}];
 const words=bookWithSupplementalSenses(bookWithElementary(rows));
 const verb=words.find(w=>w.headword==='am'),time=words.find(w=>w.headword==='a.m.');
 assert.notEqual(verb.id,time.id);assert.equal(verb.number,1);
 assert.equal(bookEntry(verb).english,'I am happy.');assert.match(bookEntry(time).english,/7 a\.m\./);
 assert.equal(bookFilter(words,'A1','午前','adverb')[0].id,time.id);
 assert.ok(bookFilter(words,'all','AM').some(w=>w.id===time.id));
 assert.equal(bookFilter(words,'all','a.m.','verb').length,0);
 assert.ok(bookFilter(words,'all','午前','all','number','all','elementary').some(w=>w.id===time.id));
 assert.equal(conceptVisual(time.headword).src,'/images/word-profiles/m/morning.webp');
 assert.notEqual(conceptVisual(verb.headword)?.src,conceptVisual(time.headword).src);
 assert.deepEqual(targetParts(bookEntry(time).english,time.headword).filter(p=>p.target).map(p=>p.text),['a.m.']);
 assert.equal(words.filter(w=>w.headword==='a.m.').length,1);assert.equal(time.id,'time-am');
 assert.equal(words.find(w=>w.id==='time-pm').headword,'p.m.');assert.equal(bookFilter(words,'all','PM').some(w=>w.id==='time-pm'),true);
 assert.equal(words.find(w=>w.id==='shorts').headword,'shorts');assert.equal(bookConceptVisual(bookEntry(words.find(w=>w.id==='shorts'))),null);
 assert.equal(conceptVisual('a.m./A.M./am/AM').src,conceptVisual('a.m.').src);
 assert.equal(bookConceptVisual({word:'saw',meaning:'のこぎり'}),null);
 assert.equal(bookConceptVisual({word:'present',meaning:'現在の'}),null);
 assert.match(bookConceptVisual({word:'present',meaning:'贈り物'}).src,/present\.webp$/);
 assert.match(bookConceptVisual({word:'watch',meaning:'注意して見る'}).src,/watch%20TV\.webp$/);
 assert.match(bookConceptVisual({word:'book',meaning:'本'}).src,/textbook\.webp$/);
});
test('new route selections never inherit previous unrelated filters',()=>{
 assert.deepEqual(bookScope('school','elementary'),{school:'elementary',level:'all',topic:'all',pos:'all'});
 assert.deepEqual(bookScope('level','C2','verb'),{school:'all',level:'C2',topic:'all',pos:'verb'});
 assert.deepEqual(bookScope('all'),{school:'all',level:'all',topic:'all',pos:'all'});
});


import {bookIsContraction} from './vocaSheet.js';
import {targetParts} from './redSheet.js';
test('contractions come last in every selected scope and sort, retaining original serials',()=>{
 const row=(id,headword,partOfSpeech,cefrHeadword)=>({wordId:String(id),senseId:String(id),headword,partOfSpeech,cefrHeadword,meaningJa:'意味'});
 const words=bookWords([row(1,"'m",'contraction','A1'),row(2,"'re",'contraction','A1'),row(3,'apple','noun','A1'),row(4,"don't",'contraction','A2'),row(5,'algorithm','noun','B2'),row(6,'work','verb','A2')]);
 for(const school of ['all','elementary','middle','high'])for(const sort of ['number','alpha','level','pos']){
  const list=bookFilter(words,'all','','all',sort,'all',school);
  const first=list.findIndex(bookIsContraction);
  if(first>=0)assert.ok(list.slice(first).every(bookIsContraction));
  for(const w of list)assert.equal(w.number,words.find(x=>x.id===w.id).number);
 }
 assert.deepEqual(bookFilter(words,'A1').map(w=>w.number),[3,1,2]);
 assert.deepEqual(bookFilter(words,'all',"'re").map(w=>w.number),[2]);
 assert.equal(bookPosition(bookFilter(words),1,2),1);
 assert.equal(bookIsContraction({headword:"O'Connor",senses:[]}),false);
});
test('contraction highlighting colors only the suffix and handles both apostrophe styles',()=>{
 const highlighted=(sentence,word)=>{const parts=targetParts(sentence,word);assert.equal(parts.map(p=>p.text).join(''),sentence);return parts.filter(p=>p.target).map(p=>p.text);};
 assert.deepEqual(highlighted("I'm ready. I’m happy.","'m"),["'m","’m"]);
 assert.deepEqual(highlighted("You're welcome. They’re here.","’re"),["'re","’re"]);
 assert.deepEqual(highlighted("I’m here and I am ready.",'am'),["’m","am"]);
 assert.deepEqual(highlighted("We’re here and they are ready.",'are'),["’re","are"]);
 assert.deepEqual(highlighted("She’s here.","'s"),["’s"]);
 assert.deepEqual(highlighted("They’ve finished.","'ve"),["’ve"]);
 assert.deepEqual(highlighted("I’ll go.","'ll"),["’ll"]);
 assert.deepEqual(highlighted("He’d left.","'d"),["’d"]);
 assert.deepEqual(highlighted("I don't know. We can’t go.","n't"),["n't","n’t"]);
 assert.deepEqual(highlighted("I don’t know.","don't"),["don’t"]);
 assert.deepEqual(highlighted("The word 'ready' is quoted.","'re"),[]);
 assert.deepEqual(highlighted("We are not sure.",'not'),['not']);
 assert.deepEqual(highlighted("We surveyed fifty students.",'survey'),['surveyed']);
});

import {bookMeaningGroups,bookWithSupplementalSenses} from './vocaSheet.js';
test('multiple POS and translations remain visible without replacing the active example or serial',()=>{
 const rows=[{wordId:'x',senseId:'x-n',headword:'book',partOfSpeech:'noun',meaningJa:'本',cefrHeadword:'A1',examples:[{en:'Read a book.'}]},{wordId:'x',senseId:'x-n2',headword:'book',partOfSpeech:'n',meaningJa:'書籍',cefrHeadword:'A1'},{wordId:'x',senseId:'x-v',headword:'book',partOfSpeech:'verb',meaningJa:'予約する',cefrHeadword:'A2',examples:[{en:'Book a room.'}]}];
 const words=bookWords(rows);
 assert.deepEqual(bookMeaningGroups(words[0].senses).map(g=>[g.posKind,g.meanings]),[['noun',['本','書籍']],['verb',['予約する']]]);
 const filtered=bookFilter(words,'A2','','verb');
 const entry=bookEntry(filtered[0]);assert.equal(entry.english,'Book a room.');assert.equal(entry.meaningGroups.length,2);assert.equal(entry.bookNumber,1);
 const missing=bookWords(rows.slice(0,1)),extended=bookWithSupplementalSenses(missing);
 assert.equal(extended[0].number,1);assert.equal(extended[0].senses[0].senseId,'x-n');assert.equal(extended[0].senses[1].meaningJa,'予約する');
 assert.equal(bookFilter(extended,'all','','verb').length,1);
 assert.deepEqual(bookWithSupplementalSenses(extended),extended);
 assert.deepEqual(bookWithSupplementalSenses(words),words);
});

import {compactBookGroups} from './vocaSheet.js';
test('compact preview keeps two POS rows and allows switching even after filtering',()=>{
 const rows=['noun','verb','adjective','adverb'].map((partOfSpeech,i)=>({wordId:'x',senseId:'x-'+i,headword:'sample',partOfSpeech,meaningJa:'意味'+i,cefrHeadword:'A1',examples:[{en:'Example '+i}]}));
 const filtered=bookFilter(bookWords(rows),'all','','verb')[0];
 const first=bookEntry(filtered);assert.equal(first.partOfSpeech,'verb');assert.equal(first.senseCount,4);
 const a=compactBookGroups(first.meaningGroups,first.senseIndex);assert.equal(a.primary.length,2);assert.equal(a.extra.length,2);
 const idx=a.extra.find(g=>g.posKind==='adjective').indices[0];const chosen=bookEntry(filtered,idx);
 assert.equal(chosen.partOfSpeech,'adjective');assert.equal(chosen.english,'Example 2');assert.equal(chosen.bookNumber,first.bookNumber);
 assert.equal(compactBookGroups(chosen.meaningGroups,idx).primary[0].posKind,'adjective');
});

import {BOOK_TOPICS,bookTopicMatches} from './vocaSheet.js';
test('full thematic index covers every active sense and headword, including elementary additions',()=>{
 const root=new URL('../../data/vocabulary-drafts/',import.meta.url),m=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
 const records=m.batchFiles.flatMap(p=>JSON.parse(readFileSync(new URL(p,root),'utf8')).records);
 const all=bookWithSupplementalSenses(bookWithElementary(records));
 const ids=BOOK_TOPICS.filter(([id])=>id!=='all').map(([id])=>id);
 const counts=bookScopeCounts(all,'topic',ids),covered=new Set();
 for(const id of ids){
  const scoped=bookFilter(all,'all','','all','number',id);
  assert.equal(scoped.length,counts[id]);assert.equal(new Set(scoped.map(w=>w.id)).size,scoped.length);
  for(const w of scoped)covered.add(w.id);
  assert.ok(scoped.length>20,id+' should cover more than starter vocabulary');
 }
 assert.equal(all.filter(w=>!covered.has(w.id)).length,0);
 assert.ok(counts.g<all.length*.25,'general category must not absorb a quarter of the corpus');
 const senses=all.flatMap(w=>w.senses);assert.ok(senses.every(s=>ids.some(id=>bookTopicMatches(s,id))));
 const check=(headword,meaningJa,definitionEn,topic,partOfSpeech='noun')=>{
  const s={headword,meaningJa,definitionEn,partOfSpeech};assert.equal(bookTopicMatches(s,topic),true,headword+' '+meaningJa);
 };
 check('book','本','a set of pages bound together for reading','l');
 check('book','予約する','to arrange in advance to have a place or service','r','verb');
 check('run','経営する','to manage and control a business','b','verb');
 check('asthma','喘息','a disease affecting breathing','h');
 check('volcano','火山','a mountain with an opening in the earth','e');
 check('algorithm','アルゴリズム','a sequence of instructions','t');
 check('democracy','民主主義','a political system','s');
 check('soup','スープ','a liquid food','f');
 check('jealous','嫉妬した','feeling envy','p','adjective');
 check('violin','バイオリン','a musical instrument','a');
 check('umbrella','傘','an object used for protection from rain','d');
 check('although','〜だけれども','introduces a contrasting clause','g','conjunction');
 console.log('VocaSheet theme audit: '+JSON.stringify({canonical:m.totals.distinctHeadwords,all:all.length,senses:senses.length,covered:covered.size,counts,overlap:Object.values(counts).reduce((n,c)=>n+c,0)-covered.size}));
});

import {bookSynonyms} from './vocaSheet.js';
test('synonym chips never split parenthetical usage notes into fake synonyms',()=>{
 assert.deepEqual(bookSynonyms({word:'above',sense:{synonyms:'over (position, context-dependent); higher than'}}),[{word:'over',meaning:''},{word:'higher than',meaning:''}]);
 assert.deepEqual(bookSynonyms({word:'about',sense:{synonyms:'concerning (more formal)'}}),[{word:'concerning',meaning:'',note:'よりフォーマル'}]);
 assert.deepEqual(bookSynonyms({word:'above',sense:{synonyms:['over (position','context-dependent)']}}),[{word:'over',meaning:''}]);
});
test('audit actual bilingual example coverage across canonical and supplementary book senses',()=>{
 const root=new URL('../../data/vocabulary-drafts/',import.meta.url),m=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
 const rows=m.batchFiles.flatMap(p=>JSON.parse(readFileSync(new URL(p,root),'utf8')).records);
 const all=bookWithSupplementalSenses(bookWithElementary(rows));
 const senses=all.flatMap(w=>w.senses),examples=senses.flatMap(s=>s.examples||[]);
 const missing=senses.filter(s=>!(s.examples||[]).some(e=>e.en?.trim()&&e.ja?.trim()));
 console.log('[bilingual audit] '+JSON.stringify({senses:senses.length,examples:examples.length,missingEnglish:examples.filter(e=>!e.en?.trim()).length,missingJapanese:examples.filter(e=>!e.ja?.trim()).length,missingBilingualSenses:missing.length,missing:missing.map(s=>[s.headword,s.meaningJa,s.sourceKind])}));
 assert.ok(examples.length>=m.totals.examples);
});

import {bookConceptGallery} from './profileVisuals.js';
test('book gallery retains alternate reviewed meanings without relabelling unreviewed files',()=>{
 const entry={word:'book',meaning:'本',partOfSpeech:'noun',english:'Read a book.',allSenses:[{partOfSpeech:'noun',meaningJa:'本',examples:[{en:'Read a book.'}]},{partOfSpeech:'verb',meaningJa:'予約する',examples:[{en:'Book a room.'}]}]};
 const images=bookConceptGallery(entry,{book:['/images/word-profiles/b/book.webp','/images/word-profiles/book.webp']});
 assert.equal(images.length,3);assert.match(images[0].label,/名詞/);assert.match(images[1].label,/動詞/);assert.equal(images[1].example,'Book a room.');assert.equal(images[2].verified,false);
 assert.equal(bookConceptGallery({word:'remain',meaning:'残る'}, {remain:['/images/word-profiles/r/remain.webp']}).length,0);
 assert.equal(bookConceptGallery({...entry,meaning:'予約する',partOfSpeech:'verb'})[0].src,'/images/word-profiles/b/book.webp');
});

import {BOOK_EXAMS,buildBookExamIndex} from './vocaSheet.js';
test('qualification scope matches actual generated senses and authored headwords, preserving IDs and POS filters',()=>{
 const words=bookWords([
 {wordId:'w1',senseId:'s1',headword:'apple',meaningJa:'りんご',partOfSpeech:'noun',cefrHeadword:'A1'},
 {wordId:'w2',senseId:'s2',headword:'run',meaningJa:'走る',partOfSpeech:'verb',cefrHeadword:'A1'},
 {wordId:'w3',senseId:'s3',headword:'tree',meaningJa:'木',partOfSpeech:'noun',cefrHeadword:'A1'}
 ]);
 const index=buildBookExamIndex({eiken_5:{units:[{ids:['s1']}]}},{eiken_5:['RUN']});
 const scope=bookScope('exam','eiken_5');
 assert.equal(scope.level,'eiken_5');
 assert.deepEqual(BOOK_EXAMS.map(([id])=>id),['eiken_5','eiken_4','eiken_3','eiken_pre2','eiken_pre2plus','eiken_2','eiken_pre1','eiken_1']);
 assert.deepEqual(BOOK_EXAMS.map(([,label])=>label),['検定五級','検定四級','検定三級','検定準二級','検定準二級プラス','検定二級','検定準一級','検定一級']);
 assert.deepEqual(bookFilter(words,scope.level,'','all','number','all','all',index).map(w=>w.id),['w1','w2']);
 assert.deepEqual(bookFilter(words,scope.level,'','noun','number','all','all',index).map(w=>w.id),['w1']);
 assert.equal(bookFilter(words,'A1').length,3);
});

test('registered sentence illustrations resolve by the full example, not the headword',()=>{
 const visual=exampleVisual('a.m.','The museum opens at nine a.m.');
 assert.equal(visual?.src,'/images/elementary-examples/am.webp');
 assert.deepEqual(exampleVisual('a.m.','  the museum opens at nine a.m.  '),visual);
 assert.equal(exampleVisual('a.m.','The museum opens at seven a.m.'),null);
 assert.equal(exampleVisual('important','Sleep is important for learning.')?.src,'/images/word-profiles/important-sleep-learning.webp');
});

test('pre-2 illustrations resolve from full sentences and reference distinct WebP files',()=>{
 const manifest=JSON.parse(readFileSync(new URL('../data/pre2ExampleImages.json',import.meta.url),'utf8'));
 const entries=Object.entries(manifest);
 assert.equal(entries.length,1000);
 assert.equal(new Set(entries.map(([,src])=>src)).size,entries.length);
 for(const [sentence,src] of entries){
  assert.equal(exampleVisual('any-headword',sentence)?.src,src);
  const data=readFileSync(new URL('../../public'+src,import.meta.url));
  assert.equal(data.toString('ascii',0,4),'RIFF');
  assert.equal(data.toString('ascii',8,12),'WEBP');
 }
 assert.equal(exampleVisual('advice','Her advice helped me prepare for the interview.')?.src,manifest['her advice helped me prepare for the interview']);
 assert.equal(exampleVisual('advice','Her advice helped me prepare for a different interview.'),null);
});
