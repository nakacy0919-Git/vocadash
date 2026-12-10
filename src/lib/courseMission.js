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
export const CHALLENGE_GAPS=[0,2,5,15].map(m=>m*60000);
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
export function missionCounts(ids,marks={},limit=CHALLENGE_ROUNDS){
 let meaning=0,complete=0,rounds=ids.length?limit:0;
 for(const id of ids){const mark=marks[id]||0;meaning+=Math.min(limit,meaningRounds(mark));complete+=Math.min(limit,readingRounds(mark));rounds=Math.min(rounds,readingRounds(mark));}
 return {total:ids.length*limit,meaning,complete,rounds};
}
// Short practice spacing is per word; long-term mastery is still calculated by FSRS.
export function wordDue(mark=0,at=0,limit=CHALLENGE_ROUNDS){
 const n=readingRounds(mark);
 if(n>=limit)return Infinity;
 if(meaningRounds(mark)>n||n===0)return 0;
 return (Number(at)||0)+CHALLENGE_GAPS[n];
}
export function challengeState(ids,marks={},reviewAt={},now=Date.now(),limit=CHALLENGE_ROUNDS){
 const counts=missionCounts(ids,marks,limit),done=ids.length>0&&counts.rounds===limit;
 const due=ids.reduce((min,id)=>Math.min(min,wordDue(marks[id]||0,reviewAt[id],limit)),Infinity);
 const ready=ids.filter(id=>wordDue(marks[id]||0,reviewAt[id],limit)<=now).length;
 return {...counts,done,due,ready,waiting:!done&&ids.length>0&&ready===0};
}
export function nextMissionWord(order,marks={},reviewAt={},now=Date.now()){
 return order.find(id=>wordDue(marks[id]||0,reviewAt[id])<=now);
}
export function retryMissionOrder(order,id,marks={},round=CHALLENGE_ROUNDS){
 const remaining=[...new Set(order)].filter(key=>readingRounds(marks[key]||0)<round);
 return remaining.includes(id)?[...remaining.filter(key=>key!==id),id]:remaining;
}

export const MAX_ASSIGNMENT_UNITS=100;
export function orderedUnitIds(course,ids){const requested=new Set(ids);if(!Array.isArray(ids)||!ids.length||ids.length>MAX_ASSIGNMENT_UNITS||requested.size!==ids.length||ids.some(id=>typeof id!=='string'||!id||id.length>160))throw Error('ユニット選択が不正です。');const ordered=course.units.map(u=>u.id).filter(id=>requested.has(id));if(ordered.length!==ids.length)throw Error('このコースに存在しないユニットがあります。');return ordered;}
export async function loadMissionUnits(loader,normalize,course,ids){const words=[],seen=new Set(),details=[];let excluded=0,duplicates=0;const ordered=orderedUnitIds(course,ids);for(const id of ordered){const f=loader(course.id,id);if(!f)throw Error('教材を読み込めません：'+id);const raw=await f(),all=normalize(raw.default||raw,course.id,id),eligible=missionWords(all);if(!eligible.length)throw Error('語彙と例文がそろった語がないユニット：'+id);excluded+=all.length-eligible.length;let count=0;for(const w of eligible){if(seen.has(w.id)){duplicates++;continue;}seen.add(w.id);words.push(w);count++;if(words.length>MAX_ASSIGNMENT_WORDS)throw Error('1課題は合計500語までです。ユニット数を減らしてください。');}details.push({id,count,label:course.units.find(u=>u.id===id).label});}return {words,excluded,duplicates,details,unitIds:ordered,version:await missionVersion(words)};}
