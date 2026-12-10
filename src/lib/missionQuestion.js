import {chooseSkill} from './assignmentPlan.js';
import {missionPrompt} from './missionPresentation.js';
import {scoreReading} from './reading.js';
export function readingThreshold(v){const n=Number(v);return Number.isInteger(n)&&n>=50&&n<=100?n:100;}
export function missionReadingResult(target,spoken,threshold=100){const r=scoreReading(target,spoken),percent=r.targetCount>0&&r.editDistance===0?100:Math.min(99,r.percent);return {...r,percent,passed:r.targetCount>0&&r.recognizedCount>0&&percent>=readingThreshold(threshold)};}
export function sentenceTranslation(w){return String((w.examples||[]).find(e=>e.en===w.sentence)?.ja||(w.english===w.sentence?w.japanese:'')||'').trim();}
const norm=x=>String(x||'').normalize('NFKC').toLowerCase().replace(/[\s。、！？,.!?]/g,'');
function four(correct,others,shuffle){const seen=new Set([norm(correct)]),out=[correct];for(const x of others){if(!x||seen.has(norm(x)))continue;seen.add(norm(x));out.push(x);if(out.length===4)break;}return correct&&out.length===4?shuffle(out):null;}
export function buildMissionQuestion(item,words,round,mode='mixed',shuffle=x=>x){const cloze=missionPrompt(item),fallback={kind:cloze?'cloze':'ja-en',title:'単語チャレンジ',instruction:cloze?'空欄に入る英単語を選びましょう':'日本語の意味に合う英単語を選びましょう',cue:item.meaning,prompt:cloze,correct:item.word,options:shuffle([...item.options]),lang:'en'};
 if(mode!=='mixed'||round===1)return fallback;
 const pool=words.filter(w=>w.id!==item.id&&norm(w.word)!==norm(item.word)&&norm(w.meaning)!==norm(item.meaning));
 const byLength=(arr,correct)=>shuffle([...arr]).sort((a,b)=>Math.abs(a.length-correct.length)-Math.abs(b.length-correct.length));
 if(round===2){const correct=item.meaning,options=four(correct,byLength(pool.map(w=>w.meaning),correct),shuffle);if(options)return {kind:'en-ja',title:'意味チャレンジ',instruction:'英単語の意味を選びましょう',cue:'',prompt:item.word,correct,options,lang:'ja'};}
 if(round===3){const correct=sentenceTranslation(item),options=four(correct,byLength(pool.filter(w=>norm(w.sentence)!==norm(item.sentence)).map(sentenceTranslation).filter(Boolean),correct),shuffle);if(options)return {kind:'translation',title:'例文和訳チャレンジ',instruction:'英文に合う日本語訳を選びましょう',cue:'',prompt:item.sentence,correct,options,lang:'ja'};}
 if(round===4)return {...fallback,kind:'listening',title:'リスニングチャレンジ',instruction:'音声を聞いて、聞こえた英単語を選びましょう',cue:'',prompt:'',audio:item.word};
 return fallback;
}

// Personal course adaptive formats: no sentence ordering, typing or extra submit action.
function spellingQuestion(item,shuffle){const word=item.word;if(!/^[a-z]{4,24}$/i.test(word))return null;const at=Math.max(1,Math.min(word.length-2,Math.floor(word.length/2)));const correct=word[at],letters=shuffle([...new Set([correct,...'aeioubcdfghjklmnprstvwxyz'.split('').map(x=>correct===correct.toUpperCase()?x.toUpperCase():x)])].filter(x=>x!==correct)).slice(0,3);return {kind:'spelling',title:'スペリングチャレンジ',instruction:'抜けている文字を選びましょう',cue:item.meaning,prompt:word.slice(0,at)+' □ '+word.slice(at+1),correct,options:shuffle([correct,...letters]),lang:'en'};}
export function buildAdaptiveQuestion(item,words,round,record,retry,shuffle=x=>x,mode='smart'){
 const index=Array.from(String(item.id)).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);
 const meaning=()=>{const x=buildMissionQuestion(item,words,2,'mixed',shuffle);return {...x,image:x.kind==='en-ja'&&!!item.image,model:x.kind==='en-ja'?item.word:null};};
 if(round===1)return meaning();
 if(round===2&&!retry)return buildMissionQuestion(item,words,1,'mixed',shuffle);
 const options=[()=>buildMissionQuestion(item,words,3,'mixed',shuffle),()=>buildMissionQuestion(item,words,4,'mixed',shuffle),()=>spellingQuestion(item,shuffle)||buildMissionQuestion(item,words,1,'mixed',shuffle),()=>buildMissionQuestion(item,words,1,'mixed',shuffle)];
 const kinds=['translation','listening-choice','spelling','cloze'],stats=record?.memory?.skillStats||{};
 let i=(index+round)%options.length;
 if(mode==='smart'&&(round>=3||retry)){const weak=kinds.map((k,n)=>({n,s:stats[k]})).filter(x=>x.s?.attempts>=1&&x.s.correct/x.s.attempts<.8).sort((a,b)=>a.s.correct/a.s.attempts-b.s.correct/b.s.attempts);if(weak.length)i=weak[0].n;if(retry)i=(i+1)%options.length;}
 return options[i]();
}

export function buildAssignedQuestion(item,words,round,plan,retry,stats,shuffle){for(const skill of chooseSkill(plan,item.id,round,retry,stats)){let q=skill==='spelling'?spellingQuestion(item,shuffle):buildMissionQuestion(item,words,{meaning:2,cloze:1,translation:3,listening:4}[skill],'mixed',shuffle);if(q&&(skill==='meaning'?q.kind==='en-ja'||q.kind==='ja-en':q.kind===skill))return {...q,image:skill==='meaning'&&!!item.image,model:skill==='meaning'?item.word:null};}return {...buildMissionQuestion(item,words,1,'mixed',shuffle),instruction:'教材に対応する問題がないため、代替の語彙問題に回答してください。'};}
