// Course reading uses the same sentence-level agreement goal as VocaSheet.
export const EXAM_READING_GOAL=90;
export function examReadingEntries(words){
 return words.flatMap((w,i)=>{
  const first=(w.examples||[]).find(e=>String(e?.en||'').trim());
  const en=String(first?.en||w.english||'').trim();
  if(!en)return [];
  const ja=String(first?(first.ja||(en===w.english?w.japanese:'')):(w.japanese||'')).trim();
  const ex={en,ja};
  return [{w:{...w,bookNumber:i+1},ex,index:0,key:'vd-exam-reading-v1:'+encodeURIComponent(JSON.stringify([w.id,en]))}];
 });
}
// Progression and mastery are separate: a genuine scored attempt can advance,
// but only the existing 90% threshold earns a pass.
export function examReadingCanAdvance(result){
 return Number.isFinite(result?.percent)&&result.percent>=0&&result.percent<=100&&Number.isFinite(result.recognizedCount)&&result.recognizedCount>0;
}
export function examReadingPassed(result){
 return examReadingCanAdvance(result)&&result.percent>=EXAM_READING_GOAL;
}
