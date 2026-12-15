import {CATEGORY_WORDS,CATEGORY_PLAN} from './category.js';
import {EXAM_ROUTES} from './categoryPlan.js';
import {TOPIC_DEFINITIONS,inferredTopic} from './bookTopics.js';
import {ELEMENTARY_WORDS} from '../data/vocasheet-elementary.js';
import {ADDITIONAL_BOOK_SENSES} from '../data/vocasheet-extra-senses.js';

export const BOOK_PAGE_SIZE=6;
export const BOOK_LEVELS=['A1','A2','B1','B2','C1','C2'];
export const BOOK_EXAMS=EXAM_ROUTES.map(([id,label])=>[id,label]);
const bookExamLegacy=typeof __VOCADASH_BOOK_EXAM_LEGACY__==='undefined'?{}:__VOCADASH_BOOK_EXAM_LEGACY__;
// Reuse the exact generated course membership plus its authored Stage headwords.
export function buildBookExamIndex(plan={},legacy={}){
 return new Map(BOOK_EXAMS.map(([id])=>[id,{senseIds:new Set((plan[id]?.units||[]).flatMap(u=>u.ids||[])),headwords:new Set((legacy[id]||[]).map(schoolKey))}]));
}
export function bookExamMatches(word,id,index){
 const group=index.get(id);
 return !!group&&(group.headwords.has(schoolKey(word.headword))||word.senses.some(s=>group.senseIds.has(s.senseId)));
}
export const BOOK_STORAGE='vd-vocasheet-place-v1';
const sortId=(a,b)=>String(a).localeCompare(String(b),'en',{numeric:true});
// Preserve original corpus IDs, but do not expose ambiguous source spellings
// as interchangeable alternatives in the vocabulary book.
const correctedBookHeadwords={'a.m./A.M./am/AM':'a.m.','p.m./P.M./pm/PM':'p.m.','short/shorts':'shorts'};
export function bookWords(records=[]){
 const groups=new Map();
 for(const original of records){
  const corrected=correctedBookHeadwords[original.headword];
  const row=corrected?{...original,headword:corrected}:original;
  if(!row.wordId||!row.senseId||!row.headword||!row.meaningJa)continue;
  if(!groups.has(row.wordId))groups.set(row.wordId,[]);
  const senses=groups.get(row.wordId);
  if(!senses.some(s=>s.senseId===row.senseId))senses.push(row);
 }
 return [...groups.entries()].sort((a,b)=>sortId(a[0],b[0])).map(([id,senses],index)=>({
  id,number:index+1,headword:senses[0].headword,level:senses[0].cefrHeadword||'',senses:[...senses].sort((a,b)=>sortId(a.senseId,b.senseId))
 }));
}
export const BOOK_TOPICS=[['all','すべてのテーマ'],...TOPIC_DEFINITIONS.map(([id,label])=>[id,label])];
export const BOOK_POS_OPTIONS=[['all','すべての品詞'],['verb','動詞'],['noun','名詞'],['adjective','形容詞'],['adverb','副詞'],['phrase','熟語・句'],['other','その他']];
const topicKey=(word,pos)=>String(word||'').normalize('NFKC').trim().toLowerCase()+'|'+bookPos(pos).kind;
const topicIndex=new Map();
for(const row of CATEGORY_WORDS){const key=topicKey(row.word,row.pos);if(!topicIndex.has(key))topicIndex.set(key,new Set());topicIndex.get(key).add(row.topic);}
export function bookTopicMatches(s,topic='all'){
 if(topic==='all')return true;
 const authored=topicIndex.get(topicKey(s.headword,s.partOfSpeech));
 return authored?.size?authored.has(topic):inferredTopic(s)===topic;
}
// Append source-backed elementary entries without renumbering any existing book entry.
export function bookWithElementary(records=[]){
 const words=bookWords(records),existing=new Set(words.map(w=>schoolKey(w.headword)));
 for(const [headword,meanings] of Object.entries(ELEMENTARY_WORDS)){
  if(existing.has(schoolKey(headword)))continue;
  const id='picflash:'+encodeURIComponent(headword);
  const sense={wordId:id,senseId:id+':source',headword,meaningJa:meanings.join('・'),partOfSpeech:'',cefrHeadword:'',examples:[],sourceKind:'picspeak-elementary'};
  words.push({id,number:words.length+1,headword,level:'',senses:[sense]});
 }
 return words;
}
export function bookScope(route,id='all',pos='all'){
 return {school:route==='school'?id:'all',level:route==='level'||route==='exam'?id:'all',topic:route==='topic'?id:'all',pos};
}
export function bookScopeCounts(words,route,ids){
 return Object.fromEntries(ids.map(id=>{const s=bookScope(route,id);return [id,bookFilter(words,s.level,'',s.pos,'number',s.topic,s.school).length];}));
}
export const BOOK_SCHOOLS=[['all','すべての学校段階'],['elementary','小学校'],['middle','中学校'],['high','高校']];
const schoolKey=x=>String(x||'').normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
const primaryKeys=new Set([...Object.keys(ELEMENTARY_WORDS),'a.m.','p.m.']);
const examIndex=buildBookExamIndex(CATEGORY_PLAN||{},bookExamLegacy);
const gradeIndex=new Map();
for(const row of CATEGORY_WORDS){const key=topicKey(row.word,row.pos);if(!gradeIndex.has(key))gradeIndex.set(key,new Set());gradeIndex.get(key).add(row.level===1?'middle':'high');}
export function bookSchoolMatches(s,school='all'){
 if(school==='all')return true;
 if(school==='elementary')return primaryKeys.has(schoolKey(s.headword));
 if(school==='middle')return primaryKeys.has(schoolKey(s.headword))||['A1','A2'].includes(s.cefrHeadword)||!!gradeIndex.get(topicKey(s.headword,s.partOfSpeech))?.has('middle');
 if(school==='high')return ['A2','B1','B2'].includes(s.cefrHeadword)||!!gradeIndex.get(topicKey(s.headword,s.partOfSpeech))?.has('high');
 return false;
}
// Treat contractions as an appendix of the selected scope, not its first vocabulary.
export function bookIsContraction(w){
 const word=schoolKey(w.headword);
 return (w.senses||[]).some(s=>/^contraction\.?$/i.test(String(s.partOfSpeech||'').trim()))||
  /^(?:'(?:m|re|s|ve|ll|d)|n't)$/.test(word)||
  /^(?:[a-z]+n't|(?:i|you|he|she|it|we|they|there|that|what|who|where|when|how|here|let)'(?:m|re|s|ve|ll|d))$/.test(word);
}
export function bookFilter(words,level='all',query='',pos='all',sort='number',topic='all',school='all',exams=examIndex){
 const isExam=BOOK_EXAMS.some(([id])=>id===level);
 const q=String(query||'').trim().normalize('NFKC').toLowerCase();
 const rows=words.flatMap(w=>{
  if(isExam&&!bookExamMatches(w,level,exams))return [];
  const senses=w.senses.filter(s=>(isExam||level==='all'||s.cefrHeadword===level)&&(pos==='all'||bookPos(s.partOfSpeech).kind===pos)&&bookTopicMatches(s,topic)&&bookSchoolMatches(s,school)&&(!q||String(w.number)===q||w.headword.toLowerCase().includes(q)||(w.headword==='a.m.'&&['am','a.m'].includes(q))||(w.headword==='p.m.'&&['pm','p.m'].includes(q))||String(s.meaningJa).includes(q)));
  return senses.length?[{...w,senses,displaySenses:w.displaySenses||w.senses,level:senses[0].cefrHeadword||w.level}]:[];
 });
 if(sort==='alpha')rows.sort((a,b)=>a.headword.localeCompare(b.headword,'en')||a.number-b.number);
 if(sort==='level'){const rank=x=>{const n=BOOK_LEVELS.indexOf(x);return n<0?99:n;};rows.sort((a,b)=>rank(a.level)-rank(b.level)||a.number-b.number);}
 if(sort==='pos')rows.sort((a,b)=>bookPos(a.senses[0].partOfSpeech).kind.localeCompare(bookPos(b.senses[0].partOfSpeech).kind)||a.number-b.number);
 // Stable partition preserves the selected sort within each group and all original IDs/serials.
 return [...rows.filter(w=>!bookIsContraction(w)),...rows.filter(bookIsContraction)];
}
export function bookPage(words,page=0,size=BOOK_PAGE_SIZE){
 const n=Math.max(1,Math.floor(Number(size)||BOOK_PAGE_SIZE)),pages=Math.max(1,Math.ceil(words.length/n)),index=Math.max(0,Math.min(pages-1,Math.floor(Number(page)||0)));
 return {page:index,pages,items:words.slice(index*n,(index+1)*n),start:index*n};
}
export function bookPosition(words,number,size=BOOK_PAGE_SIZE){
 const index=words.findIndex(w=>w.number===Number(number));
 return index<0?null:Math.floor(index/size);
}
export function bookPos(raw){
 const k=String(raw||'').toLowerCase().trim().replace(/\.$/,'');
 if(['v','verb'].includes(k))return {kind:'verb',icon:'V'};
 if(['n','noun'].includes(k))return {kind:'noun',icon:'N'};
 if(['a','adj','adjective'].includes(k))return {kind:'adjective',icon:'A'};
 if(['r','adv','adverb'].includes(k))return {kind:'adverb',icon:'Adv'};
 if(['phrasal verb','phrase','idiom'].includes(k))return {kind:'phrase',icon:'Phr'};
 if(['preposition','prep'].includes(k))return {kind:'other',icon:'Prep'};
 if(['conjunction','conj'].includes(k))return {kind:'other',icon:'Conj'};
 if(['pronoun','pron'].includes(k))return {kind:'other',icon:'Pron'};
 if(['auxiliary','modal'].includes(k))return {kind:'other',icon:'Aux'};
 if(['determiner','article'].includes(k))return {kind:'other',icon:'Det'};
 if(k==='interjection')return {kind:'other',icon:'Int'};
 if(k==='numeral')return {kind:'other',icon:'Num'};
 return {kind:'other',icon:'—'};
}
// Retain canonical word/sense IDs and only add an explicitly authored, missing part of speech.
export function bookWithSupplementalSenses(words){
 return words.map(w=>{
  const candidates=ADDITIONAL_BOOK_SENSES[schoolKey(w.headword)];
  if(!Array.isArray(candidates))return w;
  const senses=[...w.senses];
  for(const [partOfSpeech,meaningJa,en,ja] of candidates){
   if(senses.some(s=>bookPos(s.partOfSpeech).kind===partOfSpeech))continue;
   const senseId=w.id+':book-extra:'+partOfSpeech;
   senses.push({wordId:w.id,senseId,headword:w.headword,partOfSpeech,meaningJa,cefrHeadword:w.level||'',sourceKind:'vocasheet-editorial-supplement',status:'draft-unreviewed',examples:en?[{id:senseId+':e01',en,ja}]:[]});
  }
  return senses.length===w.senses.length?w:{...w,senses};
 });
}
// Group by normalized POS without losing separate Japanese meanings.
export function bookMeaningGroups(senses=[]){
 const groups=new Map();
 for(const [index,s] of senses.entries()){
  const meaning=String(s.meaningJa||'').trim();if(!meaning)continue;
  const pos=bookPos(s.partOfSpeech),key=pos.kind==='other'?pos.icon+':'+(pos.icon==='—'?String(s.partOfSpeech||'').trim().toLowerCase():''):pos.kind;
  if(!groups.has(key))groups.set(key,{key,partOfSpeech:s.partOfSpeech,posKind:pos.kind,meanings:[],indices:[]});
  const g=groups.get(key);g.indices.push(index);if(!g.meanings.includes(meaning))g.meanings.push(meaning);
 }
 return [...groups.values()];
}
export function compactBookGroups(groups=[],activeIndex=0){
 const active=groups.find(g=>g.indices.includes(activeIndex));
 const ordered=active?[active,...groups.filter(g=>g!==active)]:groups;
 return {primary:ordered.slice(0,2),extra:ordered.slice(2)};
}
export function bookEntry(w,index=0){
 const matching=w.senses,ids=new Set(matching.map(s=>s.senseId));
 const senses=[...matching,...(w.displaySenses||[]).filter(s=>!ids.has(s.senseId))];
 const i=Math.max(0,Math.min(senses.length-1,Math.floor(Number(index)||0))),s=senses[i],pos=bookPos(s.partOfSpeech),ex=s.examples?.[0]||{};
 return {id:'quiz:'+s.senseId,bookId:w.id,bookNumber:w.number,senseIndex:i,senseCount:senses.length,meaningGroups:bookMeaningGroups(senses),allSenses:senses,level:s.cefrHeadword||w.level,word:s.headword,headword:i===0?w.courseHeadword||s.headword:s.headword,image:i===0?w.courseImage||'':'',meaning:s.meaningJa,partOfSpeech:s.partOfSpeech,posKind:pos.kind,posIcon:pos.icon,english:ex.en||'',japanese:ex.ja||'',examples:s.examples||[],audio:s.audio||'',sense:s};
}

