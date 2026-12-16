import {lookupUniverse,universeEntries} from './universe.js';
import {resolveVocabularyEntry,suggestVoiceWords,wordCandidates} from './voice.js';
import {loadDraftRecords} from './draftCorpus.js';
let draftPromise,readyDraftIndex;
export const normalizeKey=x=>String(x||'').toLowerCase().trim().replace(/\s+/g,' ');
export function draftAliases(head){const exact=[normalizeKey(head),...String(head||'').split('/').map(normalizeKey)];return [...new Set([...exact,...exact.map(k=>k.replace(/^[“"'‘]+|[”"'’?.!,]+$/g,''))].filter(Boolean))];}
function draftIndex(){if(!draftPromise){draftPromise=loadDraftRecords().then(records=>{const index=new Map();for(const r of records){for(const key of draftAliases(r.headword)){const list=index.get(key)||[];list.push(r);index.set(key,list);}}readyDraftIndex=index;return index;}).catch(e=>{draftPromise=null;throw e;});}return draftPromise;}
export function warmVocabularyIndex(){return draftIndex();}
export function findVocabulary(raw,{words=[],loadCourseWords}={}){return resolveVocabularyEntry(raw,{words,lookup:lookupUniverse,getDrafts:draftIndex,getCourse:loadCourseWords});}
export async function searchVocabulary(raw,loadCourseIndex){const [drafts,courses]=await Promise.all([draftIndex().catch(()=>new Map()),loadCourseIndex?.().catch(()=>new Map())]);return suggestVoiceWords(raw,[...universeEntries().map(w=>w.word),...drafts.keys(),...(courses?.keys()||[])]);}

// Profiles use the warmed canonical index synchronously, not a second network request.
function profileFromIndex(raw,words,seed,index){
 const keys=wordCandidates(raw).flatMap(draftAliases);
 for(const key of keys){
  const records=index?.get(key)||[];if(!records.length)continue;
  const local=words.find(w=>normalizeKey(w.word)===key),map=lookupUniverse(key),match=seed&&normalizeKey(seed.word)===key?seed:null;
  return {...map,...local,...match,word:key,meaning:records[0].meaningJa,records,examples:records.flatMap(r=>r.examples||[]),draft:true};
 }
 return null;
}
export function peekVocabularyProfile(raw,{words=[],seed=null}={}){
 return profileFromIndex(raw,words,seed,readyDraftIndex);
}
export function initialVocabularyProfile(raw,{words=[],seed=null}={}){
 const complete=peekVocabularyProfile(raw,{words,seed});if(complete)return complete;
 for(const key of wordCandidates(raw)){
  const match=seed&&normalizeKey(seed.word)===key?seed:null;
  const local=words.find(w=>normalizeKey(w.word)===key),map=lookupUniverse(key);
  if(match||local||map){const item={...map,...local,...match,word:match?.word||local?.word||map?.word||key};if(item.meaning||item.records?.length||item.english||item.examples?.length)return item;}
 }
 return null;
}
export async function findVocabularyProfile(raw,{words=[],seed=null,resolveVocabulary}={}){
 const cached=peekVocabularyProfile(raw,{words,seed});if(cached)return cached;
 const drafts=await draftIndex().catch(()=>null);
 const complete=profileFromIndex(raw,words,seed,drafts);if(complete)return complete;
 const item=initialVocabularyProfile(raw,{words,seed})||await resolveVocabulary?.(raw);
 return item||null;
}

/* Prefix suggestions use the already cached vocabulary index, not an API per key. */
export async function vocabularyPrefixSuggestions(raw,limit=8){
 const q=normalizeKey(raw);if(!q)return [];
 const index=await draftIndex().catch(()=>new Map()),known=new Map();
 for(const [word,records] of index){if(word.startsWith(q)&&/^[a-z]/i.test(word)&&!known.has(word))known.set(word,{word,meaning:records[0]?.meaningJa||''});}
 for(const entry of universeEntries()){const word=normalizeKey(entry.word);if(word.startsWith(q)&&!known.has(word))known.set(word,{word,meaning:entry.meaning||''});}
 return [...known.values()].sort((a,b)=>Number(b.word===q)-Number(a.word===q)||a.word.length-b.word.length||a.word.localeCompare(b.word)).slice(0,limit);
}
const relationGlosses={lovely:'すてきな・美しい・かわいらしい',attractive:'魅力的な・人を引きつける',pretty:'かわいらしい・きれいな',ugly:'醜い・見苦しい',beauty:'美しさ・美',beautifully:'美しく・見事に',gorgeous:'非常に美しい・華麗な',stunning:'息をのむほど美しい','good-looking':'容姿が魅力的な','more beautiful':'より美しい','beautiful scenery':'美しい景色','beautiful smile':'美しい笑顔','beautiful place':'美しい場所'};
export async function registeredRelationGlosses(terms){
 const index=await draftIndex().catch(()=>new Map()),out={};
 for(const raw of terms){const k=normalizeKey(raw);if(!k)continue;const rows=index.get(k)||[],meanings=[...new Set(rows.map(r=>r.meaningJa).filter(Boolean))];const explicit=relationGlosses[k];const existing=lookupUniverse(k)?.meaning;const meaning=explicit||existing||meanings.slice(0,3).join('／');if(meaning)out[k]={meaning,source:explicit?'edited':existing?'headword':'registered',multiple:!explicit&&!existing&&meanings.length>1};}
 return out;
}
