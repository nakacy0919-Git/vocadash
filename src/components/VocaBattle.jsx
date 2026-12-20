import BattleRelationBadge,{relationKind,relationCue} from './BattleRelationBadge.jsx';
import {comboTitle,comboSound} from '../lib/battleCombo.js';
import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {Avatar,BattleResults,BattleTheater} from './BattleTheater.jsx';
import BattleCharacterPicker,{CharacterPortrait} from './BattleCharacterPicker.jsx';
import {battleCharacter} from '../lib/battleCharacters.js';
import {unlockBattleAudio,battleSound} from '../lib/battleSound.js';
import {buildQuestions,shuffle,normalize} from '../lib/quiz/engine.js';
import {bookTopicMatches,bookPos,BOOK_TOPICS} from '../lib/vocaSheet.js';
import {createRoom,joinRoom,leaveRoom,startRound,submitRound,shouldReveal,reveal,publicRoom,MAX_PLAYERS,ROUND_MS} from '../lib/battleRoom.js';
import {loadPeer,roomCode,peerRoomId,normalizePin,validPin,peerOptions,connectionError} from '../lib/battlePeer.js';
import './VocaBattle.css';
import {bonusIndex,distributeBonuses,onlineBonus} from '../lib/battleBonus.js';
import authored from '../data/quiz-authored.json';
import {meaningQuestions} from '../lib/meaningQuestions.js';
const levels=['all','A1','A2','B1','B2','C1','C2'];
const posList=[['all','全品詞'],['noun','名詞'],['verb','動詞'],['adjective','形容詞'],['adverb','副詞'],['phrase','熟語・句'],['other','その他']];
const fmt={'ja-en':'日本語 → 英語','en-ja':'英語 → 日本語',spelling:'スペリング',definition:'英英定義',cloze:'例文穴埋め'};

