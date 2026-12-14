import React,{useEffect,useMemo,useRef,useState} from 'react';
import {CATALOG,sourcePath,normalizeWords,safeLoad} from '../lib/learning.js';
import {draftCourseLoader} from '../lib/draftCourse.js';
import {categoryUnit} from '../lib/category.js';
import {scoreReading} from '../lib/reading.js';
import {playModelSpeech,cancelModelSpeech} from '../lib/modelSpeech.js';
import {BANK,LEVELS,STAGES,localDay,wordQuestions,readingItems,dailyWriting} from '../lib/examQuest.js';
import './ExamQuest.css';
import ListeningQuest from './ListeningQuest.jsx';
import FinalChallenge from './FinalChallenge.jsx';
import ExamLibraryIcon from './ExamLibraryIcon.jsx';
import RouteArt from './RouteArt.jsx';
import './ExamLibraryTheme.css';
import {examWordVisual,examAutoAdvance,EXAM_ADVANCE_MS} from '../lib/examExperience.js';
import {playQuizFeedbackSound} from '../lib/quizFeedback.js';
import './ExamExperience.css';
import ExamStageMeter from './ExamStageMeter.jsx';
const modules=import.meta.glob('../data/*.json');
const loader=(c,u)=>draftCourseLoader(c,u)|| (categoryUnit(c,u)?async()=>({default:categoryUnit(c,u)}):modules[sourcePath(c,u).replace('./data/','../data/')]);
const KEY='vd-exam-quest-v1';
const GROUPS=[
 {name:'基礎を身につける',en:'FOUNDATIONS',ids:['vocab','speak','grammar'],desc:'単語・音読・文法'},
 {name:'英語を使う力を磨く',en:'SKILLS',ids:['reading','listening','dialogue'],desc:'読む・聞く・会話する'},
 {name:'実力を確認する',en:'CHALLENGE',ids:['email','writing','final'],desc:'書く・総合テスト'}
];
const LABELS={vocab:'画像で覚える単語',speak:'声に出す音読',grammar:'語彙・文法 空所補充',reading:'長文読解',listening:'リスニング',dialogue:'会話文の完成',email:'Eメール英作文',writing:'意見英作文',final:'総合テスト・苦手克服'};
const DESCS={vocab:'写真と意味を結びつける',speak:'モデル音声と音声認識',grammar:'文脈から適切な語句を選ぶ',reading:'本文から答えを探す',listening:'収録音声で耳を鍛える',dialogue:'自然な返答を選ぶ',email:'質問に答える練習',writing:'意見と理由を伝える',final:'実力チェック・解き直し'};
function load(){try{return JSON.parse(localStorage.getItem(KEY)||'{}')||{};}catch{return {};}}
const init=()=>({xp:0,done:{},results:{},days:{}});
export default function ExamQuest(){
 const [saved,setSaved]=useState(load),[level,setLevel]=useState(()=>LEVELS.some(x=>x[0]===load().level)?load().level:'eiken_3');
 const course=CATALOG.find(c=>c.id===level),units=course?.units.filter(u=>loader(level,u.id))||[];
 const [unit,setUnit]=useState(''),[words,setWords]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const [stage,setStage]=useState(''),[index,setIndex]=useState(0),[choice,setChoice]=useState(null),[score,setScore]=useState(0),[finished,setFinished]=useState(false);
 const [text,setText]=useState(''),[reading,setReading]=useState(null),[mic,setMic]=useState(false),[audio,setAudio]=useState('idle'),[heard,setHeard]=useState(false),[script,setScript]=useState(false),[writing,setWriting]=useState(''),[imageFailed,setImageFailed]=useState(false),[notice,setNotice]=useState(''),[revealed,setRevealed]=useState(false),[storageError,setStorageError]=useState(false);
 const recognizer=useRef(null),gen=useRef(0),answerLock=useRef(false),day=localDay(),progress=saved[level]||init(),bank=BANK[level],unitId=units.some(u=>u.id===unit)?unit:units[0]?.id;
 const stages=STAGES.filter(([id])=>id==='writing'?!!bank.writing:id==='email'?!!bank.email:id==='dialogue'?!!bank.dialogue:true);
 if(level==='eiken_3')stages.push(['final','Final Challenge','総合テスト・苦手復習','★']);
 const done=(progress.done?.[day]||[]).filter(id=>id!=='final');
 const dailyTotal=stages.filter(x=>x[0]!=='final').length;
 useEffect(()=>{let active=true;setWords([]);setBusy(true);setError('');const f=loader(level,unitId);if(!f){setBusy(false);setError('語彙教材が見つかりません。');return;}
 Promise.resolve().then(f).then(r=>{if(active){setWords(normalizeWords(r.default||r,level,unitId));setBusy(false);}}).catch(()=>{if(active){setError('教材を読み込めませんでした。');setBusy(false);}});return()=>{active=false;};},[level,unitId,retry]);
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify({...saved,level}));setStorageError(false);}catch{setStorageError(true);}},[saved,level]);
 function stop(){gen.current++;if(recognizer.current){try{recognizer.current.abort();}catch{}recognizer.current=null;}cancelModelSpeech();setMic(false);setAudio('idle');}
 useEffect(()=>()=>{gen.current++;try{recognizer.current?.abort();}catch{}cancelModelSpeech();},[]);
 const offset=Number(day.slice(-2))*5;
 const vocab=useMemo(()=>wordQuestions(words,offset),[words,offset]);
 const speaking=vocab.map(x=>x.word).filter(w=>w.english||w.examples?.[0]?.en);
 const passages=readingItems(bank),writingTask=dailyWriting(bank,stage,day),writingStage=stage==='writing'||stage==='email';
 const questions=stage==='vocab'?vocab.map(x=>x.question):stage==='grammar'?bank.grammar:stage==='dialogue'?bank.dialogue:stage==='reading'?passages.map(x=>x.question):stage==='listening'?bank.listening.map(x=>x.slice(1,5)):[];
 const current=questions[index],word=stage==='vocab'?vocab[index]?.word:speaking[index],target=word?.examples?.[0]?.en||word?.english||'';
 const total=stage==='speak'?speaking.length:writingStage?1:questions.length;
 const registered=examWordVisual(word);
 const picture=registered?.src||'';
 const isCorrect=choice!==null&&choice===current?.[2];
 const autoAdvance=examAutoAdvance(stage,isCorrect,current?.[3]);
 useEffect(()=>{if(!autoAdvance||finished)return;const timer=setTimeout(()=>next(),EXAM_ADVANCE_MS);return()=>clearTimeout(timer);},[autoAdvance,stage,index,finished]);
 function reset(){answerLock.current=false;stop();setChoice(null);setText('');setReading(null);setHeard(false);setScript(false);setImageFailed(false);setNotice('');setRevealed(false);}
 function start(id){reset();setStage(id);setIndex(0);setScore(0);setFinished(false);setWriting('');}
 function back(){reset();setStage('');}
 function speak(value){if(mic){setNotice('音読を停止してから再生してください。');return;}setNotice('');playModelSpeech(value,{rate:.85,onStatus:s=>{setAudio(s);if(s==='error')setNotice('音声を再生できません。端末の音声設定を確認してください。');}});}
 function listen(){if(audio==='playing'||audio==='starting')return;setNotice('');let started=false;playModelSpeech(bank.listening[index][0]+' '+(bank.listening[index][5]==='response'?'':bank.listening[index][1]),{rate:.9,onStatus:s=>{setAudio(s);if(s==='playing')started=true;if(s==='idle'&&started)setHeard(true);if(s==='error')setNotice('再生できません。スクリプトを使った練習に切り替えられます。');}});}
 function record(){if(mic){try{recognizer.current?.stop();}catch{}return;}const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR){setNotice('このブラウザーは音声認識に未対応です。声に出して練習し、自己確認で進めます。');return;}stop();setReading(null);setText('');setNotice('');const id=++gen.current;const r=new SR();recognizer.current=r;r.lang='en-US';r.continuous=false;r.interimResults=false;r.onresult=e=>{if(id!==gen.current)return;const t=Array.from(e.results).map(x=>x[0].transcript).join(' ');setText(t);setReading(scoreReading(target,t));};r.onerror=()=>{if(id===gen.current){setNotice('音声認識に失敗しました。マイク許可を確認して再試行できます。');setMic(false);}};r.onend=()=>{if(id===gen.current){setMic(false);recognizer.current=null;}};try{r.start();setMic(true);}catch{setNotice('マイクを起動できませんでした。');setMic(false);}}
 function complete(finalScore){const measured=['vocab','grammar','dialogue','reading','listening'].includes(stage);const award=measured?finalScore*10+(total-finalScore)*2:5*total;setSaved(prev=>{const p=prev[level]||init(),already=(p.done?.[day]||[]).includes(stage);return {...prev,[level]:{...p,xp:(p.xp||0)+(already?0:award),done:{...p.done,[day]:[...new Set([...(p.done?.[day]||[]),stage])]},results:{...p.results,[stage]:{score:finalScore,total,measured,date:day}},days:{...p.days,[day]:true}}};});setFinished(true);}
 function answer(i){if(answerLock.current||choice!==null||!current)return;answerLock.current=true;setChoice(i);playQuizFeedbackSound(i===current[2],safeLoad().settings.sound!==false);}
 function next(){const n=score+(current&&choice===current[2]?1:0);setScore(n);reset();if(index+1>=total)complete(n);else setIndex(i=>i+1);}
 function changeLevel(v){back();setWords([]);setBusy(true);setLevel(v);setUnit('');}
 const count=writing.trim()?writing.trim().split(/\s+/).length:0;
 const canStart=id=>!['vocab','speak'].includes(id)||(!busy&&!error&&(id==='vocab'?vocab.length:speaking.length)>0);
 const recommended=GROUPS.flatMap(g=>g.ids).find(id=>id!=='final'&&stages.some(x=>x[0]===id)&&!done.includes(id)&&canStart(id))|| (level==='eiken_3'?'final':'vocab');
 const itemCount=id=>id==='vocab'?vocab.length+'問':id==='speak'?speaking.length+'文':id==='reading'?passages.length+'問':id==='listening'&&level==='eiken_3'?'30問':id==='final'?'総合練習':id==='email'||id==='writing'?'1題':(bank[id]?.length||0)+'問';
 function listeningCompleted(result){setSaved(prev=>{const p=prev[level]||init(),already=(p.done?.[day]||[]).includes('listening'),award=result.score*10+(result.total-result.score)*2+(result.answered-result.total)*2;return {...prev,[level]:{...p,xp:(p.xp||0)+(already?0:award),done:{...p.done,[day]:[...new Set([...(p.done?.[day]||[]),'listening'])]},results:{...p.results,listening:{score:result.score,total:result.total,measured:result.total>0,date:day}},days:{...p.days,[day]:true}}}})}
 if(stage==='listening'&&level==='eiken_3')return <ListeningQuest onBack={back} onComplete={listeningCompleted}/>;
 if(stage==='final'&&level==='eiken_3')return <FinalChallenge onBack={back}/>;
 return <main className="eq-shell"><header className="eq-head"><a href="/">‹ VocaDash</a><div><small>VOCADASH</small><strong>Exam Library</strong></div><span>✦ {progress.xp||0} XP</span></header>
 <div className="eq-inner">{storageError&&<p role="alert">学習記録を端末に保存できません。</p>}{!stage?<><section className="eq-hero eq-home-hero"><div className="eq-home-heading"><div><small>YOUR LEARNING JOURNEY</small><h1>検定対策ライブラリー</h1><p>今日の学習を、ひとつずつ積み重ねよう。</p></div><div className="eq-select"><label>目標の級<select value={level} onChange={e=>changeLevel(e.target.value)}>{LEVELS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>語彙ユニット<select value={unitId||''} onChange={e=>{setWords([]);setBusy(true);setUnit(e.target.value);}}>{units.map(u=><option key={u.id} value={u.id}>{u.label}</option>)}</select></label></div></div><div className="eq-daily"><div className="eq-daily-progress"><span>今日のミッション <b>{done.length}/{dailyTotal}</b></span><progress max={dailyTotal} value={done.length}/><small>学習日数 {Object.keys(progress.days||{}).length}日</small></div><button className="eq-primary eq-recommend" disabled={!canStart(recommended)} onClick={()=>start(recommended)}><span><small>次のおすすめ</small><strong>{LABELS[recommended]}</strong></span><b aria-hidden="true">›</b></button></div></section>
 {error&&<p role="alert">{error} <button onClick={()=>setRetry(v=>v+1)}>再試行</button></p>}{busy&&<p role="status">語彙教材を準備中…</p>}
 <div className="eq-chapters">{GROUPS.map((g,gi)=><section key={g.en} className={'eq-chapter eq-chapter-'+gi}><div className="eq-chapter-heading"><span>0{gi+1}</span><div><small>{g.en}</small><h2>{g.name}</h2></div><span className="eq-chapter-art"><RouteArt kind={[3,4,2][gi]}/></span></div><div className="eq-chapter-list">{g.ids.filter(id=>stages.some(x=>x[0]===id)).map(id=><button className={'eq-lesson '+(recommended===id?'eq-recommended':'')} disabled={!canStart(id)} key={id} onClick={()=>start(id)}><span className={'eq-lesson-art eq-art-'+id}><ExamLibraryIcon name={id}/></span><span className="eq-lesson-copy"><strong>{LABELS[id]}</strong><small>{DESCS[id]}</small><span>{itemCount(id)}{done.includes(id)?' · 完了':''}</span></span><b aria-hidden="true">{done.includes(id)?'✓':'›'}</b></button>)}</div></section>)}</div><p className="eq-note">オリジナル練習教材 · 公式試験・合否判定ではありません。学習記録はこの端末に保存されます。</p></>:<><ExamStageMeter label={stage==='grammar'&&level==='eiken_3'?'語彙・文法':stages.find(x=>x[0]===stage)?.[2]} total={total} completed={finished?total:index+(choice!==null?1:0)} onBack={back}/>
 {finished?<section className="eq-panel eq-finish"><h1>QUEST CLEAR!</h1><p>{['vocab','grammar','dialogue','reading','listening'].includes(stage)?score+' / '+total+' 正解':'練習完了！'}</p><button className="eq-primary" onClick={back}>マップへ戻る</button><button onClick={()=>start(stage)}>もう一度</button></section>:<section className={'eq-panel eq-study-panel '+(stage==='vocab'?'eq-vocab-panel':stage==='grammar'||stage==='dialogue'?'eq-paper-panel':'')}>
 {stage==='vocab'&&word&&<div className="eq-word eq-word-visual" key={word.id}><div className="eq-photo-frame">{picture&&!imageFailed?<img src={picture} onError={()=>setImageFailed(true)} alt={registered?.alt||word.word+' のイメージ'}/>:<div className="eq-image-unavailable"><ExamLibraryIcon name="vocab"/><span>この語義の画像は準備中</span></div>}</div><div className="eq-word-title"><h2>{word.word}</h2><button className="eq-pronounce" aria-label="単語の発音を聞く" onClick={()=>speak(word.word)} disabled={audio==='playing'}>♫</button></div>{word.pronunciation&&<small>{word.pronunciation}</small>}</div>}
 {stage==='speak'&&<><h2>声に出して読もう</h2><p className="eq-passage">{target}</p><button onClick={()=>speak(target)} disabled={mic}>♫ お手本</button> <button onClick={record} disabled={audio==='starting'||audio==='playing'}>{mic?'■ 音読を停止':'● 音読開始'}</button>{text&&<p>認識結果：{text}</p>}{reading&&<p>単語一致率 {reading.percent}%（発音の採点ではありません）</p>}<button className="eq-primary" disabled={mic} onClick={next}>{reading?'次へ':'自己確認で次へ'}</button></>}
 {stage==='reading'&&<><h2>Reading Challenge</h2><p className="eq-passage">{passages[index]?.passage}</p></>}
 {stage==='listening'&&<><h2>耳で聞いて答えよう</h2><button className="eq-primary" onClick={listen} disabled={audio==='playing'||audio==='starting'}>{audio==='playing'?'再生中…':'▶ 音声を聞く'}</button><button onClick={()=>setScript(v=>!v)}>{script?'スクリプトを隠す':'スクリプトで練習'}</button>{script&&<p className="eq-passage">{bank.listening[index][0]}</p>}</>}
 {current&&<div className="eq-answer-area"><div className="eq-answer-heading"><small>{stage==='grammar'?'空所に入る最も適切な語句を選ぼう':'QUESTION '+String(index+1).padStart(2,'0')}</small><h2 lang={stage==='vocab'?'ja':'en'}>{stage==='grammar'&&<span className="eq-paper-number">({index+1})</span>}{stage==='vocab'?'意味を選ぼう':current[0].split('( )').map((part,i)=><React.Fragment key={i}>{i>0&&<span className="eq-paper-blank">(　　)</span>}{part}</React.Fragment>)}</h2></div><div className="eq-options">{current[1].map((opt,i)=><button key={i} disabled={choice!==null||(stage==='listening'&&!heard&&!script)} onClick={()=>answer(i)} className={choice===null?'':i===current[2]?'eq-right':i===choice?'eq-wrong':'eq-unselected'}><span className="eq-option-letter">{stage==='grammar'||stage==='dialogue'?i+1:String.fromCharCode(65+i)}</span><span lang={stage==='vocab'?'ja':'en'}>{opt}</span>{choice!==null&&i===current[2]&&<b aria-hidden="true">✓</b>}{choice===i&&i!==current[2]&&<b aria-hidden="true">×</b>}</button>)}</div><div role="status" className={'eq-feedback eq-feedback-fixed '+(choice===null?'eq-feedback-wait':isCorrect?'eq-feedback-correct':'eq-feedback-wrong')}><div><b>{choice===null?'選択肢をタップしてください':isCorrect?'Excellent! 正解！':'正しい答えを確認しよう'}</b><p>{choice===null?'':current[3]}</p></div>{choice!==null&&!autoAdvance&&<div className="eq-feedback-actions">{stage==='vocab'&&word?.english&&<button className="eq-example-audio" onClick={()=>speak(word.english)}>♫ 例文</button>}<button className="eq-primary" onClick={next}>次へ →</button></div>}{autoAdvance&&<span className="eq-auto-label">次の問題へ ›</span>}</div></div>}
 {writingStage&&writingTask&&<><h2>Writing Challenge</h2><p>{writingTask.prompt}</p><textarea rows="5" value={writing} onChange={e=>setWriting(e.target.value)} placeholder="Write your answer here."/><p>{count} words · 目安 {writingTask.min}–{writingTask.max}</p><button disabled={!writing.trim()} onClick={()=>setRevealed(true)}>模範例と比較する</button>{revealed&&<><p className="eq-passage">{writingTask.sample}</p><p>{stage==='email'?'2つの質問に答えたか、文法・語数を確認しましょう（自動採点なし）。':'自分の意見・2つの理由・文法・語数を確認しましょう（自動採点なし）。'}</p><button className="eq-primary" onClick={next}>自己確認して完了</button></>}</>}
 {notice&&<p role="status">{notice}</p>}</section>}</>}</div></main>;
}
