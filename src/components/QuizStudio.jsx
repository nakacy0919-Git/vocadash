import React,{useEffect,useMemo,useRef,useState} from 'react';
import {FORMATS,buildQuestions,planSession,createAttempt,shuffle,normalize} from '../lib/quiz/engine.js';
import authored from '../data/quiz-authored.json';
import './QuizStudio.css';
import {shouldAutoAdvance,CORRECT_ADVANCE_MS,CEFR_LEVELS} from '../lib/learningFlow.js';
import {loadDraftRecords} from '../lib/draftCorpus.js';
import {BOOK_TOPICS,BOOK_POS_OPTIONS,bookTopicMatches,bookPos} from '../lib/vocaSheet.js';
import {posLabel} from '../lib/courseLibrary.js';
import VocaBattle from './VocaBattle.jsx';
import {meaningQuestions} from '../lib/meaningQuestions.js';
const KEY='vocadash-quiz-attempts-v1';
function saveAttempt(attempt){
  try {const old=JSON.parse(localStorage.getItem(KEY)||'[]');localStorage.setItem(KEY,JSON.stringify([...(Array.isArray(old)?old:[]),attempt].slice(-2000)));return true;}catch{return false;}
}
export default function QuizStudio({onClose,onAttempt,onFeedback,sound=true,initialWord='',initialLevel='B1',preset={}}){
  const [records,setRecords]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[format,setFormat]=useState('mixed'),[word,setWord]=useState(initialWord),[level,setLevel]=useState(initialWord?'all':preset.level||initialLevel),[queue,setQueue]=useState([]),[cursor,setCursor]=useState(0),[answer,setAnswer]=useState(''),[picked,setPicked]=useState([]),[result,setResult]=useState(null),[hints,setHints]=useState(0),[plays,setPlays]=useState(0),[score,setScore]=useState(0),[notice,setNotice]=useState('');
  const [section,setSection]=useState(preset.mode==='battle'?'battle':'solo'),[topic,setTopic]=useState('all'),[pos,setPos]=useState('all'),[limit,setLimit]=useState(20),[chooseCategory,setChooseCategory]=useState(preset.section||null);
  const started=useRef(0),locked=useRef(false),advanceTimer=useRef(null);
  const audioAvailable=sound&&typeof window!=='undefined' && 'speechSynthesis' in window;
  useEffect(()=>{let active=true;loadDraftRecords().then(rows=>{if(active){setRecords(rows);setLoading(false);}}).catch(()=>{if(active){setError('教材を読み込めませんでした。閉じて再度開いてください。');setLoading(false);}});return()=>{active=false;window.speechSynthesis?.cancel();};},[]);
  const bank=useMemo(()=>{
    if(section==='battle'||chooseCategory)return {questions:[],rejected:[]};
    const subset=records.filter(r=>(level==='all'||r.cefrHeadword===level)&&(topic==='all'||bookTopicMatches(r,topic))&&(pos==='all'||bookPos(r.partOfSpeech).kind===pos)&&(!word || (r.headword||'').toLowerCase().includes(word.toLowerCase())));
    const ids=new Set(subset.map(r=>r.senseId));
    const built=buildQuestions(subset,authored.filter(q=>ids.has(q.senseId)),{audioAvailable,choiceRecords:records});
    return {...built,questions:[...meaningQuestions(subset,records),...built.questions]};
  },[records,word,level,topic,pos,audioAvailable,section,chooseCategory]);
  const categoryCounts=useMemo(()=>{if(!chooseCategory)return {};const options=chooseCategory==='topic'?BOOK_TOPICS:BOOK_POS_OPTIONS;return Object.fromEntries(options.map(([id])=>[id,new Set(records.filter(r=>(level==='all'||r.cefrHeadword===level)&&(id==='all'||(chooseCategory==='topic'?bookTopicMatches(r,id):bookPos(r.partOfSpeech).kind===id))).map(r=>r.wordId)).size]));},[records,chooseCategory,level]);
  const available=bank.questions.filter(q=>format==='mixed'||q.format===format);
  const q=queue[cursor];
  const tokens=useMemo(()=>q?.tokens?shuffle(q.tokens.map((text,id)=>({text,id}))):[],[q]);
  function reset(){clearTimeout(advanceTimer.current);setAnswer('');setPicked([]);setResult(null);setHints(0);setPlays(0);locked.current=false;started.current=Date.now();window.speechSynthesis?.cancel();}
  function advance(){reset();setCursor(n=>n+1);}
  const autoAdvance=!!result&&q?.format!=='reorder'&&shouldAutoAdvance(result.correct,q?.explanation);
  useEffect(()=>{if(!autoAdvance)return;advanceTimer.current=setTimeout(advance,CORRECT_ADVANCE_MS);return()=>clearTimeout(advanceTimer.current);},[result,q,autoAdvance]);
  function start(){reset();setScore(0);setNotice('');setCursor(0);setQueue(planSession(available,{limit,maxSenses:format==='mixed'?Math.max(5,Math.ceil(limit/3)):limit}));}
  function submit(e,selected){e?.preventDefault();if(locked.current||!q)return;const value=q.format==='reorder'?picked.map(t=>t.text).join(' '):selected;if(!value?.trim()||(q.format!=='reorder'&&!q.options?.includes(value)))return;setAnswer(value);locked.current=true;
    const attempt=createAttempt(q,{answer:value,startedAt:started.current,hintCount:hints,audioPlays:plays});
    setResult(attempt);onFeedback?.(attempt.correct);setScore(n=>n+Number(attempt.correct));
    if(!saveAttempt(attempt))setNotice('記録を保存できません。ブラウザの保存設定をご確認ください。');
    // Optional integration boundary; scheduling is owned by the separate Memory Engine.
    try{const sourceRecord=records.find(r=>r.senseId===attempt.senseId);onAttempt?.({...attempt,word:sourceRecord?.headword,meaning:sourceRecord?.meaningJa});window.dispatchEvent(new CustomEvent('vocadash:quiz-attempt-v1',{detail:attempt}));}catch{setNotice('回答は記録しましたが、学習エンジンへの通知に失敗しました。');}
    if(!attempt.correct && queue.length<limit+6){setQueue(prev=>{const next=[...prev];const other=bank.questions.find(x=>x.senseId===q.senseId && x.format!==q.format)||q;next.splice(Math.min(next.length,cursor+4),0,other);return next;});}
  }
  function speak(){if(!q||result)return;window.speechSynthesis.cancel();const u=new SpeechSynthesisUtterance(q.audioText);u.lang='en-US';u.rate=.85;u.onerror=()=>setNotice('音声を再生できません。この問題をスキップできます。');window.speechSynthesis.speak(u);setPlays(n=>n+1);}
  if(section==='battle'&&!loading&&!error)return <VocaBattle records={records} sound={sound} onClose={()=>{if(preset.mode==='battle')onClose();else setSection('solo');}} onFeedback={onFeedback}/>;
  return <section className={'qs-studio qs-premium'+(queue.length?' qs-playing':'')} aria-label="多角度語彙クイズ">
    <header><div><small>VOCADASH / VOCABULARY CHALLENGE</small><h1>語彙クイズ <span>✦</span></h1><p>知っている単語を、使える単語に。</p></div><button className="qs-home" onClick={onClose}>⌂ ホームへ</button></header>
    {loading?<p role="status">オリジナル教材を読み込み中…</p>:error?<p role="alert">{error}</p>:<>
      {!queue.length&&chooseCategory?<div className="qs-category-picker"><div className="qs-section-head"><span>SELECT</span><h2>{chooseCategory==='topic'?'テーマ別に学ぶ':'品詞別に学ぶ'}</h2></div><p>学びたいカテゴリーを選んでください。表示数は登録見出し語の件数です。</p><div className="qs-category-grid">{(chooseCategory==='topic'?BOOK_TOPICS:BOOK_POS_OPTIONS).map(([id,label])=><button key={id} disabled={!categoryCounts[id]} onClick={()=>{if(chooseCategory==='topic')setTopic(id);else setPos(id);setChooseCategory(null);}}><strong>{label}</strong><span>{(categoryCounts[id]||0).toLocaleString()} 語</span></button>)}</div><button className="qs-home" onClick={()=>setChooseCategory(null)}>← 詳細設定へ</button></div>:!queue.length?<><div className="qs-modes"><button aria-pressed="true"><b>01　ひとりで学ぶ</b><small>自分のペースで語彙を定着</small></button><button onClick={()=>setSection("battle")}><b>02　Voca Battle　✦</b><small>2〜6人で得点・正解数を競う</small></button></div><div className="qs-section-head"><span>STEP 1</span><h2>学習範囲を選ぶ</h2><button className="qs-category-link" onClick={()=>setChooseCategory('topic')}>テーマ一覧</button><button className="qs-category-link" onClick={()=>setChooseCategory('pos')}>品詞一覧</button></div>
      <div className="qs-controls"><label>レベル<select value={level} onChange={e=>setLevel(e.target.value)}><option value="all">全レベル</option>{CEFR_LEVELS.map(x=><option key={x}>{x}</option>)}</select></label><label>テーマ<select value={topic} onChange={e=>setTopic(e.target.value)}>{BOOK_TOPICS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>品詞<select value={pos} onChange={e=>setPos(e.target.value)}>{BOOK_POS_OPTIONS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>出題形式<select value={format} onChange={e=>setFormat(e.target.value)}><option value="mixed">ミックス：形式を変えて復習</option>{Object.entries(FORMATS).map(([id,label])=><option key={id} value={id}>{label}（{bank.questions.filter(q=>q.format===id).length}）</option>)}</select></label><label>英単語で絞り込み<input value={word} onChange={e=>setWord(e.target.value)} placeholder="例：book"/></label></div>
      <div className="qs-section-head"><span>STEP 2</span><h2>問題数を選ぶ</h2></div><div className="qs-start-row"><div className="qs-count-pills">{[10,20,30].map(n=><button key={n} aria-pressed={limit===n} onClick={()=>setLimit(n)}>{n}問</button>)}</div><div className="qs-available"><strong>{available.length.toLocaleString()} 問</strong><small>利用可能な問題</small></div><button className="qs-primary" disabled={!available.length} onClick={start}>クイズ開始 →</button></div><p className="qs-small-note">登録見出し語・例文をもとに出題します。誤答は追加復習します。</p>{!available.length&&<p>この形式・単語の問題は未整備です。別の形式をお選びください。</p>}</>:
      !q?<div className="qs-finish"><div className="qs-medal">♛</div><h2>チャレンジ完了！</h2><strong>{score} / {queue.length}</strong><p>正解数 · ヒント使用は学習記録に保存しています。</p><button className="qs-primary" onClick={()=>{reset();setQueue([]);}}>もう一度学習する →</button></div>:
      <article key={cursor}><div className="qs-meta"><strong>{FORMATS[q.format]}</strong><span>{cursor+1} / {queue.length}</span></div><div className="qs-progress-track"><i style={{width:((cursor+1)/queue.length*100)+"%"}}/></div><h2 className="qs-prompt">{q.prompt.replace(/\((noun|verb|adjective|adverb)\)|（(noun|verb|adjective|adverb)）/g,(_,a,b)=>"（"+posLabel(a||b)+"）")}</h2>
      {q.image&&<img className="qs-image" src={q.image} alt="出題用の物のイラスト" onError={()=>setNotice('画像が読み込めません。この問題をスキップしてください。')}/>}
      {q.audioText&&<button disabled={!!result} onClick={speak}>音声を聞く（{plays}回）</button>}
      <form onSubmit={e=>submit(e)}>
      {q.format==='reorder'?<><div className="qs-token-answer" aria-label="並べ替えた英文">{picked.map(t=><button type="button" key={t.id} disabled={!!result} onClick={()=>setPicked(p=>p.filter(x=>x.id!==t.id))}>{t.text} ×</button>)}</div><div className="qs-tokens">{tokens.map(t=><button type="button" key={t.id} disabled={!!result||picked.some(x=>x.id===t.id)} onClick={()=>setPicked(p=>[...p,t])}>{t.text}</button>)}</div></>:
      <div className="qs-options">{q.options.map((o,i)=><button type="button" key={o} disabled={!!result} aria-pressed={answer===o} className={result?(q.answers.some(a=>normalize(a)===normalize(o))?'qs-correct':answer===o?'qs-wrong':''):''} onClick={()=>submit(null,o)}><span className="qs-letter">{String.fromCharCode(65+i)}</span>{o}</button>)}</div>}
      {!result&&<div className="qs-actions">{q.format==='reorder'&&<button disabled={picked.length!==tokens.length}>回答する</button>}{q.hint&&<button type="button" onClick={()=>setHints(n=>n+1)}>ヒント</button>}<button type="button" onClick={()=>{reset();setQueue([]);}}>形式を選び直す</button><button type="button" onClick={()=>{reset();setCursor(n=>n+1);}}>スキップ</button></div>}
      </form>
      {hints>0&&<p>ヒント：{q.hint}</p>}
      {result&&<div className={'qs-feedback '+(result.correct?'qs-feedback-success':'')} role="status"><h3>{result.correct?'正解！':'登録教材の答えを確認しましょう'}</h3><p>{q.answers.join(' / ')}</p><p>{q.translation}</p>{q.explanation&&<p>{q.explanation}</p>}<small>出典：{q.evidence.source} · {(result.responseMs/1000).toFixed(1)}秒 · ヒント {result.hintCount}回</small>{autoAdvance?<small>次の問題へ自動で進みます…</small>:<div><button onClick={advance}>次の問題 →</button></div>}</div>}
      </article>}
    </>}{notice&&<p role="alert">{notice}</p>}
  </section>;
}