export function lexicalRows(value){
 const items=Array.isArray(value)?value:typeof value==='string'?value.split(/[;；,、]/):[];
 return items.map(x=>typeof x==='string'?{word:x.trim(),meaning:''}:{word:String(x?.word||x?.en||x?.term||'').trim(),meaning:String(x?.meaning||x?.ja||'').trim()}).filter(x=>x.word);
}
export function mergeLexical(...groups){
 const map=new Map();for(const x of groups.flatMap(lexicalRows)){const key=x.word.toLowerCase();if(!map.has(key)||(!map.get(key).meaning&&x.meaning))map.set(key,x);}return [...map.values()];
}
const verifiedOrigins={
 achieve:{text:'中英語 acheven を経て古フランス語 achever（終える・成し遂げる）に由来。chief（頭・終点）と歴史的につながり、終点に到達するという発想が背景にある。',url:'https://www.etymonline.com/word/achieve'},
 knowledge:{text:'中英語 knowleche / knowlege に由来し、know（知る）と歴史的に関連する。語尾の詳しい成立には諸説がある。',url:'https://www.etymonline.com/word/knowledge'}
};
export function bookOrigin(entry){
 const s=entry?.sense||{},raw=s.etymologyJa||s.etymology||s.wordOriginJa||s.wordOrigin;
 if(typeof raw==='string'&&raw.trim())return {text:raw,source:'既存教材'};
 if(raw&&typeof raw==='object'&&typeof (raw.ja||raw.text||raw.en)==='string')return {text:raw.ja||raw.text||raw.en,source:'既存教材'};
 return verifiedOrigins[String(entry?.word||'').toLowerCase()]||null;
}