import FaceToFaceBattle from './FaceToFaceBattle.jsx';
import TeacherBattleList,{teacherMedia} from './TeacherBattleList.jsx';
import {teacherQuestionCounts} from '../lib/teacherBattle.js';
import LearningImage from './LearningImage.jsx';
import {loadDraftRecords} from '../lib/draftCorpus.js';
export default function VocaBattle(props){
 const [mode,setMode]=useState(props.joinCode?'online':null);
 const [records,setRecords]=useState(props.records||[]),[loading,setLoading]=useState(false),[loadError,setLoadError]=useState('');
 async function prepareRecords(){if(records.length)return records;setLoading(true);setLoadError('');try{const rows=await loadDraftRecords();setRecords(rows);return rows;}catch(e){setLoadError('教材を読み込めませんでした。再試行してください。');return null;}finally{setLoading(false);}}
 function choose(next){if(props.sound!==false){unlockBattleAudio();battleSound('answer');}setMode(next);if(next==='local')prepareRecords();}
 if(mode==='local'&&!records.length)return <section className="vb-shell"><h2>対面チャレンジ</h2>{loading?<p role="status">語彙教材を読み込んでいます…</p>:<p role="alert">{loadError||'教材を準備してください。'}</p>}<button className="vb-primary" disabled={loading} onClick={prepareRecords}>教材を読み込む</button><button className="vb-quiet" onClick={()=>setMode(null)}>戻る</button></section>;
 if(mode==='local')return <FaceToFaceBattle loadCourseIndex={props.loadCourseIndex} records={records} sound={props.sound} onClose={()=>setMode(null)}/>;
 if(mode==='online')return <OnlineVocaBattle {...props} records={records} prepareRecords={prepareRecords} loadingRecords={loading} recordError={loadError} onClose={()=>props.joinCode?props.onClose():setMode(null)}/>;
 return <section className="ftf-menu" aria-label="対戦モード"><div className="ftf-menu-inner"><header className="ftf-menu-header"><div><small>VOCADASH / FRIENDS ARENA</small><h1>♜ Voca Battle</h1><p>友達と競いながら、英語力を伸ばす。</p></div><button className="ftf-menu-back" onClick={()=>{if(props.sound!==false){unlockBattleAudio();battleSound('answer');}props.onClose();}}>← 学習に戻る</button></header><div className="ftf-menu-title"><small>CHOOSE YOUR ARENA</small><h2>どのスタイルで対戦する？</h2><p>好きな相棒と一緒に、語彙力を競おう。</p></div><div className="ftf-menu-cards">
 <button className="ftf-mode-card" onClick={()=>choose('local')}><div className="ftf-mode-art"><CharacterPortrait id="owl"/><svg viewBox="0 0 160 112" fill="none" aria-hidden="true"><rect x="5" y="10" width="150" height="92" rx="12" fill="#172e35" stroke="#ead39b" strokeWidth="3"/><rect x="13" y="18" width="63" height="76" rx="5" fill="#dce8cf"/><rect x="84" y="18" width="63" height="76" rx="5" fill="#e6dff3"/><path d="M80 19v74" stroke="#ead39b" strokeWidth="2"/><path d="M24 29v54M136 29v54" stroke="#56836f" strokeWidth="10" strokeDasharray="9 5"/><path d="M40 56h25M95 56h25" stroke="#3c5d51" strokeWidth="4"/><circle cx="80" cy="56" r="12" fill="#d5b77c"/><text x="80" y="60" textAnchor="middle" fontSize="9" fontWeight="bold" fill="#233b32">VS</text></svg><CharacterPortrait id="fox"/></div><div className="ftf-mode-copy"><small>01 / FACE-TO-FACE</small><strong>対面チャレンジ</strong><span>1台のiPadで向かい合って、スピードと正確さを競おう。</span><div className="ftf-mode-meta">2 PLAYERS · 1 DEVICE <i>›</i></div></div></button>
 <button className="ftf-mode-card online" onClick={()=>choose('online')}><div className="ftf-mode-art"><CharacterPortrait id="panda"/><svg viewBox="0 0 160 112" fill="none" aria-hidden="true"><path d="M26 55h108M80 25v65" stroke="#e8d3a2" strokeWidth="2" strokeDasharray="5 5"/>{[[9,31],[65,7],[65,75],[121,31]].map(([x,y],i)=><g key={i}><rect x={x} y={y} width="30" height="38" rx="5" fill="#282b49" stroke="#e8d3a2" strokeWidth="2"/><rect x={x+5} y={y+6} width="20" height="18" rx="2" fill="#bcb1de"/><path d={'M'+(x+6)+' '+(y+29)+'h18'} stroke="#e8d3a2" strokeWidth="3"/></g>)}<circle cx="80" cy="55" r="15" fill="#c6a96b"/><text x="80" y="59" textAnchor="middle" fontSize="11" fontWeight="bold" fill="#302c46">VS</text></svg><CharacterPortrait id="dragon"/></div><div className="ftf-mode-copy"><small>02 / ONLINE ARENA</small><strong>オンライン対戦</strong><span>別々の端末からルームに参加。みんなで得点を競おう。</span><div className="ftf-mode-meta">2–6 PLAYERS · ONLINE <i>›</i></div></div></button>
 </div><div className="ftf-menu-note">VOCADASH · SMALL STEPS. BIG WORDS.</div></div></section>;
}
function OnlineVocaBattle({records,onClose,onFeedback,sound=true,loadCourseIndex,prepareRecords,loadingRecords,recordError,joinCode}){
 const [characterId,setCharacterId]=useState(''),[code,setCode]=useState(normalizePin(joinCode||'')),[level,setLevel]=useState('B1'),[topic,setTopic]=useState('all'),[pos,setPos]=useState('all'),[count,setCount]=useState(10),[view,setView]=useState(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[host,setHost]=useState(false),[pending,setPending]=useState(null),[remaining,setRemaining]=useState(0),[copied,setCopied]=useState(false),[connectingStage,setConnectingStage]=useState('');
 const [setupStep,setSetupStep]=useState('character'),[categoryTab,setCategoryTab]=useState('level'),[chosenCategory,setChosenCategory]=useState(null);
 const [teacherRows,setTeacherRows]=useState([]),[teacherScope,setTeacherScope]=useState(false);
 const kind='mixed';
 const character=battleCharacter(characterId);
 const [hostMode,setHostMode]=useState('player'),[projection,setProjection]=useState(false),[popup,setPopup]=useState(null),[muted,setMuted]=useState(!sound);
 const popupRef=useRef(null),muteRef=useRef(!sound),cueRef=useRef({phase:'',round:-1,seconds:-1,count:0});
 const play=kind=>{if(!muteRef.current)battleSound(kind);};
 const stage=useRef('idle'),joinRetry=useRef(null),retryTimers=useRef(new Set()),attemptBusy=useRef(false),acknowledged=useRef(false);
 const later=(fn,ms)=>{const t=setTimeout(()=>{retryTimers.current.delete(t);fn();},ms);retryTimers.current.add(t);return t;};
 const showStage=s=>{stage.current=s;setConnectingStage(s);};
 const peer=useRef(null),connection=useRef(null),peers=useRef(new Map()),room=useRef(null),deadline=useRef(0),active=useRef(true),generation=useRef(0),feedbackRound=useRef(-1),lastRound=useRef(-2),timer=useRef(null),hostRef=useRef(false);
 const pool=useMemo(()=>teacherScope?teacherRows:records.filter(s=>(level==='all'||s.cefrHeadword===level)&&(topic==='all'||bookTopicMatches(s,topic))&&(pos==='all'||bookPos(s.partOfSpeech).kind===pos)),[records,level,topic,pos,teacherScope,teacherRows]);
 const categoryOptions=useMemo(()=>categoryTab==='level'?levels.map(x=>[x,x==='all'?'全レベル':x]):categoryTab==='topic'?BOOK_TOPICS:posList,[categoryTab]);
 const categoryCounts=useMemo(()=>{if(view||setupStep!=='category')return {};return Object.fromEntries(categoryOptions.map(([id])=>[id,new Set(records.filter(s=>id==='all'||(categoryTab==='level'?s.cefrHeadword===id:categoryTab==='topic'?bookTopicMatches(s,id):bookPos(s.partOfSpeech).kind===id)).map(s=>s.wordId||s.headword)).size]));},[records,categoryOptions,categoryTab,setupStep,view]);
 function selectHostCategory(){setError('');setSetupStep('category');if(!records.length)prepareRecords();}
 function chooseCategory(id){setTeacherScope(false);setChosenCategory(categoryOptions.find(([key])=>key===id)?.[1]||id);setCount(10);setLevel(categoryTab==='level'?id:'all');setTopic(categoryTab==='topic'?id:'all');setPos(categoryTab==='pos'?id:'all');setSetupStep('room');setError('');unlockBattleAudio();play('answer');}
 function receive(state){
  if(!state||!['lobby','question','reveal','finished'].includes(state.phase))return;
  deadline.current=performance.now()+Math.max(0,Number(state.remainingMs)||0);setRemaining(Math.max(0,Number(state.remainingMs)||0));
  if(lastRound.current!==state.round){lastRound.current=state.round;setPending(null);}setView(state);setBusy(false);attemptBusy.current=false;showStage('connected');
  const old=cueRef.current;
  if(state.phase==='lobby'&&state.players.length>old.count)play('join');
  if(state.phase==='question'&&(old.round!==state.round||old.phase!=='question'))play(state.question?.bonus?(relationCue(state.question.format)||'start'):'start');
  if(state.phase==='reveal'&&feedbackRound.current!==state.round){feedbackRound.current=state.round;const self=state.players.find(p=>p.id===state.selfId);const best=state.players.filter(p=>p.roundAnswer?.combo).sort((a,b)=>b.streak-a.streak)[0];play(!self?(best?comboSound(best.streak):'reveal'):state.ownAnswer?.correct?(state.ownAnswer.combo?comboSound(self.streak):'correct'):'wrong');}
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
  generation.current++;clearTimeout(timer.current);timer.current=null;clearInterval(joinRetry.current);joinRetry.current=null;for(const t of retryTimers.current)clearTimeout(t);retryTimers.current.clear();attemptBusy.current=false;acknowledged.current=false;stage.current='idle';
  for(const c of peers.current.values())try{c.close();}catch{}
  peers.current.clear();try{connection.current?.close();peer.current?.destroy();}catch{}
  connection.current=null;peer.current=null;room.current=null;hostRef.current=false;try{popupRef.current?.close();}catch{}popupRef.current=null;
 }
 useEffect(()=>{active.current=true;const id=setInterval(()=>{if(hostRef.current)check();const rem=Math.max(0,deadline.current-performance.now());setRemaining(rem);const c=cueRef.current,s=Math.ceil(rem/1000);if(c.phase==='question'&&s>0&&s<=5&&c.seconds!==s){c.seconds=s;play('tick');}if(popupRef.current?.closed){popupRef.current=null;setPopup(null);}},160);return()=>{active.current=false;clearInterval(id);clean();};},[]);
 function reset(){closeProjection();clean();setSetupStep('character');cueRef.current={phase:'',round:-1,seconds:-1,count:0};setView(null);setHost(false);setBusy(false);setPending(null);setError('');feedbackRound.current=-1;lastRound.current=-2;}
 function fail(message){closeProjection();clean();setBusy(false);setError(message);setHost(false);setView(null);}
 async function open(asHost){
  if(attemptBusy.current)return;
  unlockBattleAudio();const playerName=character?.name,joinCode=normalizePin(code);
  if(!playerName){setError('キャラクターを選んでください。');setSetupStep('character');return;}
  if(!asHost&&!validPin(joinCode)){setError('6桁のルーム番号を入力してください。');return;}
  if(asHost&&(!chosenCategory||new Set(pool.map(s=>s.wordId||s.headword)).size<count)){setError('問題のカテゴリーまたは問題数を選び直してください。');return;}
  attemptBusy.current=true;acknowledged.current=false;setBusy(true);setError('');setHost(asHost);hostRef.current=asHost;
  const gen=++generation.current,valid=()=>active.current&&gen===generation.current;
  let roomId=asHost?roomCode():joinCode,collisionCount=0;
  const setTimeoutStage=(s,ms)=>{clearTimeout(timer.current);showStage(s);timer.current=setTimeout(()=>{if(valid())fail(connectionError(s));},ms);};
  function bindHostConnection(c){
   if(!valid()){c.close();return;}
   let joined=false,closed=false;
   const id=c.peer,admissionTimer=later(()=>{if(!joined)c.close();},25000);
   const send=msg=>{if(c.open)try{c.send(msg);}catch{}};
   const accept=()=>{const r=room.current;if(r&&joined&&c.open){send({type:'accepted',state:publicRoom(r,id)});}};
   // A data message may arrive before the local open callback. Both events
   // trigger a state snapshot; repeated join is idempotent.
   c.on('open',()=>{if(valid()&&!closed){if(joined)accept();else send({type:'hello',protocol:3});}});
   c.on('data',msg=>{
    if(!valid()||closed||!room.current||!msg||typeof msg!=='object')return;
    const r=room.current;
    if(msg.type==='join'){
     if(msg.protocol!==3){send({type:'reject',message:'全端末で最新版を開いてください。'});return;}
     if(joined){accept();return;}
     if(!battleCharacter(msg.characterId)){send({type:'reject',message:'キャラクターを選び直してください。'});later(()=>c.close(),1000);return;}
     if(!joinRoom(r,id,'',msg.characterId)){
      send({type:'reject',message:'満員か、すでに対戦が始まっています。'});later(()=>c.close(),1000);return;
     }
     joined=true;clearTimeout(admissionTimer);retryTimers.current.delete(admissionTimer);peers.current.set(id,c);accept();broadcast();return;
    }
    if(!joined)return;
    if(msg.type==='sync'){accept();return;}
    if(msg.type==='answer'&&submitRound(r,id,msg.round,msg.choice)){if(shouldReveal(r))reveal(r);broadcast();}
   });
   const disconnect=()=>{if(closed)return;closed=true;clearTimeout(admissionTimer);retryTimers.current.delete(admissionTimer);if(!valid()||!joined||!room.current||peers.current.get(id)!==c)return;peers.current.delete(id);leaveRoom(room.current,id);if(shouldReveal(room.current))reveal(room.current);broadcast();};
   c.on('close',disconnect);c.on('error',disconnect);
  }
  function setup(Peer){
   if(!valid())return;
   setTimeoutStage('signaling',16000);
   const instance=asHost?new Peer(peerRoomId(roomId),peerOptions(Peer)):new Peer(peerOptions(Peer));peer.current=instance;
   instance.on('error',e=>{
    if(!valid()||peer.current!==instance)return;
    if(asHost&&e.type==='unavailable-id'&&collisionCount++<5){peer.current=null;try{instance.destroy();}catch{}roomId=roomCode();setup(Peer);return;}
    if(room.current&&e.type==='peer-unavailable')return;
    if(acknowledged.current||room.current){setError(connectionError(stage.current,e));return;}
    fail(connectionError(stage.current,e));
   });
   instance.on('disconnected',()=>{
    if(!valid()||peer.current!==instance)return;
    // Existing data channels can remain open even when signaling drops.
    if(!instance.destroyed)try{instance.reconnect();}catch{}
    if(!room.current&&!acknowledged.current)showStage('signaling');
   });
   if(asHost){
    instance.on('connection',bindHostConnection);
    instance.on('open',()=>{
     if(!valid()||peer.current!==instance)return;
     if(room.current){broadcast();return;} // reconnection must not replace the room
     clearTimeout(timer.current);const r=createRoom(roomId,playerName,'host',hostMode,characterId);r.settings={level,topic,pos,count,kind,teacherScope};room.current=r;setCode(roomId);broadcast();
    });
   }else{
    let connectedOnce=false,attempt=0;
    function dial(){
     if(!valid()||acknowledged.current||peer.current!==instance)return;
     const previous=connection.current;connection.current=null;if(previous)try{previous.close();}catch{}
     clearInterval(joinRetry.current);joinRetry.current=null;
     const c=instance.connect(peerRoomId(roomId),{reliable:true,serialization:'json',metadata:{protocol:3}});
     if(!c){fail(connectionError('channel'));return;}
     connection.current=c;setTimeoutStage('channel',18000);
     const current=()=>valid()&&connection.current===c;
     const hello=()=>{if(current()&&c.open&&!acknowledged.current)try{c.send({type:'join',protocol:3,characterId});}catch{}};
     c.on('open',()=>{
      if(!current())return;setTimeoutStage('admission',12000);hello();clearInterval(joinRetry.current);joinRetry.current=setInterval(hello,650);
     });
     c.on('data',msg=>{
      if(!current()||!msg||typeof msg!=='object')return;
      if(msg.type==='hello'){hello();return;}
      if(msg.type==='reject'){fail(msg.message||'参加できません。');return;}
      if((msg.type==='accepted'||msg.type==='state')&&msg.state?.code===roomId&&msg.state.players?.some(p=>p.id===instance.id)){
       acknowledged.current=true;clearInterval(joinRetry.current);joinRetry.current=null;clearTimeout(timer.current);receive(msg.state);
      }
     });
     const broken=()=>{
      if(!current())return;
      if(!acknowledged.current&&attempt++<1&&instance.open){connection.current=null;clearInterval(joinRetry.current);joinRetry.current=null;clearTimeout(timer.current);try{c.close();}catch{}showStage('channel');later(dial,400);return;}
      fail(acknowledged.current?'ホストとの接続が終了しました。もう一度参加してください。':connectionError(stage.current));
     };
     c.on('close',broken);c.on('error',broken);
     // Retry one incomplete ICE attempt instead of silently remaining in a busy state.
     clearTimeout(timer.current);timer.current=setTimeout(()=>{if(current()&&!acknowledged.current)broken();},18000);
    }
    instance.on('open',()=>{if(valid()&&!connectedOnce){connectedOnce=true;dial();}});
   }
  }
  try{showStage('loading');const Peer=await loadPeer();if(valid())setup(Peer);}
  catch(e){if(valid())fail(e.message||connectionError(stage.current));}
 }
 function start(){
  const r=room.current;if(!r||r.phase!=='lobby'||busy)return;
  setError('');
  const bonuses=bonusIndex(pool,authored),randomPool=shuffle(pool);const priority=randomPool.filter(r=>bonuses.has(r.senseId)).slice(0,Math.min(12,Math.ceil(count/3)));const priorityIds=new Set(priority.map(r=>r.senseId));const sample=[...priority,...randomPool.filter(r=>!priorityIds.has(r.senseId))].slice(0,Math.min(pool.length,Math.max(100,count*8)));
  const choiceRecords=teacherScope?[...teacherRows.filter(r=>r.senseId.startsWith('teacher-course:')),...records]:records;
  const bank=[...meaningQuestions(sample,choiceRecords,{allowSingle:teacherScope}),...buildQuestions(sample,[],{audioAvailable:false,choiceRecords}).questions].filter(q=>q.options?.length===4&&Object.hasOwn(fmt,q.format)&&(kind==='mixed'||q.format===kind));
  const used=new Set();const chosen=[];const teacherById=teacherScope?new Map(pool.map(r=>[r.senseId,r])):null;
  for(const q of distributeBonuses(shuffle(bank),bonuses)){if(used.has(q.wordId))continue;const correct=q.options.findIndex(o=>q.answers.some(a=>normalize(o)===normalize(a)));if(correct<0)continue;used.add(q.wordId);const media=teacherById?teacherMedia(teacherById.get(q.senseId)):null;chosen.push({prompt:q.prompt,options:q.options,correct,format:q.format,word:q.answers[0],meaning:q.translation||'',senseId:q.senseId,...(media?{image:media.exampleImage||media.image,example:media.example?.en||'',exampleJa:media.example?.ja||''}:{})});if(chosen.length>=count)break;}
  if(chosen.length<count){setError('指定した問題数に足りません（'+chosen.length+'問）。範囲を広げるか、問題数を減らしてください。');return;}
  r.questions=chosen.flatMap(q=>{const bonus=onlineBonus(bonuses.get(q.senseId));return bonus?[q,bonus]:[q];});if(startRound(r))broadcast();
 }
 function answer(choice){
  if(!view||!view.players.some(p=>p.id===view.selfId)||view.phase!=='question'||view.players.find(p=>p.id===view.selfId)?.answered||pending!==null||remaining<=0)return;
  unlockBattleAudio();play('answer');if(host){if(submitRound(room.current,room.current.hostId,view.round,choice)){setPending(choice);if(shouldReveal(room.current))reveal(room.current);broadcast();}}
  else if(connection.current?.open){setPending(choice);try{connection.current.send({type:'answer',round:view.round,choice});}catch{setPending(null);setError('回答を送信できませんでした。');}}
 }
 const me=view?.players.find(p=>p.id===view.selfId),answered=!!me?.answered||pending!==null,phase=view?.phase,seconds=Math.ceil(remaining/1000);
 const copyLink=async()=>{try{const link=new URL('/',window.location.origin);link.searchParams.set('battleRoom',view.code);await navigator.clipboard.writeText(link.href);setCopied(true);setTimeout(()=>setCopied(false),1600);}catch{setError('リンクをコピーできませんでした。ルーム番号を共有してください。');}};
 const copy=async()=>{try{await navigator.clipboard.writeText(view.code);setCopied(true);setTimeout(()=>setCopied(false),1600);}catch{setError('コードを手動でコピーしてください。');}};
 const poolWordCount=useMemo(()=>new Set(pool.map(s=>s.wordId||s.headword)).size,[pool]);
 const selectedTopic=BOOK_TOPICS.find(([id])=>id===view?.settings?.topic)?.[1]||'全テーマ';
 const playerList=view?.players||[];
 const next=()=>{unlockBattleAudio();if(room.current&&startRound(room.current))broadcast();};
 const theaterHost=host&&view?.hostMode==='theater';
 const toggleSound=()=>{unlockBattleAudio();muteRef.current=!muteRef.current;setMuted(muteRef.current);if(!muteRef.current)play('answer');};
 return <section className={"vb-shell vb-arena"+(view&&phase!=="lobby"?" vb-active":"")+(theaterHost?" vb-host-mode":"")} aria-label="Voca Battle">
  <header className="vb-header"><div><small>VOCADASH / FRIENDS ARENA</small><h1><span className="vb-crest" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><path d="M24 3 43 12v14c0 9-8 15-19 19C13 41 5 35 5 26V12Z" stroke="currentColor" strokeWidth="1.6" fill="currentColor" fillOpacity=".07"/><path d="m14 10 3 9 17 17m-8-2 8-8m1-16-3 9-17 17m8-2-8-8" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/><path d="m13 35-3 3m25-3 3 3" stroke="currentColor" strokeWidth="3" strokeLinecap="round"/></svg></span> Voca Battle</h1><p>友達と競いながら、英語力を伸ばす。</p></div><div className="vb-header-actions"><button className="vb-quiet" onClick={toggleSound} aria-pressed={!muted}>{muted?"♪ OFF":"♫ ON"}</button>{host&&view&&<button className="vb-quiet" onClick={openProjection}>▣ 投影画面</button>}<button className="vb-quiet" onClick={()=>{closeProjection();clean();onClose();}}>← 学習に戻る</button></div></header>
  {error&&<div className="vb-error" role="alert">{error}</div>}
  {!view&&setupStep==='character'?<BattleCharacterPicker selected={characterId} onSelect={id=>{setCharacterId(id);unlockBattleAudio();play('answer');}} onContinue={()=>{if(character){setSetupStep('room');setError('');unlockBattleAudio();play('answer');}}}/>:!view&&setupStep==='category'?<div className="vb-choose"><div className="vb-character-identity"><CharacterPortrait id={characterId}/><strong>{character?.name}</strong><button className="vb-quiet" onClick={()=>setSetupStep("character")}>相棒を変更</button></div><div className="vb-steps"><b className="current">1 問題を選ぶ</b><span>›</span><b>2 ルーム作成・参加</b><span>›</span><b>3 対戦開始</b></div><div className="vb-choose-title"><div><small>CHOOSE YOUR CHALLENGE</small><h2>どの問題で対戦しますか？</h2><p>学習したいレベル・テーマ・品詞を選ぼう。</p></div><button className="vb-join-shortcut" onClick={()=>{setChosenCategory(null);setSetupStep('room');setError('');}}>ルーム番号を持っている方 →</button></div>{!records.length?<div className="vb-selected-scope">{loadingRecords?<p role="status">語彙教材を読み込んでいます…</p>:<><p role="alert">{recordError||'教材を準備してください。'}</p><button className="vb-primary" onClick={prepareRecords}>再試行</button></>}</div>:<><div className="vb-category-tabs" role="group" aria-label="カテゴリーの種類">{[['level','CEFR レベル別'],['topic','テーマ・ジャンル別'],['pos','品詞別'],['teacher','先生の単語リスト']].map(([id,label])=><button key={id} aria-pressed={categoryTab===id} onClick={()=>setCategoryTab(id)}>{label}</button>)}</div>{categoryTab==='teacher'?<TeacherBattleList loadCourseIndex={loadCourseIndex} records={records} initialRows={teacherRows} onApply={rows=>{setTeacherRows(rows);setTeacherScope(true);setChosenCategory('先生の単語リスト');setLevel('all');setTopic('all');setPos('all');setCount(Math.min(10,rows.length));setSetupStep('room');setError('');}}/>:<div className="vb-category-grid" data-tab={categoryTab}>{categoryOptions.map(([id,label],i)=><button key={id} disabled={(categoryCounts[id]||0)<10} onClick={()=>chooseCategory(id)}><span className="vb-category-symbol" aria-hidden="true">{categoryTab==='level'?(id==='all'?'✦':id):categoryTab==='pos'?['✦','N','V','Adj','Adv','Aa','…'][i]:['✦','⌂','♧','♡','✎','◎','⚙','▤','➜','♨','◇','♫','✉','↗','◈','◷','◉','▣','⌖','≈','Aa'][i]||'✦'}</span><span><strong>{label}</strong><small>{(categoryCounts[id]||0).toLocaleString()} 語</small></span><i aria-hidden="true">›</i></button>)}</div>}</>}</div>:!view?<div className="vb-setup"><div className="vb-steps"><button className="vb-step-back" disabled={busy} onClick={selectHostCategory}>← 1 問題を選ぶ</button><span>›</span><b className="current">2 ルーム作成・参加</b><span>›</span><b>3 対戦開始</b></div><div className="vb-character-identity"><CharacterPortrait id={characterId}/><strong>{character?.name}</strong><button className="vb-quiet" disabled={busy} onClick={()=>setSetupStep("character")}>相棒を変更</button></div><div className="vb-setup-grid"><article className="vb-host-panel"><div className="vb-kicker">01 / HOST</div><h2>ルームを作る</h2><div className="vb-selected-scope"><span>CHALLENGE</span><strong>{chosenCategory||"問題を選択してください"}</strong><small>{chosenCategory?poolWordCount.toLocaleString()+" 語 · ミックス4択":""}</small>{!chosenCategory&&<button onClick={selectHostCategory} disabled={busy}>問題を選ぶ →</button>}</div><div className="vb-host-picker" role="group" aria-label="ホストの参加方法"><button aria-pressed={hostMode==="player"} onClick={()=>setHostMode("player")}><b>✦ Player Host</b><small>自分も対戦する</small></button><button aria-pressed={hostMode==="theater"} onClick={()=>setHostMode("theater")}><b>▣ Theater Host</b><small>司会・投影のみ（6人＋司会）</small></button></div><div className="vb-count-title">問題数を選ぶ <small>1問20秒</small></div><div className="vb-counts">{(teacherScope?teacherQuestionCounts(poolWordCount):[10,20,30]).map(n=><button key={n} aria-pressed={count===n} disabled={busy||!chosenCategory||poolWordCount<n} onClick={()=>setCount(n)}>{n}問 + BONUS</button>)}</div><button className="vb-primary" disabled={busy||!character||!chosenCategory||poolWordCount<count} onClick={()=>open(true)}>ルームを作成 →</button></article><article className="vb-join-panel"><div className="vb-kicker">02 / JOIN</div><h2>友達のルームに参加</h2><p>ホストの6桁のルーム番号だけで参加できます。出題範囲は自動で同期します。</p><label>ルームコード<input className="vb-code-input" value={code} onChange={e=>setCode(normalizePin(e.target.value))} placeholder="123456" maxLength={6} inputMode="numeric" pattern="[0-9]{6}" autoComplete="off" aria-label="6桁のルーム番号" onKeyDown={e=>{if(e.key==='Enter'&&validPin(code)&&character&&!busy)open(false);}}/></label><button className="vb-primary" disabled={busy||!character||!validPin(code)} onClick={()=>open(false)}>参加する →</button><div className="vb-rule"><b>正解 1,000点 ＋ スピード最大500点</b><span>全員が同じ問題・同じ選択肢。類義語／対義語は +20 pt。3/5/10連続正解でコンボ +500/+1,000/+2,000 pt。</span></div></article></div>{busy&&<div className="vb-connect-status" role="status"><span className="vb-connect-spinner"/><b>{{loading:"通信の準備中…",signaling:"接続サーバーに接続中…",channel:"ホストと通信を確立中…",admission:"ルームへの参加を確認中…"}[connectingStage]||"接続中…"}</b><button onClick={reset}>キャンセル</button></div>}<p className="vb-muted vb-host-note">対戦中はホストの画面を開いたままにしてください。</p></div>:
  <div className="vb-game">
   <div className="vb-roomline"><span>ROOM <strong>{view.code}</strong> <button onClick={copy}>{copied?'コピー済み':'コピー'}</button>{host&&<button onClick={copyLink}>参加URLをコピー</button>}</span><span>{view.settings?.teacherScope?'先生の単語リスト':(view.settings?.level==='all'?'全レベル':view.settings?.level)+' · '+selectedTopic}</span><span className="vb-room-identity">{me&&<Avatar p={me}/>} {theaterHost?"THEATER HOST":host?"PLAYER HOST":"PLAYER"} · {me?.name||view.hostName}</span></div>
   {theaterHost?<><BattleTheater view={view} remaining={remaining} onStart={start} onNext={next}/>{phase==="finished"&&<button className="vb-primary vb-theater-again" onClick={reset}>新しいルームを作る →</button>}</>:phase==='lobby'?<div className="vb-lobby"><h2>友達を待っています</h2><p>6桁のルーム番号を共有してください。2〜6人でスタートできます。</p><div className="vb-big-code">{view.code}</div><div className="vb-playergrid">{Array.from({length:MAX_PLAYERS},(_,i)=>{const p=playerList.find(x=>x.seat===i);return <div className={p?'vb-seat filled':'vb-seat'} key={i}>{p?<Avatar p={p}/>:<span>＋</span>}<strong>{p?p.name:'空席'}</strong><small>{p?(p.id==='host'?'HOST':'READY'):'参加待ち'}</small></div>})}</div><div className="vb-footer"><button className="vb-quiet" onClick={reset}>退出</button><b>{playerList.length} / 6 人</b>{host?<button className="vb-primary" disabled={playerList.length<2} onClick={start}>対戦スタート →</button>:<span>ホストの開始を待っています</span>}</div></div>:phase==='finished'?<BattleResults view={view} onReset={reset}/>:<div className="vb-round-grid"><main className={"vb-question"+(view.question?.bonus?" vb-bonus-round vb-relation-"+relationKind(view.question.format):"")+(phase==="reveal"?(view.ownAnswer?.correct?" vb-win":" vb-miss"):"")} key={view.round}><div className="vb-round-top">{view.question?.bonus&&relationKind(view.question.format)?<BattleRelationBadge format={view.question.format}/>:<span>{fmt[view.question?.format]||'4択クイズ'}</span>}<b>QUESTION {view.round+1} / {view.total}</b><strong className={seconds<=5&&phase==="question"?"urgent vb-urgent":""}>{phase==='question'?seconds+'s':'RESULT'}</strong></div><div className="vb-timer"><i style={{width:(phase==='question'?remaining/ROUND_MS*100:0)+'%'}}/></div><h2>{view.question?.prompt}</h2><div className="vb-options">{view.question?.options.map((o,i)=><button key={i} disabled={phase!=='question'||answered||remaining<=0} className={phase==='reveal'?(view.question.correct===i?'correct':view.ownAnswer?.choice===i?'wrong':''):pending===i?'selected':''} onClick={()=>answer(i)}><b>{'ABCD'[i]}</b><span>{o}</span></button>)}</div>{phase==='question'?<div className="vb-status">{answered?'回答済み！ みんなの回答を待っています。':'正解を1つ選んでください。'}</div>:<div className={'vb-reveal '+(view.ownAnswer?.correct?'success':'')+(view.ownAnswer?.combo?' vb-combo-reveal':'')}><div>{view.ownAnswer?.combo>0&&<div className={'vb-combo-banner vb-combo-tier-'+(me.streak>=10?10:me.streak>=5?5:3)} role="status"><small>✦ {comboTitle(me.streak)} ✦</small><b>{me.streak} COMBO!</b><span>追加 +{view.ownAnswer.combo.toLocaleString()} pt</span></div>}<strong>{view.ownAnswer?.correct?'正解！ ＋'+view.ownAnswer.points+' pt'+(me?.streak>=2?" · "+me.streak+" COMBO!":""):view.ownAnswer?'正解を確認しよう':'時間切れ・未回答'}</strong><p>{view.question?.word} · {view.question?.meaning}</p>{view.question?.example&&<div className="teacher-battle-reveal">{/^\/images\/(?!\/)/.test(view.question.image||'')&&<LearningImage src={view.question.image} compact/>}<div><p>{view.question.example}</p><small>{view.question.exampleJa}</small></div></div>}</div>{host?<button className="vb-primary" onClick={next}>{view.round+1===view.total?'結果を見る':'次の問題 →'}</button>:<span>次の問題を待っています</span>}</div>}</main><aside className="vb-ranks"><h3>LIVE RANKING</h3><p>{playerList.filter(p=>p.answered).length} / {playerList.filter(p=>p.connected).length} 回答</p>{playerList.map((p,i)=><div key={p.id} className={p.id===view.selfId?'me':''}><b>{i+1}</b><span className="vb-rank-player"><Avatar p={p}/><span><strong>{p.name}</strong><small>{p.connected?(p.answered?'回答済み':'回答中'):'切断'} · {p.correct}正解 {p.streak>=2?" · "+p.streak+" COMBO":""}</small></span></span><strong>{p.score.toLocaleString()}</strong></div>)}</aside></div>}
  </div>}
  {host&&view&&projection&&<div className="vb-inline-project"><BattleTheater view={view} remaining={remaining} onClose={()=>setProjection(false)} onStart={start} onNext={next}/></div>}
  {host&&view&&popup&&createPortal(<BattleTheater view={view} remaining={remaining} projected onClose={closeProjection}/>,popup)}
 </section>;
}
