import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Avatar,BattleResults,BattleTheater} from './BattleTheater.jsx';
import {unlockBattleAudio,battleSound} from '../lib/battleSound.js';
import {buildQuestions,shuffle,normalize} from '../lib/quiz/engine.js';
import {bookTopicMatches,bookPos,BOOK_TOPICS} from '../lib/vocaSheet.js';
import {createRoom,joinRoom,leaveRoom,startRound,submitRound,shouldReveal,reveal,publicRoom,MAX_PLAYERS,ROUND_MS} from '../lib/battleRoom.js';
import {loadPeer,roomCode,peerRoomId} from '../lib/battlePeer.js';
import './VocaBattle.css';
import {meaningQuestions} from '../lib/meaningQuestions.js';
const levels=['all','A1','A2','B1','B2','C1','C2'];
const posList=[['all','全品詞'],['noun','名詞'],['verb','動詞'],['adjective','形容詞'],['adverb','副詞'],['phrase','熟語・句'],['other','その他']];
const fmt={'ja-en':'日本語 → 英語','en-ja':'英語 → 日本語',spelling:'スペリング',definition:'英英定義',cloze:'例文穴埋め'};
const errText=e=>e?.type==='peer-unavailable'?'ルームが見つかりません。コードとホストの接続を確認してください。':e?.type==='unavailable-id'?'コードが重複しました。もう一度作成してください。':'通信に失敗しました。ネットワークを確認して再試行してください。';
export default function VocaBattle({records,onClose,onFeedback,sound=true}){
 const [name,setName]=useState(''),[code,setCode]=useState(''),[level,setLevel]=useState('B1'),[topic,setTopic]=useState('all'),[pos,setPos]=useState('all'),[count,setCount]=useState(10),[kind,setKind]=useState('mixed'),[view,setView]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[host,setHost]=useState(false),[pending,setPending]=useState(null),[remaining,setRemaining]=useState(0),[copied,setCopied]=useState(false);
 const [hostMode,setHostMode]=useState('player'),[projection,setProjection]=useState(false),[popup,setPopup]=useState(null),[muted,setMuted]=useState(!sound);
 const popupRef=useRef(null),muteRef=useRef(!sound),cueRef=useRef({phase:'',round:-1,seconds:-1,count:0});
 const play=kind=>{if(!muteRef.current)battleSound(kind);};
 const peer=useRef(null),connection=useRef(null),peers=useRef(new Map()),room=useRef(null),deadline=useRef(0),active=useRef(true),generation=useRef(0),feedbackRound=useRef(-1),lastRound=useRef(-2),timer=useRef(null),hostRef=useRef(false);
 const pool=useMemo(()=>records.filter(s=>(level==='all'||s.cefrHeadword===level)&&(topic==='all'||bookTopicMatches(s,topic))&&(pos==='all'||bookPos(s.partOfSpeech).kind===pos)),[records,level,topic,pos]);
 function receive(state){
  if(!state||!['lobby','question','reveal','finished'].includes(state.phase))return;
  deadline.current=performance.now()+Math.max(0,Number(state.remainingMs)||0);setRemaining(Math.max(0,Number(state.remainingMs)||0));
  if(lastRound.current!==state.round){lastRound.current=state.round;setPending(null);}setView(state);setBusy(false);
  const old=cueRef.current;
  if(state.phase==='lobby'&&state.players.length>old.count)play('join');
  if(state.phase==='question'&&(old.round!==state.round||old.phase!=='question'))play('start');
  if(state.phase==='reveal'&&feedbackRound.current!==state.round){feedbackRound.current=state.round;const self=state.players.find(p=>p.id===state.selfId);play(!self?'reveal':state.ownAnswer?.correct?(self.streak>=3?'combo':'correct'):'wrong');}
  if(state.phase==='finished'&&old.phase!=='finished')play('finish');
  cueRef.current={phase:state.phase,round:state.round,seconds:state.round===old.round?old.seconds:-1,count:state.players.length};
 }
 function broadcast(){
  const r=room.current;if(!r)return;
  receive(publicRoom(r,r.hostId));
  for(const [id,c] of peers.current){if(c.open)try{c.send({type:'state',state:publicRoom(r,id)});}catch{}}
 }
 function check(){const r=room.current;if(r&&shouldReveal(r)){reveal(r);broadcast();}}
 function closeProjection(){try{popupRef.current?.close();}catch{}popupRef.current=null;setPopup(null);setProjection(false);}
 function openProjection(){unlockBattleAudio();if(popupRef.current&&!popupRef.current.closed){popupRef.current.focus();return;}let w;try{w=window.open('','VocaBattleTheater','popup,width=1280,height=800');}catch{}if(!w){setProjection(true);return;}try{const d=w.document;d.title='Voca Battle Theater';d.documentElement.lang='ja';d.body.replaceChildren();d.body.style.cssText='margin:0;background:#102b23;overflow:hidden;font-family:system-ui,sans-serif';for(const n of document.querySelectorAll('style,link[rel="stylesheet"]'))d.head.appendChild(n.cloneNode(true));const root=d.createElement('div');root.id='vb-project-root';d.body.appendChild(root);popupRef.current=w;setPopup(root);}catch{try{w.close();}catch{}setProjection(true);}}
 function clean(){
  generation.current++;clearTimeout(timer.current);timer.current=null;
  for(const c of peers.current.values())try{c.close();}catch{}
  peers.current.clear();try{connection.current?.close();peer.current?.destroy();}catch{}
  connection.current=null;peer.current=null;room.current=null;hostRef.current=false;try{popupRef.current?.close();}catch{}popupRef.current=null;
 }
 useEffect(()=>{active.current=true;const id=setInterval(()=>{if(hostRef.current)check();const rem=Math.max(0,deadline.current-performance.now());setRemaining(rem);const c=cueRef.current,s=Math.ceil(rem/1000);if(c.phase==='question'&&s>0&&s<=5&&c.seconds!==s){c.seconds=s;play('tick');}if(popupRef.current?.closed){popupRef.current=null;setPopup(null);}},160);return()=>{active.current=false;clearInterval(id);clean();};},[]);
 function reset(){closeProjection();clean();cueRef.current={phase:'',round:-1,seconds:-1,count:0};setView(null);setHost(false);setBusy(false);setPending(null);setError('');feedbackRound.current=-1;lastRound.current=-2;}
 function fail(message){closeProjection();clean();setBusy(false);setError(message);setHost(false);setView(null);}
 async function open(asHost){
  if(busy)return;unlockBattleAudio();const playerName=name.trim().slice(0,20),joinCode=code.toUpperCase().replace(/[^A-Z2-9]/g,'');
  if(!playerName){setError('ニックネームを入力してください。');return;}
  if(!asHost&&!/^[A-HJ-NP-Z2-9]{8}$/.test(joinCode)){setError('8文字のルームコードを入力してください。');return;}
  if(asHost&&pool.length<4){setError('学習範囲を広げてください。');return;}
  setBusy(true);setError('');setHost(asHost);hostRef.current=asHost;const gen=++generation.current;const valid=()=>active.current&&gen===generation.current;
  try{
   const Peer=await loadPeer();if(!valid())return;
   const roomId=asHost?roomCode():joinCode;
   const instance=asHost?new Peer(peerRoomId(roomId),{debug:0}):new Peer({debug:0});peer.current=instance;
   timer.current=setTimeout(()=>{if(valid())fail('接続に時間がかかっています。ルームコードや学校の通信制限を確認してください。');},20000);
   instance.on('error',e=>{if(valid())fail(errText(e));});
   instance.on('disconnected',()=>{if(valid())setError('接続サーバーから切断されました。対戦が続行できない場合は作り直してください。');});
   if(asHost){
    instance.on('open',()=>{if(!valid())return;clearTimeout(timer.current);const r=createRoom(roomId,playerName,'host',hostMode);r.settings={level,topic,pos,count,kind};room.current=r;setCode(roomId);broadcast();});
    instance.on('connection',c=>{
     if(!valid())return;let joined=false;const id=c.peer;const admissionTimer=setTimeout(()=>{if(!joined)c.close();},8000);
     c.on('data',msg=>{
      if(!valid()||!room.current||!msg||typeof msg!=='object')return;
      const r=room.current;
      if(!joined){
       if(msg.type!=='join')return;
       if(!joinRoom(r,id,msg.name)){try{c.send({type:'reject',message:'満員か、すでに対戦が始まっています。'});}catch{}setTimeout(()=>c.close(),350);return;}
       joined=true;clearTimeout(admissionTimer);peers.current.set(id,c);broadcast();return;
      }
      if(msg.type==='answer'&&submitRound(r,id,msg.round,msg.choice)){if(shouldReveal(r))reveal(r);broadcast();}
     });
     const disconnect=()=>{clearTimeout(admissionTimer);if(!valid()||!joined||!room.current||peers.current.get(id)!==c)return;peers.current.delete(id);leaveRoom(room.current,id);if(shouldReveal(room.current))reveal(room.current);broadcast();};
     c.on('close',disconnect);c.on('error',disconnect);
    });
   }else{
    instance.on('open',()=>{if(!valid())return;const c=instance.connect(peerRoomId(roomId),{reliable:true,serialization:'json'});connection.current=c;
     c.on('open',()=>{if(valid())c.send({type:'join',name:playerName});});
     c.on('data',msg=>{if(!valid()||!msg)return;if(msg.type==='reject'){fail(msg.message||'参加できません。');return;}if(msg.type==='state'){clearTimeout(timer.current);receive(msg.state);}});
     c.on('close',()=>{if(valid())fail('ホストとの接続が終了しました。もう一度参加してください。');});
     c.on('error',()=>{if(valid())fail('ホストとの通信に失敗しました。');});
    });
   }
  }catch(e){if(valid())fail(e.message||'接続できません。');}
 }
 function start(){
  const r=room.current;if(!r||r.phase!=='lobby'||busy)return;
  setError('');
  const sample=shuffle(pool).slice(0,Math.min(pool.length,Math.max(100,count*8)));
  const bank=[...meaningQuestions(sample,records),...buildQuestions(sample,[],{audioAvailable:false,choiceRecords:records}).questions].filter(q=>q.options?.length===4&&Object.hasOwn(fmt,q.format)&&(kind==='mixed'||q.format===kind));
  const used=new Set();const chosen=[];
  for(const q of shuffle(bank)){if(used.has(q.wordId))continue;const correct=q.options.findIndex(o=>q.answers.some(a=>normalize(o)===normalize(a)));if(correct<0)continue;used.add(q.wordId);chosen.push({prompt:q.prompt,options:q.options,correct,format:q.format,word:q.answers[0],meaning:q.translation||''});if(chosen.length>=count)break;}
  if(chosen.length<count){setError('指定した問題数に足りません（'+chosen.length+'問）。範囲を広げるか、問題数を減らしてください。');return;}
  r.questions=chosen;if(startRound(r))broadcast();
 }
 function answer(choice){
  if(!view||!view.players.some(p=>p.id===view.selfId)||view.phase!=='question'||view.players.find(p=>p.id===view.selfId)?.answered||pending!==null||remaining<=0)return;
  unlockBattleAudio();play('answer');if(host){if(submitRound(room.current,room.current.hostId,view.round,choice)){setPending(choice);if(shouldReveal(room.current))reveal(room.current);broadcast();}}
  else if(connection.current?.open){setPending(choice);try{connection.current.send({type:'answer',round:view.round,choice});}catch{setPending(null);setError('回答を送信できませんでした。');}}
 }
 const me=view?.players.find(p=>p.id===view.selfId),answered=!!me?.answered||pending!==null,phase=view?.phase,seconds=Math.ceil(remaining/1000);
 const copy=async()=>{try{await navigator.clipboard.writeText(view.code);setCopied(true);setTimeout(()=>setCopied(false),1600);}catch{setError('コードを手動でコピーしてください。');}};
 const selectedTopic=BOOK_TOPICS.find(([id])=>id===view?.settings?.topic)?.[1]||'全テーマ';
 const playerList=view?.players||[];
 const next=()=>{unlockBattleAudio();if(room.current&&startRound(room.current))broadcast();};
 const theaterHost=host&&view?.hostMode==='theater';
 const toggleSound=()=>{unlockBattleAudio();muteRef.current=!muteRef.current;setMuted(muteRef.current);if(!muteRef.current)play('answer');};
 return <section className={"vb-shell"+(view&&phase!=="lobby"?" vb-active":"")+(theaterHost?" vb-host-mode":"")} aria-label="Voca Battle">
  <header className="vb-header"><div><small>VOCADASH / FRIENDS ARENA</small><h1><span>✦</span> Voca Battle</h1><p>友達と競いながら、英語力を伸ばす。</p></div><div className="vb-header-actions"><button className="vb-quiet" onClick={toggleSound} aria-pressed={!muted}>{muted?"♪ OFF":"♫ ON"}</button>{host&&view&&<button className="vb-quiet" onClick={openProjection}>▣ 投影画面</button>}<button className="vb-quiet" onClick={()=>{closeProjection();clean();onClose();}}>← 学習に戻る</button></div></header>
  {error&&<div className="vb-error" role="alert">{error}</div>}
  {!view?<div className="vb-setup"><div className="vb-nickname"><label>ニックネーム<input maxLength={20} value={name} onChange={e=>setName(e.target.value)} placeholder="例：Dash" autoComplete="off"/></label><small>本名ではなくニックネームを使ってください。</small></div><div className="vb-setup-grid"><article><div className="vb-kicker">01 / HOST</div><h2>ルームを作る</h2><p>学習範囲を決めて、最大6人で対戦。</p><div className="vb-host-picker" role="group" aria-label="ホストの参加方法"><button aria-pressed={hostMode==="player"} onClick={()=>setHostMode("player")}><b>✦ Player Host</b><small>自分も対戦する</small></button><button aria-pressed={hostMode==="theater"} onClick={()=>setHostMode("theater")}><b>▣ Theater Host</b><small>司会・投影のみ（6人＋司会）</small></button></div><div className="vb-fields"><label>レベル<select value={level} onChange={e=>setLevel(e.target.value)}>{levels.map(x=><option key={x} value={x}>{x==='all'?'全レベル':x}</option>)}</select></label><label>テーマ<select value={topic} onChange={e=>setTopic(e.target.value)}>{BOOK_TOPICS.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>品詞<select value={pos} onChange={e=>setPos(e.target.value)}>{posList.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>出題形式<select value={kind} onChange={e=>setKind(e.target.value)}><option value="mixed">ミックス4択</option>{Object.entries(fmt).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div><div className="vb-counts">{[10,20,30].map(n=><button key={n} aria-pressed={count===n} onClick={()=>setCount(n)}>{n}問</button>)}</div><p className="vb-muted">対象 {pool.length.toLocaleString()} 語義 · 1問20秒</p><button className="vb-primary" disabled={busy||!name.trim()||pool.length<4} onClick={()=>open(true)}>ルームを作成 →</button></article><article><div className="vb-kicker">02 / JOIN</div><h2>友達のルームに参加</h2><p>ホストから8文字のコードを受け取ろう。</p><label>ルームコード<input className="vb-code-input" value={code} onChange={e=>setCode(e.target.value.toUpperCase().replace(/[^A-Z2-9]/g,'').slice(0,8))} placeholder="ABCDEFGH" maxLength={8} autoComplete="off"/></label><button className="vb-primary" disabled={busy||!name.trim()||code.length!==8} onClick={()=>open(false)}>参加する →</button><div className="vb-rule"><b>正解 1,000点 ＋ スピード最大500点</b><span>全員が同じ問題・同じ選択肢。正解数と得点で順位を競います。</span></div></article></div>{busy&&<p role="status">接続中… <button onClick={reset}>キャンセル</button></p>}<p className="vb-muted">試験提供：外部のPeerJS Cloudで接続を仲介し、ブラウザ間で通信します。ホストの画面を開いたままにしてください。学校のネットワークによっては接続できない場合があります。</p></div>:
  <div className="vb-game">
   <div className="vb-roomline"><span>ROOM <strong>{view.code}</strong> <button onClick={copy}>{copied?'コピー済み':'コピー'}</button></span><span>{view.settings?.level==='all'?'全レベル':view.settings?.level} · {selectedTopic}</span><span>{theaterHost?"THEATER HOST":host?"PLAYER HOST":"PLAYER"} · {me?.name||view.hostName}</span></div>
   {theaterHost?<><BattleTheater view={view} remaining={remaining} onStart={start} onNext={next}/>{phase==="finished"&&<button className="vb-primary vb-theater-again" onClick={reset}>新しいルームを作る →</button>}</>:phase==='lobby'?<div className="vb-lobby"><h2>友達を待っています</h2><p>このコードを共有してください。2〜6人でスタートできます。</p><div className="vb-big-code">{view.code}</div><div className="vb-playergrid">{Array.from({length:MAX_PLAYERS},(_,i)=>{const p=playerList[i];return <div className={p?'vb-seat filled':'vb-seat'} key={i}>{p?<Avatar p={p}/>:<span>＋</span>}<strong>{p?p.name:'空席'}</strong><small>{p?(p.id==='host'?'HOST':'READY'):'参加待ち'}</small></div>})}</div><div className="vb-footer"><button className="vb-quiet" onClick={reset}>退出</button><b>{playerList.length} / 6 人</b>{host?<button className="vb-primary" disabled={playerList.length<2} onClick={start}>対戦スタート →</button>:<span>ホストの開始を待っています</span>}</div></div>:phase==='finished'?<BattleResults view={view} onReset={reset}/>:<div className="vb-round-grid"><main className={"vb-question"+(phase==="reveal"?(view.ownAnswer?.correct?" vb-win":" vb-miss"):"")} key={view.round}><div className="vb-round-top"><span>{fmt[view.question?.format]||'4択クイズ'}</span><b>QUESTION {view.round+1} / {view.total}</b><strong className={seconds<=5&&phase==="question"?"urgent vb-urgent":""}>{phase==='question'?seconds+'s':'RESULT'}</strong></div><div className="vb-timer"><i style={{width:(phase==='question'?remaining/ROUND_MS*100:0)+'%'}}/></div><h2>{view.question?.prompt}</h2><div className="vb-options">{view.question?.options.map((o,i)=><button key={i} disabled={phase!=='question'||answered||remaining<=0} className={phase==='reveal'?(view.question.correct===i?'correct':view.ownAnswer?.choice===i?'wrong':''):pending===i?'selected':''} onClick={()=>answer(i)}><b>{'ABCD'[i]}</b><span>{o}</span></button>)}</div>{phase==='question'?<div className="vb-status">{answered?'回答済み！ みんなの回答を待っています。':'正解を1つ選んでください。'}</div>:<div className={'vb-reveal '+(view.ownAnswer?.correct?'success':'')}><div><strong>{view.ownAnswer?.correct?'正解！ ＋'+view.ownAnswer.points+' pt'+(me?.streak>=2?" · "+me.streak+" COMBO!":""):view.ownAnswer?'正解を確認しよう':'時間切れ・未回答'}</strong><p>{view.question?.word} · {view.question?.meaning}</p></div>{host?<button className="vb-primary" onClick={next}>{view.round+1===view.total?'結果を見る':'次の問題 →'}</button>:<span>次の問題を待っています</span>}</div>}</main><aside className="vb-ranks"><h3>LIVE RANKING</h3><p>{playerList.filter(p=>p.answered).length} / {playerList.filter(p=>p.connected).length} 回答</p>{playerList.map((p,i)=><div key={p.id} className={p.id===view.selfId?'me':''}><b>{i+1}</b><span><strong>{p.name}</strong><small>{p.connected?(p.answered?'回答済み':'回答中'):'切断'} · {p.correct}正解 {p.streak>=2?" · "+p.streak+" COMBO":""}</small></span><strong>{p.score.toLocaleString()}</strong></div>)}</aside></div>}
  </div>}
  {host&&view&&projection&&<div className="vb-inline-project"><BattleTheater view={view} remaining={remaining} onClose={()=>setProjection(false)} onStart={start} onNext={next}/></div>}
  {host&&view&&popup&&createPortal(<BattleTheater view={view} remaining={remaining} projected onClose={closeProjection}/>,popup)}
 </section>;
}
