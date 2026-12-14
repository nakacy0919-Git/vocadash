import {grade3Set} from './grade3Cloze.js';
// A stable unit order ensures every registered sense can be studied, including short final units.
const fallback=['約束する','駅','静かな','野菜','旅行する','図書館','必要な','手紙'];
export function examUnitQuestions(words){
 const unique=[...new Map(words.filter(w=>w.word&&w.meaning).map(w=>[w.id||w.word+'|'+w.meaning,w])).values()];
 return unique.map((w,i)=>{
  const pool=unique.filter(x=>x.word.toLowerCase()!==w.word.toLowerCase()&&x.meaning!==w.meaning);
  const rotated=pool.slice(i%Math.max(1,pool.length)).concat(pool.slice(0,i%Math.max(1,pool.length)));
  const distractors=[...new Set([...rotated.map(x=>x.meaning),...fallback])].filter(x=>x!==w.meaning).slice(0,3);
  const options=[w.meaning,...distractors],answer=(i*3+1)%4;
  [options[0],options[answer]]=[options[answer],options[0]];
  return {word:w,question:[w.word,options,answer,w.english||w.meaning]};
 });
}
export function contextReadingWords(setIndex){
 return grade3Set(setIndex).map(({id,question:[prompt,options,answer,explanation]})=>({
  id:'context:'+id,word:options[answer],meaning:explanation,
  english:prompt.replace('( )',options[answer]),japanese:''
 }));
}
export function examScope(stage,unitId,setIndex,readingSource){
 if(stage==='vocab')return 'vocab:'+unitId;
 if(stage==='speak')return readingSource==='context'?'speak:context:'+setIndex:'speak:unit:'+unitId;
 if(stage==='grammar')return 'grammar:'+setIndex;
 return stage;
}
export function completedExamStage(progress,day,stage,scope){
 // Old records lacked unit/set identities, so they cannot certify a particular new unit.
 return scope===stage?(progress.done?.[day]||[]).includes(stage):!!progress.completed?.[scope];
}
