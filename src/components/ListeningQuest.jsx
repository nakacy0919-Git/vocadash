import React,{useEffect,useRef,useState} from 'react';
import {SET01} from '../lib/listeningSet01.js';
import './ListeningQuest.css';
import {playQuizFeedbackSound} from '../lib/quizFeedback.js';
import {safeLoad} from '../lib/learning.js';
import ExamLibraryIcon from './ExamLibraryIcon.jsx';

const PARTS=['応答選択','会話理解','英文理解'];
const KEY='vd-listening-set01-v1';
function read(){try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}}
export default function ListeningQuest({onBack,onComplete}){
 const [mode,setMode]=useState('practice'),[group,setGroup]=useState(0),[phase,setPhase]=useState('menu');
 const [queue,setQueue]=useState([]),[idx,setIdx]=useState(0),[answers,setAnswers]=useState({}),[selected,setSelected]=useState(null),[checked,setChecked]=useState(false);
 const [played,setPlayed]=useState(0),[status,setStatus]=useState('idle'),[error,setError]=useState(''),[showScript,setShowScript]=useState(false),[previous,setPrevious]=useState(read),[saveError,setSaveError]=useState(false);
 const audio=useRef(null),token=useRef(0),q=queue[idx],limit=mode==='test'?(q?.part===1?1:2):Infinity;
 const maxScore=queue.filter(x=>x.graded).length,score=queue.filter(x=>x.graded&&answers[x.id]===x.answer).length;
 const missed=queue.filter(x=>x.graded&&answers[x.id]!==x.answer);
 function stop(){token.current++;const a=audio.current;if(a){a.pause();a.removeAttribute('src');a.load();audio.current=null}}
 useEffect(()=>()=>stop(),[]);
 function reset(){stop();setSelected(null);setChecked(false);setPlayed(0);setStatus('idle');setError('');setShowScript(false)}
 function start(items,kind=mode){if(!items.length)return;reset();setQueue(items);setMode(kind);setIdx(0);setAnswers({});setSaveError(false);setPhase('question')}
 function menu(){reset();setPhase('menu')}
 function leave(){stop();onBack()}
 function play(){
  if(!q||status==='loading'||status==='playing'||played>=limit)return;
  const t=++token.current;setError('');setStatus('loading');
  const a=audio.current||new Audio();audio.current=a;a.preload='none';
  if(!a.getAttribute('src'))a.src=q.src;
  a.onplaying=()=>{if(t===token.current)setStatus('playing')};
  a.onended=()=>{if(t===token.current){setPlayed(n=>n+1);setStatus('idle')}};
  a.onerror=()=>{if(t===token.current){setStatus('idle');setError('音声を読み込めませんでした。通信環境を確認して再試行してください。');a.removeAttribute('src');a.load()}};
  try{a.currentTime=0;const p=a.play();if(p?.catch)p.catch(()=>{if(t===token.current){setStatus('idle');setError('再生できませんでした。もう一度再生ボタンを押してください。')}})}catch{setStatus('idle');setError('再生できませんでした。もう一度お試しください。')}
 }
 function finish(final){const result={date:new Date().toISOString(),mode,group,score:queue.filter(x=>x.graded&&final[x.id]===x.answer).length,total:maxScore,answered:queue.length};if(maxScore){setPrevious(result);try{localStorage.setItem(KEY,JSON.stringify(result))}catch{setSaveError(true)}}onComplete?.(result);reset();setPhase('result')}
 function next(){
  if(!q||played<1||status!=='idle'||(q.graded&&(selected===null||(mode==='practice'&&!checked))))return;
  if(mode==='test'&&played<limit)return;
  const final=q.graded?{...answers,[q.id]:selected}:answers;setAnswers(final);
  if(idx+1===queue.length){finish(final);return}reset();setIdx(i=>i+1)
 }
 const chosen=SET01.filter(x=>group===0||x.part===group).filter(x=>mode==='practice'||x.graded);
 const canAnswer=played>0&&status==='idle'&&(mode!=='test'||played>=limit);
 const canNext=canAnswer&&(!q?.graded||(selected!==null&&(mode==='test'||checked)));
 return <main className="lq-shell"><header className="lq-header"><button onClick={phase==='menu'?leave:menu} className="lq-back">‹ {phase==='menu'?'Quest':'メニュー'}</button><div><small>VOCADASH / GRADE 3</small><strong>Listening Ocean</strong></div><span className="lq-set">SET 01</span></header>
 {phase==='menu'?<section className="lq-menu">
 <div className="lq-hero fc-hero-title"><div><small>VOCADASH EXAM LIBRARY / GRADE 3</small><h1>Listening Ocean</h1><p>耳から、英語をつかもう。オリジナル音声30問・採点対応20問</p></div><span className="fc-hero-seal"><ExamLibraryIcon name="listening"/></span></div>
 <div className="lq-mode" aria-label="学習モード">{[['practice','練習モード','繰り返し再生・すぐに解説'],['test','テスト練習','再生回数制限・最後に採点']].map(([id,title,desc])=><button key={id} aria-pressed={mode===id} onClick={()=>{setMode(id);if(id==='test'&&group===2)setGroup(0)}}><strong>{title}</strong><small>{desc}</small></button>)}</div>
 <div className="lq-parts">{[0,1,2,3].map(p=><button key={p} disabled={mode==='test'&&p===2} aria-pressed={group===p} onClick={()=>setGroup(p)}><small>{p?'PART '+p:'ALL'}</small><strong>{p?PARTS[p-1]:'まとめて学習'}</strong><span>{p===2?'10問 · 聴く練習のみ':p?'10問':mode==='test'?'20問':'30問'}</span></button>)}</div>
 <p className="lq-note">Part 2は選択肢照合中のため採点対象外。テスト練習はPart 1・3のみです。公式試験とは異なり、再生と移動は手動です。</p>
 <div className="lq-menu-footer"><span>{previous?'前回の記録 '+previous.score+' / '+previous.total+' 正解':'記録はこの端末に保存'}</span><button className="lq-primary" disabled={!chosen.length} onClick={()=>start(chosen)}>学習スタート →</button></div></section>:
 phase==='question'&&q?<section className="lq-work">
 <div className="lq-progress"><span>PART {q.part} · {PARTS[q.part-1]}</span><progress max={queue.length} value={idx+1}/><b>{idx+1} / {queue.length}</b></div>
 <div className="lq-question"><div className="lq-audio"><div className="lq-orb" aria-hidden="true"><ExamLibraryIcon name="listening"/></div><small>QUESTION {String(q.number).padStart(2,'0')}</small><h1>{q.part===1?'最も自然な返答を選ぼう':q.part===2?'会話を聞いてみよう':'英文と質問を聞こう'}</h1>
 <button className="lq-play" disabled={status!=='idle'||played>=limit} onClick={play}>{status==='playing'?'♫ 再生中…':status==='loading'?'読み込み中…':played>=limit?'✓ 再生完了':played?'↻ もう一度聞く':'▶ 音声を聞く'}</button><span role="status">{mode==='test'?played+' / '+limit+' 回 再生':played?played+' 回 再生済み':'イヤホンを推奨'}</span>{error&&<p role="alert">{error}</p>}</div>
 <div className="lq-response">{q.graded?<><h2>{q.part===1?'音声の選択肢から選ぼう':'答えを選ぼう'}</h2><div className={'lq-options '+(q.part===1?'lq-three':'')}>{q.options.map((opt,i)=><button key={i} aria-pressed={selected===i} disabled={!canAnswer||checked} className={checked?(i===q.answer?'right':i===selected?'wrong':''):selected===i?'selected':''} onClick={()=>setSelected(i)}><b>{i+1}</b>{q.part!==1&&<span>{opt}</span>}</button>)}</div>
 {mode==='practice'&&checked&&<div className="lq-feedback" role="status"><strong>{selected===q.answer?'✓ 正解！':'正解は '+(q.answer+1)+' 番'}</strong><span>{q.correct||q.explanation}</span>{q.script&&<button onClick={()=>setShowScript(v=>!v)}>{showScript?'英文を閉じる':'英文・質問を確認'}</button>}{showScript&&<p>{q.script}<br/><b>{q.question}</b></p>}</div>}</>:<div className="lq-ungraded"><h2>会話の聞き取り練習</h2><p>選択肢は準備中です。聞こえた内容と質問への答えを自分の言葉で考えましょう。</p><small>この問題は点数に含まれません。</small></div>}</div></div>
 <div className="lq-footer"><span>{!canAnswer?'音声を最後まで聞いてください':q.graded&&selected===null?'答えをタップしてください':mode==='test'?'解答後に採点します':''}</span>{mode==='practice'&&q.graded&&!checked?<button className="lq-primary" disabled={!canAnswer||selected===null} onClick={()=>{playQuizFeedbackSound(selected===q.answer,safeLoad().settings.sound!==false);setChecked(true)}}>答え合わせ</button>:<button className="lq-primary" disabled={!canNext} onClick={next}>{idx+1===queue.length?'結果を見る':'次の問題 →'}</button>}</div>
 </section>:<section className="lq-result"><small>QUEST COMPLETE</small><h1>おつかれさま！</h1><div className="lq-score">{maxScore?score+' / '+maxScore:queue.length+'問'}</div><p>{maxScore?'採点対象の正解数':'聞き取り練習完了'}</p>{queue.some(x=>!x.graded)&&<p>Part 2の10問は採点に含まれません。</p>}<div className="lq-breakdown">{[1,2,3].map(p=>{const items=queue.filter(x=>x.part===p&&x.graded);return items.length?<span key={p}>Part {p}　{items.filter(x=>answers[x.id]===x.answer).length}/{items.length}</span>:null})}</div>{saveError&&<p role="alert">この端末に記録を保存できませんでした。</p>}<div className="lq-actions">{missed.length>0&&<button className="lq-primary" onClick={()=>start(missed,'practice')}>間違えた {missed.length} 問を復習</button>}<button onClick={menu}>メニューに戻る</button></div></section>}
 </main>
}
