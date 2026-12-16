import BattleRelationBadge,{relationKind} from './BattleRelationBadge.jsx';
import {comboTitle} from '../lib/battleCombo.js';
import React,{useEffect,useRef} from 'react';
import {MAX_PLAYERS,ROUND_MS,resultRows} from '../lib/battleRoom.js';
import {CharacterPortrait} from './BattleCharacterPicker.jsx';
import {battleCharacter} from '../lib/battleCharacters.js';
const colors=['#7ec9a0','#80bce7','#eac079','#ce9fe4','#f0968e','#8ad8d5'];
const avatars=['✦','❋','◆','●','▲','☀'];
export function Avatar({p}){if(battleCharacter(p.characterId))return <span className="vb-avatar vb-avatar-character" style={{"--player":colors[p.seat%6]||colors[0]}}><CharacterPortrait id={p.characterId}/></span>;return <span className="vb-avatar" style={{'--player':colors[p.seat%6]||colors[0]}} aria-hidden="true">{avatars[p.seat%6]||'✦'}</span>;}
const pct=n=>Number(n.toFixed(1)).toLocaleString()+'%';
export function BattleResults({view,onReset,projected=false}){
 const rows=resultRows(view.players,view.total),points=rows.filter(p=>p.pointRank===1),accuracy=rows.filter(p=>p.accuracyRank===1),me=rows.find(p=>p.id===view.selfId);
 const winnerNames=p=>p.map(x=>x.name).join(' / ');
 return <div className={'vb-results'+(projected?' vb-projected-results':'')}>
  <div className="vb-confetti" aria-hidden="true">{Array.from({length:30},(_,i)=><i key={i} style={{'--x':(i*37%100)+'%','--delay':(i%8*.13)+'s','--c':colors[i%6],'--rot':(i*79)+'deg'}}/>)}</div>
  <div className="vb-result-head"><span>✦ MATCH COMPLETE ✦</span><h2>RESULTS</h2><p>{view.total}問 · {rows.length}人のチャレンジ</p></div>
  <div className="vb-champions">
   <article><span>♛ POINTS CHAMPION</span><div className="vb-champion-avatars">{points.map(p=><Avatar key={p.id} p={p}/>)}</div><b>{winnerNames(points)||'—'}</b><strong>{points[0]?.score.toLocaleString()||'0'} <small>pt</small></strong><em>得点1位{points.length>1?'（同率）':''}</em></article>
   <article><span>◎ ACCURACY CHAMPION</span><div className="vb-champion-avatars">{accuracy.map(p=><Avatar key={p.id} p={p}/>)}</div><b>{winnerNames(accuracy)||'—'}</b><strong>{pct(accuracy[0]?.accuracy||0)}</strong><em>正答率1位{accuracy.length>1?'（同率）':''}</em></article>
  </div>
  {me&&!projected&&<div className="vb-personal"><div><small>YOUR SCORE</small><b>{me.score.toLocaleString()} pt</b><span>{me.pointRank}位</span></div><div><small>ACCURACY</small><b>{pct(me.accuracy)}</b><span>{me.accuracyRank}位</span></div><div><small>正解 / 全問</small><b>{me.correct} / {view.total}</b><span>回答 {me.answeredCount}問</span></div><div><small>BEST COMBO</small><b>{me.bestStreak}</b><span>連続正解</span></div></div>}
  <div className="vb-results-table" role="table" aria-label="対戦結果">
   <div className="vb-result-row vb-table-head" role="row">{['得点順位','プレイヤー','ポイント','正答率 / 順位','正解 / 全問','回答 / 誤答 / 未答','最長コンボ'].map(t=><span key={t} role="columnheader">{t}</span>)}</div>
   {rows.map(p=><div key={p.id} role="row" className={'vb-result-row'+(p.id===view.selfId?' self':'')}><b role="cell" className="vb-ranknum">{p.pointRank===1?'♛ ':''}{p.pointRank}</b><span role="cell" className="vb-result-name"><Avatar p={p}/><strong>{p.name}</strong></span><b role="cell">{p.score.toLocaleString()}</b><span role="cell"><b>{pct(p.accuracy)}</b><small> {p.accuracyRank}位</small></span><span role="cell">{p.correct}/{view.total}</span><span role="cell">{p.answeredCount} / {p.incorrect} / {p.unanswered}</span><span role="cell">{p.bestStreak}</span></div>)}
  </div>
  <small className="vb-result-note">正答率＝正解数 ÷ 全出題数（未回答も含む）。同得点・同正答率は同順位。</small>
  {onReset&&<button className="vb-primary vb-again" onClick={onReset}>もう一度対戦する →</button>}
 </div>;
}
export function BattleTheater({view,remaining,onNext,onStart,onClose,projected=false}){
 const players=[...view.players].sort((a,b)=>a.seat-b.seat),phase=view.phase,show=phase==='reveal',q=view.question,responded=players.filter(p=>p.answered).length,seconds=Math.ceil(remaining/1000);
 return <section className={'vb-theater'+(projected?' vb-projected':'')} aria-label="Battle Theater">
  <header className="vb-theater-head"><div><small>VOCADASH / LIVE ARENA</small><h1><span>✦</span> BATTLE THEATER</h1></div><div className="vb-theater-tag">ROOM <b>{view.code}</b> · {players.length} PLAYERS</div>{onClose&&<button onClick={onClose} className="vb-theater-close">× 閉じる</button>}</header>
  {phase==='finished'?<BattleResults view={view} projected/>:phase==='lobby'?<><div className="vb-theater-lobby"><small>JOIN THE BATTLE</small><strong>{view.code}</strong><p>6桁のルーム番号を入力して参加しよう！</p></div><div className="vb-theater-grid lobby" data-count={MAX_PLAYERS}>{Array.from({length:MAX_PLAYERS},(_,i)=>{const p=players[i];return <div className="vb-screen-seat" key={i}>{p?<><Avatar p={p}/><b>{p.name}</b><small>READY</small></>:<><span>＋</span><small>参加待ち</small></>}</div>})}</div>{onStart&&<button className="vb-primary" disabled={players.length<2} onClick={onStart}>対戦スタート ▶</button>}</>:<>
   <div className={"vb-theater-question"+(q?.bonus?" vb-bonus-round vb-relation-"+relationKind(q.format):"")}><div>{q?.bonus&&relationKind(q.format)?<BattleRelationBadge key={view.round} format={q.format}/>:<small>QUESTION {view.round+1} / {view.total}</small>}<b className={seconds<=5&&!show?'urgent':''}>{show?'ANSWER':seconds+'s'}</b></div><h2>{q?.prompt}</h2><div className="vb-timer"><i style={{width:(show?0:remaining/ROUND_MS*100)+'%'}}/></div></div>
   <div className="vb-theater-grid" data-count={players.length}>{players.map(p=>{const a=show?p.roundAnswer:null;return <article key={p.id} className={'vb-screen-player'+(p.answered?' locked':'')+(show?(a?.correct?' success':' missed'):'')+(a?.combo?' vb-screen-combo':'')} style={{'--player':colors[p.seat%6]}}><header><Avatar p={p}/><div><strong>{p.name}</strong><small>{p.correct} 正解{p.streak>=2?' · '+p.streak+' COMBO':''}</small></div><b>{p.score.toLocaleString()} <small>pt</small></b></header><div className="vb-screen-choices">{q?.options.map((o,i)=><div key={i} className={show?(i===q.correct?'correct':a?.choice===i?'wrong':''):''}><b>{'ABCD'[i]}</b><span>{o}</span></div>)}</div><footer>{a?.combo>0&&<div className={'vb-combo-banner vb-combo-tier-'+(p.streak>=10?10:p.streak>=5?5:3)}><small>{comboTitle(p.streak)}</small><b>{p.streak} COMBO!</b><span>+{a.combo.toLocaleString()} pt</span></div>}{show?(a?.correct?'✓ 正解 +'+a.points+' pt':a?'答えを確認':'未回答'):p.connected?(p.answered?'✓ 回答済み':'考え中…'):'切断'}</footer></article>})}</div>
   <div className="vb-theater-foot"><span>{show?'正解：'+(q?.word||'')+' · '+(q?.meaning||''):responded+' / '+players.length+' 回答済み'}</span>{show&&onNext&&<button className="vb-primary" onClick={onNext}>{view.round+1===view.total?'結果を見る':'次の問題 ▶'}</button>}</div>
  </>}
 </section>;
}
