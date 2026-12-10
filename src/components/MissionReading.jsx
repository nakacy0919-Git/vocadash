import React,{useEffect,useRef,useState} from 'react';
import {scoreReading} from '../lib/reading.js';
import {playModelSpeech,cancelModelSpeech} from '../lib/modelSpeech.js';
import {createMissionRecognizer,isAppleMobile} from '../lib/missionRecognizer.js';
import './MissionReading.css';
const initialStatus='マイクを押して音読を開始してください。';
export default function MissionReading({item,challenge,retry,onBusy,onPass}){
 const [phase,setPhase]=useState('idle'),[result,setResult]=useState(null),[status,setStatus]=useState(initialStatus),[model,setModel]=useState(false),[transcript,setTranscript]=useState('');
 const control=useRef(null),alive=useRef(false),passTimer=useRef(null),passed=useRef(false),callbacks=useRef({onBusy,onPass});callbacks.current={onBusy,onPass};
 useEffect(()=>{
  alive.current=true;passed.current=false;
  const apple=isAppleMobile(window.navigator);
  const controller=createMissionRecognizer({Speech:apple?(window.webkitSpeechRecognition||window.SpeechRecognition):(window.SpeechRecognition||window.webkitSpeechRecognition),naturalEnd:apple,prepare:apple&&window.speechSynthesis&&window.SpeechSynthesisUtterance?(begin,fail)=>{playModelSpeech('Ready.',{rate:1,onStatus:s=>{if(!alive.current)return;if(s==='idle')begin();if(s==='error')fail();}});}:null,
   onSignal:s=>{if(!alive.current)return;if(s==='audio')setStatus('マイク接続済み。英文を音読してください。');if(s==='speech')setStatus('発話を検出しました。読み終えたら終了アイコンを押してください。');if(s==='result')setStatus('文字起こし中… 読み終えたら終了アイコンを押してください。');if(s==='waiting-end')setStatus('採点待ちです。発話を止めて、認識の終了を待ってください。');if(s==='timeout')setStatus('認識サービスが応答していません。マイクを解放しています…');},
   onPhase:p=>{if(!alive.current)return;setPhase(p);callbacks.current.onBusy(p!=='idle');if(p==='starting')setStatus(apple?'開始音声の後に音読してください。':'マイクを準備しています…');if(p==='listening')setStatus('音読中… 読み終えたら終了アイコンを押してください。');if(p==='ready')setStatus('文字起こし完了。マイクを押して採点してください。');if(p==='stopping')setStatus('認識結果を確定しています…');},
   onText:text=>{if(alive.current)setTranscript(text);},
   onError:message=>{if(alive.current)setStatus(message);},
   onFinal:text=>{if(!alive.current||passed.current)return;const raw=scoreReading(item.sentence,text),ok=raw.editDistance===0&&raw.targetCount>0;setResult({...raw,passed:ok,percent:ok?100:Math.min(99,raw.percent)});if(ok){passed.current=true;setPhase('passed');callbacks.current.onBusy(true);setStatus('100% CLEAR！ 次の問題へ進みます。');passTimer.current=setTimeout(()=>{if(alive.current){callbacks.current.onBusy(false);callbacks.current.onPass();}},1600);}else setStatus('マイクを押して、もう一度音読しましょう。');}
  });control.current=controller;
  return()=>{alive.current=false;clearTimeout(passTimer.current);controller.dispose();control.current=null;cancelModelSpeech();callbacks.current.onBusy(false);};
 },[item.id,item.sentence,challenge]);
 function mic(){const session=control.current;if(!session||passed.current)return;const p=session.getPhase();if(p==='listening'||p==='ready'){session.stop();return;}if(p!=='idle'||model)return;setResult(null);setTranscript('');setStatus(initialStatus);session.start();}
 function speaker(){if(phase!=='idle')return;if(model){cancelModelSpeech();setModel(false);return;}playModelSpeech(item.sentence,{rate:.85,onStatus:s=>{if(alive.current){setModel(s==='playing'||s==='starting');if(s==='error')setStatus('モデル音声を再生できませんでした。');}}});}
 const translation=(item.examples||[]).find(e=>e.en===item.sentence)?.ja||(item.english===item.sentence?item.japanese:'');
 const score=result?.percent??0,active=phase==='listening'||phase==='ready',locked=phase==='starting'||phase==='stopping'||phase==='passed'||model;
 const target=result?.targetWordMatches||[];
 return <section className="mr-dashboard mr-simple" aria-label="音読チャレンジ">
 <div className="mr-top"><div><span className="mr-kicker">STEP 02 / READ ALOUD</span><h2>音読チャレンジ</h2></div><div className="mr-chip">Challenge {challenge}/4{retry?' · 再挑戦':''}</div></div>
 <div className="mr-main">
  <div className="mr-left">
   <article className="mr-panel mr-passage"><div className="mr-label">EXAMPLE SENTENCE <span>語彙選択 ✓</span></div><div className="mr-sentence-row"><button type="button" className={'mr-speaker'+(model?' is-playing':'')} disabled={phase!=='idle'} onClick={speaker} aria-label={model?'モデル音声を停止':'モデル音声を聞く'} aria-pressed={model} title={model?'モデル音声を停止':'モデル音声を聞く'}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4V5Z"/>{model?<path d="m15 9 6 6m0-6-6 6"/>:<><path d="M15 9a4 4 0 0 1 0 6"/><path d="M18 6a8 8 0 0 1 0 12"/></>}</svg></button><p lang="en" className="mr-english">{item.sentence}</p></div>{translation&&<p className="mr-translation">{translation}</p>}<div className="mr-target"><b>{item.word}</b><span>{item.meaning}</span></div></article>
   <article className="mr-panel mr-controls"><div className="mr-transcript"><div className="mr-label">TRANSCRIPT <span>{phase==='listening'?'● 認識中':phase==='ready'?'採点待ち':'文字起こし'}</span></div><p lang={transcript?'en':'ja'} aria-live="off">{transcript||'認識された英文がここに表示されます。'}</p>{result&&target.length>0&&<div className="mr-tokens" aria-label="英文の照合結果">{target.map((w,i)=><span key={i} className={w.matched?'mr-ok':'mr-miss'} title={w.matched?'一致':'不一致'}>{w.value}</span>)}</div>}</div></article>
  </div>
  <aside className="mr-panel mr-results"><div className="mr-label">READING RESULTS</div><div className="mr-gauge" role="img" aria-label={result?'音声認識一致率 '+score+'%':'未採点'}><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="49" fill="none" stroke="#e3ebe4" strokeWidth="10"/>{result&&score>0&&<circle className="mr-score-arc" cx="60" cy="60" r="49" fill="none" stroke={result.passed?'#168451':'#c1872d'} strokeWidth="10" strokeLinecap="round" pathLength="100" strokeDasharray={score+' 100'} transform="rotate(-90 60 60)" style={{'--mr-score':score}}/>}</svg><div><small>Accuracy</small><strong>{result?score+'%':'—'}</strong><small>{result?.passed?'✓ CLEAR':'目標 100%'}</small></div></div></aside>
 </div>
 <div className="mr-center"><button type="button" className={'mr-mic '+(phase==='listening'?'mr-live':phase==='ready'?'mr-ready':phase==='passed'?'mr-passed':'')} disabled={locked} onClick={mic} aria-label={active?'終了して採点':result&&!result.passed?'もう一度音読':'マイクで音読'}><svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true">{phase==='passed'?<path d="m5 12 4 4L19 6"/>:phase==='starting'||phase==='stopping'?<path className="mr-spinner" d="M12 3a9 9 0 1 1-9 9"/>:active?<rect x="6" y="6" width="12" height="12" rx="2"/>:<><rect x="9" y="2" width="6" height="13" rx="3"/><path d="M5 10v2a7 7 0 0 0 14 0v-2M12 19v3M8 22h8"/></>}</svg></button><p className="mr-status" role="status">{status}</p></div>
 </section>;
}
