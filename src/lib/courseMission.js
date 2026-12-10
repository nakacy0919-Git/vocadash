import {readingWords,scoreReading} from './reading.js';
import {choiceIndex,wordOptions} from './fourChoices.js';
export const MAX_ASSIGNMENT_WORDS=500;
export function missionWords(words){
 const index=choiceIndex(words),seen=new Set(),out=[];
 for(const w of words){
  if(!w.id||seen.has(w.id)||!w.meaning||!w.word)continue;
  const sentence=[...(w.examples||[]).map(e=>e.en),w.english].find(s=>typeof s==='string'&&!s.includes('________')&&readingWords(s).tokens.length>=2&&readingWords(s).tokens.length<=80);
  if(!sentence)continue;
  const original=Array.isArray(w.choices)?w.choices:[],opts=original.length===4&&new Set(original.map(x=>x.toLowerCase())).size===4&&original.includes(w.word)?original:wordOptions(w,index,{random:()=>.5});
  if(opts.length!==4||!opts.includes(w.word)||new Set(opts).size!==4)continue;
  seen.add(w.id);out.push({...w,sentence,options:opts});
 }
 return out;
}
export async function missionVersion(words){
 const raw=JSON.stringify(words.map(w=>[w.id,w.word,w.meaning,w.sentence]));
 const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(raw));
 return [...new Uint8Array(bytes)].map(x=>x.toString(16).padStart(2,'0')).join('');
}
export function exactReading(target,spoken){const r=scoreReading(target,spoken);return {percent:r.editDistance===0&&r.targetCount>0?100:Math.min(99,r.percent),passed:r.editDistance===0&&r.targetCount>0};}
export function missionStep(previous,kind,pass){
 const old=previous===3?3:previous===1?1:0;
 if(kind==='meaning')return pass&&old===0?1:old;
 if(kind==='reading')return pass&&old===1?3:old;
 return old;
}
export function missionCounts(ids,marks={}){let meaning=0,complete=0;for(const id of ids){if(marks[id]===1||marks[id]===3)meaning++;if(marks[id]===3)complete++;}return {total:ids.length,meaning,complete};}

// Failed tasks go to the back of the unfinished queue. Never reset a passed stage.
export function retryMissionOrder(order,id,marks={}){
 const remaining=[...new Set(order)].filter(key=>marks[key]!==3);
 if(!remaining.includes(id))return remaining;
 return [...remaining.filter(key=>key!==id),id];
}
