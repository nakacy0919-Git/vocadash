// Canonical active drafts only; supplemental alternative batches remain in Git.
import pack from 'virtual:vocabulary-pack';
import {createVocabularyLoader} from './vocabularyPack.js';
const translations=import.meta.glob('../../data/vocabulary-drafts/collocations/*.json',{import:'default'});
const root='../../data/vocabulary-drafts/';
export const draftKey=x=>String(x??'').normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
let translatedPromise;
export const loadDraftRecords=createVocabularyLoader(pack,{origin:window.location.origin,remote:import.meta.env.VITE_VOCAB_PACK_ORIGIN});
export function loadTranslatedCollocations(){
 if(!translatedPromise)translatedPromise=Promise.all(Object.keys(translations).sort().map(path=>translations[path]())).then(parts=>{
  const bySense=new Map();
  for(const part of parts)for(const row of part.records||[]){
   if(!row.senseId)continue;
   let list=bySense.get(row.senseId);if(!list){list=new Map();bySense.set(row.senseId,list);}
   for(const c of row.collocations||[]){
    if(typeof c.en!=='string'||typeof c.ja!=='string'||!c.en.trim()||!c.ja.trim())continue;
    const key=draftKey(c.en);if(!list.has(key))list.set(key,{en:c.en,ja:c.ja});
   }
  }
  return bySense;
 }).catch(e=>{translatedPromise=null;throw e;});
 return translatedPromise;
}
