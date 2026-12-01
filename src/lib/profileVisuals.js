// Authored visual assets. A headword image is conceptual; example images belong
// to an exact sentence, not to its position in a list or a different sense.
const key=value=>String(value||'').normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
const sentenceKey=value=>key(value).replace(/[.!?]+$/,'');
const base='/images/word-profiles/';
const visuals={
 'a.m.':{concept:{src:'/images/word-profiles/m/morning.webp',alt:'午前7時の時計と窓から見える朝日'}},
 'p.m.':{concept:{src:'/images/word-profiles/a/afternoon.webp',alt:'午後3時の時計と窓から見える日差し'}},
 important:{
  concept:{src:base+'important-concept.webp',alt:'周囲の青いパズルの中で輝く金色のピース'},
  examples:{
   [sentenceKey('Sleep is important for learning.')]:{src:base+'important-sleep-learning.webp',alt:'十分に眠り、元気に学習する生徒'},
   [sentenceKey('This meeting is important to our team.')]:{src:base+'important-team-meeting.webp',alt:'目標について真剣に話し合うチーム'}
  }
 }
};
const uploaded=new Map(Object.entries(typeof __VOCADASH_WORD_IMAGES__==='undefined'?{}:__VOCADASH_WORD_IMAGES__));
export function conceptVisual(word){
 const raw=key(word),normalized=({'a.m./a.m./am/am':'a.m.','p.m./p.m./pm/pm':'p.m.','short/shorts':'shorts'})[raw]||raw;if(!normalized)return null;
 for(const candidate of [normalized,...normalized.split(/\s*\/\s*/)]){
  const src=uploaded.get(candidate)||uploaded.get(candidate.replace(/\s+/g,'_'));
  if(src&&!/-concept\.webp$/i.test(src))return {src,alt:String(word)+' の単語イメージ'};
  const authored=visuals[candidate]?.concept;if(authored)return authored;
  if(src)return {src,alt:String(word)+' の単語イメージ'};
 }
 return null;
}
// These reviewed illustrations depict a particular sense, not every meaning
// of the spelling. A missing illustration is preferable to a misleading one.
const senseImageMeaning={
 account:/説明|割合/,address:/対処/,approach:/近づ/,attribute:/起因/,bark:/ほえる/,bat:/コウモリ/,bear:/耐え|我慢/,beat:/打ち負|勝つ/,block:/ふさ|妨げ/,bolt:/駆け出/,break:/壊す/,cast:/投げ|投じ/,charge:/充電/,chicken:/ニワトリ/,close:/閉め/,cold:/寒い|冷たい/,commission:/依頼/,cool:/かっこいい|すてき/,cover:/覆う/,deal:/対処/,decline:/減少|低下/,dial:/電話/,draw:/描く/,dream:/眠って|夢を見る/,dress:/着せ|着る/,face:/直面/,faint:/失神|気を失/,fine:/元気|問題ない/,fly:/飛ぶ/,groom:/毛並み|手入れ/,hand:/^手$/,handle:/対応|扱う/,hard:/硬い/,head:/^頭$/,interest:/興味|関心/,iron:/アイロン/,kind:/親切/,lean:/寄りかか|傾く/,lodge:/申し立て/,measure:/測定|測る/,object:/反対/,pass:/合格/,plant:/植える/,play:/スポーツ/,pound:/打つ|たたく/,press:/押す|押しつけ/,record:/録音|録画/,reflect:/反射/,right:/右/,run:/走る/,save:/お金を貯め/,spring:/^春$/,tablet:/端末/,turn:/回す|向きを変/,warm:/暖かい/,work:/仕事|働く/
};
const alternateBookVisuals={
 book:[[/^本$|書籍/,'/images/word-profiles/t/textbook.webp','本のイラスト'],[/予約/,'/images/word-profiles/b/book.webp','オンラインで予約する場面']],
 present:[[/贈り物/,'/images/word-profiles/p/present.webp','贈り物のイラスト']],
 watch:[[/腕時計/,'/images/word-profiles/w/watch.webp','腕時計'],[/見る/,'/images/word-profiles/w/watch%20TV.webp','テレビを見る家族']]
};
export function bookConceptVisual(entry){
 const word=key(entry?.word),meaning=String(entry?.meaning||'');
 if(word==='remain')return null;
 if(alternateBookVisuals[word]){const match=alternateBookVisuals[word].find(([pattern])=>pattern.test(meaning));return match?{src:match[1],alt:match[2]}:null;}
 const pattern=senseImageMeaning[word];if(pattern&&!pattern.test(meaning))return null;
 return conceptVisual(entry?.word);
}
export function exampleVisual(word,sentence){return visuals[key(word)]?.examples?.[sentenceKey(sentence)]||null;}
