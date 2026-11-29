import {GRAMMAR_TOPICS,matchGrammarTopics,parseGrammarCommand} from './grammarCommand.js';
import {correctGrammarLexicon,correctQualifiedEnglish} from './grammarSpeechLexicon.js';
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
 [/(?:関係代名詩|関係代名史|関係題名詞)/g,'関係代名詞'],
 [/(?:先行子|先行詩|先行史|先行士)/g,'先行詞'],
 [/(?:形式主護|形式主語う)/g,'形式主語'],
 [/(?:形式目的護|形式目的誤)/g,'形式目的語'],
 [/(?:名刺的用法|名詞的洋法)/g,'名詞的用法'],
 [/(?:形容詞敵用法|形容詞的洋法)/g,'形容詞的用法'],
 [/(?:副詞敵用法|副詞的洋法)/g,'副詞的用法'],
 [/(?:ふか疑問文|負荷疑問文|付加疑問分)/g,'付加疑問文'],
 [/(?:比較球|比較急)/g,'比較級'],
 [/(?:最上球|最上急)/g,'最上級'],
 [/(?:原型不定詞|原形不停止)/g,'原形不定詞'],
 [/(?:間接和法|間接話方)/g,'間接話法'],
 [/(?:直接和法|直接話方)/g,'直接話法'],
 [/(?:強調公文|強調構分)/g,'強調構文'],
 [/(?:完了系|完了型)/g,'完了形'],
 [/(?:進行系|進行型)/g,'進行形'],
 [/(?:現在系|現在型)/g,'現在形'],
 [/(?:過去系|過去型)/g,'過去形'],
 [/(?:疑問子|疑問詩)/g,'疑問詞'],
 [/(?:限定子|限定詩)/g,'限定詞'],
 [/(?:再起代名詞|再帰代名子)/g,'再帰代名詞'],
 [/(?:所有代名子|所有代名詩)/g,'所有代名詞'],
 [/(?:加算名詞|加算不可算名詞)/g,'可算名詞'],
 [/(?:不加算名詞|不可産名詞)/g,'不可算名詞'],
 [/(?:集合名子|集合名詩)/g,'集合名詞'],
 [/(?:等位接続子|同位接続詞|等位接続誌)/g,'等位接続詞'],
 [/(?:従属接続子|従属接続誌)/g,'従属接続詞'],
 [/(?:名刺節|名詞説)/g,'名詞節'],
 [/(?:副詞説|副子節)/g,'副詞節'],
 [/(?:形容詞説|形容子節)/g,'形容詞節'],
 [/(?:動詞区|動詞苦)/g,'動詞句'],
 [/(?:前置詞区|前置子句)/g,'前置詞句'],
 [/(?:三単元|三単現のエス)/g,'三単現'],
 [/(?:一般動子|一般動詩|一搬動詞|一般同士)/g,'一般動詞'],
 [/(?:自動同士|自動動詞)/g,'自動詞'],
 [/(?:他動同士|他動動詞)/g,'他動詞'],
];
// Ambiguous everyday words are corrected only inside a grammar phrase or a
// bare grammar lesson request; real employment, health, school etc. remain intact.
const contextualHomophones=[
 [/(?:後置就職|後置終職|後置収束|後ろから就職|後方就職)/g,'後置修飾'],
 [/(?:前置就職|前置終職|前から就職)/g,'前置修飾'],
 [/(?:就職語|終職語|収束語)/g,'修飾語'],
 [/(?:就職|終職|収束)/g,'修飾'],
 [/(?:主護|主伍|守護)/g,'主語'],
 [/(?:目的護|目的誤)/g,'目的語'],
 [/(?:保護|補護)/g,'補語'],
 [/(?:述護|述伍)/g,'述語'],
 [/(?:主角|収穫)/g,'主格'],
 [/(?:目的角|目的核)/g,'目的格'],
 [/(?:所有角|所有核)/g,'所有格'],
 [/(?:先行詩|先行紙)/g,'先行詞'],
 [/(?:同学|同額)/g,'同格'],
 [/(?:強調口文|強調公文)/g,'強調構文'],
 [/(?:動詩|動子)/g,'動詞'],
 [/(?:名刺|名子)/g,'名詞'],
 [/(?:自動詩|自動子)/g,'自動詞'],
 [/(?:他動詩|他動子|多動詞)/g,'他動詞'],
 [/(?:従属説|従属接(?!続))/g,'従属節'],
 [/(?:関係説|関係接)/g,'関係節'],
 [/(?:到置|倒値)/g,'倒置'],
 [/(?:過去分詞系|過去分詞型)/g,'過去分詞形'],
];
const protectedContext=/(?:就職活動|就職先|就職率|就職相談|転職|求人|就活|採用|就職面接|就職試験|就職セミナー|名刺交換|名刺作成|保護者|保護活動|保護猫|収穫祭|農作物|守護神|同額の|同学年|家庭科|家庭生活|漢詩(?:を|の)?(?:詠|読|書|作|鑑賞)|監視(?:カメラ|装置|システム|社会)|漢字(?:の|を)?(?:読み|書き|練習))/;
const grammarContext=/(?:英文法|文法|関係代名詞|関係副詞|不定詞|動名詞|分詞|形容詞|副詞|名詞|動詞|先行詞|主語|目的語|文型|冠詞|接続詞|前置詞|受動態|仮定法|語順|節内|英文)/;
const bareGrammarRequest=/^(?:ダッシュ[、\s]*)?(?:就職|終職|収束|主護|守護|保護|補護|主角|目的角|所有角|先行詩|先行紙|同学|同額|名刺|倒値)(?:[\sのをが、]*(?:の?動画|解説|教えて|とは|について|わからない|分からない|知りたい|使い方).*)?$/;
const readings={
  'かんけいだいめいし':'関係代名詞','かんけいふくし':'関係副詞','ひせいげんようほう':'非制限用法','せいげんようほう':'制限用法',
  'こうちしゅうしょく':'後置修飾','ぜんちしゅうしょく':'前置修飾','しゅうしょくご':'修飾語','しゅうしょく':'修飾',
  'せんこうし':'先行詞','しゅかく':'主格','もくてきかく':'目的格','しょゆうかく':'所有格',
  'けいしきしゅご':'形式主語','けいしきもくてきご':'形式目的語','しゅご':'主語','ほご':'補語','もくてきご':'目的語','じゅつご':'述語',
  'ふていし':'不定詞','どうめいし':'動名詞','げんざいぶんし':'現在分詞','かこぶんし':'過去分詞','ぶんしこうぶん':'分詞構文',
  'かていほう':'仮定法','じゅどうたい':'受動態','じょどうし':'助動詞','ぜんちし':'前置詞','せつぞくし':'接続詞',
  'けいようし':'形容詞','ふくし':'副詞','めいしてきようほう':'名詞的用法','けいようしてきようほう':'形容詞的用法','ふくしてきようほう':'副詞的用法',
  'ふかぎもんぶん':'付加疑問文','きょうちょうこうぶん':'強調構文','げんざいかんりょう':'現在完了','かこかんりょう':'過去完了',
  'さいきだいめいし':'再帰代名詞','かさんめいし':'可算名詞','ふかさんめいし':'不可算名詞','どうかく':'同格','とうち':'倒置',
};
const kanaPattern=Object.keys(readings).sort((a,b)=>b.length-a.length).join('|');
const kanaToHiragana=s=>s.replace(/[ァ-ヶ]/g,c=>String.fromCharCode(c.charCodeAt(0)-0x60));
function normalizeReadings(text){
 // Operate on kana runs only so Latin words and unrelated kanji remain intact.
 return text.replace(/[ぁ-んァ-ヶー]+/g,run=>{
  const key=kanaToHiragana(run);
  if(!new RegExp('^(?:'+kanaPattern+')').test(key))return run;
  return key.replace(new RegExp(kanaPattern,'g'),m=>readings[m]);
 });
}
const request=/(?:動画|解説|文法|英文法|英語|教えて|わから|分から|見せて|知りたい|検索|の使い方|の用法|違い|lesson|grammar|video)/i;
const explicit=/(?:動画|解説|文法|英文法|英語|lesson|grammar|video)/i;
const quotedArticle=/(冠詞)(?:の|は|について|で)?[\s「『"“]*(?:ざ|ザ|じ|ジ|the)(?=[\s」』"”のをがと、。!?？]|$)/gi;
export function normalizeGrammarSpeech(raw){
 const original=String(raw||'').normalize('NFKC').trim();
 if(!original)return original;
 // Do not reinterpret a real request about Chinese poetry or surveillance.
 if(protectedContext.test(original))return original;
 let s=original;
 const candidate=correctGrammarLexicon(s);
 if(candidate!==s&&matchGrammarTopics(candidate).length&&(request.test(s)||grammarContext.test(s)||matchGrammarTopics(candidate).some(t=>t.match===candidate)))s=candidate;
 // Japanese recognizers often transcribe the English letter sound /biː/
 // as B, bee, ビー, or even 美. Only rewrite it next to the grammar noun.
 s=s.replace(/(?:\b(?:be|b|bee)\s*|ビー|びー|ビイ|びい|美|ビィ|びぃ)\s*(?:動詞|同士|動子|動詩|どうし|ドウシ)/gi,'be動詞');
 s=s.replace(/(?:一般|いっぱん|イッパン)\s*(?:どうし|ドウシ|同士)/g,'一般動詞');
 s=s.replace(/(?:品子|品史|品詩|ひんし|ヒンシ)(?=の|を|が|とは|について|\s|$)/g,'品詞');
 s=s.replace(/(?:be動詞)(?:の)?[\s「『"“]*(?:アム|あむ|am|イズ|いず|is|アー|あー|are)(?=[\s」』"”のをがと、。!?？]|$)/gi,m=>'be動詞 '+(/(?:アム|あむ|am)/i.test(m)?'am':/(?:イズ|いず|is)/i.test(m)?'is':'are'));
 s=s.replace(/be動詞(?:の)?[\s「『"“]*(?:ワズ|わず|was|ワー|わー|were)(?=[\s」』"”のをがと、。!?？]|$)/gi,m=>'be動詞 '+(/(?:ワズ|わず|was)/i.test(m)?'was':'were'));
 if(request.test(s)||grammarContext.test(s)||Object.keys(readings).some(k=>kanaToHiragana(s).startsWith(k)))s=normalizeReadings(s);
 const specific=/(?:関係大名詞|関係代名子|関係台名詞|関係副子|家庭法|動名子|同名詞|現在分子|過去分子|分子構文|不定子|受動体|助動子|前置子|接続子|非制限用方|形容子)/.test(s);
 const articleContext=/(?:漢詩|監視|幹事|かんし|カンシ|冠詞)(?:の|は|で)?[\s「『"“]*(?:あん|アン|えー|エー|えい|エイ|あ|ア|ざ|ザ|じ|ジ|さん|サン|an|the|a)(?=[\s」』"”のをがと、。!?？]|$)/i.test(s);
 if(request.test(s)||specific||articleContext||matchGrammarTopics(s).length||/^(?:漢詩|かんし|カンシ)$/.test(s)){
  for(const [pattern,replacement] of homophones){
   if(replacement==='冠詞'&&!explicit.test(s)&&!articleContext&&!matchGrammarTopics(s).length&&!/^(?:ダッシュ[、\s]*)?(?:漢詩|監視|かんし|カンシ)(?:(?:を|が|の)?(?:教えて|わからない|分からない|知りたい|の使い方).*)?$/.test(s))continue;
   s=s.replace(pattern,replacement);
  }
 }
 if(grammarContext.test(s)||bareGrammarRequest.test(s)||/(?:後置就職|前置就職|後ろから就職|前から就職|就職語|形式主護|目的護|所有角|目的角|先行詩|先行紙)/.test(s)){
  for(const [pattern,replacement] of contextualHomophones)s=s.replace(pattern,replacement);
 }
 s=s.replace(quotedArticle,'冠詞 the');
 s=s.replace(/冠詞(?:の|は|で)?[\s「『"“]*(?:あん|アン|さん|サン|an)(?=[\s」』"”のをがと、。!?？]|$)/gi,'冠詞 an');
 s=s.replace(/冠詞(?:の|は|で)?[\s「『"“]*(?:えー|エー|えい|エイ|あ|ア|a)(?=[\s」』"”のをがと、。!?？]|$)/gi,'冠詞 a');
 s=s.replace(/(関係代名詞)(?:の)?[\s「『"“]*(?:ふー|フー|フウ|who)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係代名詞 who');
 s=s.replace(/(関係代名詞)(?:の)?[\s「『"“]*(?:ふーず|フーズ|whose)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係代名詞 whose');
 s=s.replace(/(関係副詞)(?:の)?[\s「『"“]*(?:ウェア|うぇあ|where)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係副詞 where');
 s=s.replace(/(関係代名詞)(?:の)?[\s「『"“]*(?:ウィッチ|うぃっち|ウイッチ|which)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係代名詞 which');
 s=s.replace(/(関係代名詞)(?:の)?[\s「『"“]*(?:ザット|ざっと|that)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係代名詞 that');
 s=s.replace(/(関係代名詞)(?:の)?[\s「『"“]*(?:フーム|ふーむ|whom)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係代名詞 whom');
 s=s.replace(/(関係副詞)(?:の)?[\s「『"“]*(?:ウェン|うぇん|when)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係副詞 when');
 s=s.replace(/(関係副詞)(?:の)?[\s「『"“]*(?:ホワイ|ほわい|why)(?=[\s」』"”のをがと、。!?？]|$)/gi,'関係副詞 why');
 s=s.replace(/(助動詞)(?:の)?[\s「『"“]*(マスト|メイ|キャン|ウィル|シュッド)(?=[\s」』"”のをがと、。!?？]|$)/g,(_,p,w)=>p+' '+({マスト:'must',メイ:'may',キャン:'can',ウィル:'will',シュッド:'should'}[w]));
 s=s.replace(/(前置詞)(?:の)?[\s「『"“]*(イン|オン|アット|バイ|フォー|フロム|ウィズ|トゥー|アバウト|ビトウィーン|アンダー|オーバー|イントゥー|オブ)(?=[\s」』"”のをがと、。!?？]|$)/g,(_,p,w)=>p+' '+({イン:'in',オン:'on',アット:'at',バイ:'by',フォー:'for',フロム:'from',ウィズ:'with',トゥー:'to',アバウト:'about',ビトウィーン:'between',アンダー:'under',オーバー:'over',イントゥー:'into',オブ:'of'}[w]));
 s=correctQualifiedEnglish(s);
 return s.replace(/((?:冠詞|関係代名詞|関係副詞|助動詞|前置詞|接続詞) [a-z]+)[」』"”]/gi,'$1');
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
