import {BANK} from './examQuest.js';
import {GRADE3_CLOZE,grade3Set} from './grade3Cloze.js';
import {SET01} from './listeningSet01.js';
export const SECTIONS={grammar:'語彙・文法',dialogue:'会話文',reading:'読解',listening:'リスニング',email:'Eメール英作文',writing:'意見英作文'};
const bank=BANK.eiken_3;
function item(section,id,arr,passage=''){const [prompt,options,answer,explanation]=arr;return {id,section,prompt,options,answer,explanation,passage,graded:true}}
export const FINAL_ITEMS=[
 ...GRADE3_CLOZE.map(q=>item('grammar',q.id,q.question)),
 ...bank.dialogue.map((q,i)=>item('dialogue','g3-d-'+i,q)),
 ...bank.reading.flatMap((p,i)=>p.qs.map((q,j)=>item('reading','g3-r-'+i+'-'+j,q,p.text))),
 ...SET01.filter(q=>q.graded).map(q=>({...q,section:'listening',prompt:q.part===1?'最も自然な返答を選ぼう':'英文と質問を聞いて答えよう',explanation:q.explanation||q.correct})),
 ...[['email',bank.email[0]],['writing',bank.opinion[0]]].map(([section,task])=>({...task,id:'g3-'+section+'-0',section,graded:false}))
];
export const GRADED=FINAL_ITEMS.filter(q=>q.graded);
export function grade(items,answers){
 const sections={};let correct=0,total=0;
 for(const q of items){if(!q.graded)continue;const s=sections[q.section]||={correct:0,total:0};s.total++;total++;if(answers[q.id]===q.answer){s.correct++;correct++}}
 return {correct,total,sections}
}
export function updateMissed(previous,items,answers){
 const ids=new Set(Array.isArray(previous)?previous:[]);
 for(const q of items){if(!q.graded||!Object.hasOwn(answers,q.id))continue;if(answers[q.id]===q.answer)ids.delete(q.id);else ids.add(q.id)}
 return [...ids].filter(id=>GRADED.some(q=>q.id===id))
}
export function reviewItems(ids){return GRADED.filter(q=>Array.isArray(ids)&&ids.includes(q.id))}
export function wordCount(text){return String(text||'').trim().split(/\s+/).filter(Boolean).length}
export function fullItems(setIndex=0){const ids=new Set(grade3Set(setIndex).map(q=>q.id));return FINAL_ITEMS.filter(q=>q.section!=='grammar'||ids.has(q.id))}
export function miniItems(setIndex=0){return [...fullItems(setIndex).filter(q=>q.section==='grammar').slice(0,5),...FINAL_ITEMS.filter(q=>q.section==='dialogue').slice(0,2),...FINAL_ITEMS.filter(q=>q.section==='reading').slice(0,3),...FINAL_ITEMS.filter(q=>q.section==='listening'&&q.part===1).slice(0,3),...FINAL_ITEMS.filter(q=>q.section==='listening'&&q.part===3).slice(0,2),...FINAL_ITEMS.filter(q=>!q.graded)]}
