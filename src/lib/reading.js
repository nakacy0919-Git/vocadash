// Mirrors Copeak's ordered word-agreement scoring principle.
// Accuracy measures recognized words in order, not pronunciation or prosody.
// Keep dotted time abbreviations, numeric times, and grouped/decimal numbers
// together so the original transcript is still available for highlighting.
const WORD = /[ap](?:\.\s*|\s+)m\.?(?![\p{L}\p{N}])|\d{1,2}:[0-5]\d(?=[ap]\.?\s*m\.?\b|[^\p{L}\p{N}]|$)|(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?(?=[ap]\.?\s*m\.?\b|[^\p{L}\p{N}]|$)|[\p{L}\p{N}]+(?:['’][\p{L}\p{N}]+)*/gu;
const SMALL = ['zero','one','two','three','four','five','six','seven','eight','nine','ten','eleven','twelve','thirteen','fourteen','fifteen','sixteen','seventeen','eighteen','nineteen'];
const TENS = ['', '', 'twenty','thirty','forty','fifty','sixty','seventy','eighty','ninety'];
function cardinal(n) {
  if(n<20)return [SMALL[n]];
  if(n<100)return [TENS[Math.floor(n/10)],...(n%10?cardinal(n%10):[])];
  if(n<1000)return [...cardinal(Math.floor(n/100)),'hundred',...(n%100?cardinal(n%100):[])];
  return [...cardinal(Math.floor(n/1000)),'thousand',...(n%1000?cardinal(n%1000):[])];
}
function agreementTokens(word) {
  if(/^[ap](?:\.\s*|\s+)m\.?$/.test(word))return [word[0]+'m'];
  if(/^\d{1,2}:[0-5]\d$/.test(word)){
    const [hour,minute]=word.split(':').map(Number);
    if(hour<=23)return [...cardinal(hour),...(minute===0?[]:minute<10?['oh',SMALL[minute]]:cardinal(minute))];
  }
  const number=word.replace(/,/g,'');
  if(/^\d+(?:\.\d+)?$/.test(number)){
    const [whole,fraction]=number.split('.');
    if(whole.length<=6&&(fraction===undefined||fraction.length<=12)){
      const parts=whole.length>1&&whole.startsWith('0')?[...whole].map(d=>SMALL[Number(d)]):cardinal(Number(whole));
      return fraction===undefined?parts:[...parts,'point',...[...fraction].map(d=>SMALL[Number(d)])];
    }
  }
  return (EXPAND[word] || word).split(' ');
}
const EXPAND = {
  "i'm":"i am","you're":"you are","we're":"we are","they're":"they are",
  "he's":"he is","she's":"she is","it's":"it is","that's":"that is",
  "there's":"there is","i've":"i have","we've":"we have","you've":"you have",
  "they've":"they have","i'll":"i will","you'll":"you will","we'll":"we will",
  "they'll":"they will","he'll":"he will","she'll":"she will","it'll":"it will",
  "i'd":"i would","you'd":"you would","we'd":"we would","they'd":"they would",
  "don't":"do not","doesn't":"does not","didn't":"did not","can't":"can not",
  "cannot":"can not","won't":"will not","isn't":"is not","aren't":"are not",
  "wasn't":"was not","weren't":"were not","shouldn't":"should not",
  "wouldn't":"would not","couldn't":"could not","hasn't":"has not",
  "haven't":"have not","hadn't":"had not","let's":"let us"
};
export const READING_PASS_PERCENT = 80;
export const READING_SCORE_VERSION = 2; // Strict alignment: insertion/deletion/reordering penalized
export const READING_LEVELS = [
  {level:1,label:'全文表示',hidden:0},
  {level:2,label:'20%を隠す',hidden:.2},
  {level:3,label:'40%を隠す',hidden:.4},
  {level:4,label:'60%を隠す',hidden:.6},
  {level:5,label:'チャレンジ',hidden:.8}
];
export function readingWords(input) {
  // A:/B: are speaker labels, not words that need to be pronounced.
  const clean = String(input || '').normalize('NFKC')
    .replace(/(^|\s)[A-DQ]\s*:\s*/gi, '$1')
    .replace(/[‘’]/g,"'").toLowerCase();
  const original = Array.from(clean.matchAll(WORD),m=>m[0]).slice(0,160);
  const tokens=[],indices=[];
  original.forEach((word,index)=>{
    for(const part of agreementTokens(word)) {
      tokens.push(part);indices.push(index);
    }
  });
  return {original,tokens,indices};
}
/**
 * Order-sensitive word accuracy. Insertions, deletions, substitutions and
 * swapped words all lower the score. An extra spoken word cannot yield 100%.
 * Alignment is token-level Levenshtein (cost 1 per word edit), with preferred
 * exact diagonal matches for transparent red/green transcript highlighting.
 */
export function scoreReading(targetText, transcript) {
  const target = readingWords(targetText);
  const spoken = readingWords(transcript);
  const A = target.tokens, B = spoken.tokens;
  const m = A.length, n = B.length;
  const dp = Array.from({length:m+1},()=>new Uint16Array(n+1));
  for (let i=0; i<=m; i++) dp[i][0] = i;
  for (let j=0; j<=n; j++) dp[0][j] = j;
  for (let i=1; i<=m; i++) {
    for (let j=1; j<=n; j++) {
      const cost = A[i-1] === B[j-1] ? 0 : 1;
      dp[i][j] = Math.min(
        dp[i-1][j] + 1,         // skipped source word
        dp[i][j-1] + 1,         // extra spoken word
        dp[i-1][j-1] + cost     // exact word or substitution
      );
    }
  }
  const exactTargetTokens=new Set(),exactSpokenTokens=new Set();
  let i=m, j=n, insertions=0, deletions=0, substitutions=0;
  while (i>0 || j>0) {
    if (i>0 && j>0 && A[i-1] === B[j-1] && dp[i][j] === dp[i-1][j-1]) {
      exactTargetTokens.add(i-1);
      exactSpokenTokens.add(j-1);
      i--; j--;
    } else if (i>0 && j>0 && dp[i][j] === dp[i-1][j-1]+1) {
      substitutions++; i--; j--;
    } else if (j>0 && dp[i][j] === dp[i][j-1]+1) {
      insertions++; j--;
    } else {
      deletions++; i--;
    }
  }
  const distance=dp[m][n];
  const denominator=Math.max(m,n);
  const percent=denominator ? Math.max(0,Math.round(100*(1-distance/denominator))) : 0;
  const matchedTokenCount = Math.max(0, m - deletions - substitutions);
  const allMatched=(parsed,exact,index)=>parsed.indices.every((idx,tokenIndex)=>idx!==index||exact.has(tokenIndex));
  return {
    percent,passed:m>0&&n>0&&percent>=READING_PASS_PERCENT,
    matchCount:matchedTokenCount,targetCount:m,
    transcript:String(transcript||''),
    wordMatches:spoken.original.map((value,k)=>({value,matched:allMatched(spoken,exactSpokenTokens,k)})),
    targetWordMatches:target.original.map((value,k)=>({value,matched:allMatched(target,exactTargetTokens,k)})),
    missedWords:target.original.filter((value,k)=>!allMatched(target,exactTargetTokens,k)),
    extraWords:spoken.original.filter((value,k)=>!allMatched(spoken,exactSpokenTokens,k)),
    recognizedCount:n,editDistance:distance,insertions,deletions,substitutions
  };
}
/** Effective WPM counts exact words matched in the correct order, not extras. */
export function calculateEffectiveWPM(result, elapsedMs) {
  const minutes = Math.max(1000, Number(elapsedMs) || 1000) / 60000;
  return Math.round(Math.max(0, Number(result?.matchCount) || 0) / minutes);
}

export function maskReadingSentence(sentence,level) {
  const hidden=READING_LEVELS[Math.max(0,Math.min(4,Number(level)-1||0))].hidden;
  const pieces=String(sentence||'').split(/(\s+)/);
  let index=0;
  return pieces.map((text)=>{
    if(!/[\p{L}\p{N}]/u.test(text)) return {text,hidden:false};
    const isSpeaker=/^[A-DQ]:$/i.test(text);
    if(isSpeaker) return {text,hidden:false};
    const slot=(index*7+3)%10;index++;
    return {text,hidden:hidden>0&&slot<hidden*10};
  });
}
export function saveReadingProgress(store,wordId,level,percent,now=Date.now()) {
  const record=store.records[wordId]||{};
  // Older scores used LCS and could award 100% with extra spoken words.
  // Preserve legacy fields in storage, but restart best scores and unlocks
  // under version 2 instead of allowing old, inflated scores to dominate.
  const valid = record.readingScoreVersion === READING_SCORE_VERSION;
  const passed=Number(percent)>=READING_PASS_PERCENT;
  const bestByLevel=Array.from({length:5},(_,i)=>valid ? (Number(record.readingBestByLevel?.[i])||0) : 0);
  const index=Math.min(4,Math.max(0,Number(level)-1||0));
  bestByLevel[index]=Math.max(bestByLevel[index],Number(percent)||0);
  const updated={
    ...record,
    readingScoreVersion:READING_SCORE_VERSION,
    readingAttempts:(record.readingAttempts||0)+1,
    readingBest:Math.max(valid?(Number(record.readingBest)||0):0,Number(percent)||0),
    readingLast:Number(percent)||0,readingLastAt:now,readingBestByLevel:bestByLevel,
    readingClearedLevel:passed?Math.max(valid?(Number(record.readingClearedLevel)||0):0,Number(level)||1):(valid?(Number(record.readingClearedLevel)||0):0)
  };
  return {...store,records:{...store.records,[wordId]:updated}};
}
