import React,{useEffect,useRef,useState} from 'react';
import {scoreReading} from '../lib/reading.js';
import {missionReadingResult,readingThreshold} from '../lib/missionQuestion.js';
import {playModelSpeech,cancelModelSpeech} from '../lib/modelSpeech.js';
import {createPowerOnMissionSpeech,readMicStyle,saveMicStyle} from '../lib/powerOnMissionSpeech.js';
import './MissionReading.css';
const initialStatus='マイクを押して音読を開始してください。';
export default function MissionReading({item,challenge,retry,onBusy,onPass,passPercent=100}){
 const [phase,setPhase]=useState('idle'),[result,setResult]=useState(null),[status,setStatus]=useState(initialStatus),[model,setModel]=useState(false),[transcript,setTranscript]=useState(''),[micStyle,setMicStyle]=useState(()=>readMicStyle(window));
 const control=useRef(null),alive=useRef(false),passTimer=useRef(null),passed=useRef(false),callbacks=useRef({onBusy,onPass});callbacks.current={onBusy,onPass};
 useEffect(()=>{
  alive.current=true;passed.current=false;
  const controller=createPowerOnMissionSpeech({host:window,item:{id:item.id,sentence:item.sentence},style:micStyle,calculate:scoreReading,threshold:readingThreshold(passPercent),
   onPhase:p=>{if(!alive.current)return;setPhase(p);callbacks.current.onBusy(p!=='idle');},
   onText:text=>{if(alive.current)setTranscript(text);},
   onStatus:message=>{if(alive.current)setStatus(message);},
   onFinal:text=>{if(!alive.current||passed.current)return;const raw=missionReadingResult(item.sentence,text,passPercent),ok=raw.passed;setResult(raw);if(ok){passed.current=true;setPhase('passed');callbacks.current.onBusy(true);setStatus(raw.percent+'% CLEAR！ 次の問題へ進みます。');passTimer.current=setTimeout(()=>{if(alive.current){callbacks.current.onBusy(false);callbacks.current.onPass();}},1600);}else setStatus('マイクを押して、もう一度音読しましょう。');}
  });control.current=controller;
  const hidden=()=>{if(document.hidden&&!passed.current&&controller.getPhase()!=='idle')controller.cancel();};document.addEventListener('visibilitychange',hidden);
  return()=>{document.removeEventListener('visibilitychange',hidden);alive.current=false;clearTimeout(passTimer.current);controller.dispose();control.current=null;cancelModelSpeech();callbacks.current.onBusy(false);};
 },[item.id,item.sentence,challenge,micStyle,passPercent]);
 function mic(){const session=control.current;if(!session||passed.current)return;const p=session.getPhase();if(p==='listening'||p==='ready'){session.stop();return;}if(p!=='idle'||model)return;setResult(null);setTranscript('');setStatus(initialStatus);session.start();}
 function switchMic(){if(phase!=='idle'||model)return;const next=micStyle==='natural'?'normal':'natural';saveMicStyle(window,next);setMicStyle(next);setResult(null);setTranscript('');}
 function speaker(){if(phase!=='idle')return;if(model){cancelModelSpeech();setModel(false);return;}playModelSpeech(item.sentence,{rate:.85,onStatus:s=>{if(alive.current){setModel(s==='playing'||s==='starting');if(s==='error')setStatus('モデル音声を再生できませんでした。');}}});}
 const translation=(item.examples||[]).find(e=>e.en===item.sentence)?.ja||(item.english===item.sentence?item.japanese:'');
 const score=result?.percent??0,active=phase==='listening'||phase==='ready',locked=phase==='starting'||phase==='stopping'||phase==='passed'||model;
 const target=result?.targetWordMatches||[];
 return <section className="mr-dashboard mr-simple" aria-label="音読チャレンジ">
 <div className="mr-top"><div><div className="vm-step-caption"><span>STEP 02</span><em>/</em> READ ALOUD</div><h2><svg viewBox="0 0 28 28" aria-hidden="true">{[8,16,24,16,8].map((h,i)=><rect key={i} x={2+i*5} y={(28-h)/2} width="3" height={h} rx="1.5" fill="currentColor"/>)}</svg>音読チャレンジ</h2></div><div className="mr-chip">⚡ Challenge {challenge}/4{retry?' · 再挑戦':''}</div></div>
 <div className="mr-main">
  <div className="mr-left">
   <article className="mr-panel mr-passage"><div className="mr-label">EXAMPLE SENTENCE <span>語彙選択 ✓</span></div><div className="mr-sentence-row"><button type="button" className={'mr-speaker'+(model?' is-playing':'')} disabled={phase!=='idle'} onClick={speaker} aria-label={model?'モデル音声を停止':'モデル音声を聞く'} aria-pressed={model} title={model?'モデル音声を停止':'モデル音声を聞く'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/>{model?<path d="m15 9 6 6m0-6-6 6"/>:<><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/></>}</svg></button><p lang="en" className="mr-english">{item.sentence}</p></div>{translation&&<p className="mr-translation">{translation}</p>}<div className="mr-target"><b>{item.word}</b><span>{item.meaning}</span></div></article>
   <article className="mr-panel mr-controls"><div className="mr-transcript"><div className="mr-label">TRANSCRIPT <span>{phase==='listening'?'● 認識中':phase==='ready'?'採点待ち':'文字起こし'}</span></div><p lang={transcript?'en':'ja'} aria-live="off">{transcript||'認識された英文がここに表示されます。'}</p>{result&&target.length>0&&<div className="mr-tokens" aria-label="英文の照合結果">{target.map((w,i)=><span key={i} className={w.matched?'mr-ok':'mr-miss'} title={w.matched?'一致':'不一致'}>{w.value}</span>)}</div>}</div></article>
  </div>
  <aside className={"mr-panel mr-results"+(result?.passed?" is-passed":"")}><div className="mr-label">READING RESULTS</div><div className="mr-gauge" role="img" aria-label={result?'音声認識一致率 '+score+'%':'未採点'}><svg viewBox="0 0 120 120"><defs><linearGradient id="vd-score-green" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor="#a7ee32"/><stop offset="100%" stopColor="#049647"/></linearGradient></defs><circle cx="60" cy="60" r="49" fill="none" stroke="#e3ebe4" strokeWidth="10"/>{result&&score>0&&<circle className="mr-score-arc" cx="60" cy="60" r="49" fill="none" stroke={result.passed?'url(#vd-score-green)':'#d2a43b'} strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray={score+' 100'} transform="rotate(-90 60 60)" style={{'--mr-score':score}}/>}</svg><div>{result?.passed&&<svg className="mr-crown" viewBox="0 0 32 24" aria-hidden="true"><path d="M3 6l7 6L16 2l6 10 7-6-3 15H6Z" fill="#f6bd29" stroke="#e3a115" strokeWidth="1.3" strokeLinejoin="round"/></svg>}<small>Accuracy</small><strong>{result?score+'%':'—'}</strong><small>{result?.passed?'✓ CLEAR':'目標 '+readingThreshold(passPercent)+'%'}</small></div></div>{result?.passed&&<div className="mr-achievement" role="status">目標達成！ ✦</div>}</aside>
 </div>
 <div className="mr-center"><div className={"mr-mic-row"+(phase==='listening'?" is-listening":"")}><div className="mr-wave" aria-hidden="true">{[12,21,34,21,12].map((h,i)=><i key={i} style={{height:h,animationDelay:(i*.12)+"s"}}/>)}</div><button type="button" className={'mr-mic '+(phase==='listening'?'mr-live':phase==='ready'?'mr-ready':phase==='passed'?'mr-passed':'')} disabled={locked} onClick={mic} aria-label={active?'終了して採点':result&&!result.passed?'もう一度音読':'マイクで音読'}><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">{phase==='passed'?<path d="m5 12 4 4L19 6"/>:phase==='starting'||phase==='stopping'?<path className="mr-spinner" d="M12 3a9 9 0 1 1-9 9"/>:active?<rect x="6" y="6" width="12" height="12" rx="2"/>:<><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></>}</svg></button><div className="mr-wave" aria-hidden="true">{[12,21,34,21,12].map((h,i)=><i key={i} style={{height:h,animationDelay:(i*.12)+"s"}}/>)}</div></div><p className="mr-status" role="status">{status}</p>{phase==='idle'&&!passed.current&&<button type="button" className="mr-mic-mode" disabled={model} onClick={switchMic} title="音声認識が不安定な場合に方式を変更">認識方式：{micStyle==='natural'?'iPad互換':'通常'} ⇄</button>}</div>
 </section>;
}
