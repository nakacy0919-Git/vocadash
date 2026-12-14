import {posLabel} from './courseLibrary.js';
// Use the registered sense, never guess the POS from the spelling.
export function examPosLabel(word){const raw=String(word?.partOfSpeech||'').trim();return /^contraction\.?$/i.test(raw)?'短縮形':posLabel(raw);}
export function guidedPlan(stage,units,setCount){
 const unitRows=(kind)=>units.map(u=>({stage,unitId:u.id,source:'unit',scope:kind+u.id,label:u.label}));
 const setRows=(source,prefix)=>Array.from({length:setCount},(_,setIndex)=>({stage,setIndex,source,scope:prefix+setIndex,label:(source==='context'?'完成英文 ':source==='interview'?'面接音読 ':'')+'Set '+String(setIndex+1).padStart(2,'0')}));
 if(stage==='vocab')return unitRows('vocab:');
 if(stage==='speak')return [...unitRows('speak:unit:'),...setRows('context','speak:context:'),...setRows('interview','speak:interview:')];
 if(stage==='grammar')return setRows('unit','grammar:');
 return [];
}
export function guidedTarget(plan,completed={},afterScope=''){
 if(!plan.length)return null;
 const remaining=plan.filter(x=>!completed[x.scope]&&x.scope!==afterScope);
 if(afterScope){const index=plan.findIndex(x=>x.scope===afterScope);
  const next=plan.slice(index+1).find(x=>!completed[x.scope]);return next||remaining[0]||null;
 }
 return remaining[0]||{...plan[0],review:true};
}
export function guidedProgress(plan,completed={}){return {total:plan.length,done:plan.filter(x=>!!completed[x.scope]).length};}
