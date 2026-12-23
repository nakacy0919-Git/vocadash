import React,{useEffect,useMemo,useRef,useState} from 'react';
import {CATALOG,sourcePath,normalizeWords,safeLoad} from '../lib/learning.js';
import {draftCourseLoader} from '../lib/draftCourse.js';
import {categoryUnit} from '../lib/category.js';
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
import BookReading from './BookReading.jsx';
import {examReadingEntries,examReadingPassed,examReadingCanAdvance} from '../lib/examReading.js';
import {interviewReadingWords} from '../lib/grade3InterviewReading.js';
import {GRADE3_SETS,grade3Set} from '../lib/grade3Cloze.js';
import {examUnitQuestions,contextReadingWords,examScope,completedExamStage} from '../lib/grade3Course.js';
import {examPosLabel,guidedPlan,guidedTarget,guidedProgress} from '../lib/examGuidance.js';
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
 const [unit,setUnit]=useState(()=>load().selection?.unit||''),[setIndex3,setSetIndex3]=useState(()=>Math.min(GRADE3_SETS.length-1,Math.max(0,Math.floor(Number(load().selection?.set)||0)))),[readingSource,setReadingSource]=useState(()=>['context','interview'].includes(load().selection?.readingSource)?load().selection.readingSource:'unit'),[words,setWords]=useState([]),[busy,setBusy]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const [stage,setStage]=useState(''),[index,setIndex]=useState(0),[choice,setChoice]=useState(null),[score,setScore]=useState(0),[finished,setFinished]=useState(false);
 const [audio,setAudio]=useState('idle'),[heard,setHeard]=useState(false),[script,setScript]=useState(false),[writing,setWriting]=useState(''),[imageFailed,setImageFailed]=useState(false),[notice,setNotice]=useState(''),[revealed,setRevealed]=useState(false),[storageError,setStorageError]=useState(false);
 const answerLock=useRef(false),day=localDay(),progress=saved[level]||init(),bank=BANK[level],unitId=units.some(u=>u.id===unit)?unit:units[0]?.id;
 const stages=STAGES.filter(([id])=>id==='writing'?!!bank.writing:id==='email'?!!bank.email:id==='dialogue'?!!bank.dialogue:true);
 if(level==='eiken_3')stages.push(['final','Final Challenge','総合テスト・苦手復習','★']);
 const scopeFor=id=>level==='eiken_3'?examScope(id,unitId,setIndex3,readingSource):id;
 const done=stages.map(x=>x[0]).filter(id=>id!=='final'&&completedExamStage(progress,day,id,scopeFor(id)));
 const dailyTotal=stages.filter(x=>x[0]!=='final').length;
 useEffect(()=>{let active=true;setWords([]);setBusy(true);setError('');const f=loader(level,unitId);if(!f){setBusy(false);setError('語彙教材が見つかりません。');return;}
 Promise.resolve().then(f).then(r=>{if(active){setWords(normalizeWords(r.default||r,level,unitId));setBusy(false);}}).catch(()=>{if(active){setError('教材を読み込めませんでした。');setBusy(false);}});return()=>{active=false;};},[level,unitId,retry]);
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify({...saved,level,selection:{unit:unitId,set:setIndex3,readingSource}}));setStorageError(false);}catch{setStorageError(true);}},[saved,level,unitId,setIndex3,readingSource]);
 function stop(){cancelModelSpeech();setAudio('idle');}
 useEffect(()=>()=>cancelModelSpeech(),[]);
 const offset=Number(day.slice(-2))*5;
 const vocab=useMemo(()=>level==='eiken_3'?examUnitQuestions(words):wordQuestions(words,offset),[words,offset,level]);
 const grammarQuestions=level==='eiken_3'?grade3Set(setIndex3).map(q=>q.question):bank.grammar;
 const speaking=useMemo(()=>examReadingEntries(level==='eiken_3'&&readingSource==='context'?contextReadingWords(setIndex3):level==='eiken_3'&&readingSource==='interview'?interviewReadingWords(setIndex3):vocab.map(x=>x.word)),[vocab,level,readingSource,setIndex3]);
 const passages=readingItems(bank),writingTask=dailyWriting(bank,stage,day),writingStage=stage==='writing'||stage==='email';
 const questions=stage==='vocab'?vocab.map(x=>x.question):stage==='grammar'?grammarQuestions:stage==='dialogue'?bank.dialogue:stage==='reading'?passages.map(x=>x.question):stage==='listening'?bank.listening.map(x=>x.slice(1,5)):[];
 const current=questions[index],word=stage==='vocab'?vocab[index]?.word:speaking[index]?.w;
 const total=stage==='speak'?speaking.length:writingStage?1:questions.length;
 const registered=examWordVisual(word);
 const picture=registered?.src||'';
 const isCorrect=choice!==null&&choice===current?.[2];
 const autoAdvance=examAutoAdvance(stage,isCorrect,current?.[3]);
 useEffect(()=>{if(!autoAdvance||finished)return;const timer=setTimeout(()=>next(),EXAM_ADVANCE_MS);return()=>clearTimeout(timer);},[autoAdvance,stage,index,finished]);
 function reset(){answerLock.current=false;stop();setChoice(null);setHeard(false);setScript(false);setImageFailed(false);setNotice('');setRevealed(false);}
 function start(id){reset();setStage(id);setIndex(0);setScore(0);setFinished(false);setWriting('');}
 function back(){reset();setStage('');}
 function speak(value){setNotice('');playModelSpeech(value,{rate:.85,onStatus:s=>{setAudio(s);if(s==='error')setNotice('音声を再生できません。端末の音声設定を確認してください。');}});}
 function listen(){if(audio==='playing'||audio==='starting')return;setNotice('');let started=false;playModelSpeech(bank.listening[index][0]+' '+(bank.listening[index][5]==='response'?'':bank.listening[index][1]),{rate:.9,onStatus:s=>{setAudio(s);if(s==='playing')started=true;if(s==='idle'&&started)setHeard(true);if(s==='error')setNotice('再生できません。スクリプトを使った練習に切り替えられます。');}});}
 function complete(finalScore){const measured=['vocab','grammar','dialogue','reading','listening','speak'].includes(stage);const award=measured?finalScore*10+(total-finalScore)*2:5*total;setSaved(prev=>{const p=prev[level]||init(),already=completedExamStage(p,day,stage,scopeFor(stage));return {...prev,[level]:{...p,xp:(p.xp||0)+(already?0:award),completed:{...p.completed,[scopeFor(stage)]:{score:finalScore,total,date:day}},done:{...p.done,[day]:[...new Set([...(p.done?.[day]||[]),stage])]},results:{...p.results,[stage]:{score:finalScore,total,measured,date:day}},days:{...p.days,[day]:true}}};});setFinished(true);}
 function answer(i){if(answerLock.current||choice!==null||!current)return;answerLock.current=true;setChoice(i);playQuizFeedbackSound(i===current[2],safeLoad().settings.sound!==false);}
 function next(){const n=score+(current&&choice===current[2]?1:0);setScore(n);reset();if(index+1>=total)complete(n);else setIndex(i=>i+1);}
 function nextSpeaking(result){if(stage!=='speak'||finished||!examReadingCanAdvance(result)||answerLock.current)return;answerLock.current=true;const n=score+(examReadingPassed(result)?1:0);setScore(n);reset();if(index+1>=total)complete(n);else setIndex(i=>i+1);}
 function changeLevel(v){back();setWords([]);setBusy(true);setLevel(v);setUnit('');}
 const guided=level==='eiken_3';
 const planFor=id=>guided?guidedPlan(id,units,GRADE3_SETS.length):[];
 const targetFor=id=>guidedTarget(planFor(id),progress.completed);
 const progressFor=id=>guidedProgress(planFor(id),progress.completed);
 const activeScope=scopeFor(stage);
 const following=guidedTarget(planFor(stage),progress.completed,activeScope);
 const requiresUnit=stage==='vocab'||(stage==='speak'&&readingSource==='unit');
 const waiting=requiresUnit&&busy;
 const unavailable=requiresUnit&&!busy&&(error||!total);
 function startTarget(target){
  if(!target)return;
  if(target.unitId!=null&&target.unitId!==unitId){setWords([]);setBusy(true);setError('');setUnit(target.unitId);}
  if(target.setIndex!=null)setSetIndex3(target.setIndex);
  if(target.source)setReadingSource(target.source);
  start(target.stage);
 }
 function enter(id){
  const target=targetFor(id);
  if(target){startTarget(target);return;}
  start(id);
 }
 const cardDone=id=>planFor(id).length?progressFor(id).done===progressFor(id).total:done.includes(id);
 const count=writing.trim()?writing.trim().split(/\s+/).length:0;
 const canStart=id=>guided&&['vocab','speak','grammar'].includes(id)?planFor(id).length>0:id==='speak'&&level==='eiken_3'&&readingSource!=='unit'?speaking.length>0:!['vocab','speak'].includes(id)||(!busy&&!error&&(id==='vocab'?vocab.length:speaking.length)>0);
 const recommended=GROUPS.flatMap(g=>g.ids).filter(id=>id!=='final'&&stages.some(x=>x[0]===id)&&!cardDone(id)&&canStart(id)).sort((a,b)=>{if(!guided)return 0;const recent=id=>(progress.results?.[id]?.date===day?1:0);return recent(a)-recent(b);})[0]||(guided?'final':'vocab');
 const itemCount=id=>id==='vocab'?vocab.length+'問':id==='speak'?speaking.length+'文':id==='reading'?passages.length+'問':id==='listening'&&level==='eiken_3'?'30問':id==='final'?'総合練習':id==='grammar'?grammarQuestions.length+'問':id==='email'||id==='writing'?'1題':(bank[id]?.length||0)+'問';
 function listeningCompleted(result){setSaved(prev=>{const p=prev[level]||init(),already=(p.done?.[day]||[]).includes('listening'),award=result.score*10+(result.total-result.score)*2+(result.answered-result.total)*2;return {...prev,[level]:{...p,xp:(p.xp||0)+(already?0:award),done:{...p.done,[day]:[...new Set([...(p.done?.[day]||[]),'listening'])]},results:{...p.results,listening:{score:result.score,total:result.total,measured:result.total>0,date:day}},days:{...p.days,[day]:true}}}})}
 if(stage==='listening'&&level==='eiken_3')return <ListeningQuest onBack={back} onComplete={listeningCompleted}/>;
 if(stage==='final'&&level==='eiken_3')return <FinalChallenge onBack={back} setIndex={setIndex3}/>;
 return <main className="eq-shell"><header className="eq-head"><a href="/">‹ VocaDash</a><div><small>VOCADASH</small><strong>Exam Library</strong></div><span>✦ {progress.xp||0} XP</span></header>
 <div className="eq-inner">{storageError&&<p role="alert">学習記録を端末に保存できません。</p>}{!stage?<><section className="eq-hero eq-home-hero"><div className="eq-home-heading"><div><small>YOUR LEARNING JOURNEY</small><h1>検定対策ライブラリー</h1><p>学びたい項目を選ぶだけ。次の教材から自動でスタート。</p></div><div className="eq-select"><label>目標の級<select value={level} onChange={e=>changeLevel(e.target.value)}>{LEVELS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>{!guided&&<label>語彙ユニット<select value={unitId||''} onChange={e=>{setWords([]);setBusy(true);setUnit(e.target.value);setReadingSource('unit');}}>{units.map(u=><option key={u.id} value={u.id}>{u.label}{level==='eiken_3'&&progress.completed?.['vocab:'+u.id]&&progress.completed?.['speak:unit:'+u.id]?' ✓':''}</option>)}</select></label>}</div></div>{level==='eiken_3'&&<div className="eq-coverage"><span>語彙ユニット <b>{units.filter(u=>progress.completed?.['vocab:'+u.id]).length}/{units.length}</b></span><span>例文音読ユニット <b>{units.filter(u=>progress.completed?.['speak:unit:'+u.id]).length}/{units.length}</b></span><span>文法セット <b>{GRADE3_SETS.filter((_,i)=>progress.completed?.['grammar:'+i]).length}/{GRADE3_SETS.length}</b></span><span>文脈音読セット <b>{GRADE3_SETS.filter((_,i)=>progress.completed?.['speak:context:'+i]).length}/{GRADE3_SETS.length}</b></span><span>面接音読セット <b>{GRADE3_SETS.filter((_,i)=>progress.completed?.['speak:interview:'+i]).length}/{GRADE3_SETS.length}</b></span></div>}<div className="eq-daily"><div className="eq-daily-progress"><span>今日のミッション <b>{guided?stages.filter(([id])=>id!=='final'&&progress.results?.[id]?.date===day).length:done.length}/{dailyTotal}</b></span><progress max={dailyTotal} value={guided?stages.filter(([id])=>id!=='final'&&progress.results?.[id]?.date===day).length:done.length}/><small>学習日数 {Object.keys(progress.days||{}).length}日</small></div><button className="eq-primary eq-recommend" disabled={!canStart(recommended)} onClick={()=>enter(recommended)}><span><small>次のおすすめ</small><strong>{LABELS[recommended]}</strong></span><b aria-hidden="true">›</b></button></div></section>
 {!guided&&error&&<p role="alert">{error} <button onClick={()=>setRetry(v=>v+1)}>再試行</button></p>}{!guided&&busy&&<p role="status">語彙教材を準備中…</p>}
 <div className="eq-chapters">{GROUPS.map((g,gi)=><section key={g.en} className={'eq-chapter eq-chapter-'+gi}><div className="eq-chapter-heading"><span>0{gi+1}</span><div><small>{g.en}</small><h2>{g.name}</h2></div><span className="eq-chapter-art"><RouteArt kind={[3,4,2][gi]}/></span></div><div className="eq-chapter-list">{g.ids.filter(id=>stages.some(x=>x[0]===id)).map(id=><button className={'eq-lesson '+(recommended===id?'eq-recommended':'')} disabled={!canStart(id)} key={id} onClick={()=>enter(id)}><span className={'eq-lesson-art eq-art-'+id}><ExamLibraryIcon name={id}/></span><span className="eq-lesson-copy"><strong>{LABELS[id]}</strong><small>{DESCS[id]}</small>{planFor(id).length?<><span className="eq-lesson-next">{cardDone(id)?'全教材完了 · 復習':targetFor(id)?.label+' から'}</span><span className="eq-lesson-progress"><i><i style={{width:(100*progressFor(id).done/Math.max(1,progressFor(id).total))+'%'}}/></i><b>{progressFor(id).done}/{progressFor(id).total}</b></span></>:<span>{itemCount(id)}{done.includes(id)?' · 完了':''}</span>}</span><b aria-hidden="true">{cardDone(id)?'✓':'›'}</b></button>)}</div></section>)}</div><p className="eq-note">オリジナル練習教材 · 公式試験・合否判定ではありません。学習記録はこの端末に保存されます。</p></>:<><ExamStageMeter label={(stage==='grammar'&&guided?'語彙・文法':stages.find(x=>x[0]===stage)?.[2])+(guided&&planFor(stage).length?' · '+(planFor(stage).find(t=>t.scope===activeScope)?.label||''):'')} total={total} completed={finished?total:index+(choice!==null?1:0)} onBack={back}/>
 {waiting?<section className="eq-panel eq-loading" role="status"><h2>教材を準備しています</h2><p>画像と例文を読み込み中…</p></section>:unavailable?<section className="eq-panel eq-loading" role="alert"><h2>{error||'このUnitの教材がありません'}</h2>{error&&<button onClick={()=>{setBusy(true);setRetry(v=>v+1)}}>再読み込み</button>}{following&&<button onClick={()=>startTarget(following)}>次の教材へ →</button>}<button onClick={back}>マップへ</button></section>:finished?<section className="eq-panel eq-finish"><h1>{stage==='speak'&&score<total?'PRACTICE COMPLETE!':'QUEST CLEAR!'}</h1><p>{['vocab','grammar','dialogue','reading','listening'].includes(stage)?score+' / '+total+' 正解':stage==='speak'?score+' / '+total+' 例文合格（Accuracy 90%以上）':'練習完了！'}</p>{guided&&planFor(stage).length?<><div className="eq-finish-actions">{following?<button className="eq-primary" onClick={()=>startTarget(following)}>次の教材 · {following.label} →</button>:<button className="eq-primary" onClick={back}>全教材完了 · マップへ</button>}{stage==='vocab'&&examReadingEntries(vocab.map(x=>x.word)).length>0&&<button onClick={()=>startTarget({stage:'speak',unitId,source:'unit'})}>このUnitの例文音読へ</button>}{stage==='grammar'&&<button onClick={()=>startTarget({stage:'speak',setIndex:setIndex3,source:'context'})}>このSetの完成英文を音読</button>}{stage==='speak'&&readingSource==='context'&&<button onClick={()=>startTarget({stage:'speak',setIndex:setIndex3,source:'interview'})}>このSetの面接音読へ</button>}<button onClick={back}>マップへ戻る</button></div></>:<button className="eq-primary" onClick={back}>マップへ戻る</button>}<button onClick={()=>start(stage)}>もう一度</button></section>:stage==='speak'&&speaking[index]?<BookReading key={speaking[index].key} entry={speaking[index]} course courseLast={index+1===total} sound={safeLoad().settings.sound!==false} onStopAudio={stop} onCourseNext={nextSpeaking}/>:<section className={'eq-panel eq-study-panel '+(stage==='vocab'?'eq-vocab-panel':stage==='grammar'||stage==='dialogue'?'eq-paper-panel':'')}>
 {stage==='vocab'&&word&&<div className="eq-word eq-word-visual" key={word.id}><div className="eq-photo-frame">{picture&&!imageFailed?<img src={picture} onError={()=>setImageFailed(true)} alt={registered?.alt||word.word+' のイメージ'}/>:<div className="eq-image-unavailable"><ExamLibraryIcon name="vocab"/><span>この語義の画像は準備中</span></div>}</div><div className="eq-word-title" data-length={String(word.word).length<=5?'short':String(word.word).length<=10?'medium':'long'}><h2 lang="en">{word.word}</h2><button className="eq-pronounce" aria-label="単語の発音を聞く" onClick={()=>speak(word.word)} disabled={audio==='playing'}>♫</button></div><div className="eq-word-meta"><span className="eq-pos" aria-label={'品詞：'+examPosLabel(word)}>{examPosLabel(word)}</span>{word.pronunciation&&<small>{word.pronunciation}</small>}</div></div>}
 {stage==='reading'&&<><h2>Reading Challenge</h2><p className="eq-passage">{passages[index]?.passage}</p></>}
 {stage==='listening'&&<><h2>耳で聞いて答えよう</h2><button className="eq-primary" onClick={listen} disabled={audio==='playing'||audio==='starting'}>{audio==='playing'?'再生中…':'▶ 音声を聞く'}</button><button onClick={()=>setScript(v=>!v)}>{script?'スクリプトを隠す':'スクリプトで練習'}</button>{script&&<p className="eq-passage">{bank.listening[index][0]}</p>}</>}
 {current&&<div className="eq-answer-area"><div className="eq-answer-heading"><small>{stage==='grammar'?'空所に入る最も適切な語句を選ぼう':'QUESTION '+String(index+1).padStart(2,'0')}</small><h2 lang={stage==='vocab'?'ja':'en'}>{stage==='grammar'&&<span className="eq-paper-number">({index+1})</span>}{stage==='vocab'?'意味を選ぼう':current[0].split('( )').map((part,i)=><React.Fragment key={i}>{i>0&&<span className="eq-paper-blank">(　　)</span>}{part}</React.Fragment>)}</h2></div><div className="eq-options">{current[1].map((opt,i)=><button key={i} disabled={choice!==null||(stage==='listening'&&!heard&&!script)} onClick={()=>answer(i)} className={choice===null?'':i===current[2]?'eq-right':i===choice?'eq-wrong':'eq-unselected'}><span className="eq-option-letter">{stage==='grammar'||stage==='dialogue'?i+1:String.fromCharCode(65+i)}</span><span lang={stage==='vocab'?'ja':'en'}>{opt}</span>{choice!==null&&i===current[2]&&<b aria-hidden="true">✓</b>}{choice===i&&i!==current[2]&&<b aria-hidden="true">×</b>}</button>)}</div><div role="status" className={'eq-feedback eq-feedback-fixed '+(choice===null?'eq-feedback-wait':isCorrect?'eq-feedback-correct':'eq-feedback-wrong')}><div><b>{choice===null?'選択肢をタップしてください':isCorrect?'Excellent! 正解！':'正しい答えを確認しよう'}</b><p>{choice===null?'':current[3]}</p></div>{choice!==null&&!autoAdvance&&<div className="eq-feedback-actions">{stage==='vocab'&&word?.english&&<button className="eq-example-audio" onClick={()=>speak(word.english)}>♫ 例文</button>}<button className="eq-primary" onClick={next}>次へ →</button></div>}{autoAdvance&&<span className="eq-auto-label">次の問題へ ›</span>}</div></div>}
 {writingStage&&writingTask&&<><h2>Writing Challenge</h2><p>{writingTask.prompt}</p><textarea rows="5" value={writing} onChange={e=>setWriting(e.target.value)} placeholder="Write your answer here."/><p>{count} words · 目安 {writingTask.min}–{writingTask.max}</p><button disabled={!writing.trim()} onClick={()=>setRevealed(true)}>模範例と比較する</button>{revealed&&<><p className="eq-passage">{writingTask.sample}</p><p>{stage==='email'?'2つの質問に答えたか、文法・語数を確認しましょう（自動採点なし）。':'自分の意見・2つの理由・文法・語数を確認しましょう（自動採点なし）。'}</p><button className="eq-primary" onClick={next}>自己確認して完了</button></>}</>}
 {notice&&<p role="status">{notice}</p>}</section>}</>}</div></main>;
}
