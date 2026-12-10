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
