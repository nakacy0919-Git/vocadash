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
export const CHALLENGE_ROUNDS=4;
export const CHALLENGE_GAPS=[0,8,16,24].map(h=>h*3600000);
export function validMark(n){return n===0||[1,3,5,7,9,11,13,15].includes(n);}
export function meaningRounds(n){return validMark(n)?Math.floor((n+3)/4):0;}
export function readingRounds(n){return validMark(n)?Math.floor((n+1)/4):0;}
export function missionStep(previous,kind,pass,round=1){
 const old=validMark(previous)?previous:0,low=round===1?0:round*4-5;
 if(!pass||round<1||round>CHALLENGE_ROUNDS)return old;
 if(kind==='meaning'&&old===low)return round*4-3;
 if(kind==='reading'&&old===round*4-3)return round*4-1;
 return old;
}
export function missionCounts(ids,marks={}){
 let meaning=0,complete=0,rounds=ids.length?CHALLENGE_ROUNDS:0;
 for(const id of ids){const mark=marks[id]||0;meaning+=meaningRounds(mark);complete+=readingRounds(mark);rounds=Math.min(rounds,readingRounds(mark));}
 return {total:ids.length*CHALLENGE_ROUNDS,meaning,complete,rounds};
}
export function challengeState(ids,marks={},completedAt=0,now=Date.now()){
 const counts=missionCounts(ids,marks),round=Math.min(CHALLENGE_ROUNDS,counts.rounds+1),done=ids.length>0&&counts.rounds===CHALLENGE_ROUNDS;
 const due=counts.rounds>0&&!done?(Number(completedAt)||now)+CHALLENGE_GAPS[counts.rounds]:0;
 return {...counts,round,done,due,waiting:!done&&due>now};
}
export function retryMissionOrder(order,id,marks={},round=1){
 const remaining=[...new Set(order)].filter(key=>readingRounds(marks[key]||0)<round);
 return remaining.includes(id)?[...remaining.filter(key=>key!==id),id]:remaining;
}
