import CdnImage from './CdnImage.jsx';
import React,{lazy,Suspense,useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {parseVoice,routeVoice,extractWake,wordCandidates,suggestVoiceWords,speechSegments,opensVoiceUniverse,quickVoiceEntry,returnsToAssistant,nextVoiceWords,recognizedSearchTerms,voiceCandidateCommand,isAppleTouchDevice,voiceRestartDelay,speculativeVoiceWord,supersedesVoiceLookup,speculativeProfileWord,readVoiceLanguage,rememberVoiceLanguage} from '../lib/voice.js';
const loadUniverse=()=>import('../lib/universe.js');
import {assetImage} from '../lib/learning';
import './VoiceControl.css';
import VoiceOrb from './VoiceOrb';
const GrammarSearchPanel=lazy(()=>import('./GrammarSearchPanel.jsx'));
const warmVocabularyIndex=()=>import('../lib/vocabularyLookup.js').then(m=>m.warmVocabularyIndex());
import {mergeVoiceBatches} from '../lib/vocabularyTransfers.js';
import {unlockProfileWarp,cancelProfileWarp,playProfileWarp} from '../lib/profileWarp.js';
import {normalizeGrammarSpeech,grammarSpeechAlternatives,isGrammarReturnCommand,applyGrammarSpeechBias,disableGrammarSpeechBias} from '../lib/grammarSpeech.js';
import {createVoiceMeter} from '../lib/voiceMeter.js';
import {playModelSpeech} from '../lib/modelSpeech.js';

// Reuse the same lazy canonical module as VocaSheet and course learning.
let draftIndexPromise;
const norm=x=>String(x||'').toLowerCase().trim().replace(/\s+/g,' ');
function draftIndex(){
 if(!draftIndexPromise)draftIndexPromise=Promise.allSettled([import('virtual:vocadash-draft-batches'),import('virtual:vocadash-voice-extra-batches')]).then(results=>{
  // Match the old glob's lexical file order, including supplemental records.
  const batches=mergeVoiceBatches(results);
  if(results.some(x=>x.status==='rejected'))draftIndexPromise=null;
  const index=new Map();
  for(const batch of batches)for(const r of batch.records||[]){
   if(!r.headword||!r.meaningJa||!r.senseId)continue;
   for(const key of new Set([norm(r.headword),...r.headword.split('/').map(norm)])){const list=index.get(key)||[];
   if(!list.some(s=>s.senseId===r.senseId))list.push(r);index.set(key,list);}
  }
  return index;
 }).catch(e=>{draftIndexPromise=null;throw e;});
 return draftIndexPromise;
}
export default function VoiceControl({requested,readyRef,onRequestHandled,voiceDock,current,words,universeOpen,onOpenUniverse,onAppCommand,loadCourseWords,resolveVocabulary,searchAll,dashboardOpen,suspended=false,warpSound=true}){
 const [linkedDash]=useState(()=>new URLSearchParams(window.location.search).get('dash')?.trim().slice(0,100)||'');
 const [open,setOpen]=useState(Boolean(linkedDash)),[enabled,setEnabled]=useState(false),[status,setStatus]=useState('中央の光をタップして開始'),[transcript,setTranscript]=useState(''),[typed,setTyped]=useState(linkedDash?'Show me '+linkedDash:''),[entry,setEntry]=useState(null),[showExamples,setShowExamples]=useState(true),[showJa,setShowJa]=useState(true),[showImage,setShowImage]=useState(true),[showEntryInUniverse,setShowEntryInUniverse]=useState(false);
 const [phase,setPhase]=useState('off'),[micState,setMicState]=useState('off'),[interim,setInterim]=useState(''),[busy,setBusy]=useState(false),[resultOpen,setResultOpen]=useState(false),[helpOpen,setHelpOpen]=useState(false),[suggestions,updateSuggestions]=useState([]),[suggestionMode,setSuggestionMode]=useState('next'),[notice,setNotice]=useState('');
 const suggestionsRef=useRef([]);
 const warmedWord=useRef(''),warmTimer=useRef(null),warmRef=useRef(null);
 const localIndex=useMemo(()=>new Map(words.map(w=>[norm(w.word),w])),[words]);
 warmRef.current=word=>{if(!word||warmedWord.current===word)return;warmedWord.current=word;warmVocabularyIndex().catch(()=>{if(warmedWord.current===word)warmedWord.current='';});};
 const setSuggestions=(items,mode='next')=>{suggestionsRef.current=items;updateSuggestions(items);setSuggestionMode(mode);};
 const activeTimer=useRef(null),noticeTimer=useRef(null),commandEpoch=useRef(0),pending=useRef(null),pendingTimer=useRef(null),wasUniverseOpen=useRef(false),skipAutoReturn=useRef(false);
 const [grammarQuery,setGrammarQuery]=useState(null),grammarRef=useRef(null),grammarPaused=useRef(false),grammarWarpUntil=useRef(0);
 const [compact,setCompact]=useState(false),[meterReady,setMeterReady]=useState(false);
 const meter=useRef(null),meterRetry=useRef(false);
 const releaseMeter=()=>{const m=meter.current;meter.current=null;m?.close();setMeterReady(false);};
 const flash=message=>{clearTimeout(noticeTimer.current);setNotice(message);noticeTimer.current=setTimeout(()=>setNotice(''),4200);};
 const captureTimer=useRef(null),audioRetry=useRef(0),modelPlaying=useRef(false);
 const phaseRef=useRef('off'),restartFailures=useRef(0),universeRef=useRef(universeOpen);universeRef.current=universeOpen;
 const recognition=useRef(null),running=useRef(false),wanted=useRef(false),timer=useRef(null),processing=useRef(false),latest=useRef(null),suspendRef=useRef(suspended);
 const [voiceLang,setVoiceLang]=useState(()=>readVoiceLanguage()),voiceLangRef=useRef(voiceLang);
 const chooseVoiceLang=next=>{if(!['ja-JP','en-US'].includes(next)||next===voiceLangRef.current)return;voiceLangRef.current=next;setVoiceLang(next);rememberVoiceLanguage(next);setInterim('');setTranscript('');clearTimeout(warmTimer.current);if(wanted.current){clearTimeout(timer.current);clearTimeout(captureTimer.current);setMicState('reconnecting');try{recognition.current?.abort();}catch{}running.current=false;restart();}}; const toggleVoiceLang=()=>chooseVoiceLang(voiceLangRef.current==='en-US'?'ja-JP':'en-US');
 const [supports]=useState(()=>typeof window!=='undefined'&&Boolean(window.SpeechRecognition||window.webkitSpeechRecognition));
 const linkedFrame=Boolean(linkedDash)&&window.parent!==window;
 const micAllowed=()=>{try{const policy=document.permissionsPolicy||document.featurePolicy;return !policy?.allowsFeature||policy.allowsFeature('microphone')}catch{return true}};
 const changePhase=value=>{phaseRef.current=value;setPhase(value);};
 const standby=()=>{clearTimeout(activeTimer.current);changePhase('standby');setTranscript('');setStatus(universeRef.current?'Ready · Show me …':'Waiting for Hey, Dash / Dash…');};
 const stop=()=>{clearTimeout(captureTimer.current);clearTimeout(warmTimer.current);running.current=false;warmedWord.current='';cancelProfileWarp();processing.current=false;clearTimeout(activeTimer.current);releaseMeter();wanted.current=false;commandEpoch.current++;pending.current=null;clearTimeout(pendingTimer.current);clearTimeout(noticeTimer.current);setNotice('');setSuggestions([]);setTranscript('');setResultOpen(false);setHelpOpen(false);clearTimeout(timer.current);setMicState('off');setInterim('');setBusy(false);changePhase('off');const r=recognition.current;recognition.current=null;try{r?.abort();}catch{}setEnabled(false);};
 const returnAssistant=()=>{processing.current=false;setBusy(false);clearTimeout(pendingTimer.current);skipAutoReturn.current=true;commandEpoch.current++;pending.current=null;setOpen(true);setResultOpen(false);setShowEntryInUniverse(false);setHelpOpen(false);setCompact(false);setTranscript('');setInterim('');setSuggestions([]);clearTimeout(noticeTimer.current);setNotice('');if(wanted.current)activate();onAppCommand('close');};
 const activate=()=>{clearTimeout(activeTimer.current);setOpen(true);setCompact(false);changePhase('active');setStatus("I'm listening…");};
 const wakeChime=()=>{try{const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const ctx=new C();const o=ctx.createOscillator(),g=ctx.createGain();o.frequency.setValueAtTime(660,ctx.currentTime);o.frequency.setValueAtTime(880,ctx.currentTime+.09);g.gain.setValueAtTime(.035,ctx.currentTime);g.gain.exponentialRampToValueAtTime(.001,ctx.currentTime+.22);o.connect(g);g.connect(ctx.destination);o.start();o.stop(ctx.currentTime+.23);o.onended=()=>{ctx.close().catch(()=>{});};}catch{}};

 const speak=text=>playModelSpeech(text,{onStatus:message=>{if(message==='error')flash('モデル音声を再生できません。音声ボタンを再度タップしてください');}});
 async function resolveExact(word){
  const {lookupUniverse}=await loadUniverse();
  const k=norm(word),local=words.find(w=>norm(w.word)===k),map=lookupUniverse(k);
  let records=[];try{records=(await draftIndex()).get(k)||[];}catch{}
  let course=local;if(!course&&loadCourseWords)try{course=await loadCourseWords(k);}catch{}
  if(!map&&!course&&!records.length)return null;
  const first=records[0],examples=records.flatMap(r=>(r.examples||[]).map(e=>({...e,senseId:r.senseId})));
  if(course?.english&&!examples.some(e=>e.en===course.english))examples.unshift({en:course.english,ja:course.japanese});
  return {...map,...course,word:course?.word||map?.word||first?.headword||k,meaning:course?.meaning||map?.meaning||first?.meaningJa||'',records,examples,english:course?.english||examples[0]?.en||'',japanese:course?.japanese||examples[0]?.ja||''};
 }
 async function resolve(word){for(const candidate of wordCandidates(word)){const found=await resolveExact(candidate);if(found)return found;}return null;}
 async function candidates(word){const {universeEntries}=await loadUniverse();let draft=[];try{draft=[...(await draftIndex()).keys()];}catch{}return suggestVoiceWords(word,[...words.map(w=>norm(w.word)),...universeEntries().map(w=>w.word),...draft]);}
 const selected=()=>entry||current;
 async function execute(raw,alternatives=[]){
  const addressed=extractWake(raw);const parsed=parseVoice(addressed?.command||raw);
  if(parsed.kind==='grammar'){if(grammarRef.current!==null&&grammarRef.current===(parsed.value||''))return;commandEpoch.current++;processing.current=false;pending.current=null;clearTimeout(pendingTimer.current);clearTimeout(warmTimer.current);clearTimeout(activeTimer.current);setBusy(false);setSuggestions([]);setHelpOpen(false);setResultOpen(false);grammarRef.current=parsed.value||'';grammarPaused.current=false;grammarWarpUntil.current=Date.now()+850;setOpen(false);setCompact(true);setGrammarQuery(parsed.value||'');setInterim('');clearTimeout(captureTimer.current);if(wanted.current){try{recognition.current?.abort();}catch{running.current=false;restart();}}playProfileWarp(warpSound);return;}
  if(returnsToAssistant(parsed.kind,universeOpen)){returnAssistant();return;}
  if(parsed.kind==='stop'){stop();setStatus('音声操作を停止しました');return;}
  // Keep the next valid command while an asynchronous search is still resolving.
  if(processing.current){if(supersedesVoiceLookup(parsed.kind,parsed.value,universeOpen)){commandEpoch.current++;pending.current=null;clearTimeout(pendingTimer.current);processing.current=false;setBusy(false);}else{if(parsed.kind!=='unknown')pending.current={raw,alternatives};return;}}
  const epoch=commandEpoch.current;
  const valid=()=>epoch===commandEpoch.current;
  processing.current=true;setBusy(true);setInterim('');setTranscript(raw);setSuggestions([]);
  try{
   const cmd=parsed;const {kind,value}=cmd;
   if(returnsToAssistant(kind,universeOpen)){returnAssistant();return;}
   if(kind==='sleep'){if(wanted.current){setCompact(true);standby();setOpen(false);}else setStatus('先にマイクをオンにしてください');return;}
   if(kind==='help'){setCompact(true);setHelpOpen(true);return;}
   if(kind==='translation'){setShowJa(value==='show');setStatus('Translation '+(value==='show'?'on':'off'));return;}
   if(kind==='images'&&!universeOpen){setShowImage(value==='show');setStatus('Images '+(value==='show'?'on':'off'));return;}
   if(universeOpen&&['personal','weak','mission','review','quiz'].includes(kind)){const detail={kind,value,handled:false};window.dispatchEvent(new CustomEvent('vd-universe-voice',{detail}));if(detail.handled){flash('Universe learning');return;}}
   if(kind==='home'||kind==='quiz'||kind==='study'||kind==='sentence'||kind==='review'){
    if(universeOpen)skipAutoReturn.current=true;
    if(kind!=='close')setEntry(null);setShowEntryInUniverse(false);setResultOpen(false);setCompact(true);
    if(kind==='quiz')stop();
    onAppCommand(kind);setStatus(kind==='close'?'VocaDash に戻りました':'画面を切り替えました');return;
   }
   // The semantic graph is several MB. Keep the idle mic/grammar UI independent.
   const needsGraph=universeOpen||['search','focus','universe','examples','meaning'].includes(kind);
   const graph=needsGraph?await loadUniverse():null;
   if(!valid())return;
   const {lookupUniverse,universeEntries,getRelations}=graph||{};
 const suggestNext=(result,alternatives,relations)=>{if(!result?.word)return;const known=recognizedSearchTerms(alternatives).filter(k=>lookupUniverse(k)||localIndex.has(k));const links=relations||getRelations(result);setSuggestions(nextVoiceWords(result.word,known,links),'next');};
   if(universeOpen&&['examples','meaning','back','previous'].includes(kind)){
    let resolvedEntry=null,profileTarget=value;
    if(value&&['examples','meaning'].includes(kind)){resolvedEntry=quickVoiceEntry(value,words,lookupUniverse)||await (resolveVocabulary?resolveVocabulary(value):resolve(value));if(!valid())return;if(!resolvedEntry){flash('未登録: '+value);return;}profileTarget=resolvedEntry.word;}
    const detail={kind,value:profileTarget,resolvedEntry,handled:false};window.dispatchEvent(new CustomEvent('vd-universe-voice',{detail}));
    if(detail.returnHome){returnAssistant();return;}
    if(detail.handled){setResultOpen(false);setShowEntryInUniverse(false);if(detail.entry){setEntry(detail.entry);suggestNext(detail.entry,alternatives,detail.relations);}flash(detail.message||'Done');return;}
   }
   const directUniverse=opensVoiceUniverse(kind,value);
   if(universeOpen&&directUniverse){for(const candidate of wordCandidates(value)){const detail={kind:'search',value:candidate,relation:cmd.relation,localOnly:true,handled:false};window.dispatchEvent(new CustomEvent('vd-universe-voice',{detail}));if(detail.handled){if(detail.entry){setEntry(detail.entry);suggestNext(detail.entry,alternatives,detail.relations);}setResultOpen(false);setShowEntryInUniverse(false);setCompact(true);flash(detail.message||'Done');return;}}}
   if(universeOpen&&!directUniverse&&!(kind==='examples'&&value)&&['filter','focus','previous','pageBack','next','list','map','images','read','examples','meaning','search','universe'].includes(kind)){
    const cleaned=wordCandidates(value);const detail={...cmd,value:cleaned.length>1&&!lookupUniverse(cleaned[0])?cleaned.at(-1):value,handled:false,message:''};window.dispatchEvent(new CustomEvent('vd-universe-voice',{detail}));
    if(detail.handled){if(detail.entry){const result=await resolve(detail.entry.word);if(!valid())return;setEntry(result||detail.entry);setShowExamples(kind==='examples');setShowEntryInUniverse(true);setResultOpen(true);}else if(kind==='focus'||kind==='search'||kind==='universe'||kind==='previous'||kind==='filter'){setShowEntryInUniverse(false);setResultOpen(false);}if(detail.message?.includes('未登録'))flash(detail.message);else flash(detail.message||'Done');return;}
   }
   if(kind==='back'&&open){setResultOpen(false);setHelpOpen(false);setOpen(false);setCompact(true);if(wanted.current)standby();return;}
   if(kind==='next'||kind==='back'||kind==='previous'||kind==='pageBack'){setCompact(true);setEntry(null);setResultOpen(false);onAppCommand(kind==='previous'||kind==='pageBack'?'back':kind);setStatus('OK');return;}
   if(kind==='search'||kind==='focus'||(kind==='universe'&&value)||(kind==='examples'&&value)){
    // Registered networks are already in memory; open immediately instead of loading every course/draft batch.
    let result=directUniverse?quickVoiceEntry(value,words,lookupUniverse):null;
    if(!result&&/[ぁ-んァ-ヶ一-龯]/.test(value)){const matches=[...new Map([...universeEntries(),...words].filter(w=>String(w.meaning||'').split(/[・、,;；／/]/).some(m=>m.trim()===value)).map(w=>[norm(w.word),w])).values()];if(matches.length===1)result=matches[0];else if(matches.length>1){setSuggestions(matches.slice(0,4).map(w=>w.word),'retry');flash('候補を選んでください');return;}}
    if(!result)result=directUniverse&&resolveVocabulary?await resolveVocabulary(value):await resolve(value);
    // If the primary result is not registered, offer alternatives rather than silently choosing one.
    if(!valid())return;
    if(!result){
     const terms=recognizedSearchTerms(alternatives).filter(k=>!wordCandidates(value).includes(k));
     const confirmed=[];
     for(const term of terms.slice(0,4)){const found=resolveVocabulary?await resolveVocabulary(term):await resolve(term);if(!valid())return;if(found?.word)confirmed.push(found.word);}
     const guesses=searchAll?await searchAll(value):await candidates(value);if(!valid())return;
     const options=nextVoiceWords('',[...confirmed,...guesses]);
     setSuggestions(options,'retry');flash(options.length?'Did you mean…?':'I couldn’t find “'+value+'”. Try again.');return;
    }
    setEntry(result);setShowExamples(true);setCompact(true);
    if(directUniverse){
     setResultOpen(false);setShowEntryInUniverse(false);
     if(universeOpen){const detail={kind:'search',value:result.word,relation:cmd.relation,resolvedEntry:result,handled:false};window.dispatchEvent(new CustomEvent('vd-universe-voice',{detail}));suggestNext(result,alternatives,detail.relations);}
     else{onOpenUniverse(result,cmd.relation==='forms'?'forms':cmd.relation||'all');suggestNext(result,alternatives);}
     flash('Opening '+result.word+' universe');
    }else if(kind==='examples'&&value&&!universeOpen){setShowEntryInUniverse(false);setResultOpen(false);onOpenUniverse(result,'profile');flash('Word profile: '+result.word);}else{setShowEntryInUniverse(universeOpen);setResultOpen(true);flash(result.word+' found');}
    return;
   }
   const target=selected();
   if(kind==='universe'||kind==='filter'){if(!target){setStatus('まず単語を指定してください');return;}
    setResultOpen(false);onOpenUniverse(target,kind==='filter'?value:'all');flash('Opening '+target.word+' universe');return;}
   if(kind==='meaning'||kind==='examples'){if(!target){setStatus('まず単語を指定してください');return;}const result=await resolve(target.word);if(!valid())return;setEntry(result||target);setShowExamples(kind==='examples');setResultOpen(true);flash('Done');return;}
   if(kind==='read'){if(!target){setStatus('まず単語を指定してください');return;}
    const num={first:0,second:1,third:2}[value];const ex=target.examples||[{en:target.english}];
    const line=num===undefined?target.word:ex[num]?.en;if(!line){setStatus('例文は未登録です');return;}speak(line);setStatus('Reading aloud');return;}
   flash('I didn’t catch that. Try again.');
  }catch(e){if(valid())flash('操作できませんでした。もう一度お試しください。');}
  finally{if(valid()){processing.current=false;setBusy(false);const next=pending.current;pending.current=null;if(next&&(wanted.current||open)){const queuedEpoch=commandEpoch.current;clearTimeout(pendingTimer.current);pendingTimer.current=setTimeout(()=>{if((wanted.current||open)&&queuedEpoch===commandEpoch.current)latest.current?.(next.raw,next.alternatives);},0);}}}
 }
 latest.current=execute;
 suspendRef.current=suspended;
 function restart(){
  clearTimeout(timer.current);
  if(!wanted.current)return;
  timer.current=setTimeout(()=>{
   if(!wanted.current)return;
   if(document.hidden){stop();setStatus('画面が非表示になったため停止しました');return;}
   if(grammarPaused.current)return;
   if(modelPlaying.current||window.speechSynthesis?.speaking||suspendRef.current||Date.now()<grammarWarpUntil.current){restart();return;}
   if(running.current)return;
   setMicState('starting');
   try{if(recognition.current){recognition.current.lang=voiceLangRef.current;applyGrammarSpeechBias(recognition.current,voiceLangRef.current);}recognition.current?.start();clearTimeout(captureTimer.current);captureTimer.current=setTimeout(()=>{if(!wanted.current||modelPlaying.current)return;stop();setStatus('音声認識サービスから応答がありません。中央の光を再度タップしてください');},15000);}catch{
    if(++restartFailures.current>=3){stop();setStatus('音声認識を再開できません。中央の光をタップしてください');}
    else restart();
   }
  },voiceRestartDelay(restartFailures.current));
 }
 function start(inGrammar=false){
  if(inGrammar!==true){setCompact(false);setOpen(true);}setResultOpen(false);setHelpOpen(false);setTranscript('');setInterim('');setSuggestions([]);setNotice('');
  if(!supports){setStatus('このブラウザでは音声認識に対応していません。別タブでVocaDashを開いてお試しください。');return;}
  if(linkedFrame&&!micAllowed()){setStatus('埋め込み画面のマイクが許可されていません。Tracegramの右上から別タブで開いてください。');return;}
  if(suspended){flash('音読モードから戻ってから開始してください');return;}
  if(wanted.current){stop();setStatus('停止しました');return;}
  void unlockProfileWarp();
  const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
  let r;try{r=new SR()}catch{setStatus('音声認識を開始できません。別タブでお試しください。');return;}recognition.current=r;r.lang=voiceLangRef.current;const appleTouch=isAppleTouchDevice(navigator.userAgent,navigator.platform,navigator.maxTouchPoints);r.continuous=!appleTouch;r.interimResults=true;r.maxAlternatives=5;
  applyGrammarSpeechBias(r,voiceLangRef.current);
  restartFailures.current=0;audioRetry.current=0;meterRetry.current=false;running.current=false;
  wanted.current=true;setEnabled(true);setMicState('starting');
  if(inGrammar===true){changePhase('active');setStatus('音声操作を開始しています');}else activate();
  setStatus('マイクを許可してください');
  const live=()=>recognition.current===r&&wanted.current;
  const reconnectCapture=()=>{if(!live()||modelPlaying.current)return;clearTimeout(captureTimer.current);if(++audioRetry.current>3){stop();setStatus('音声入力が開始できません。マイク権限と接続をご確認ください');return;}setMicState('reconnecting');setStatus('音声入力を再接続しています');try{r.abort();}catch{running.current=false;restart();}};
  const captured=()=>{if(!live()||modelPlaying.current)return;clearTimeout(captureTimer.current);audioRetry.current=0;restartFailures.current=0;setMicState('listening');setStatus(phaseRef.current==='standby'?'Waiting for Hey, Dash / Dash…':"I'm listening…");};
  r.onstart=()=>{if(!live())return;running.current=true;if(modelPlaying.current){try{r.abort();}catch{}return;}setMicState('starting');setStatus('音声入力を確認しています');clearTimeout(captureTimer.current);captureTimer.current=setTimeout(reconnectCapture,7000);};
  r.onaudiostart=captured;
  r.onaudioend=()=>{if(!live())return;clearTimeout(captureTimer.current);setMicState(modelPlaying.current?'model':'reconnecting');if(!modelPlaying.current)captureTimer.current=setTimeout(reconnectCapture,2500);};
  r.onspeechstart=()=>{if(live()&&!modelPlaying.current){captured();setMicState('speaking');}};
  r.onspeechend=()=>{if(live()&&!modelPlaying.current)setMicState('listening');};
  r.onnomatch=()=>{if(live()){setInterim('');flash('聞き取れませんでした。もう一度話してください');}};
  r.onresult=e=>{
   if(recognition.current!==r||r.lang!==voiceLangRef.current||!wanted.current||suspendRef.current||document.hidden||modelPlaying.current||window.speechSynthesis?.speaking||grammarPaused.current||Date.now()<grammarWarpUntil.current)return;
   captured();const segments=speechSegments(e);
   if(segments.interim){setInterim(normalizeGrammarSpeech(segments.interim));setMicState('speaking');if(grammarRef.current===null){const profileWord=speculativeProfileWord(segments.interim);if(profileWord&&phaseRef.current==='active')warmRef.current?.(profileWord);const word=speculativeVoiceWord(segments.interim);clearTimeout(warmTimer.current);if(word&&phaseRef.current==='active')warmTimer.current=setTimeout(()=>warmRef.current?.(word),100);}}
   if(!segments.final.length)return;
   clearTimeout(warmTimer.current);setInterim('');
   for(const hypotheses of segments.final){
    if(!wanted.current)break;
    const alternatives=grammarSpeechAlternatives(hypotheses);
    setTranscript(alternatives[0]||'');
    if(grammarRef.current!==null){
     if(alternatives.some(isGrammarReturnCommand)){returnFromGrammar();break;}
     if(alternatives.some(t=>parseVoice(t).kind==='stop')){stop();break;}
     const next=alternatives.find(t=>parseVoice(t).kind==='grammar');
     if(next)latest.current?.(next,alternatives);
     continue;
    }
    const routed=routeVoice(alternatives,phaseRef.current,{universeOpen:universeRef.current,candidates:suggestionsRef.current});
    if(!routed)continue;
    if(routed.kind==='wake'){
     const wasStandby=phaseRef.current==='standby';
     activate();
     if(routed.command)latest.current?.(routed.command,alternatives);
     else{if(wasStandby)wakeChime();setTranscript('Dash');}
    }else latest.current?.(routed.command,alternatives);
   }
  };
  r.onerror=e=>{if(!live())return;clearTimeout(captureTimer.current);if(modelPlaying.current&&e.error==='aborted')return;
   if(e.error==='phrases-not-supported'){disableGrammarSpeechBias(r);running.current=false;restart();return;}
   if(['not-allowed','service-not-allowed'].includes(e.error)){stop();setStatus(linkedFrame?'マイクが拒否されました。権限を確認するか、右上の別タブで開いてください。':'マイクへのアクセスが拒否されました');flash('ブラウザのマイク権限をご確認ください');return;}
   if(e.error==='audio-capture'&&meter.current&&!meterRetry.current){meterRetry.current=true;releaseMeter();}
   if(['audio-capture','network'].includes(e.error)){if(++audioRetry.current>3){stop();setStatus('音声認識を再接続できません');flash('マイクまたはネットワークをご確認ください');return;}setMicState('reconnecting');flash('音声認識を再接続しています');try{r.abort();}catch{};captureTimer.current=setTimeout(()=>{if(live()&&running.current){running.current=false;restart();}},2500);}
   else if(e.error==='no-speech'){setInterim('');setMicState('reconnecting');captureTimer.current=setTimeout(reconnectCapture,2500);}
  };
  r.onend=()=>{if(recognition.current!==r)return;clearTimeout(captureTimer.current);running.current=false;setInterim('');setMicState(modelPlaying.current?'model':'reconnecting');if(wanted.current&&!modelPlaying.current)restart();};
  try{r.start();clearTimeout(captureTimer.current);captureTimer.current=setTimeout(()=>{if(live()&&!modelPlaying.current){stop();setStatus('マイクの許可と音声認識サービスを確認し、再度タップしてください');}},20000);
   // A separate, local analyser is optional; it never sends or plays audio.
   if(!appleTouch){const m=createVoiceMeter();meter.current=m;m.start().then(ok=>{if(meter.current===m&&wanted.current){setMeterReady(ok);if(!ok)releaseMeter();}});}
  }catch{stop();setStatus(linkedFrame?'マイクを開始できません。右上の別タブで開いてお試しください。':'マイクを開始できませんでした');flash('マイクを開始できませんでした');}
 }
 function returnFromGrammar(){cancelProfileWarp();grammarRef.current=null;grammarPaused.current=false;grammarWarpUntil.current=0;setGrammarQuery(null);setOpen(true);setCompact(false);setTranscript('');setInterim('');if(wanted.current){activate();restart();}}
 function grammarPlayback(active){grammarPaused.current=active;if(!wanted.current)return;if(active){clearTimeout(timer.current);clearTimeout(captureTimer.current);setInterim('');try{recognition.current?.abort();}catch{running.current=false;}}else restart();}
 useEffect(()=>{const handler=e=>{modelPlaying.current=Boolean(e.detail?.playing);if(!wanted.current)return;if(modelPlaying.current){clearTimeout(timer.current);clearTimeout(captureTimer.current);setInterim('');setMicState('model');try{recognition.current?.abort();}catch{running.current=false;}}else{setMicState('reconnecting');restart();}};window.addEventListener('vd-model-speech',handler);return()=>window.removeEventListener('vd-model-speech',handler);},[]);
 useEffect(()=>{if(!open&&!enabled)return;const preload=()=>{warmVocabularyIndex().catch(()=>{});};const id=setTimeout(preload,50);return()=>clearTimeout(id);},[open,enabled]);
 useEffect(()=>{if(wasUniverseOpen.current&&!universeOpen){if(wanted.current&&!skipAutoReturn.current)stop();skipAutoReturn.current=false;}wasUniverseOpen.current=universeOpen;},[universeOpen,enabled]);
 useEffect(()=>{if(!dashboardOpen&&!universeOpen&&wanted.current&&!open&&grammarRef.current===null)stop();},[dashboardOpen,universeOpen]);
 useEffect(()=>{const show=()=>{setOpen(true);setCompact(false);setHelpOpen(false);setResultOpen(false);};window.addEventListener('vd-open-dash',show);return()=>window.removeEventListener('vd-open-dash',show);},[]);
 useEffect(()=>{if(readyRef)readyRef.current=true;return()=>{if(readyRef)readyRef.current=false;};},[readyRef]);
 useEffect(()=>{if(requested){setOpen(true);setCompact(false);onRequestHandled?.();}},[requested]);
 useEffect(()=>{const launch=()=>{if(wanted.current){setOpen(true);setCompact(false);return;}start();};window.addEventListener('vd-start-dash',launch);return()=>window.removeEventListener('vd-start-dash',launch);},[suspended]);
 useEffect(()=>{if(suspended&&wanted.current){stop();setStatus('音読と競合しないよう音声操作を停止しました');}},[suspended]);
 useEffect(()=>{
  const hidden=()=>{if(document.hidden&&wanted.current){stop();setStatus('画面が非表示になったため停止しました');}};
  document.addEventListener('visibilitychange',hidden);
  return()=>{document.removeEventListener('visibilitychange',hidden);wanted.current=false;clearTimeout(captureTimer.current);meter.current?.close();meter.current=null;clearTimeout(timer.current);clearTimeout(noticeTimer.current);clearTimeout(pendingTimer.current);clearTimeout(activeTimer.current);clearTimeout(warmTimer.current);try{recognition.current?.abort();}catch{}};
 },[]);
 return createPortal(<div className={"vd-voice-shell"+(universeOpen?" in-universe":"")+(dashboardOpen&&!universeOpen&&!enabled&&!helpOpen&&!resultOpen?" vd-voice-home-idle":"")}>
  {grammarQuery!==null&&<Suspense fallback={<p role="status">文法を準備しています…</p>}><GrammarSearchPanel key={grammarQuery} initialQuery={grammarQuery} initialWarp closeLabel="Dashへ戻る" voiceEnabled={enabled} voicePaused={grammarPaused.current} voiceTranscript={interim||transcript} onVoiceToggle={()=>enabled?stop():start(true)} onPlaybackChange={grammarPlayback} onClose={returnFromGrammar}/></Suspense>}
  {grammarQuery===null&&(!universeOpen||!voiceDock)&&<VoiceOrb voiceLang={voiceLang} onVoiceLangChange={chooseVoiceLang} enabled={enabled} phase={phase} micState={micState} busy={busy} visible={open&&!compact} full={open&&!compact&&!resultOpen&&!universeOpen&&(!helpOpen||linkedFrame)} supports={supports} status={status} onStart={start} onClose={()=>{stop();setOpen(false);setCompact(true);}} meter={meter} meterReady={meterReady} onMinimize={()=>{setOpen(false);setCompact(true);}} onExpand={()=>{setOpen(true);setResultOpen(false);setHelpOpen(false);setCompact(false);}} onStop={()=>{stop();setStatus('マイクを停止しました');setOpen(true);setCompact(false);setResultOpen(false);setSuggestions([]);setHelpOpen(false);setNotice('');}} transcript={interim||transcript} interim={Boolean(interim)} notice={notice} suggestions={suggestions} onChoose={word=>{setSuggestions([]);execute(voiceCandidateCommand(word));}}/>}
  {grammarQuery===null&&universeOpen&&voiceDock&&enabled&&createPortal(<div className="vu-live-voice"><span className="vu-live-indicator" data-state={micState}/><span role="status" className="vu-live-copy"><strong>{micState==='model'?<span className="vu-live-model-icon" role="img" aria-label="モデル音声を再生中"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3zM15 9a4 4 0 0 1 0 6M18 6a8 8 0 0 1 0 12"/></svg></span>:micState==='starting'?'Connecting microphone…':micState==='reconnecting'?'Reconnecting…':busy?'Processing…':phase==='standby'?'Ready · Show me …':micState==='speaking'?'Listening to you…':micState==='listening'?'Listening…':'Microphone off'}</strong><small className="vu-live-transcript" title={interim||transcript||notice||''}>{interim||transcript||notice||'—'}</small></span><button type="button" className="vu-voice-lang" onClick={toggleVoiceLang} aria-label="音声認識言語を切り替える" title="音声認識: 日本語 / English">{voiceLang==='ja-JP'?'JP':'EN'}</button><button type="button" onClick={returnAssistant} aria-label="Return to full-screen Dash Assistant">↩ Dash</button><button type="button" className="vu-live-stop" onClick={()=>{stop();setStatus('音声操作を停止しました');}} aria-label="Stop listening">■</button>{<div className="vu-live-suggestions" aria-label="音声検索候補"><small className="vu-suggestion-caption">{suggestionMode==='retry'?'候補を選択':'Explore next'}</small>{suggestions.map((word,i)=><button key={word} onClick={()=>execute(voiceCandidateCommand(word))}><span className="vu-suggestion-number">{i+1}</span>{word}</button>)}</div>}</div>,voiceDock)}
  {grammarQuery===null&&universeOpen&&voiceDock&&!enabled&&createPortal(<div className="vu-live-voice vu-voice-idle"><span className="vu-live-copy"><strong>Dash Assistant</strong></span><button type="button" className="vu-voice-lang" onClick={toggleVoiceLang} aria-label="音声認識言語を切り替える">{voiceLang==='ja-JP'?'JP':'EN'}</button><button type="button" onClick={()=>{if(linkedFrame){setOpen(true);setCompact(false);setHelpOpen(false)}else setHelpOpen(v=>!v);setResultOpen(false);}} aria-label="音声コマンドのヘルプ" title="音声コマンド">?</button><button type="button" className="vu-dock-mic" onClick={start} aria-label="Start Voice Control" title="音声操作を開始"><svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/></svg> Voice Control</button></div>,voiceDock)}
  {helpOpen&&!linkedFrame&&<section className="vd-voice-panel vd-voice-help" aria-label="Voice help">
   <header><strong>Dash Assistant · Commands</strong><button type="button" onClick={()=>setHelpOpen(false)} aria-label="Close help">×</button></header>
   <p>{status} · マイクは手動でオンにしてください。起動後は「Show me ...」と続けて指示できます。待機を選んだ場合はDashと呼びかけてください。</p><form onSubmit={e=>{e.preventDefault();if(typed.trim()){const addressed=extractWake(typed.trim());if(addressed){if(wanted.current)activate();if(addressed.command)execute(addressed.command);}else execute(typed.trim());setTyped('');setHelpOpen(false);}}}><input aria-label="Type a voice command" value={typed} onChange={e=>setTyped(e.target.value)} placeholder="Show me beautiful"/><button type="submit">Go</button></form>
   <p><button type="button" onClick={toggleVoiceLang}>音声認識: {voiceLang==='ja-JP'?'日本語':'English'}</button>　例: beeの類義語を表示して / cookの例文を見せて / 関係詞がわからない / 現在分詞を教えて</p><p>Dash, show me innovation / develop / sustainable · I want to take a look at important · Show me synonyms of important · Expand synonyms · Expand beauty · Show me an example sentence of beauty · Back (previous screen) · Back home (Dash) · Go to sleep · Stop listening</p><p className="vd-voice-privacy">待機中もマイクを使用します。ブラウザによっては外部の音声認識サービスを利用します。</p>
  </section>}
  {resultOpen&&entry&&(!universeOpen||showEntryInUniverse)&&<section className="vd-voice-panel vd-voice-result" aria-label="Vocabulary search result"><header><small>VOCABULARY RESULT</small><button type="button" onClick={()=>setResultOpen(false)} aria-label="Close result">×</button></header>
   {entry&&(!universeOpen||showEntryInUniverse)&&<div className="vd-voice-entry"><h3>{entry.word}</h3>{showJa&&<p>{entry.meaning}</p>}{entry.image&&showImage&&<CdnImage src={assetImage(entry.image)} alt=""/>}<button onClick={()=>speak(entry.word)}>♫ Pronounce</button><button onClick={()=>{setResultOpen(false);onOpenUniverse(entry);}}>◉ Universe</button>
   {entry.records?.length>0&&<small className="vd-voice-draft">追加教材 β・未校閲の語義を含みます</small>}
   {entry.records?.map(r=><div key={r.senseId} className="vd-voice-sense"><b>{r.partOfSpeech} · {r.definitionEn}</b>{showJa&&<p>{r.meaningJa}</p>}{showExamples&&r.examples?.map(e=><div key={e.id}><p>{e.en} <button onClick={()=>speak(e.en)}>♫</button></p>{showJa&&<small>{e.ja}</small>}</div>)}</div>)}
   {!entry.records?.length&&showExamples&&entry.examples?.map((e,i)=><div key={i}><p>{e.en} <button onClick={()=>speak(e.en)}>♫</button></p>{showJa&&<small>{e.ja}</small>}</div>)}</div>}
  </section>}
  <div style={grammarQuery!==null?{display:'none'}:undefined} className={"vd-voice-bottom"+(universeOpen&&voiceDock?" vd-voice-docked":"")}>
   <button type="button" className="vd-voice-help-button" style={{width:'auto',padding:'0 9px',fontSize:11,whiteSpace:'nowrap'}} title="FACTBOOK 英文法検索" aria-label="英文法動画検索" onClick={()=>{stop();setOpen(false);setCompact(true);setGrammarQuery('');}}>文法</button>
   <button type="button" className="vd-voice-help-button" aria-label="Open Dash Assistant" title="Dash Assistant" onClick={()=>{setOpen(true);setCompact(false);setHelpOpen(false);setResultOpen(false);}}>?</button>
   <div className="vd-voice-launch">
    <button type="button" className={'vd-voice-button vd-voice-round'+(enabled?(phase==='standby'?' standby':' listening'):'')} aria-label={enabled?'Stop microphone':'Start Voice Control'} title={enabled?'Stop microphone':'Start Voice Control'} aria-pressed={enabled} aria-describedby="vd-voice-live" onClick={()=>{if(wanted.current){stop();setOpen(false);setResultOpen(false);setHelpOpen(false);setSuggestions([]);setStatus('音声操作を停止しました');}else start();}}>
     <svg viewBox="0 0 24 24" width="29" height="29" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{enabled?<rect x="6.5" y="6.5" width="11" height="11" rx="2" fill="currentColor" stroke="none"/>:<><rect x="9" y="2.5" width="6" height="12" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3.5M8.5 21.5h7"/></>}</svg>
    </button>
    <span className="vd-voice-launch-label">{enabled?(micState==='model'?'Model audio':micState==='starting'?'Connecting…':micState==='reconnecting'?'Reconnecting…':phase==='standby'?'Standby':micState==='listening'||micState==='speaking'?'Listening':'Microphone'):'Voice Control'}</span>
   </div>
  </div>
 </div>,document.body);
}
