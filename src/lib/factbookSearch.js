import factbookVideoIndex from '../data/factbookVideoIndex.json' with {type:'json'};
import factbookExamples from '../data/factbookExamples.json' with {type:'json'};
import {GRAMMAR_TOPICS,normalizeGrammar,phraseHas,matchGrammarTopics} from './grammarCommand.js';
export const FACTBOOK_CHAPTERS=factbookVideoIndex.chapters;
export const FACTBOOK_COVERAGE={...factbookExamples.stats,videos:factbookVideoIndex.videos.length,examples:factbookExamples.examples.length,sourcePages:factbookExamples.sourcePages};
function getTopicHints(q){
 const hints=matchGrammarTopics(q);
 const names=new Set(hints.map(t=>t.name));
 function add(name){if(names.has(name))return;const row=GRAMMAR_TOPICS.find(t=>t[0]===name);if(row){const [n,chapter,aliases,terms]=row;hints.push({name:n,chapter,terms,match:n});names.add(name)}}
 if(/\bif\b.+\b(?:were|would|had)\b/i.test(q)||/もし.+(?:だったら|なら)/.test(q))add("仮定法");
 if(/\b(?:who|which|whom|whose)\b/.test(q)&&(/\b(?:difference|and|vs)\b|と|違い/.test(q)))add("関係代名詞");
 if(/\bto\b/.test(q)&&/\bing\b/.test(q)&&/違い|どっち|difference|vs/.test(q)){add("不定詞");add("動名詞")}
 if(/\bhave\b/.test(q)&&/\bhad\b/.test(q)&&/違い|どっち|difference|vs/.test(q)){add("現在完了形");add("過去完了形")}
 return hints;
}

function normalizeSentence(s){return normalizeGrammar(s).replace(/[.,?!;:。、！？]/g,"").trim()}

function exampleScore(e,q,qSentence,hints){
 let score=0;
 if(qSentence&&normalizeSentence(e.en)===qSentence)score=145;
 else if(qSentence&&qSentence.length>=3&&phraseHas(normalizeSentence(e.en),qSentence))score=85;
 if(q&&e.ja&&phraseHas(e.ja,q))score=Math.max(score,78);
 if(q&&(e.tokens||[]).some(tok=>[tok.surface,tok.lemma,...(tok.lemmas||[])].some(x=>normalizeGrammar(x)===q)))score=Math.max(score,75);
 if(q&&(e.phrases||[]).some(x=>normalizeGrammar(x)===q))score=Math.max(score,100);
 if(q&&(e.phrases||[]).some(x=>phraseHas(x,q)))score=Math.max(score,68);
 if(q&&normalizeGrammar(e.structure)===q)score=Math.max(score,65);
 if(hints.some(t=>e.tags?.includes(t.name)||e.tokens?.some(tok=>tok.pos===t.name)))score=Math.max(score,42);
 if(q&&e.tags?.some(x=>normalizeGrammar(x)===q))score=Math.max(score,42);
 if(q&&[...(e.keywordsJa||[]),...(e.keywordsEn||[])].some(x=>normalizeGrammar(x)===q))score=Math.max(score,37);
 return score;
}

export function searchIndex(query,videoIndex,exampleIndex,{limit=15,chapter=null}={}){
 const q=normalizeGrammar(query).replace(/^(?:factbook|英文法(?:動画)?|文法動画)[\s:：をでの]*/,"").replace(/[。？！!?]+$/,"").trim();
 const hints=getTopicHints(q),qSentence=normalizeSentence(q);
 const broad=hints.length===1&&['関係詞','仮定法','形容詞','副詞','名詞','時制','助動詞','受動態','不定詞','動名詞','分詞','比較','否定','疑問文','前置詞','接続詞','基本文型'].includes(hints[0].name)&&normalizeGrammar(hints[0].match)===q;
 const eligible=exampleIndex.examples.filter(e=>e.textVerification==='visual');
 const examplesById=new Map(), unlinked=[];
 const scoreByExample=new Map(eligible.map(e=>[e.id,exampleScore(e,q,qSentence,hints)]));
 for(const e of eligible){
  const ids=e.videoIds??videoIndex.videos.filter(v=>v.kind==='numbered'&&v.number===e.number&&v.chapter===e.chapter).map(v=>v.id);
  if(!ids.length){if((!chapter||e.chapter===chapter)&&scoreByExample.get(e.id)>0)unlinked.push(e);continue;}
  for(const id of ids){if(!examplesById.has(id))examplesById.set(id,[]);examplesById.get(id).push(e);}
 }
 const results=[];
 for(const v of videoIndex.videos){
  if(v.kind==="教材紹介"||v.kind==="その他"||!v.id)continue;
  if(chapter&&v.chapter!==chapter)continue;
  const title=v.title||"",category=v.category||"";
  const examples=v.kind==="numbered"?(examplesById.get(v.id)||[]):[];
  const matches=[];
  let titleScore=0,relatedScore=0;
  if(q&&phraseHas(title,q)){titleScore=125;matches.push("解説タイトル")}
  for(const t of hints){
   const main=phraseHas(title,t.name)||t.terms.some(term=>phraseHas(title,term));
   if(main){titleScore=Math.max(titleScore,95);if(!matches.includes("解説テーマ"))matches.push("解説テーマ")}
   else if(v.chapter===t.chapter&&v.kind==="numbered"&&!/題名に詳細なし|テーマ不明/.test(title)){relatedScore=Math.max(relatedScore,18);if(!matches.includes("関連章"))matches.push("関連章")}
  }
  const matchedExamples=[];
  for(const e of examples){
   const score=scoreByExample.get(e.id)||0;
   if(score>0){matchedExamples.push(e);relatedScore=Math.max(relatedScore,score);if(!matches.includes("PDF例文・品詞"))matches.push("PDF例文・品詞")}
  }
  let score=Math.max(titleScore,relatedScore)+Math.min(titleScore,relatedScore)/12;
  if(!q)score=v.kind==="numbered"?10:0;
  if(score<=0)continue;
  if(broad&&v.chapter===hints[0].chapter&&v.kind==='numbered'&&titleScore>0)score=Math.max(150,score);
  if(broad&&v.chapter!==hints[0].chapter&&v.kind==='numbered')score-=20;
  if(v.kind==="Shorts")score-=5;
  if(/題名に詳細なし|テーマ不明/.test(title))score-=12;
  if(score<=0)continue;
  results.push({...v,score,reason:matches.join(" / ")||"章・番号順",examples:matchedExamples.length?matchedExamples:examples.slice(0,2)});
 }
 results.sort((a,b)=>b.score-a.score||(a.number??9999)-(b.number??9999)||a.id.localeCompare(b.id));
 unlinked.sort((a,b)=>scoreByExample.get(b.id)-scoreByExample.get(a.id)||a.pages[0]-b.pages[0]);
 return {query:q,total:results.length,results:results.slice(0,Math.max(1,Math.min(100,limit))),unlinkedExamples:unlinked.slice(0,15),topics:hints.map(x=>x.name)};
}

export function searchFactbook(query,options){return searchIndex(query,factbookVideoIndex,factbookExamples,options)}
