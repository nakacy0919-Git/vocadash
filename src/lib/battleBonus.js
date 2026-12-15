// Battle bonuses use authored and explicitly contextualized lexical relations, never random inferred synonyms.
import {normalize,shuffle,validateQuestion} from './quiz/engine.js';
export const BONUS_POINTS=20;
export const LOCAL_POINTS=10;
// headword, part of speech, Japanese sense cue, context, relation, correct, three distractors
const curated=[
 ['big','adjective','大き','大きさ','synonym','large','tiny','quiet','slow'],
 ['big','adjective','大き','大きさ','antonym','small','wide','heavy','loud'],
 ['small','adjective','小さ','大きさ','antonym','large','quiet','thin','slow'],
 ['fast','adjective','速','移動の速さ','antonym','slow','loud','heavy','wide'],
 ['easy','adjective','易|簡単|やさし','難易度','antonym','difficult','empty','early','quiet'],
 ['difficult','adjective','難','難易度','synonym','hard','soft','early','empty'],
 ['hot','adjective','熱|暑','温度','antonym','cold','wide','heavy','bright'],
 ['cold','adjective','冷|寒','温度','antonym','hot','wet','narrow','short'],
 ['early','adjective','早','時刻','antonym','late','wide','dry','deep'],
 ['young','adjective','若','年齢','antonym','old','tall','soft','wide'],
 ['rich','adjective','裕福|金持','財産','antonym','poor','young','tall','quiet'],
 ['strong','adjective','強','力','antonym','weak','deep','wet','late'],
 ['heavy','adjective','重','重さ','antonym','light','dark','wide','soft'],
 ['wide','adjective','広','幅','antonym','narrow','deep','heavy','long'],
 ['empty','adjective','空','容器の中身','antonym','full','quiet','early','thin'],
 ['clean','adjective','きれい|清潔','汚れの有無','antonym','dirty','dry','small','late'],
 ['quiet','adjective','静','音','antonym','loud','soft','slow','short'],
 ['safe','adjective','安全','危険の有無','antonym','dangerous','simple','empty','early'],
 ['beautiful','adjective','美','外見','synonym','pretty','ugly','slow','heavy'],
 ['angry','adjective','怒','感情','synonym','mad','sleepy','hungry','quiet'],
 ['afraid','adjective','恐|怖','恐怖','synonym','scared','proud','calm','hungry'],
 ['begin','verb','始','活動を始める','synonym','start','stop','hide','forget'],
 ['start','verb','始','活動を始める','antonym','stop','carry','open','watch'],
 ['finish','verb','終','活動を終える','synonym','complete','begin','lose','forget'],
 ['increase','verb','増','数量の変化','antonym','decrease','include','describe','discover'],
 ['decrease','verb','減','数量の変化','antonym','increase','include','explain','collect'],
 ['accept','verb','受け入|承諾|受諾','提案への返事','antonym','reject','repeat','collect','describe'],
 ['arrive','verb','着|到着','場所への移動','antonym','depart','wait','visit','follow'],
 ['buy','verb','買','商品の取引','antonym','sell','keep','make','find'],
 ['open','verb','開','ドアの操作','antonym','close','carry','hold','move'],
 ['close','verb','閉','ドアの操作','antonym','open','carry','push','hold'],
 ['remember','verb','覚|思い出','記憶','antonym','forget','repeat','learn','explain'],
 ['love','verb','愛|大好き','感情','antonym','hate','meet','watch','know'],
 ['win','verb','勝','試合の結果','antonym','lose','play','watch','join'],
 ['find','verb','見つ|発見','何かを発見する','synonym','discover','lose','forget','hide'],
 ['choose','verb','選','選択する','synonym','select','refuse','hide','carry'],
 ['help','verb','助|手伝','人を助ける','synonym','assist','harm','ignore','leave'],
 ['repair','verb','修理|直','壊れた物を直す','synonym','fix','break','throw','hide'],
 ['allow','verb','許','許可する','antonym','forbid','request','explain','collect'],
 ['succeed','verb','成功','目標の達成','antonym','fail','wait','try','prepare'],
 ['expand','verb','拡大|広げ|膨張','大きさの変化','antonym','contract','describe','compare','observe'],
 ['improve','verb','改善|向上','質の変化','antonym','worsen','measure','explain','repeat'],
 ['ancient','adjective','古代|古い','時代','antonym','modern','local','simple','rare'],
 ['obvious','adjective','明白|明らか','分かりやすさ','synonym','clear','hidden','rare','brief'],
 ['essential','adjective','不可欠|必須','必要性','synonym','necessary','optional','temporary','ordinary'],
 ['scarce','adjective','不足|乏し|希少','供給量','antonym','abundant','stable','recent','complex'],
 ['expand','verb','拡大|広げ|膨張','大きさの変化','synonym','enlarge','reduce','remove','replace'],
 ['permit','verb','許','許可する','synonym','allow','deny','avoid','prevent'],
 ['rapid','adjective','急速|速','速さ','synonym','quick','slow','weak','silent'],
 ['rare','adjective','珍|まれ|稀','頻度','antonym','common','brief','weak','local'],
 ['accurate','adjective','正確','正確さ','antonym','inaccurate','brief','rare','steady'],
 ['temporary','adjective','一時|仮','持続期間','antonym','permanent','local','recent','ordinary'],
 ["support","verb","支|支持","人や計画を支持する","synonym","back","oppose","hide","forget"],
 ["reduce","verb","減|削減","量を減らす","antonym","increase","describe","collect","observe"],
 ["prevent","verb","防|阻止","出来事を防ぐ","synonym","stop","allow","repeat","describe"],
 ["explain","verb","説明","意味を説明する","synonym","clarify","conceal","collect","repeat"],
 ["protect","verb","守|保護","危険から守る","synonym","safeguard","harm","ignore","leave"],
 ["destroy","verb","破壊|壊","建物を破壊する","antonym","build","move","visit","describe"],
 ["include","verb","含","範囲に含める","antonym","exclude","compare","explain","measure"],
 ["connect","verb","つな|繋|接続","物を接続する","antonym","disconnect","carry","measure","visit"],
 ["appear","verb","現","視界に現れる","antonym","disappear","observe","follow","repeat"],
 ["encourage","verb","励|奨励","行動を促す","antonym","discourage","describe","measure","observe"],
 ["deny","verb","否定","事実を否定する","antonym","admit","repeat","observe","prepare"],
 ["borrow","verb","借","物の貸し借り","antonym","lend","keep","find","carry"],
 ["export","verb","輸出","国際貿易","antonym","import","collect","produce","observe"],
 ["rise","verb","上昇|上が","高さの変化","antonym","fall","wait","carry","hold"],
 ["increase","verb","増","数量の変化","synonym","grow","shrink","hide","describe"],
 ["demand","verb","要求","強く求める","synonym","require","reject","measure","observe"],
 ["visible","adjective","見え|可視","目に見えるか","antonym","invisible","ancient","rare","narrow"],
 ["positive","adjective","肯定","態度や評価","antonym","negative","recent","local","brief"],
 ["complex","adjective","複雑","構造の複雑さ","antonym","simple","recent","rare","narrow"],
 ["common","adjective","一般|普通|よく","頻度","antonym","rare","local","brief","weak"],
 ["generous","adjective","寛大|気前","人の気前","antonym","stingy","quiet","rapid","ancient"],
 ["polite","adjective","礼儀|丁寧","態度","antonym","rude","quiet","weak","rare"],
 ["patient","adjective","忍耐|辛抱","待つときの態度","antonym","impatient","honest","rare","silent"],
 ["flexible","adjective","柔軟","考え方や対応","antonym","rigid","rapid","brief","local"],
 ["harmful","adjective","有害","害の有無","antonym","harmless","recent","rare","narrow"],
 ["familiar","adjective","慣れ|よく知","知っているか","antonym","unfamiliar","rapid","brief","local"],
 ["certain","adjective","確か|確実","確実性","antonym","uncertain","ancient","brief","local"],
 ["independent","adjective","独立","他者への依存","antonym","dependent","rapid","recent","rare"],
 ["ordinary","adjective","普通|通常","特別ではない","synonym","usual","rare","brief","local"],
 ["brief","adjective","短","時間の長さ","antonym","lengthy","rare","wide","heavy"],
 ["sufficient","adjective","十分","必要量","synonym","adequate","scarce","rare","brief"],
 ["necessary","adjective","必要","必要性","antonym","unnecessary","recent","local","rare"]
];
const posKind=p=>({v:'verb',adj:'adjective',a:'adjective'}[normalize(p).replace(/\.$/,'')]||normalize(p).replace(/\.$/,''));
export function bonusIndex(records,authored=[],random=Math.random){
 const bySense=new Map(),byWord=new Map();
 for(const q of authored){if(!['synonym','antonym'].includes(q.format)||validateQuestion(q).length)continue;const list=bySense.get(q.senseId)||[];list.push(q);bySense.set(q.senseId,list);}
 for(const row of curated){const list=byWord.get(row[0])||[];list.push(row);byWord.set(row[0],list);}
 const result=new Map();
 for(const r of records){if(!r.senseId||!r.wordId)continue;const candidates=[...(bySense.get(r.senseId)||[])];
  for(const [word,pos,cue,context,format,answer,...wrong] of byWord.get(normalize(r.headword))||[]){
   if(posKind(r.partOfSpeech)!==pos||!new RegExp(cue).test(r.meaningJa||''))continue;
   const q={id:r.senseId+':battle:'+format+':'+answer,wordId:r.wordId,senseId:r.senseId,format,prompt:word+'（'+r.meaningJa+'）\n'+context+'を表す'+(format==='synonym'?'類義語':'対義語')+'は？',answers:[answer],options:[answer,...wrong],translation:r.meaningJa,evidence:{source:r.senseId,rationale:'文脈と品詞を限定した対戦用語彙関係問題',reviewed:true}};
   if(!validateQuestion(q).length)candidates.push(q);
  }
  if(!candidates.length)continue;const q=shuffle(candidates,random)[0];result.set(r.senseId,{...q,word:r.headword,meaning:r.meaningJa,definition:r.definitionEn||'',image:'',bonus:true,options:shuffle(q.options,random)});
 }
 return result;
}
// Distribute eligible questions through a shared deck without changing its scope.
export function distributeBonuses(deck,index){const yes=deck.filter(q=>index.has(q.senseId)),no=deck.filter(q=>!index.has(q.senseId)),out=[];let i=0,j=0;while(i<no.length||j<yes.length){for(let n=0;n<2&&i<no.length;n++)out.push(no[i++]);if(j<yes.length)out.push(yes[j++]);}return out;}
export function onlineBonus(q){if(!q)return null;const correct=q.options.findIndex(o=>q.answers.some(a=>normalize(a)===normalize(o)));return correct<0?null:{prompt:q.prompt,options:q.options,correct,format:q.format,word:q.answers[0],meaning:q.explanation||q.meaning,bonus:true};}
