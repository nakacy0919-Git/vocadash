import React,{useEffect,useMemo,useReducer,useState,useRef} from 'react';
import {createPortal} from 'react-dom';
import {meaningQuestions} from '../lib/meaningQuestions.js';
import {shuffle,normalize} from '../lib/quiz/engine.js';
import {assetImage} from '../lib/learning.js';
import {bookPos,BOOK_TOPICS,bookTopicMatches} from '../lib/vocaSheet.js';
import './FaceToFaceBattle.css';
import {unlockBattleAudio,battleSound} from '../lib/battleSound.js';
import {BATTLE_CHARACTERS,battleCharacter} from '../lib/battleCharacters.js';
import {CharacterPortrait} from './BattleCharacterPicker.jsx';

const levels=['all','A1','A2','B1','B2','C1','C2'];
const formats=[['en-ja','英語 → 日本語'],['ja-en','日本語 → 英語']];
const emptyPlayer=()=>({index:0,correct:0,streak:0,wrong:[],feedback:null,nextAt:0});
const initial={phase:'setup',deck:[],players:[emptyPlayer(),emptyPlayer()],deadline:0,left:0};
function settle(s,now){
 if(s.phase!=='play')return s;
 if(now>=s.deadline)return {...s,phase:'finished',left:0};
 const players=s.players.map(p=>p.feedback&&now>=p.nextAt?{...p,index:p.index+1,feedback:null,nextAt:0}:p);
 return {...s,players,left:s.deadline-now,phase:players.every(p=>p.index>=s.deck.length)?'finished':'play'};
}
function reducer(s,a){
 if(a.type==='start')return {...initial,phase:'play',deck:a.deck,players:[emptyPlayer(),emptyPlayer()],deadline:a.now+a.duration,left:a.duration,duration:a.duration};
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
 const players=s.players.map((v,i)=>i===a.player?{...v,correct:v.correct+Number(correct),streak:correct?v.streak+1:0,wrong:correct?v.wrong:[...v.wrong,{q,value:a.value}],feedback:{correct,value:a.value},nextAt:a.now+(correct?650:1050)}:v);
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
function Player({i,state,dispatch,style,character,play}){
 const p=state.players[i],q=state.deck[p.index],finished=state.phase==='finished',other=state.players[1-i],win=p.correct===other.correct?'引き分け':p.correct>other.correct?'WIN!':'おつかれさま！';
 const locked=useRef(null);
 const options=q?Array.from({length:4},(_,j)=>q.options[(j+(i?2:0))%4]):[];
 function answer(v){const now=performance.now();if(!q||p.feedback||state.phase!=='play'||now>=state.deadline||locked.current===q.id)return;locked.current=q.id;const right=q.answers.some(a=>normalize(a)===normalize(v));play(right?(p.streak>=2?'combo':'correct'):'wrong');dispatch({type:'answer',player:i,id:q.id,value:v,now});}
 useEffect(()=>{locked.current=null;},[q?.id]);
 return <section className={'ftf-player ftf-p'+i} style={style} aria-label={'Player '+(i+1)}>
 <header className="ftf-head"><div className="ftf-identity"><CharacterPortrait id={character}/><div><small>PLAYER {i+1}</small><strong>{battleCharacter(character)?.name}</strong></div></div><div className="ftf-tally"><small>正解数</small><b key={p.correct}>{p.correct}</b></div><div className="ftf-combo"><small>COMBO</small><b>{p.streak} <span>✦</span></b></div><div className={'ftf-time '+(state.left<=10000?'urgent':'')}><small>TIME LEFT</small><b className="ftf-clock">{clock(state.left)}</b></div></header>
 {finished?<div className="ftf-result"><small>FACE-TO-FACE CHALLENGE</small><CharacterPortrait id={character} className="ftf-result-portrait"/><h2>{win}</h2><strong className="ftf-score">{p.correct} <small>正解</small></strong><p>回答 {p.correct+p.wrong.length} 問 · 不正解 {p.wrong.length} 問</p><div className="ftf-review"><h3>間違えた単語</h3>{p.wrong.length?p.wrong.map(({q,value},j)=><div key={j}><b>{q.word}</b> {q.meaning}<small>選択：{value}</small></div>):<p>間違えた単語はありません。</p>}</div></div>:!q?<div className="ftf-result"><h2>全問終了！</h2><p>相手の終了を待ちましょう。</p></div>:<>
 <div key={q.id} className={'ftf-question '+(p.feedback?(p.feedback.correct?'is-correct':'is-wrong'):'')}><div className="ftf-question-top"><span>QUESTION {String(p.index+1).padStart(2,'0')}</span><span>{q.format==='en-ja'?'EN → JP':'JP → EN'}</span></div><div className="ftf-progress"><i style={{width:(state.left/state.duration*100)+'%'}}/></div>
 <div className="ftf-question-body"><div className="ftf-prompt"><small>◆ VOCABULARY CHALLENGE ◆</small><p className="ftf-instruction">{q.format==='en-ja'?'この単語の意味は？':'意味に合う英単語は？'}</p><h2>{q.format==='en-ja'?q.word:q.meaning}</h2>{q.format==='en-ja'&&q.prompt.split('\n').length>2&&<p className="ftf-definition">{q.definition}</p>}</div>{q.image&&<Picture key={q.id} src={q.image}/>}</div>
 {p.feedback&&<div role="status" className={'ftf-feedback '+(p.feedback.correct?'good':'bad')}><strong>{p.feedback.correct?'✓ CORRECT!':'× 不正解'}</strong><span>{p.feedback.correct?(p.streak>=3?p.streak+' COMBO!':'正解！ +1'):'正解：'+q.answers[0]}</span>{p.feedback.correct&&<div className="ftf-sparks" aria-hidden="true">{Array.from({length:8},(_,k)=><i key={k} style={{'--angle':(k*45)+'deg'}}/> )}</div>}</div>}</div>
 <div className="ftf-options" key={'opts-'+q.id}>{options.map((v,j)=><button key={v} disabled={!!p.feedback||state.phase!=='play'} className={'ftf-choice ftf-choice-'+j+' '+(p.feedback?(normalize(v)===normalize(q.answers[0])?'good':v===p.feedback.value?'bad':'dim'):'')} onClick={()=>answer(v)}><span>{'ABCD'[j]}</span><b className={v.length>32?'very-long':v.length>17?'long':''}>{v}</b></button>)}</div></>}
 </section>;
}
export default function FaceToFaceBattle({records,onClose,sound=true}){
 const [level,setLevel]=useState('B1'),[pos,setPos]=useState('all'),[topic,setTopic]=useState('all'),[format,setFormat]=useState('en-ja'),[minutes,setMinutes]=useState(3),[error,setError]=useState('');
 const [state,dispatch]=useReducer(reducer,initial);
 const [muted,setMuted]=useState(!sound),[characters,setCharacters]=useState(['owl','fox']);
 const rootRef=useRef(null),lastCue=useRef('');
 function play(kind){if(!muted){unlockBattleAudio();battleSound(kind);}}
 useEffect(()=>{const cue=state.phase==='finished'?'finish':state.phase==='play'&&state.left>0&&state.left<=5000?'tick-'+Math.ceil(state.left/1000):'';if(cue&&cue!==lastCue.current&&!muted)battleSound(cue==='finish'?'finish':'tick');lastCue.current=cue;},[state.phase,state.left,muted]);
 const [size,setSize]=useState(()=>({w:window.innerWidth,h:window.innerHeight}));
 useEffect(()=>{const resize=()=>{const el=rootRef.current;if(el)setSize({w:el.clientWidth,h:el.clientHeight});};resize();const ro=typeof ResizeObserver!=='undefined'?new ResizeObserver(resize):null;if(rootRef.current)ro?.observe(rootRef.current);window.addEventListener('resize',resize);return()=>{ro?.disconnect();window.removeEventListener('resize',resize);};},[]);
 useEffect(()=>{if(state.phase!=='play')return;const id=setInterval(()=>dispatch({type:'tick',now:performance.now()}),100);return()=>clearInterval(id);},[state.phase]);
 const available=useMemo(()=>records.filter(r=>(level==='all'||r.cefrHeadword===level)&&(pos==='all'||bookPos(r.partOfSpeech).kind===pos)&&(topic==='all'||bookTopicMatches(r,topic))).length,[records,level,pos,topic]);
 function start(){setError('');const deck=makeDeck(records,{level,format,pos,topic});if(deck.length<4){setError('有効な4択問題が不足しています。範囲を広げてください。');return;}play('start');dispatch({type:'start',deck,duration:minutes*60000,now:performance.now()});}
 const exit=()=>{if(state.phase==='play'||state.phase==='paused'){if(!window.confirm('対戦を終了して戻りますか？'))return;}onClose();};
 const landscape=size.w>=size.h,mid=48,half=(size.w-mid)/2;
 const playerStyle=i=>({width:size.h,height:half,left:i===0?half/2:size.w-half/2,top:size.h/2,transform:'translate(-50%,-50%) rotate('+(i===0?90:-90)+'deg)'});
 return createPortal(<div ref={rootRef} className="ftf-root ftf-premium">
 {state.phase==='setup'?<main className="ftf-setup"><div className="ftf-setup-top"><button className="ftf-back" onClick={()=>{play('answer');onClose();}}>← 対戦メニュー</button><button className="ftf-back" onClick={()=>{if(muted){unlockBattleAudio();battleSound('answer');}setMuted(!muted);}}>♪ {muted?'OFF':'ON'}</button></div><small>VOCADASH / FRIENDS ARENA</small><h1>Face-to-Face <span>対面チャレンジ</span></h1><p>1台のiPadで向かい合って、語彙力を競おう。</p><div className="ftf-character-select">{characters.map((id,i)=><label key={i}><CharacterPortrait id={id}/><div><small>PLAYER {i+1}</small><select aria-label={'Player '+(i+1)+' キャラクター'} value={id} onChange={e=>{play('answer');setCharacters(prev=>prev.map((v,j)=>j===i?e.target.value:v));}}>{BATTLE_CHARACTERS.map(ch=><option key={ch.id} value={ch.id}>{ch.name}</option>)}</select></div></label>)}</div><div className="ftf-setup-grid" onChange={()=>play('answer')}><label>CEFRレベル<select value={level} onChange={e=>setLevel(e.target.value)}>{levels.map(l=><option key={l} value={l}>{l==='all'?'全レベル':l}</option>)}</select></label><label>品詞<select value={pos} onChange={e=>setPos(e.target.value)}>{[['all','全品詞'],['noun','名詞'],['verb','動詞'],['adjective','形容詞'],['adverb','副詞'],['phrase','熟語・句']].map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><label>テーマ<select value={topic} onChange={e=>setTopic(e.target.value)}>{BOOK_TOPICS.some(([v])=>v==='all')?null:<option value="all">すべて</option>}{BOOK_TOPICS.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><label>出題形式<select value={format} onChange={e=>setFormat(e.target.value)}>{formats.map(([v,n])=><option key={v} value={v}>{n}</option>)}</select></label><label>制限時間<select value={minutes} onChange={e=>setMinutes(Number(e.target.value))}>{[1,3,5].map(n=><option key={n} value={n}>{n}分</option>)}</select></label></div><p>対象語義：{available.toLocaleString()}件 · 正解数で勝負 · 学習記録には反映されません</p>{error&&<p role="alert">{error}</p>}<button className="ftf-start" onClick={start} disabled={!landscape||available<4}>対戦スタート →</button>{!landscape&&<p>端末を横向きにしてください。</p>}</main>:<>{landscape?<><Player i={0} state={state} dispatch={dispatch} style={playerStyle(0)} character={characters[0]} play={play}/><Player i={1} state={state} dispatch={dispatch} style={playerStyle(1)} character={characters[1]} play={play}/><aside className="ftf-divider" style={{width:mid}}><span className="ftf-vs">VS</span><button aria-label={muted?'効果音オン':'効果音オフ'} title={muted?'効果音オン':'効果音オフ'} onClick={()=>{if(muted){unlockBattleAudio();battleSound('answer');}setMuted(!muted);}}>{muted?'♪×':'♪'}</button>{state.phase==='finished'?<><button aria-label="もう一度" title="もう一度" onClick={()=>{play('answer');dispatch({type:'reset'});}}>↻</button><button aria-label="終了" onClick={exit}>×</button></>:<><button aria-label={state.phase==='paused'?'再開':'一時停止'} title={state.phase==='paused'?'再開':'一時停止'} onClick={()=>{play('answer');dispatch({type:state.phase==='paused'?'resume':'pause',now:performance.now()});}}>{state.phase==='paused'?'▶':'Ⅱ'}</button><button aria-label="対戦終了" title="対戦終了" onClick={()=>{if(window.confirm('対戦を終了しますか？')){play('answer');dispatch({type:'finish'});}}}>■</button></>}<span>VS</span></aside>{state.phase==='paused'&&<div className="ftf-paused" role="status">一時停止中</div>}</>:<main className="ftf-setup"><h2>横向きにしてください</h2><p>対面チャレンジは横画面でプレイします。</p><button className="ftf-back" onClick={exit}>終了</button></main>}</>}
 </div>,document.body);
}
