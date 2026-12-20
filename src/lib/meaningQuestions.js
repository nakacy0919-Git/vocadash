import {normalize,shuffle,validateQuestion} from './quiz/engine.js';
import {bookPos} from './vocaSheet.js';
// Use actual registered words as distractors. Exclude alternative senses of the
// target, shared Japanese gloss fragments and listed synonyms/antonyms.
const glossParts=(s,allowSingle=false)=>normalize(s).split(/[、,;；・／/。()（）]+/).map(v=>v.replace(/[〜～…~]/g,'').trim()).filter(v=>v.length>=2||(allowSingle&&/^[\p{Script=Han}]$/u.test(v)));
const overlap=(a,b)=>a.some(x=>b.some(y=>x===y||(x.length>=3&&y.length>=3&&(x.includes(y)||y.includes(x)))));
const related=x=>(Array.isArray(x)?x:String(x||'').split(/[;,；、]/)).map(v=>normalize(typeof v==='string'?v:v?.word||v?.headword||v?.term)).filter(Boolean);
const valid=r=>r.senseId&&r.wordId&&r.headword&&r.meaningJa&&!/[/…]|\.\./.test(r.headword)&&r.headword.length<=65&&r.meaningJa.length<=90;
export function meaningQuestions(targets,records,{random=Math.random,allowSingle=false}={}){
 const all=new Map(),groups=new Map();
 for(const r of records){if(!valid(r))continue;const key=normalize(r.headword),pos=bookPos(r.partOfSpeech).kind;let entry=all.get(key);if(!entry){entry={key,word:r.headword,senses:[],glosses:[]};all.set(key,entry);}entry.senses.push(r);entry.glosses.push(...glossParts(r.meaningJa,allowSingle));
  if(!groups.has(pos))groups.set(pos,new Map());groups.get(pos).set(key,entry);
 }
 const fallback=[...all.values()],pools=new Map([...groups].map(([k,v])=>[k,[...v.values()]])),out=[];
 for(const r of targets){
  if(!valid(r))continue;const key=normalize(r.headword),entry=all.get(key);if(!entry)continue;
  const pos=bookPos(r.partOfSpeech).kind,blocked=new Set([key,...entry.senses.flatMap(s=>[...related(s.synonyms),...related(s.antonyms)])]),chosen=[],seen=new Set(blocked),parts=entry.glosses;
  if(!parts.length)continue;
  for(const pool of [pools.get(pos)||[],fallback]){
   const start=Math.floor(random()*pool.length);
   for(let i=0;i<Math.min(180,pool.length)&&chosen.length<3;i++){
    const e=pool[(start+i)%pool.length];if(seen.has(e.key)||overlap(parts,e.glosses))continue;
    const sense=e.senses.find(s=>bookPos(s.partOfSpeech).kind===pos)||e.senses[0],g=glossParts(sense.meaningJa,allowSingle);
    if(!g.length||chosen.some(x=>overlap(g,glossParts(x.meaningJa,allowSingle))))continue;
    seen.add(e.key);chosen.push(sense);
   }
   if(chosen.length===3)break;
  }
  if(chosen.length!==3)continue;
  const pLabel={noun:'名詞',verb:'動詞',adjective:'形容詞',adverb:'副詞',phrase:'句・表現'}[pos]||'語彙';
  const base={wordId:r.wordId,senseId:r.senseId,translation:r.meaningJa,evidence:{source:r.senseId,rationale:'登録語義に基づく4択。異なる登録語義を持つ実在語を選択肢に使用。'}};
  const ja={...base,id:r.senseId+':meaning-ja-en',format:'ja-en',prompt:r.meaningJa+'（'+pLabel+'）\n意味に合う英単語を選んでください。',answers:[r.headword],options:shuffle([r.headword,...chosen.map(s=>s.headword)],random),hint:r.headword[0]+'…'};
  if(!validateQuestion(ja).length)out.push(ja);
  // A single headword can represent several senses; the definition disambiguates.
  const multiple=entry.senses.length>1;
  if(multiple&&!r.definitionEn)continue;
  const en={...base,id:r.senseId+':meaning-en-ja',format:'en-ja',prompt:r.headword+'（'+pLabel+'）'+(multiple?'\n'+r.definitionEn:'')+'\n意味に合う日本語を選んでください。',answers:[r.meaningJa],options:shuffle([r.meaningJa,...chosen.map(s=>s.meaningJa)],random),translation:r.headword+'：'+r.meaningJa};
  if(!validateQuestion(en).length)out.push(en);
 }
 return out;
}
