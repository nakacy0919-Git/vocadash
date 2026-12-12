import React,{useEffect,useMemo,useReducer,useState} from 'react';
import {createPortal} from 'react-dom';
import {meaningQuestions} from '../lib/meaningQuestions.js';
import {shuffle,normalize} from '../lib/quiz/engine.js';
import {assetImage} from '../lib/learning.js';
import {bookPos,BOOK_TOPICS,bookTopicMatches} from '../lib/vocaSheet.js';
import './FaceToFaceBattle.css';

const levels=['all','A1','A2','B1','B2','C1','C2'];
const formats=[['en-ja','英語 → 日本語'],['ja-en','日本語 → 英語']];
const emptyPlayer=()=>({index:0,correct:0,wrong:[],feedback:null,nextAt:0});
const initial={phase:'setup',deck:[],players:[emptyPlayer(),emptyPlayer()],deadline:0,left:0};
function settle(s,now){
 if(s.phase!=='play')return s;
 if(now>=s.deadline)return {...s,phase:'finished',left:0};
 const players=s.players.map(p=>p.feedback&&now>=p.nextAt?{...p,index:p.index+1,feedback:null,nextAt:0}:p);
 return {...s,players,left:s.deadline-now,phase:players.every(p=>p.index>=s.deck.length)?'finished':'play'};
}
function reducer(s,a){
 if(a.type==='start')return {...initial,phase:'play',deck:a.deck,players:[emptyPlayer(),emptyPlayer()],deadline:a.now+a.duration,left:a.duration};
 if(a.type==='reset')return {...initial,players:[emptyPlayer(),emptyPlayer()]};
 if(a.type==='tick')return s.phase==='play'?settle(s,a.now):s;
 if(a.type==='finish')return {...s,phase:'finished'};
 if(a.type==='pause'&&s.phase==='play'){const n=settle(s,a.now);return n.phase==='play'?{...n,phase:'paused',pausedAt:a.now}:n;}
 if(a.type==='resume'&&s.phase==='paused')return {...s,phase:'play',deadline:a.now+s.left,players:s.players.map(p=>p.feedback?{...p,nextAt:p.nextAt+a.now-s.pausedAt}:p)};
 if(a.type!=='answer'||s.phase!=='play')return s;
 if(a.now>=s.deadline)return settle(s,a.now);
 const p=s.players[a.player],q=s.deck[p?.index];
 if(!p||!q||p.feedback||q.id!==a.id||!q.options.includes(a.value))return s;
 const correct=q.answers.some(x=>normalize(x)===normalize(a.value));
 const players=s.players.map((v,i)=>i===a.player?{...v,correct:v.correct+Number(correct),wrong:correct?v.wrong:[...v.wrong,{q,value:a.value}],feedback:{correct,value:a.value},nextAt:a.now+650}:v);
 return {...s,players,left:s.deadline-a.now};
}
function makeDeck(records,{level,format,pos,topic}){
 const pool=records.filter(r=>(level==='all'||r.cefrHeadword===level)&&(pos==='all'||bookPos(r.partOfSpeech).kind===pos)&&(topic==='all'||bookTopicMatches(r,topic)));
 // Both players receive the same randomized questions, independently paced.
 const picked=[],seen=new Set();
 for(const r of shuffle(pool)){const key=normalize(r.headword);if(seen.has(key))continue;seen.add(key);picked.push(r);if(picked.length>=240)break;}
 const byId=new Map(picked.map(r=>[r.senseId,r]));
 return meaningQuestions(picked,records).filter(q=>q.format===format).map(q=>{const r=byId.get(q.senseId);return {...q,word:r.headword,meaning:r.meaningJa,image:assetImage(r.image||''),definition:r.definitionEn||''};});
}
const clock=ms=>{const n=Math.ceil(Math.max(0,ms)/1000);return String(Math.floor(n/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');};
function Picture({src}){const [failed,setFailed]=useState(false);return src&&!failed?<img className="ftf-image" alt="単語の参考画像" src={src} draggable={false} onError={()=>setFailed(true)}/>:null;}
function Player({i,state,dispatch,style}){
 const p=state.players[i],q=state.deck[p.index],finished=state.phase==='finished',other=state.players[1-i],win=p.correct===other.correct?'引き分け':p.correct>other.correct?'WIN!':'おつかれさま！';
 return <section className={'ftf-player ftf-p'+i} style={style} aria-label={'Player '+(i+1)}>
 <header className="ftf-head"><strong>VocaDash</strong><span className="ftf-pill">PLAYER {i+1}</span><span>正解 <b>{p.correct}</b></span><b className="ftf-clock">{clock(state.left)}</b><span>{Math.min(p.index+1,state.deck.length)} / {state.deck.length}</span></header>
 {finished?<div className="ftf-result"><small>FACE-TO-FACE CHALLENGE</small><h2>{win}</h2><strong className="ftf-score">{p.correct} <small>正解</small></strong><p>回答 {p.correct+p.wrong.length} 問 · 不正解 {p.wrong.length} 問</p><div className="ftf-review"><h3>間違えた単語</h3>{p.wrong.length?p.wrong.map(({q,value},j)=><div key={j}><b>{q.word}</b> {q.meaning}<small>選択：{value}</small></div>):<p>間違えた単語はありません。</p>}</div></div>:!q?<div className="ftf-result"><h2>全問終了！</h2><p>相手の終了を待ちましょう。</p></div>:<>
 <div className="ftf-question"><div className="ftf-progress"><i style={{width:(p.index/state.deck.length*100)+'%'}}/></div>
 <div className="ftf-question-body"><div className="ftf-prompt"><small>VOCABULARY CHALLENGE</small><p className="ftf-instruction">{q.format==='en-ja'?'この単語の意味は？':'意味に合う英単語は？'}</p><h2>{q.format==='en-ja'?q.word:q.meaning}</h2>{q.format==='en-ja'&&q.prompt.split('\n').length>2&&<p className="ftf-definition">{q.definition}</p>}</div>{q.image&&<Picture key={q.id} src={q.image}/>}</div>
 {p.feedback&&<div role="status" className={'ftf-feedback '+(p.feedback.correct?'good':'bad')}>{p.feedback.correct?'✓ 正解！':'× 正解：'+q.answers[0]}</div>}</div>
 <div className="ftf-options">{q.options.map((v,j)=><button key={v} disabled={!!p.feedback||state.phase!=='play'} className={p.feedback?(normalize(v)===normalize(q.answers[0])?'good':v===p.feedback.value?'bad':''):''} onClick={()=>dispatch({type:'answer',player:i,id:q.id,value:v,now:performance.now()})}><span>{j+1}</span><b>{v}</b></button>)}</div></>}
 </section>;
}
export default function FaceToFaceBattle({records,onClose}){
 const [level,setLevel]=useState('B1'),[pos,setPos]=useState('all'),[topic,setTopic]=useState('all'),[format,setFormat]=useState('en-ja'),[minutes,setMinutes]=useState(3),[error,setError]=useState('');
 const [state,dispatch]=useReducer(reducer,initial);
 const [size,setSize]=useState(()=>({w:window.innerWidth,h:window.innerHeight}));
 useEffect(()=>{const resize=()=>setSize({w:window.innerWidth,h:window.innerHeight});window.addEventListener('resize',resize);return()=>window.removeEventListener('resize',resize);},[]);
 useEffect(()=>{if(state.phase!=='play')return;const id=setInterval(()=>dispatch({type:'tick',now:performance.now()}),100);return()=>clearInterval(id);},[state.phase]);
 const available=useMemo(()=>records.filter(r=>(level==='all'||r.cefrHeadword===level)&&(pos==='all'||bookPos(r.partOfSpeech).kind===pos)&&(topic==='all'||bookTopicMatches(r,topic))).length,[records,level,pos,topic]);
 function start(){setError('');const deck=makeDeck(records,{level,format,pos,topic});if(deck.length<4){setError('有効な4択問題が不足しています。範囲を広げてください。');return;}dispatch({type:'start',deck,duration:minutes*60000,now:performance.now()});}
 const exit=()=>{if(state.phase==='play'||state.phase==='paused'){if(!window.confirm('対戦を終了して戻りますか？'))return;}onClose();};
 const landscape=size.w>=size.h,mid=42,half=(size.w-mid)/2;
 const playerStyle=i=>({width:size.h,height:half,left:i===0?half/2:size.w-half/2,top:size.h/2,transform:'translate(-50%,-50%) rotate('+(i===0?90:-90)+'deg)'});
 return createPortal(<div className="ftf-root">
 {state.phase==='setup'?<main className="ftf-setup"><button className="ftf-back" onClick={onClose}>← 対戦メニュー</button><small>VOCADASH / FACE-TO-FACE</small><h1>対面チャレンジ</h1><p>1台のiPadで向かい合って、同じ範囲の単語に挑戦しよう。</p><div className="ftf-setup-grid"><label>CEFRレベル<select value={level} onChange={e=>setLevel(e.target.value)}>{levels.map(l=><option key={l} value={l}>{l==='all'?'全レベル':l}</option>)}</select></label><label>品詞<select value={pos} onChange={e=>setPos(e.target.value)}>{[['all','全品詞'],['noun','名詞'],['verb','動詞'],['adjective','形容詞'],['adverb','副詞'],['phrase','熟語・句']].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><label>テーマ<select value={topic} onChange={e=>setTopic(e.target.value)}>{BOOK_TOPICS.some(([v])=>v==='all')?null:<option value="all">すべて</option>}{BOOK_TOPICS.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><label>出題形式<select value={format} onChange={e=>setFormat(e.target.value)}>{formats.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><label>制限時間<select value={minutes} onChange={e=>setMinutes(Number(e.target.value))}>{[1,3,5].map(n=><option key={n} value={n}>{n}分</option>)}</select></label></div><p>対象語義：{available.toLocaleString()}件 · 正解数で勝負 · 学習記録には反映されません</p>{error&&<p role="alert">{error}</p>}<button className="ftf-start" onClick={start} disabled={!landscape||available<4}>対戦スタート →</button>{!landscape&&<p>端末を横向きにしてください。</p>}</main>:<>{landscape?<><Player i={0} state={state} dispatch={dispatch} style={playerStyle(0)}/><Player i={1} state={state} dispatch={dispatch} style={playerStyle(1)}/><aside className="ftf-divider" style={{width:mid}}><span>VS</span>{state.phase==='finished'?<><button aria-label="もう一度" title="もう一度" onClick={()=>dispatch({type:'reset'})}>↻</button><button aria-label="終了" onClick={exit}>×</button></>:<><button aria-label={state.phase==='paused'?'再開':'一時停止'} title={state.phase==='paused'?'再開':'一時停止'} onClick={()=>dispatch({type:state.phase==='paused'?'resume':'pause',now:performance.now()})}>{state.phase==='paused'?'▶':'Ⅱ'}</button><button aria-label="対戦終了" title="対戦終了" onClick={()=>{if(window.confirm('対戦を終了しますか？'))dispatch({type:'finish'});}}>■</button></>}<span>VS</span></aside>{state.phase==='paused'&&<div className="ftf-paused" role="status">一時停止中</div>}</>:<main className="ftf-setup"><h2>横向きにしてください</h2><p>対面チャレンジは横画面でプレイします。</p><button className="ftf-back" onClick={exit}>終了</button></main>}</>}
 </div>,document.body);
}
