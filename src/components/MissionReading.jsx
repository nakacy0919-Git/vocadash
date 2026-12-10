import React,{useEffect,useRef,useState} from 'react';
import {scoreReading,calculateEffectiveWPM,readingWords} from '../lib/reading.js';
import {playModelSpeech,cancelModelSpeech} from '../lib/modelSpeech.js';
import './MissionReading.css';
const fmt=n=>n==null?'—':n;
export default function MissionReading({item,challenge,retry,onBusy,onPass,onDefer}){
 const [phase,setPhase]=useState('idle'),[result,setResult]=useState(null),[status,setStatus]=useState('モデル音声を聞くか、マイクを押して音読しましょう。'),[model,setModel]=useState(false),[history,setHistory]=useState([]);
 const running=useRef(null),alive=useRef(true),busyRef=useRef(onBusy);busyRef.current=onBusy;
 useEffect(()=>{alive.current=true;return()=>{alive.current=false;const s=running.current;running.current=null;if(s){clearTimeout(s.timer);s.r.onresult=s.r.onend=s.r.onerror=s.r.onspeechstart=s.r.onspeechend=null;try{s.r.abort()}catch{}}cancelModelSpeech();busyRef.current(false);};},[]);
 function phaseTo(p){setPhase(p);busyRef.current(p!=='idle');}
 function complete(s){if(!alive.current||running.current!==s)return;running.current=null;clearTimeout(s.timer);s.r.onresult=s.r.onend=s.r.onerror=s.r.onspeechstart=s.r.onspeechend=null;try{s.r.abort()}catch{}phaseTo('idle');
  const transcript=s.final.trim();if(!transcript){setStatus('音声を認識できませんでした。マイクの許可を確認して再挑戦してください。');return;}
  const raw=scoreReading(item.sentence,transcript),passed=raw.editDistance===0&&raw.targetCount>0,percent=passed?100:Math.min(99,raw.percent);
  const elapsed=s.speechStart&&s.speechEnd>s.speechStart?s.speechEnd-s.speechStart:null;
  const row={...raw,passed,percent,wpm:elapsed>=1000?calculateEffectiveWPM(raw,elapsed):null,seconds:elapsed>=1000?elapsed/1000:null};
  setResult(row);setHistory(old=>[...old,row].slice(-12));setStatus(passed?'100% CLEAR！ 次へ進むと今回の学習が合格になります。':'不一致の語を確認して、もう一度音読するか後で再挑戦しましょう。');
 }
 function start(){if(running.current||result?.passed)return;const Speech=window.SpeechRecognition||window.webkitSpeechRecognition;if(!Speech){setStatus('このブラウザでは音声認識が使えません。対応するSafari・Chrome・Edgeをお試しください。');return;}cancelModelSpeech();setModel(false);setResult(null);
  let r;try{r=new Speech()}catch{setStatus('音声認識を開始できません。');return;}
  const s={r,final:'',speechStart:0,speechEnd:0,timer:null};running.current=s;r.lang='en-US';r.continuous=false;r.interimResults=false;r.maxAlternatives=1;
  r.onspeechstart=()=>{if(running.current===s&&!s.speechStart)s.speechStart=performance.now();};r.onspeechend=()=>{if(running.current===s)s.speechEnd=performance.now();};
  r.onresult=e=>{if(running.current!==s)return;const finals=[];for(let i=0;i<e.results.length;i++){if(e.results[i].isFinal)finals.push(e.results[i][0].transcript);}s.final=finals.join(' ');};
  r.onend=()=>complete(s);r.onerror=e=>{if(running.current!==s)return;running.current=null;clearTimeout(s.timer);try{r.abort()}catch{}phaseTo('idle');setStatus('音声認識エラー：'+e.error+'。マイクや接続を確認してください。');};
  try{r.start();phaseTo('listening');setStatus('音読中… 読み終えたら「終了・判定」を押してください。');s.timer=setTimeout(()=>{if(running.current===s)stop();},90000);}catch{running.current=null;phaseTo('idle');setStatus('マイクを開始できません。再度お試しください。');}
 }
 function stop(){const s=running.current;if(!s)return;clearTimeout(s.timer);phaseTo('stopping');setStatus('認識結果を確定しています…');s.timer=setTimeout(()=>complete(s),1800);try{s.r.stop()}catch{complete(s)}}
 function reset(){if(running.current||result?.passed)return;setResult(null);setStatus('もう一度音読しましょう。');}
 const avg=history.length?Math.round(history.reduce((n,x)=>n+x.percent,0)/history.length):null;
 const target=result?.targetWordMatches||[],missed=[...new Set(target.filter(w=>!w.matched).map(w=>w.value))],translation=(item.examples||[]).find(e=>e.en===item.sentence)?.ja||(item.english===item.sentence?item.japanese:'');
 const score=result?.percent??0;
 return <section className="mr-dashboard" aria-label="音読チャレンジ">
 <div className="mr-top"><div><span className="mr-kicker">STEP 02 / READ ALOUD</span><h2>音読チャレンジ</h2></div><div className="mr-chip">Challenge {challenge}/4{retry?' · 再挑戦':''}</div></div>
 <div className="mr-main">
  <div className="mr-left">
   <article className="mr-panel mr-passage"><div className="mr-label">EXAMPLE SENTENCE <span>語彙選択 ✓</span></div><p lang="en" className="mr-english">{item.sentence}</p>{translation&&<p className="mr-translation">{translation}</p>}<div className="mr-target"><b>{item.word}</b><span>{item.meaning}</span></div></article>
   <article className="mr-panel mr-controls"><div className="mr-control-row"><button disabled={phase!=='idle'} onClick={()=>{if(model){cancelModelSpeech();setModel(false);return;}playModelSpeech(item.sentence,{rate:.85,onStatus:s=>{if(alive.current)setModel(s==='playing'||s==='starting')}})}}><span aria-hidden="true">♫</span>{model?'音声停止':'モデル音声'}</button><button className={'mr-mic '+(phase==='listening'?'mr-live':'')} disabled={phase==='stopping'||result?.passed} onClick={phase==='listening'?stop:start}><svg viewBox="0 0 24 24" width="32" height="32" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true"><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></svg>{phase==='listening'?'終了・判定':phase==='stopping'?'判定中…':'マイクで音読'}</button><button disabled={phase!=='listening'} onClick={stop}><span aria-hidden="true">■</span>停止</button><button disabled={phase!=='idle'||!result||result?.passed} onClick={reset}><span aria-hidden="true">↻</span>やり直す</button></div><p className="mr-status" role="status">{status}</p><div className="mr-goal">目標：語順を含む音声認識一致率 100%</div></article>
  </div>
  <aside className="mr-panel mr-results"><div className="mr-label">READING RESULTS <span>今回の音読</span></div><div className="mr-score-grid"><div className="mr-gauge" role="img" aria-label={result?'一致率 '+score+'%':'まだ採点されていません'}><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="49" fill="none" stroke="#e3ebe4" strokeWidth="10"/><circle cx="60" cy="60" r="49" fill="none" stroke={result?.passed?'#168451':'#c1872d'} strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray={score+' 100'} transform="rotate(-90 60 60)"/></svg><div><small>Accuracy</small><strong>{result?score+'%':'—'}</strong><small>{result?.passed?'✓ CLEAR':'目標 100%'}</small></div></div><div className="mr-stats"><div><span>有効WPM</span><b>{fmt(result?.wpm)}</b></div><div><span>一致トークン</span><b>{result?result.matchCount+' / '+result.targetCount:'—'}</b></div><div><span>不一致（編集距離）</span><b>{fmt(result?.editDistance)}</b></div><div><span>発話時間</span><b>{result?.seconds!=null?result.seconds.toFixed(1)+' 秒':'—'}</b></div></div></div><div className="mr-sub"><span>抜け {fmt(result?.deletions)}</span><span>置換 {fmt(result?.substitutions)}</span><span>追加 {fmt(result?.insertions)}</span></div><h3>読み直し推奨語</h3><div className="mr-tokens">{missed.length?missed.map(w=><span className="mr-miss" key={w}>{w}</span>):<small>{result?'該当なし':'音読後に表示されます'}</small>}</div><p className="mr-note">一致率は音声認識の照合結果です。発音・抑揚・流暢さそのものは測定しません。WPMは発話時刻が取得できた場合のみ表示します。</p></aside>
 </div>
 <div className="mr-bottom"><article className="mr-panel"><h3>単語ごとの照合</h3><div className="mr-tokens" lang="en">{target.length?target.map((w,i)=><span key={i} className={w.matched?'mr-ok':'mr-miss'} title={w.matched?'一致':'不一致'}>{w.value}</span>):readingWords(item.sentence).original.map((w,i)=><span key={i}>{w}</span>)}</div>{result&&<><div className="mr-legend">緑：一致　橙：不一致</div><details><summary>認識された英文を見る</summary><p lang="en">{result.transcript}</p></details></>}</article><article className="mr-panel"><h3>今回の練習記録</h3><div className="mr-mini"><span>音読回数 <b>{history.length}</b></span><span>平均一致率 <b>{avg==null?'—':avg+'%'}</b></span></div>{history.length>1&&<div className="mr-history" aria-label="今回の一致率推移">{history.map((x,i)=><div key={i} title={x.percent+'%'}><span>{x.percent}%</span><i style={{height:Math.max(3,x.percent*.42)}}/></div>)}</div>}<small>この単語の今回のチャレンジ内の記録</small></article></div>
 <div className="mr-actions"><button disabled={phase!=='idle'||!result||result.passed} onClick={()=>{cancelModelSpeech();start()}}>もう一度チャレンジ</button><button className={result?.passed?'mr-primary':''} disabled={phase!=='idle'||!result} onClick={()=>{cancelModelSpeech();result.passed?onPass():onDefer()}}>{result?.passed?'合格 · 次の単語へ →':'次へ（あとで再挑戦） →'}</button></div>
 </section>
}
