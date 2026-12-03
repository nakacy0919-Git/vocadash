// Display-only prompt decomposition: keep all authored context and never derive
// the displayed question from its answer key.
const instructions={'ja-en':'意味に合う英単語を選んでください。','en-ja':'意味に合う日本語を選んでください。',spelling:'正しいスペルを選んでください。',definition:'定義に合う英単語を選んでください。',cloze:'空欄に入る英単語を選んでください。',listening:'音声を聞いて、正しい英単語を選んでください。',reorder:'登録例文と同じ語順に並べ替えてください。',image:'画像を見て答えてください。'};
const posNames={noun:'名詞',verb:'動詞',adjective:'形容詞',adverb:'副詞',phrase:'熟語・句',名詞:'名詞',動詞:'動詞',形容詞:'形容詞',副詞:'副詞',語彙:'語彙','句・表現':'句・表現'};
export function quizDisplay(q){
 const text=String(q?.prompt||'').trim(),format=q?.format,lines=text.split('\n'),instruction=instructions[format]||'正しい答えを選んでください。';
 let target=text,context='',pos='';
 if(format==='listening'&&text===instructions.listening)return {instruction,target:'Listen & choose',context,pos};
 const last=lines.at(-1);
 if(lines.length>1&&/^(意味に合う(?:英単語|日本語)|定義に合う登録見出し語|空欄に入る登録見出し語)を選んでください。?$/.test(last)){
  target=lines.slice(0,-1).join('\n');
  if(format==='cloze'||format==='en-ja'){const parts=target.split('\n');target=parts.shift();context=parts.join('\n');}
 }else if(format==='spelling'&&text.endsWith('の正しいスペルを選んでください。'))target=text.slice(0,-'の正しいスペルを選んでください。'.length);
 else if(format==='reorder'&&text.startsWith('登録例文と同じ語順に並べ替えてください：'))target=text.slice('登録例文と同じ語順に並べ替えてください：'.length);
 else if(format==='ja-en'){const m=text.match(/^「(.+)」を表す英単語を選んでください。?$/);if(m)target=m[1];}
 else if(format==='en-ja'){const m=text.match(/^(.+) の登録語義として適切なのは？$/);if(m)target=m[1];}
 const match=target.match(/\s*[（(]([^()（）]+)[）)]$/);
 if(match&&posNames[match[1]]){pos=posNames[match[1]];target=target.slice(0,match.index).trim();}
 return {instruction,target:target||text,context,pos};
}
export function summarizeQuiz(rows){
 let correct=0,answered=0,streak=0,best=0;const seen=new Map();
 for(const row of rows){if(!row.skipped){answered++;correct+=Number(row.correct);}streak=row.correct&&!row.skipped?streak+1:0;best=Math.max(best,streak);
  const prior=seen.get(row.senseId);seen.set(row.senseId,{...row,before:prior?prior.before:row.before,after:row.skipped?prior?.after:row.after??null,needsReview:row.skipped||!row.correct});
 }
 const words=[...seen.values()],measured=words.filter(x=>Number.isFinite(x.after)),beforeMeasured=measured.filter(x=>Number.isFinite(x.before));
 return {correct,answered,skipped:rows.length-answered,total:rows.length,accuracy:rows.length?Math.round(correct/rows.length*100):0,best,streak,words,measured:measured.length,mastery:measured.length?Math.round(measured.reduce((a,x)=>a+x.after,0)/measured.length):null,gain:beforeMeasured.length?Math.round(beforeMeasured.reduce((a,x)=>a+x.after-x.before,0)/beforeMeasured.length):null,review:words.filter(x=>x.needsReview)};
}
