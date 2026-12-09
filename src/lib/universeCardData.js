// Compact sense-based vocabulary metadata. Never infer synonymy from a shared spelling.
export const cardKey=value=>String(value||'').normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
export function createUniverseCardIndex(rows){
 const byWord=new Map(),inbound=new Map();
 for(const [head,pos,meaning,raw,collocations] of rows){
  const keys=[...new Set([head,...head.split('/')].map(cardKey).filter(Boolean))];
  const terms=[];
  const synonyms=Array.isArray(raw)?raw:typeof raw==='string'?raw.split(/[;；,、]/):[];
  for(const token of synonyms){const word=typeof token==='string'?token.replace(/\s*\([^()]*\)\s*$/,'').trim():token?.word;if(word&&word.length<=100&&/[a-z]/i.test(word)&&!keys.includes(cardKey(word)))terms.push({word,type:'related',tier:'related',candidate:true});}
  for(const [word,ja] of collocations||[]){if(word&&ja&&!keys.includes(cardKey(word)))terms.push({word,meaning:ja,type:'collocation',tier:'related',candidate:true,partOfSpeech:'phrase'});}
  const sense={head,pos,meaning,terms};
  for(const key of keys){if(!byWord.has(key))byWord.set(key,[]);byWord.get(key).push(sense);}
  for(const term of terms){const key=cardKey(term.word);if(!inbound.has(key))inbound.set(key,[]);inbound.get(key).push({term,sense});}
 }
 const sensesFor=word=>byWord.get(cardKey(word))||[];
 function metadata(item,local){
  const senses=sensesFor(item.word),gloss=item.meaning||local?.meaning||'',matching=senses.filter(s=>s.meaning===gloss);
  const selected=matching.length?matching:senses;
  const pos=item.partOfSpeech||item.pos||local?.partOfSpeech||local?.pos;
  const normalized=p=>({動詞:'verb',名詞:'noun',形容詞:'adjective',副詞:'adverb',v:'verb',n:'noun',a:'adjective',r:'adverb'}[p]||p);
  const positions=pos?[normalized(pos)]:[...new Set(selected.map(s=>normalized(s.pos)).filter(Boolean))];
  if(!positions.length&&(item.type==='collocation'||/\s/.test(item.word.trim())))positions.push('phrase');
  return {meaning:gloss||([...new Set(selected.map(s=>s.meaning))].length===1?selected[0]?.meaning:'')||'',positions,ambiguous:!pos&&selected.length>1&&!matching.length};
 }
 function expand(center,registered){
  const key=cardKey(center.word),seen=new Set([key,...registered.map(n=>cardKey(n.word))]),result=[...registered];
  function add(item){const k=cardKey(item.word);if(!k||seen.has(k))return;seen.add(k);const info=metadata(item);result.push({...item,meaning:item.meaning||info.meaning});}
  for(const sense of sensesFor(center.word))for(const term of sense.terms)add({...term,candidateSense:sense.meaning});
  for(const {term,sense} of inbound.get(key)||[])add({word:sense.head,meaning:sense.meaning,partOfSpeech:sense.pos,type:'related',tier:'extended',candidate:true,via:term.type==='collocation'?'表現の構成語':'逆引き'});
  return result;
 }
 return {metadata,expand};
}

// Atlas layout has eight non-overlapping card positions. Rings are decorative;
// the relation badge and list sections, not physical distance, report the category.
export const ATLAS_COMPACT_WIDTH=759;
export function atlasPageCount(links,compact=false){return Math.max(1,Math.ceil(links.length/(compact?6:8)));}
export function atlasNodes(links,page=0,compact=false){
 const slots=compact?[[25,14],[75,14],[14,50],[86,50],[25,86],[75,86]]:[[18,14],[82,14],[15,38],[85,38],[15,62],[85,62],[18,86],[82,86]];
 const items=links.slice(page*slots.length,(page+1)*slots.length);
 // Reserve the narrow side slots for short labels where possible.
 const assigned=slots.slice(0,items.length);
 if(compact&&items.length>=4){
  const side=assigned.map((s,i)=>s[1]===50?i:-1).filter(i=>i>=0);
  const outer=assigned.map((s,i)=>s[1]!==50?i:-1).filter(i=>i>=0);
  const longest=item=>Math.max(...item.word.split(/\s+/).map(w=>w.length));
  const score=item=>item.word.length+longest(item)*2;
  for(const i of side){const j=outer.reduce((best,k)=>score(items[k])<score(items[best])?k:best,outer[0]);if(score(items[i])>score(items[j])){[assigned[i],assigned[j]]=[assigned[j],assigned[i]];outer.splice(outer.indexOf(j),1,i);}}
 }
 return items.map((item,i)=>({...item,x:assigned[i][0],y:assigned[i][1],slot:compact&&assigned[i][1]===50?"side":"outer"}));
}
