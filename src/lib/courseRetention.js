// Course learning index, not a probability of long-term recall. FSRS remains separate.
import {readingRounds} from './courseMission.js';
const clamp=(n,min=0,max=100)=>Math.max(min,Math.min(max,n));
const valid=n=>Number.isFinite(n)&&n>=0;
const speedLimit={cloze:20000,'ja-en':12000,'en-ja':12000,translation:30000,listening:15000,spelling:15000};
export function courseEvidence(record,sentence,round,event){
 const old=record?.courseMission;
 const same=old?.sentence===sentence;
 const evidence=same&&Array.isArray(old.evidence)?[...old.evidence]:[];
 const i=Math.max(0,Math.min(3,round-1)),prior=evidence[i]||{};
 if(event.type==='quiz'){
  const time=valid(event.responseMs)?Math.min(300000,event.responseMs):null;
  evidence[i]={...prior,attempts:(prior.attempts||0)+1,correct:(prior.correct||0)+(event.correct?1:0),...(event.correct?{responseMs:time,kind:event.kind}:{}),lastCorrect:!!event.correct};
 }else if(event.type==='reading'){
  evidence[i]={...prior,reading:valid(event.percent)?clamp(event.percent):null,readingOmitted:event.omitted===true,completed:true};
 }
 return evidence;
}
export function courseRetention(record){
 const e=record?.courseMission?.evidence;if(!Array.isArray(e)||!e.some(Boolean))return null;
 let vocabulary=0,speed=0,reading=0,rounds=0;
 for(let i=0;i<4;i++){const x=e[i];if(!x)continue;
  if(x.attempts>0){vocabulary+=clamp((x.correct||0)/x.attempts*100);if(x.lastCorrect&&valid(x.responseMs))speed+=clamp((speedLimit[x.kind]||20000)/Math.max(1,x.responseMs)*100);}
  if(x.completed){rounds++;if(!x.readingOmitted&&valid(x.reading))reading+=clamp(x.reading/80*100);}
 }
 // 40% accuracy, 10% speed, 35% measured reading, 15% completed spaced rounds.
 // All modes share four reading opportunities; omissions never shrink the denominator.
 // Reading saturates at 80%: perfect speech is not a prerequisite for mastery.
 const readingIndex=reading/4;
 const percent=Math.round(.40*vocabulary/4+.10*speed/4+.35*readingIndex+.15*rounds*25);
 return {percent:Math.min(rounds===4?100:99,percent),rounds,vocabulary:vocabulary/4,speed:speed/4,reading:readingIndex};
}
export function courseAverage(words,records){const values=words.map(w=>courseRetention(records[w.id])?.percent??0);return values.length?Math.round(values.reduce((a,b)=>a+b,0)/values.length):0;}
// Activity coverage is distinct from round completion and estimated retention.
export function courseProgress(record){
 const m=record?.courseMission,e=Array.isArray(m?.evidence)?m.evidence.slice(0,4):[];
 const rounds=Math.max(readingRounds(m?.mark||0),e.filter(x=>x?.completed).length);
 const measured=e.filter(x=>x?.completed&&!x.readingOmitted&&valid(x.reading)).length;
 return Math.round(clamp((65*rounds+35*measured)/4));
}
export function courseProgressAverage(words,records){return words.length?Math.round(words.reduce((sum,w)=>sum+courseProgress(records[w.id]),0)/words.length):0;}
export function readingMayAdvance(required,result){return !required||!!result?.passed;}
