import React,{useEffect,useState} from 'react';
import BattleRelationBadge from './BattleRelationBadge.jsx';
import {normalize} from '../lib/quiz/engine.js';
import {reviewChoices} from '../lib/faceToFaceReview.js';
import {createGemGame,gemStep,gemLanding,GEM_COLS,GEM_ROWS} from '../lib/gemCascade.js';
import './FaceToFacePostBattle.css';

export function FaceReview({player,send,play}){
 const {wrong,post}=player,{index,feedback}=post,entry=wrong[index],q=entry?.q;
 const handleAnswer=value=>{
  if(feedback)return;
  play(q.answers.some(a=>normalize(a)===normalize(value))?'correct':'wrong');
  send('post-answer',{id:q.id,value});
 };
 return <div className="ftf-post ftf-relearn">
  <div className="ftf-post-head"><button className="ftf-review-toggle" onClick={()=>send('post-score')}>← スコア</button><strong>REVIEW</strong><span>{index}/{wrong.length} 完了</span></div>
  <div className="ftf-review-progress" role="progressbar" aria-label="復習進捗" aria-valuenow={index} aria-valuemin={0} aria-valuemax={wrong.length}><i style={{width:(index/wrong.length*100)+'%'}}/></div>
  {q?<div className="ftf-relearn-body">
   <div className="ftf-relearn-prompt">{q.bonus?<BattleRelationBadge format={q.format}/>:<small>{q.format==='en-ja'?'英語 → 日本語':'日本語 → 英語'}</small>}<h3>{q.bonus?q.prompt:q.format==='en-ja'?q.word:q.meaning}</h3>{q.format==='en-ja'&&q.prompt?.split('\n').length>2&&q.definition&&<p>{q.definition}</p>}</div>
   <div className="ftf-relearn-options">{reviewChoices(q,index).map(v=>{
    const right=q.answers.some(a=>normalize(a)===normalize(v));
    return <button key={v} disabled={!!feedback} className={feedback?(right?'good':v===feedback.value?'bad':''):''} onClick={()=>handleAnswer(v)}>{v}</button>;
   })}</div>
   {feedback?<div className={'ftf-relearn-feedback '+(feedback.correct?'good':'bad')} role="status"><div><strong>{feedback.correct?'✓ 正解！':'もう一度チャレンジ！'}</strong><small>正解：{q.answers[0]} ／ 対戦時：{entry.value}</small>{q.bonus&&<small>{q.word}：{q.meaning}</small>}</div><button onClick={()=>send('post-next')}>{feedback.correct?(index+1===wrong.length?'復習完了':'次の問題 →'):'もう一度'}</button></div>:<p className="ftf-relearn-hint">対戦中に間違えた問題にもう一度挑戦！</p>}
  </div>:<div className="ftf-relearn-done"><span aria-hidden="true">✓</span><h2>復習完了！</h2><p>間違えた {wrong.length} 問をすべて正解しました。</p><button onClick={()=>send('post-open-puzzle')}>Gem Cascade で遊ぶ →</button><button className="ftf-review-toggle" onClick={()=>send('post-score')}>スコアに戻る</button></div>}
 </div>;
}
const marks=['','◆','●','▲','✦'];
function Gem({value,ghost=false}){
 return <span aria-hidden="true" className={'ftf-gem gem-'+value+(ghost?' ghost':'')}>{marks[value]}</span>;
}
export function WaitingPuzzle({send,perfect}){
 const [game,setGame]=useState(createGemGame);
 const move=type=>setGame(g=>gemStep(g,type));
 useEffect(()=>{
  if(game.status!=='playing')return;
  const id=setInterval(()=>setGame(g=>gemStep(g,'tick')),Math.max(220,750-game.cleared*9));
  return()=>clearInterval(id);
 },[game.status,game.cleared]);
 useEffect(()=>{
  const pause=()=>{if(document.hidden)setGame(g=>gemStep(g,'pause'));};
  document.addEventListener('visibilitychange',pause);
  return()=>document.removeEventListener('visibilitychange',pause);
 },[]);
 const landing=gemLanding(game.board,game.piece);
 const playing=game.status==='playing';
 const action=game.status==='ready'?'start':game.status==='paused'?'resume':game.status==='over'?'restart':'pause';
 function key(e){
  const moveType={ArrowLeft:'left',ArrowRight:'right',ArrowDown:'drop',' ':'drop'}[e.key];
  if(playing&&moveType&&e.target===e.currentTarget){e.preventDefault();move(moveType);}
 }
 return <div className="ftf-post ftf-gem-game" tabIndex={0} onKeyDown={key} aria-label="Gem Cascade 落ちものパズル">
  <div className="ftf-post-head"><button className="ftf-review-toggle" onClick={()=>send('post-score')}>← スコア</button><strong>GEM CASCADE</strong><span>{perfect?'全問正解！':'復習完了！'}</span></div>
  <div className="ftf-gem-main">
   <div className="ftf-gem-board" style={{'--cols':GEM_COLS,'--rows':GEM_ROWS}} aria-label="パズル盤面">
    {game.board.flatMap((row,r)=>row.map((v,c)=>{
     const live=game.status!=='over'&&game.piece.r===r&&game.piece.c===c;
     const ghost=!v&&!live&&playing&&landing===r&&game.piece.c===c;
     return <div className="ftf-gem-cell" key={r+'-'+c}><Gem value={live||ghost?game.piece.color:v} ghost={ghost}/></div>;
    }))}
    {game.status!=='playing'&&<div className="ftf-gem-overlay"><strong>{game.status==='over'?'GAME OVER':game.status==='paused'?'PAUSE':'READY?'}</strong><button onClick={()=>move(action)}>{game.status==='over'?'もう一度':game.status==='paused'?'再開':'スタート'}</button></div>}
   </div>
   <div className="ftf-gem-side">
    <div className="ftf-gem-stats"><div><small>PUZZLE SCORE</small><b>{game.score}</b></div><div><small>NEXT</small><Gem value={game.next}/></div></div>
    <p>同じ模様の石を上下左右に4個以上つなげて消そう！</p>
    <div className="ftf-gem-controls"><button disabled={!playing} aria-label="左へ移動" onClick={()=>move('left')}>◀</button><button disabled={!playing} aria-label="右へ移動" onClick={()=>move('right')}>▶</button><button className="ftf-gem-drop" disabled={!playing} onClick={()=>move('drop')}>▼ 落とす</button></div>
    <button className="ftf-review-toggle" onClick={()=>move(action)}>{playing?'一時停止':game.status==='paused'?'再開':game.status==='over'?'リスタート':'開始'}</button>
    <small className="ftf-gem-note">対戦得点には加算されません。</small>
   </div>
  </div>
 </div>;
}