// Split only outside parentheses: "over (position, context-dependent)" is one term.
function splitSynonymText(text){
 const out=[];let depth=0,part='';
 for(const c of String(text||'').replaceAll('（','(').replaceAll('）',')')){
  if(c==='(')depth++;if(c===')')depth=Math.max(0,depth-1);
  if(depth===0&&/[;；,、]/.test(c)){if(part.trim())out.push(part.trim());part='';}else part+=c;
 }
 if(part.trim())out.push(part.trim());return out;
}
const synonymNote=note=>/^(?:more formal|formal)$/i.test(note.trim())?'よりフォーマル':/^(?:more informal|informal)$/i.test(note.trim())?'くだけた表現':'';
export function bookSynonyms(entry,limit=3){
 const target=String(entry?.word||'').trim().toLowerCase(),raw=entry?.sense?.synonyms,rows=Array.isArray(raw)?raw:typeof raw==='string'?[raw]:[],out=new Map();
 for(const item of rows){
  const original=typeof item==='string'?item:String(item?.word||item?.en||item?.term||'');
  for(const text of splitSynonymText(original)){
   const word=text.replace(/\s*\([^)]*\)?/g,'').replace(/[()]+$/g,'').trim();
   if(!word||word.toLowerCase()===target||/^(?:context[- ]dependent|position|more formal|formal|informal)$/i.test(word)||/^[^a-z]+$/i.test(word))continue;
   const notes=[...text.matchAll(/\(([^)]*)\)/g)].map(m=>synonymNote(m[1])).filter(Boolean);
   const meaning=typeof item==='object'?String(item.meaning||item.ja||'').trim():'';
   const key=word.toLowerCase();if(!out.has(key))out.set(key,{word,meaning,...(notes.length?{note:notes.join('・')}:{})});
  }
 }
 return [...out.values()].slice(0,limit);
}
export function bookCollocations(entry,translated=[]){return mergeLexical(entry?.sense?.collocations,translated);}

export const pocketPageSize=value=>Number(value)===3?3:1;
export function remapBookPage(page,oldSize,newSize){return Math.floor(Math.max(0,Math.floor(Number(page)||0))*Math.max(1,Number(oldSize)||6)/Math.max(1,Number(newSize)||1));}
