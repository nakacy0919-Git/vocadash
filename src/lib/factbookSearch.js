import factbookVideoIndex from '../data/factbookVideoIndex.json' with {type:'json'};
import factbookExamples from '../data/factbookExamples.json' with {type:'json'};
import {GRAMMAR_TOPICS,normalizeGrammar,phraseHas,matchGrammarTopics} from './grammarCommand.js';
import {lessonPriorities,detailTopicNames,lessonTitlePriorities} from './grammarLessonTopics.js';
export const FACTBOOK_CHAPTERS=factbookVideoIndex.chapters;
export const FACTBOOK_COVERAGE={...factbookExamples.stats,videos:factbookVideoIndex.videos.length,examples:factbookExamples.examples.length,sourcePages:factbookExamples.sourcePages};
// Browse by the numbered catalogue; unlike ranked search this never hides later lessons.
const TOPIC_RANGES={
 1:[['主語・述語',1,4],['be動詞・一般動詞',5,12],['基本文型・目的語',13,20],['使役・知覚・不定詞',21,26],['命令・勧誘',27,30],['文の組み立て・説明',31,34]],
 2:[['現在形・過去形',35,41],['進行形',42,47],['未来表現',48,52],['完了形',53,59],['時制の一致',60,62]],
 3:[['助動詞の基本',63,64],['must',65,68],['may',69,72],['will・can・should・shall',73,81],['have to・be able to・used to',82,87],['依頼・推量・過去の助動詞',88,92]],
 4:[['基本・時制・助動詞',93,97],['受動態と前置詞',98,99],['文型・句動詞の受動態',100,105]],
 5:[['名詞的用法・形式主語',106,110],['形容詞的用法',111,112],['副詞的用法・否定',113,115],['不定詞の発展',116,124]],
 6:[['動名詞の働き',125,128],['否定・完了・受動態',129,131]],
 7:[['現在分詞・過去分詞と名詞',132,136],['分詞による動詞句の修飾',137,138],['分詞構文',139,144]],
 8:[['原級・as … as',145,152],['比較級・倍数',153,158],['最上級',159,162]],
 9:[['関係代名詞 who・whose・that',163,168],['関係代名詞の省略',169,169],['関係副詞 where・when・why',170,172],['非制限用法・発展',173,177]],
 10:[['仮定法過去・過去完了',178,179],['wish と仮定法',180,181]],
 11:[['否定文の基本',182,185],['部分否定・否定の応答',186,190]],
 12:[['疑問詞・疑問文',191,197],['付加疑問・あいづち',198,200]],
 13:[['強調',201,205],['倒置・強調構文・感嘆文',206,210],['代用・省略・同格',211,214],['直接話法・間接話法',215,219]],
 14:[['可算・不可算・複数形',220,227],['冠詞・限定詞',228,240],['人称代名詞・所有格',241,246],['it・one・固有名詞',247,254]],
 15:[['名詞を修飾する形容詞',255,257],['後置修飾・補語',258,261]],
 16:[['時・場所・様態の副詞',262,265],['程度・頻度・文修飾',266,272]],
 17:[['前置詞の基礎',273,275],['about 〜 around',276,283],['at 〜 by',284,289],['during 〜 in',290,293],['into 〜 through',294,298],['to 〜 without',299,304]],
 18:[['等位接続詞 and・but・or',305,308],['条件・譲歩・理由',309,313],['目的・対比',314,316],['時・比例・as',317,322]],
};
const browseExamplesById=new Map();
// Do not attach an example to a video on keyword similarity alone.
export function matchedVideoIds(example,videos){
 if(example.textVerification!=='visual')return [];
 const ids=new Set(example.videoIds||[]);
 return videos.filter(v=>ids.has(v.id)&&((v.kind==='numbered'&&v.number===example.number&&v.chapter===example.chapter&&!/題名に詳細なし|テーマ不明/.test(v.title||''))||(['Shorts','サンプル'].includes(v.kind)&&(example.supplementalMatches||[]).some(m=>m.id===v.id&&m.title===v.title&&m.kind===v.kind)))).map(v=>v.id);
}
for(const e of factbookExamples.examples)for(const id of matchedVideoIds(e,factbookVideoIndex.videos)){const rows=browseExamplesById.get(id)||[];rows.push(e);browseExamplesById.set(id,rows);}
export const FACTBOOK_BROWSE_CHAPTERS=[...FACTBOOK_CHAPTERS.map(c=>({...c,topics:(TOPIC_RANGES[c.chapter]||[]).map(([label,start,end])=>({label,start,end}))})),{chapter:0,category:'補足動画・Shorts',topics:[]}].map(c=>({...c,count:factbookVideoIndex.videos.filter(v=>v.id&&(c.chapter===0?!v.chapter:v.chapter===c.chapter)).length}));
export function browseFactbook(chapter,topic=null){
 return factbookVideoIndex.videos.filter(v=>v.id&&(chapter===0?!v.chapter:v.chapter===chapter)&&(!topic||(v.number>=topic.start&&v.number<=topic.end))).sort((a,b)=>(a.number??9999)-(b.number??9999)||a.title.localeCompare(b.title,'ja')).map(v=>({...v,examples:browseExamplesById.get(v.id)||[]}));
}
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
 const curated=hints.filter(h=>lessonPriorities.has(h.name)).sort((a,b)=>
  Number(detailTopicNames.has(b.name)||b.name==='非制限用法')-Number(detailTopicNames.has(a.name)||a.name==='非制限用法')||
  b.match.length-a.match.length||lessonPriorities.get(a.name).length-lessonPriorities.get(b.name).length);
 const focus=curated[0],priority=focus?lessonPriorities.get(focus.name):[];
 // Direct, specific title matches outrank general chapter associations. A rarer
 // requested term is more informative than a broad term in the same utterance.
 const directHints=hints.map(t=>({t,count:videoIndex.videos.filter(v=>phraseHas(v.title,t.name)||phraseHas(v.title,t.match)).length}));
 const broad=hints.length===1&&['関係詞','仮定法','形容詞','副詞','名詞','時制','助動詞','受動態','不定詞','動名詞','分詞','比較','否定','疑問文','前置詞','接続詞','基本文型'].includes(hints[0].name)&&normalizeGrammar(hints[0].match)===q;
 const eligible=exampleIndex.examples.filter(e=>e.textVerification==='visual');
 const examplesById=new Map(), unlinked=[];
 const scoreByExample=new Map(eligible.map(e=>[e.id,exampleScore(e,q,qSentence,hints)]));
 for(const e of eligible){
  const ids=matchedVideoIds(e,videoIndex.videos);
  if(!ids.length){if((!chapter||e.chapter===chapter)&&scoreByExample.get(e.id)>0)unlinked.push(e);continue;}
  for(const id of ids){if(!examplesById.has(id))examplesById.set(id,[]);examplesById.get(id).push(e);}
 }
 const results=[];
 for(const v of videoIndex.videos){
  if(v.kind==="教材紹介"||v.kind==="その他"||!v.id)continue;
  if(chapter&&v.chapter!==chapter)continue;
  const title=v.title||"",category=v.category||"";
  const examples=examplesById.get(v.id)||[];
  const matches=[];
  let titleScore=0,relatedScore=0;
  if(q&&phraseHas(title,q)){titleScore=125;matches.push("解説タイトル")}
  for(const t of hints){
   const main=phraseHas(title,t.name)||t.terms.some(term=>phraseHas(title,term));
   if(main){titleScore=Math.max(titleScore,95);if(!matches.includes("解説テーマ"))matches.push("解説テーマ")}
   else if(v.chapter===t.chapter&&v.kind==="numbered"&&!/題名に詳細なし|テーマ不明/.test(title)){relatedScore=Math.max(relatedScore,18);if(!matches.includes("関連章"))matches.push("関連章")}
  }
  const direct=directHints.filter(({t,count})=>count>0&&(phraseHas(title,t.name)||phraseHas(title,t.match))).sort((a,b)=>a.count-b.count);
  if(direct.length){titleScore=Math.max(titleScore,155+90/direct[0].count+(v.chapter===direct[0].t.chapter?8:0));matches.unshift('指定文法：'+direct[0].t.name);}
  const numberedPriority=v.kind==='numbered'&&v.chapter===focus?.chapter&&!/題名に詳細なし|テーマ不明/.test(title)?priority.indexOf(v.number):-1;
  const titlePriority=lessonTitlePriorities.get(focus?.name)?.indexOf(title)??-1;
  const priorityRank=numberedPriority>=0?numberedPriority:titlePriority>=0?priority.length+titlePriority:-1;
  if(priorityRank>=0){titleScore=Math.max(titleScore,320-priorityRank*12);matches.unshift('文法索引：'+focus.name);}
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
  results.push({...v,score,reason:matches.join(" / ")||"章・番号順",directTopic:priorityRank>=0?focus.name:direct[0]?.t.name||null,examples:matchedExamples.length?[...matchedExamples,...examples.filter(e=>!matchedExamples.includes(e))]:examples});
 }
 results.sort((a,b)=>b.score-a.score||(a.number??9999)-(b.number??9999)||a.id.localeCompare(b.id));
 unlinked.sort((a,b)=>scoreByExample.get(b.id)-scoreByExample.get(a.id)||a.pages[0]-b.pages[0]);
 return {query:q,total:results.length,results:results.slice(0,Math.max(1,limit)),unlinkedExamples:unlinked.slice(0,15),topics:hints.map(x=>x.name)};
}

export function searchFactbook(query,options){return searchIndex(query,factbookVideoIndex,factbookExamples,options)}
