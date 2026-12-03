import {loadDraftRecords} from './draftCorpus.js';
import {choiceIndex,wordOptions} from './fourChoices.js';
import {CEFR_COURSES} from './learningFlow.js';
import {CATEGORY_PLAN,legacyCategoryWord} from './category.js';
let promise;
const corpus=()=>{if(!promise)promise=loadDraftRecords().then(rows=>({rows,index:choiceIndex(rows),byId:new Map(rows.map(r=>[r.senseId,r]))})).catch(e=>{promise=null;throw e;});return promise;};
function toRaw(r,index){const ex=r.examples?.[0]||{},word=r.headword;const opts=wordOptions({...r,synonyms:typeof r.synonyms==='string'?r.synonyms.split(/[;,；、]/).map(x=>x.trim()):r.synonyms},index);return {learningId:'quiz:'+r.senseId,targetWord:word,meaning:r.meaningJa,english:ex.en||'',japanese:ex.ja||'',explanation:r.usageNoteJa||'',partOfSpeech:r.partOfSpeech,definition:r.definitionEn,examples:r.examples||[],pronunciation:r.pronunciation||r.ipa||'',image:r.image||'',imageHint:r.imageHint||'',draft:true,choices:opts.length===4?opts:[],correct:opts.indexOf(word),collocations:r.collocations||[],synonyms:r.synonyms||[],antonyms:r.antonyms||[],wordFamily:r.wordFamily||r.derivations||[]};}
export function draftCourseLoader(c,u){
 const category= CATEGORY_PLAN?.[c]?.units.find(x=>x.id===u);
 if(category)return async()=>{const {byId,index}=await corpus();const value=category.ids.map(id=>{if(id.startsWith('legacy:')){const row=legacyCategoryWord(id.slice(7));if(!row)throw Error('Missing starter word '+id);return row;}const row=byId.get(id);if(!row)throw Error('Missing category sense '+id);return toRaw(row,index);});return {default:value};};
 const course=CEFR_COURSES.find(x=>x.id===c);
 if(!course||u!=='all')return null;
 return async()=>{
  const {rows,index}=await corpus();
  const level=course.short;
  const value=rows.filter(r=>r.cefrHeadword===level).sort((a,b)=>a.wordId.localeCompare(b.wordId)||a.senseId.localeCompare(b.senseId)).map(r=>{
   const ex=r.examples?.[0]||{};
   const word=r.headword;
   const opts=wordOptions({...r,synonyms:typeof r.synonyms==='string'?r.synonyms.split(/[;,；、]/).map(x=>x.trim()):r.synonyms},index);
   return {learningId:'quiz:'+r.senseId,targetWord:word,meaning:r.meaningJa,english:ex.en||'',japanese:ex.ja||'',explanation:r.usageNoteJa||'',partOfSpeech:r.partOfSpeech,definition:r.definitionEn,examples:r.examples||[],pronunciation:r.pronunciation||r.ipa||'',image:r.image||'',imageHint:r.imageHint||'',draft:true,choices:opts.length===4?opts:[],correct:opts.indexOf(word),collocations:r.collocations||[]};
  });
  return {default:value};
 };
}
