import {GRAMMAR_TOPICS,matchGrammarTopics,parseGrammarCommand} from './grammarCommand.js';
const unsupportedBias=new WeakSet();
export function disableGrammarSpeechBias(recognition){if(!recognition)return;unsupportedBias.add(recognition);try{recognition.phrases=[];}catch{}}
// Optional browser-native acoustic context. Unsupported speech engines continue
// using the multiple recognition hypotheses and deterministic normalization.
export function applyGrammarSpeechBias(recognition,language,phraseConstructor=globalThis.SpeechRecognitionPhrase){
 if(!recognition||unsupportedBias.has(recognition)||!('phrases' in recognition)||typeof phraseConstructor!=='function')return false;
 try{
  const phrases=language==='ja-JP'?['冠詞 a','冠詞 an','冠詞 the','関係代名詞 who','関係代名詞 whose','関係副詞 where',...GRAMMAR_TOPICS.map(t=>t[0])]:['definite article','indefinite article','relative pronoun','non-restrictive relative clause','present participle','past participle','grammar video'];
  recognition.phrases=[...new Set(phrases)].map(p=>new phraseConstructor(p,3));
  return true;
 }catch{return false;}
}

// A browser's speech service provides multiple acoustic hypotheses. Normalize
// only well-known grammar homophones in a grammar/request context.
const homophones=[
 [/(?:漢詩|漢字|監視|監事|幹事|缶詩|かんし|カンシ)/g,'冠詞'],
 [/(?:関係大名詞|関係代名子|関係台名詞|関係代明詞)/g,'関係代名詞'],
 [/(?:関係副子|関係福祉)/g,'関係副詞'],
 [/(?:家庭法|仮定方|過程法)/g,'仮定法'],
 [/(?:動名子|同名詞|同名子)/g,'動名詞'],
 [/(?:現在分子|現在分子詞)/g,'現在分詞'],
 [/(?:過去分子|過去分子詞)/g,'過去分詞'],
 [/(?:分子構文|分詞公文|分子公文)/g,'分詞構文'],
 [/(?:不定子|不停止|不定詩)/g,'不定詞'],
 [/(?:受動体|受動体形|受動帯)/g,'受動態'],
 [/(?:助動子|助動詩|助同詞)/g,'助動詞'],
 [/(?:前置子|前置詩)/g,'前置詞'],
 [/(?:接続子|接続詩)/g,'接続詞'],
 [/(?:非制限用方|非制限要法|非制限洋法)/g,'非制限用法'],
 [/(?:形容子|形容詩)/g,'形容詞'],
 [/(?:副子|福詞)/g,'副詞'],
];
const request=/(?:動画|解説|文法|英文法|英語|教えて|わから|分から|見せて|知りたい|検索|の使い方|の用法|違い|lesson|grammar|video)/i;
const explicit=/(?:動画|解説|文法|英文法|英語|lesson|grammar|video)/i;
const quotedArticle=/(冠詞)(?:の|は|について|で)?[\s「『"“]*(?:ざ|ザ|じ|ジ|the)(?=[\s」』"”のをがと、。!?？]|$)/gi;
export function normalizeGrammarSpeech(raw){
 const original=String(raw||'').normalize('NFKC').trim();
 if(!original)return original;
 // Do not reinterpret a real request about Chinese poetry or surveillance.
 if(/漢詩(?:を|の)?(?:詠|読|書|作|鑑賞)|監視(?:カメラ|装置|システム|社会)|漢字(?:の|を)?(?:読み|書き|練習)/.test(original))return original;
 let s=original;
 const specific=/(?:関係大名詞|関係代名子|関係台名詞|関係副子|家庭法|動名子|同名詞|現在分子|過去分子|分子構文|不定子|受動体|助動子|前置子|接続子|非制限用方|形容子)/.test(s);
 const articleContext=/(?:漢詩|監視|幹事|かんし|カンシ|冠詞)(?:の|は|で)?[\s「『"“]*(?:あん|アン|えー|エー|えい|エイ|あ|ア|ざ|ザ|じ|ジ|さん|サン|an|the|a)(?=[\s」』"”のをがと、。!?？]|$)/i.test(s);
 if(request.test(s)||specific||articleContext||matchGrammarTopics(s).length||/^(?:漢詩|かんし|カンシ)$/.test(s)){
  for(const [pattern,replacement] of homophones){
   if(replacement==='冠詞'&&!explicit.test(s)&&!articleContext&&!matchGrammarTopics(s).length&&!/^(?:ダッシュ[、\s]*)?(?:漢詩|監視|かんし|カンシ)(?:(?:を|が|の)?(?:教えて|わからない|分からない|知りたい|の使い方).*)?$/.test(s))continue;
   s=s.replace(pattern,replacement);
  }
 }
 s=s.replace(quotedArticle,'冠詞 the');
 s=s.replace(/冠詞(?:の|は|で)?[\s「『"“]*(?:あん|アン|さん|サン|an)(?=[\s」』"”のをがと、。!?？]|$)/gi,'冠詞 an');
 s=s.replace(/冠詞(?:の|は|で)?[\s「『"“]*(?:えー|エー|えい|エイ|あ|ア|a)(?=[\s」』"”のをがと、。!?？]|$)/gi,'冠詞 a');
 s=s.replace(/(関係代名詞)(?:の)?[\s「『"“]*(?:ふー|フー|フウ|who)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係代名詞 who');
 s=s.replace(/(関係代名詞)(?:の)?[\s「『"“]*(?:ふーず|フーズ|whose)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係代名詞 whose');
 s=s.replace(/(関係副詞)(?:の)?[\s「『"“]*(?:ウェア|うぇあ|where)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係副詞 where');
 return s.replace(/(冠詞 (?:the|an|a)|関係代名詞 (?:who|whose)|関係副詞 where)[」』"”]/gi,'$1');
}
export function grammarSpeechAlternatives(alternatives){
 const items=alternatives.filter(x=>typeof x==='string'&&x.trim()).map((raw,index)=>{
  const text=normalizeGrammarSpeech(raw),topics=matchGrammarTopics(text);
  return {text,index,grammar:!!parseGrammarCommand(text),specific:topics[0]?.match.length||0,changed:text!==raw};
 });
 // Prefer grammar hypotheses only when there is explicit request context or
 // the leading hypothesis itself is grammatical; preserve lexical commands.
 const leading=items[0];
 if(!leading)return [];
 if(leading.grammar||explicit.test(leading.text))items.sort((a,b)=>Number(b.grammar)-Number(a.grammar)||b.specific-a.specific||a.index-b.index);
 return [...new Set(items.map(x=>x.text))];
}
export function isGrammarReturnCommand(raw){
 const s=String(raw||'').normalize('NFKC').toLowerCase().replace(/[\s、。！？!?.,]/g,'');
 return /^(?:(?:hey)?dash|ダッシュ)?(?:バック(?:して(?:戻って|戻れ|ください)?)?|戻(?:って(?:ください)?|れ|る)|(?:元の画面|ダッシュ|dash|アシスタント)(?:に|へ)?戻(?:って(?:ください)?|れ|る)|back(?:todash|home)?|goback(?:todash)?|returntodash)$/.test(s);
}
