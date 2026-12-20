import {normalize} from './quiz/engine.js';

export const MAX_TEACHER_WORDS=200;
export const MIN_TEACHER_WORDS=4;

// Preserve phrases; accept newline, comma, semicolon and spreadsheet English + Japanese columns.
export function parseTeacherWords(raw){
 const tokens=String(raw||'').normalize('NFKC').split(/\r?\n/).flatMap(line=>{
  const cols=line.split('\t').filter(c=>c.trim());
  return cols.length>1&&cols.slice(1).some(c=>/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(c))?[cols[0]]:cols.flatMap(c=>c.split(/[,、;；]/));
 });
 const seen=new Set(),words=[];
 for(const token of tokens){
  const word=token.trim().replace(/^(?:[-•*]\s*|\d+[.)、:]\s*)/,'').trim();
  const key=normalize(word);
  if(!key||seen.has(key))continue;
  seen.add(key);words.push({key,word});
 }
 return {words:words.slice(0,MAX_TEACHER_WORDS),overflow:words.length>MAX_TEACHER_WORDS};
}
const indexes=new WeakMap();
function teacherIndex(records){
 if(indexes.has(records))return indexes.get(records);
 const index=new Map();
 for(const r of records){
  if(!r.senseId||!r.wordId||!r.headword||!r.meaningJa||/[/…]|\.\./.test(r.headword)||r.meaningJa.length>90||r.headword.length>65)continue;
  const key=normalize(r.headword);
  if(!index.has(key))index.set(key,[]);
  index.get(key).push(r);
 }
 indexes.set(records,index);return index;
}
export function matchTeacherWords(words,records){
 const index=teacherIndex(records);
 return words.map(w=>({...w,senses:index.get(w.key)||[]}));
}
export function selectedTeacherRows(matches,selected={}){
 return matches.flatMap(m=>{
  const r=m.senses.find(s=>s.senseId===selected[m.key])||(m.senses.length===1?m.senses[0]:null);
  return r?[r]:[];
 });
}
export function teacherQuestionCounts(n){
 return n<MIN_TEACHER_WORDS?[]:[...new Set([Math.min(n,10),Math.min(n,20),Math.min(n,30)])];
}

// Existing course index is an optional second pass for words absent from the draft corpus.
export function courseTeacherRecord(w){
 if(!w?.word||!w.meaning||!w.id)return null;
 const id='teacher-course:'+w.id;
 const examples=w.examples?.filter(e=>e.en&&e.ja)||[];
 return {senseId:id,wordId:id,headword:w.word,meaningJa:w.meaning,partOfSpeech:w.partOfSpeech,definitionEn:w.definition,image:w.image,synonyms:w.synonyms,antonyms:w.antonyms,examples:(examples.length?examples:w.english&&w.japanese?[{en:w.english,ja:w.japanese}]:[]).map((e,i)=>({...e,id:e.id||id+':example:'+i}))};
}
