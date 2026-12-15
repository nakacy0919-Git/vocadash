import {normalize,shuffle} from './quiz/engine.js';
import {localImageEntry} from './localVisualLibrary.js';
const rel=r=>[r.synonyms,r.antonyms].flatMap(x=>Array.isArray(x)?x:String(x||'').split(/[;,；、]/)).map(v=>normalize(typeof v==='string'?v:v?.word||v?.headword||v?.term)).filter(Boolean);
const parts=r=>String(r.meaningJa||'').split(/[、,;；・／/。()（）]+/).map(normalize).filter(Boolean);
const overlap=(a,b)=>a.some(x=>b.some(y=>x===y||(x.length>=2&&y.length>=2&&(x.includes(y)||y.includes(x)))));
const pos=r=>({n:'noun',v:'verb',a:'adjective',adj:'adjective'}[normalize(r.partOfSpeech)]||normalize(r.partOfSpeech));
export function visualCandidates(records,allRecords,manifest,resolve){
 const counts=new Map(),seen=new Set();
 for(const r of allRecords){const k=normalize(r.headword),id=k+'|'+r.senseId;if(!seen.has(id)){seen.add(id);counts.set(k,(counts.get(k)||0)+1);}}
 const out=[],used=new Set();
 for(const r of records){const k=normalize(r.headword);
  // Only unambiguous registered senses, with image mapping from the existing vocabulary UI.
  if(!k||!r.senseId||!r.meaningJa||used.has(k)||(counts.get(k)||0)>1||!['noun','verb','adjective'].includes(pos(r)))continue;
  const entry=localImageEntry(manifest,resolve(r));if(!entry)continue;used.add(k);out.push({...r,visualEntry:entry});
 }
 return out;
}
export function visualPlans(bank,candidates,random=Math.random,limit=48){
 const bySense=new Map(candidates.map(r=>[r.senseId,r])),groups=new Map(),plans=[];let bytes=0;const paths=new Set();
 for(const r of candidates){const key=pos(r),list=groups.get(key)||[];list.push(r);groups.set(key,list);}
 // Keep at most 40% of the bank visual, preserve the base question as a fallback.
 for(const q of shuffle(bank,random)){
  if(plans.length>=Math.min(limit,Math.floor(bank.length*.4)))break;
  const r=bySense.get(q.senseId);if(!r)continue;
  const key=normalize(r.headword),blocked=new Set([key,...rel(r)]),pool=groups.get(pos(r))||[],wrong=[];
  for(const d of shuffle(pool,random)){
   if(blocked.has(normalize(d.headword))||rel(d).includes(key)||overlap(parts(r),parts(d))||d.visualEntry.sha256===r.visualEntry.sha256||wrong.some(w=>w.visualEntry.sha256===d.visualEntry.sha256||overlap(parts(w),parts(d))))continue;
   if(r.cefrHeadword&&d.cefrHeadword&&r.cefrHeadword!==d.cefrHeadword)continue;
   wrong.push(d);if(wrong.length===2)break;
  }
  if(wrong.length!==2)continue;
  const rows=[r,...wrong],needed=rows.filter(w=>!paths.has(w.visualEntry.path)).reduce((n,w)=>n+w.visualEntry.bytes,0);
  if(bytes+needed>24*1024*1024)continue;
  bytes+=needed;rows.forEach(w=>paths.add(w.visualEntry.path));
  plans.push({q,rows,format:plans.length%2?'image-word':'word-image'});
 }
 return {plans,paths:[...paths]};
}
export function buildVisualBank(bank,plans,urls,random=Math.random){
 const replacements=new Map();
 for(const {q,rows,format} of plans){
  if(rows.some(r=>!urls.get(r.visualEntry.path)))continue;
  const choices=shuffle(rows.map(r=>r.headword),random),imageOptions=Object.fromEntries(rows.map(r=>[r.headword,urls.get(r.visualEntry.path)]));
  replacements.set(q.id,{...q,id:q.id+':'+format,format,visual:true,options:choices,answers:[rows[0].headword],image:format==='image-word'?imageOptions[rows[0].headword]:'',imageOptions:format==='word-image'?imageOptions:null,visualFallback:{...q,image:''}});
 }
 return bank.map(q=>replacements.get(q.id)||{...q,image:''});
}
