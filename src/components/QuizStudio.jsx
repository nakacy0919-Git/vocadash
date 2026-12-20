import React,{useEffect,useMemo,useRef,useState} from 'react';
import {FORMATS,buildQuestions,planSession,createAttempt,shuffle,normalize} from '../lib/quiz/engine.js';
import authored from '../data/quiz-authored.json';
import './QuizStudio.css';
import {shouldAutoAdvance,CORRECT_ADVANCE_MS,CEFR_LEVELS} from '../lib/learningFlow.js';
import {loadDraftRecords} from '../lib/draftCorpus.js';
import {BOOK_TOPICS,BOOK_POS_OPTIONS,bookTopicMatches,bookPos} from '../lib/vocaSheet.js';
import {quizDisplay,summarizeQuiz} from '../lib/quizPresentation.js';
import {unlockBattleAudio,battleSound} from '../lib/battleSound.js';
import VocaBattle from './VocaBattle.jsx';
import {bookConceptVisual,exampleVisual} from '../lib/profileVisuals.js';
import {meaningQuestions} from '../lib/meaningQuestions.js';
const KEY='vocadash-quiz-attempts-v1';
function saveAttempt(attempt){
  try {const old=JSON.parse(localStorage.getItem(KEY)||'[]');localStorage.setItem(KEY,JSON.stringify([...(Array.isArray(old)?old:[]),attempt].slice(-2000)));return true;}catch{return false;}
}
export default function QuizStudio({onClose,onAttempt,onFeedback,sound=true,initialWord='',initialLevel='B1',preset={},loadCourseIndex}){
  const [records,setRecords]=useState([]),[loading,setLoading]=useState(false),[error,setError]=useState(''),[format,setFormat]=useState('mixed'),[word,setWord]=useState(initialWord),[level,setLevel]=useState(initialWord?'all':preset.level||initialLevel),[queue,setQueue]=useState([]),[cursor,setCursor]=useState(0),[answer,setAnswer]=useState(''),[picked,setPicked]=useState([]),[result,setResult]=useState(null),[plays,setPlays]=useState(0),[sessionRows,setSessionRows]=useState([]),[memoryResult,setMemoryResult]=useState(null),[notice,setNotice]=useState('');
  const [section,setSection]=useState(preset.mode==='battle'?'battle':'solo'),[topic,setTopic]=useState('all'),[pos,setPos]=useState('all'),[limit,setLimit]=useState(20),[chooseCategory,setChooseCategory]=useState(preset.section||null);
  const [setupStep,setSetupStep]=useState(0),[quizImageFailed,setQuizImageFailed]=useState(false);
  const started=useRef(0),locked=useRef(false),advanceTimer=useRef(null);
  const audioAvailable=sound&&typeof window!=='undefined' && 'speechSynthesis' in window;
  useEffect(()=>{if(section==='battle'||(setupStep===0&&!chooseCategory&&!initialWord)||records.length)return;let active=true;setLoading(true);setError('');loadDraftRecords().then(rows=>{if(active){setRecords(rows);setLoading(false);}}).catch(()=>{if(active){setError('教材を読み込めませんでした。閉じて再度開いてください。');setLoading(false);}});return()=>{active=false;window.speechSynthesis?.cancel();};},[section,setupStep,chooseCategory,initialWord,records.length]);
  const bank=useMemo(()=>{
    if(section==='battle'||chooseCategory)return {questions:[],rejected:[]};
    const subset=records.filter(r=>(level==='all'||r.cefrHeadword===level)&&(topic==='all'||bookTopicMatches(r,topic))&&(pos==='all'||bookPos(r.partOfSpeech).kind===pos)&&(!word || (r.headword||'').toLowerCase().includes(word.toLowerCase())));
    const ids=new Set(subset.map(r=>r.senseId));
    const built=buildQuestions(subset,authored.filter(q=>ids.has(q.senseId)),{audioAvailable,choiceRecords:records});
    return {...built,questions:[...meaningQuestions(subset,records),...built.questions]};
  },[records,word,level,topic,pos,audioAvailable,section,chooseCategory]);
  const categoryCounts=useMemo(()=>{if(!chooseCategory)return {};const options=chooseCategory==='topic'?BOOK_TOPICS:BOOK_POS_OPTIONS;return Object.fromEntries(options.map(([id])=>[id,new Set(records.filter(r=>(level==='all'||r.cefrHeadword===level)&&(id==='all'||(chooseCategory==='topic'?bookTopicMatches(r,id):bookPos(r.partOfSpeech).kind===id))).map(r=>r.wordId)).size]));},[records,chooseCategory,level]);
  const available=bank.questions.filter(q=>format==='mixed'||q.format===format);
  const q=queue[cursor],display=q?quizDisplay(q):null;
  const source=useMemo(()=>q?records.find(r=>r.senseId===q.senseId):null,[q,records]);
  const visual=useMemo(()=>{if(!q)return null;if(q.image)return {src:q.image,required:true};if(!source||!['ja-en','en-ja','definition','cloze'].includes(q.format))return null;
   if(q.format==='cloze'){const ex=source.examples?.find(e=>e.id===q.evidence?.source);const v=ex&&exampleVisual(source.headword,ex.en);if(v)return v;}
   return bookConceptVisual({word:source.headword,meaning:source.meaningJa,partOfSpeech:source.partOfSpeech,sense:source});
  },[q,source]);
  useEffect(()=>setQuizImageFailed(false),[q?.id]);
  const summary=useMemo(()=>summarizeQuiz(sessionRows),[sessionRows]);
  const tokens=useMemo(()=>q?.tokens?shuffle(q.tokens.map((text,id)=>({text,id}))):[],[q]);
  function reset(){clearTimeout(advanceTimer.current);setAnswer('');setPicked([]);setResult(null);setMemoryResult(null);setPlays(0);locked.current=false;started.current=Date.now();window.speechSynthesis?.cancel();}
  function advance(){reset();setCursor(n=>n+1);}
  const autoAdvance=!!result&&q?.format!=='reorder'&&shouldAutoAdvance(result.correct,q?.explanation);
  useEffect(()=>{if(!autoAdvance)return;advanceTimer.current=setTimeout(advance,Math.max(1500,CORRECT_ADVANCE_MS));return()=>clearTimeout(advanceTimer.current);},[result,q,autoAdvance]);
  function begin(items){reset();setSessionRows([]);setNotice('');setCursor(0);setQueue(items);if(sound){unlockBattleAudio();battleSound('start');}}
  function start(){begin(planSession(available,{limit,maxSenses:format==='mixed'?Math.max(5,Math.ceil(limit/3)):limit}));}
  function skip(){if(locked.current||!q)return;locked.current=true;const r=records.find(r=>r.senseId===q.senseId);setSessionRows(prev=>[...prev,{senseId:q.senseId,word:r?.headword||'',meaning:r?.meaningJa||'',skipped:true,question:q}]);advance();}
  function review(){const items=summary.review.map(r=>bank.questions.find(x=>x.senseId===r.senseId&&x.format!==r.question?.format)||r.question).filter(Boolean);if(items.length)begin(items);}
  function submit(e,selected){e?.preventDefault();if(locked.current||!q)return;const value=q.format==='reorder'?picked.map(t=>t.text).join(' '):selected;if(!value?.trim()||(q.format!=='reorder'&&!q.options?.includes(value)))return;setAnswer(value);locked.current=true;
    const attempt=createAttempt(q,{answer:value,startedAt:started.current,hintCount:0,audioPlays:plays});
    setResult(attempt);onFeedback?.(attempt.correct);if(sound&&attempt.correct&&summary.streak>=2){unlockBattleAudio();battleSound('combo');}
    if(!saveAttempt(attempt))setNotice('記録を保存できません。ブラウザの保存設定をご確認ください。');
    // Optional integration boundary; scheduling is owned by the separate Memory Engine.
    const sourceRecord=records.find(r=>r.senseId===attempt.senseId);let memory=null;
    try{memory=onAttempt?.({...attempt,word:sourceRecord?.headword,meaning:sourceRecord?.meaningJa})||null;setMemoryResult(memory);window.dispatchEvent(new CustomEvent('vocadash:quiz-attempt-v1',{detail:attempt}));}catch{setNotice('回答は記録しましたが、定着度の保存に失敗しました。');}
    setSessionRows(prev=>[...prev,{...attempt,word:sourceRecord?.headword||'',meaning:sourceRecord?.meaningJa||'',question:q,before:memory?.before,after:memory?.after}]);
    if(!attempt.correct && queue.length<limit+6){setQueue(prev=>{const next=[...prev];const other=bank.questions.find(x=>x.senseId===q.senseId && x.format!==q.format)||q;next.splice(Math.min(next.length,cursor+4),0,other);return next;});}
  }
  function speak(){if(!q||result)return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(q.audioText);u.lang='en-US';u.rate=.85;u.onerror=()=>setNotice('音声を再生できません。この問題をスキップできます。');window.speechSynthesis.speak(u);setPlays(n=>n+1);}
  if(section==='battle')return <VocaBattle loadCourseIndex={loadCourseIndex} records={records} sound={sound} onClose={()=>{if(preset.mode==='battle')onClose();else setSection('solo');}} onFeedback={onFeedback}/>;
  return <section className={'qs-studio qs-premium'+(queue.length?' qs-playing':'')} aria-label="多角度語彙クイズ">
    <header><div><small>VOCADASH / VOCABULARY CHALLENGE</small><h1>語彙クイズ <span>✦</span></h1><p>知っている単語を、使える単語に。</p></div><button className="qs-home" onClick={onClose}>⌂ ホームへ</button></header>
    {loading?<p role="status">オリジナル教材を読み込み中…</p>:error?<p role="alert">{error}</p>:<>
      {!queue.length&&chooseCategory?<div className="qs-category-picker"><div className="qs-section-head"><span>SELECT</span><h2>{chooseCategory==='topic'?'テーマ別に学ぶ':'品詞別に学ぶ'}</h2></div><p>学びたいカテゴリーを選んでください。表示数は登録見出し語の件数です。</p><div className="qs-category-grid">{(chooseCategory==='topic'?BOOK_TOPICS:BOOK_POS_OPTIONS).map(([id,label])=><button key={id} disabled={!categoryCounts[id]} onClick={()=>{if(chooseCategory==='topic')setTopic(id);else setPos(id);setChooseCategory(null);}}><strong>{label}</strong><span>{(categoryCounts[id]||0).toLocaleString()} 語</span></button>)}</div><button className="qs-home" onClick={()=>setChooseCategory(null)}>← 詳細設定へ</button></div>:!queue.length?<><div className="qs-wizard"><div className="qs-wizard-steps">{['学習モード','出題範囲','出題方法','スタート'].map((label,i)=><button key={label} type="button" aria-current={i===setupStep?'step':undefined} disabled={i>setupStep} onClick={()=>setSetupStep(i)}><i>{i<setupStep?'✓':i+1}</i><span>{label}</span></button>)}</div>
      {setupStep===0?<div className="qs-wizard-body"><div className="qs-section-head"><span>STEP 01</span><h2>学習方法を選ぼう</h2></div><div className="qs-mode-cards"><button type="button" onClick={()=>setSetupStep(1)}><i aria-hidden="true">Aa</i><strong>ひとりで学ぶ</strong><small>自分のペースで語彙を定着</small><b>次へ →</b></button><button type="button" onClick={()=>setSection('battle')}><i aria-hidden="true">✦</i><strong>みんなで対戦</strong><small>2〜6人で正解数を競う</small><b>対戦へ →</b></button></div></div>:
      setupStep===1?<div className="qs-wizard-body"><div className="qs-section-head"><span>STEP 02</span><h2>学習範囲を選ぼう</h2></div><div className="qs-tile-label">CEFR レベル</div><div className="qs-level-tiles">{['all',...CEFR_LEVELS].map(x=><button key={x} type="button" aria-pressed={level===x} onClick={()=>setLevel(x)}>{x==='all'?'全レベル':x}</button>)}</div><div className="qs-scope-tiles"><button type="button" onClick={()=>setChooseCategory('topic')}><small>テーマ</small><strong>{BOOK_TOPICS.find(([id])=>id===topic)?.[1]||'すべて'}</strong><b>選択 ›</b></button><button type="button" onClick={()=>setChooseCategory('pos')}><small>品詞</small><strong>{BOOK_POS_OPTIONS.find(([id])=>id===pos)?.[1]||'すべて'}</strong><b>選択 ›</b></button></div><label className="qs-word-filter">英単語で絞り込み（任意）<input value={word} onChange={e=>setWord(e.target.value)} placeholder="例：book" autoCapitalize="none" enterKeyHint="done"/></label></div>:
      setupStep===2?<div className="qs-wizard-body"><div className="qs-section-head"><span>STEP 03</span><h2>出題方法を選ぼう</h2></div><div className="qs-format-tiles">{[['mixed','ミックス：形式を変えて復習'],...Object.entries(FORMATS)].map(([id,label])=><button key={id} type="button" aria-pressed={format===id} onClick={()=>setFormat(id)}><strong>{label}</strong><small>{(id==='mixed'?bank.questions.length:bank.questions.filter(q=>q.format===id).length).toLocaleString()}問</small></button>)}</div></div>:
      <div className="qs-wizard-body"><div className="qs-section-head"><span>STEP 04</span><h2>今日のチャレンジ</h2></div><div className="qs-course-summary"><span>LEARNING COURSE</span><strong>{level==='all'?'全レベル':level} · {format==='mixed'?'ミックス':FORMATS[format]}</strong><small>{word?'対象語：'+word:'登録語彙から出題'} · {available.length.toLocaleString()}問利用可能</small></div><div className="qs-tile-label">問題数</div><div className="qs-count-pills">{[10,20,30].map(n=><button key={n} type="button" aria-pressed={limit===n} onClick={()=>setLimit(n)}>{n}問</button>)}</div>{!available.length&&<p role="status">この範囲に該当する問題がありません。範囲または形式を変更してください。</p>}</div>}
      {setupStep>0&&<div className="qs-wizard-nav"><button type="button" onClick={()=>setSetupStep(n=>n-1)}>← 戻る</button><span>{setupStep+1} / 4</span>{setupStep<3?<button className="qs-primary" type="button" onClick={()=>setSetupStep(n=>n+1)}>次へ →</button>:<button className="qs-primary" type="button" disabled={!available.length} onClick={start}>クイズ開始 →</button>}</div>}</div></>:
      !q?<div className="qs-finish qs-finish-new"><div className="qs-finish-heading"><span>✦ CHALLENGE COMPLETE ✦</span><h2>チャレンジ完了！</h2></div><div className="qs-result-metrics"><div className="qs-result-ring" style={{'--progress':summary.accuracy+'%'}}><div><strong>{summary.accuracy}%</strong><small>正答率</small></div></div><div><small>正解 / 全出題</small><strong>{summary.correct} / {summary.total}</strong><span>回答 {summary.answered}問 · スキップ {summary.skipped}問</span></div><div><small>平均定着度（推定）</small><strong>{summary.mastery===null?'—':summary.mastery+'%'}</strong><span>{summary.measured}語義の記録{summary.gain===null?'': ' · '+(summary.gain>=0?'+':'')+summary.gain+'pt'}</span></div><div><small>BEST COMBO</small><strong>{summary.best}</strong><span>最長連続正解</span></div></div><p className="qs-result-note">正答率は復習問題・スキップを含む全出題が分母です。定着度は既存の記憶エンジンによる推定値で、正答率とは異なります。</p><div className="qs-review-list"><h3>語彙ごとの定着度</h3>{summary.words.map(r=><div key={r.senseId}><span><b>{r.word||'語彙'}</b><small>{r.meaning}</small></span><span className={'qs-word-status'+(r.needsReview?' weak':'')}>{r.needsReview?'要復習':'今回正解'}</span><strong>{Number.isFinite(r.after)?r.after+'%':'未計測'}</strong></div>)}</div><div className="qs-finish-actions">{summary.review.length>0&&<button className="qs-primary" onClick={review}>要復習 {summary.review.length}語義に再挑戦 →</button>}<button onClick={()=>{reset();setQueue([]);setSetupStep(0);}}>新しいクイズ</button><button onClick={onClose}>ホームへ</button></div></div>:
      <article key={cursor}><div className="qs-meta"><strong>{FORMATS[q.format]}</strong><div className="qs-live-stats"><span>✓ {summary.correct} 正解</span>{summary.streak>=2&&<b className="qs-combo">✦ {summary.streak} COMBO</b>}<span>{cursor+1} / {queue.length}</span></div></div><div className="qs-progress-track"><i style={{width:((cursor+1)/queue.length*100)+"%"}}/></div><div className={"qs-challenge"+(visual&&!quizImageFailed?" qs-illustrated":"")}><div className="qs-question-copy"><div className="qs-instruction">{display.instruction}</div>{display.pos&&<span className="qs-pos-tag">{display.pos}</span>}<h2 className={"qs-prompt qs-target"+(display.target.length>65?" qs-long":"")}>{display.target}</h2>{display.context&&<p className="qs-context">{display.context}</p>}{q.audioText&&<button className="qs-listen" disabled={!!result} onClick={speak}>♪ 音声を聞く（{plays}回）</button>}</div>{visual&&!quizImageFailed&&<div className="qs-question-art"><img className="qs-image" src={visual.src} alt="学習用のイラスト" decoding="async" onError={()=>{setQuizImageFailed(true);if(visual.required)setNotice('画像が読み込めません。この問題をスキップしてください。');}}/></div>}</div>
      
      <form onSubmit={e=>submit(e)}>
      {q.format==='reorder'?<><div className="qs-token-answer" aria-label="並べ替えた英文">{picked.map(t=><button type="button" key={t.id} disabled={!!result} onClick={()=>setPicked(p=>p.filter(x=>x.id!==t.id))}>{t.text} ×</button>)}</div><div className="qs-tokens">{tokens.map(t=><button type="button" key={t.id} disabled={!!result||picked.some(x=>x.id===t.id)} onClick={()=>setPicked(p=>[...p,t])}>{t.text}</button>)}</div></>:
      <div className="qs-options">{q.options.map((o,i)=><button type="button" key={o} disabled={!!result} aria-pressed={answer===o} className={result?(q.answers.some(a=>normalize(a)===normalize(o))?'qs-correct':answer===o?'qs-wrong':''):''} onClick={()=>submit(null,o)}><span className="qs-letter">{String.fromCharCode(65+i)}</span><span className="qs-option-text">{o}</span>{result&&q.answers.some(a=>normalize(a)===normalize(o))&&<span className="qs-choice-mark">✓</span>}</button>)}</div>}
      {!result&&<div className="qs-actions">{q.format==='reorder'&&<button disabled={picked.length!==tokens.length}>回答する</button>}<button type="button" className="qs-skip" onClick={skip}>スキップ →</button></div>}
      </form>
      
      {result&&<div className={'qs-feedback '+(result.correct?'qs-feedback-success':'')} role="status"><div className="qs-feedback-main"><h3>{result.correct?'✓ 正解！':'答えを確認しよう'}</h3><p className="qs-feedback-answer">{q.answers.join(' / ')}</p>{q.translation&&<p>{q.translation}</p>}{q.explanation&&<p>{q.explanation}</p>}</div><div className="qs-memory-feedback">{Number.isFinite(memoryResult?.after)&&<><small>定着度（推定）</small><b>{memoryResult.before}% → {memoryResult.after}%</b></>}<small>{(result.responseMs/1000).toFixed(1)}秒</small>{autoAdvance?<span className="qs-next-auto">次の問題へ…</span>:<button className="qs-primary" onClick={advance}>次の問題 →</button>}</div></div>}
      </article>}
    </>}{notice&&<p role="alert">{notice}</p>}
  </section>;
}
