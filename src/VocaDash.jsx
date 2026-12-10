import {playProfileWarp,cancelProfileWarp} from './lib/profileWarp.js';
import {playModelSpeech,cancelModelSpeech} from './lib/modelSpeech.js';
import {recordClassroom, startQuestion} from './classroom/client';
import React, { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { CATALOG, firstUnit, sourcePath, normalizeWords, assetImage, safeLoad, safeSave, updateRecord, isDue, summaryFor, shuffled, splitDialogueTurns, makeSessionQueue, splitTargetSegments, STORAGE_KEY } from './lib/learning';
import './VocaDash.css';
const MemoryTrainer=lazy(()=>import('./components/MemoryTrainer.jsx'));
const PeriodicPractice=lazy(()=>import('./components/PeriodicPractice.jsx'));
const CourseLibrary=lazy(()=>import('./components/CourseLibrary.jsx'));
const VocaSheet=lazy(()=>import('./components/VocaSheet.jsx'));
import {applyMemoryAttempt,memorySnapshot,quizMemoryAttempt,universeMemoryAttempt} from './lib/memoryBridge.js';
import {mastery as quizMastery} from './lib/memoryEngine.js';
const CourseMission=lazy(()=>import('./components/CourseMission.jsx'));
const ClassroomMission=lazy(()=>import('./components/CourseMission.jsx').then(m=>({default:m.ClassroomMission})));
const DirectClassroom=lazy(()=>import('./components/CourseMission.jsx').then(m=>({default:m.DirectClassroom})));
const ReadingPractice=lazy(()=>import('./components/ReadingPractice'));
const VocaUniverse=lazy(()=>import('./components/VocaUniverse'));
const VoiceControl=lazy(()=>import('./components/VoiceControl'));
const GrammarSearchPanel=lazy(()=>import('./components/GrammarSearchPanel.jsx'));
const QuizStudio=lazy(()=>import('./components/QuizStudio'));
import LearningSpace from './components/LearningSpace';
import {categoryUnit,categoryCourse} from './lib/category.js';
const findVocabulary=(...args)=>import('./lib/vocabularyLookup.js').then(m=>m.findVocabulary(...args));
const searchVocabulary=(...args)=>import('./lib/vocabularyLookup.js').then(m=>m.searchVocabulary(...args));
import {missionWords,missionCounts,readingRounds} from './lib/courseMission.js';
import {courseEvidence,courseAverage,courseProgressAverage} from './lib/courseRetention.js';
import { saveReadingProgress, READING_SCORE_VERSION } from './lib/reading';

import {draftCourseLoader} from './lib/draftCourse.js';
import {shouldAutoAdvance,CORRECT_ADVANCE_MS} from './lib/learningFlow.js';
const MODULES = import.meta.glob('./data/*.json');
function unitLoader(c,u){const draft=draftCourseLoader(c,u);if(draft)return draft;const data=categoryUnit(c,u);return data?()=>Promise.resolve({default:data}):MODULES[sourcePath(c,u)];}
let courseIndexPromise;
function courseIndex(){if(!courseIndexPromise){const units=CATALOG.flatMap(c=>(c.id.startsWith('draft-')?[{id:'all'}]:c.units.filter(u=>!u.id.startsWith('unit-'))).map(u=>({c:c.id,u:u.id,load:categoryCourse(c.id)?(categoryUnit(c.id,u.id)?()=>Promise.resolve({default:categoryUnit(c.id,u.id)}):null):unitLoader(c.id,u.id)}))).filter(x=>x.load);courseIndexPromise=Promise.allSettled(units.map(async x=>normalizeWords((await x.load()).default,x.c,x.u))).then(results=>{const index=new Map();for(const r of results)if(r.status==='fulfilled')for(const w of r.value){const key=w.word.toLowerCase().trim();if(!index.has(key))index.set(key,w);}if(results.some(r=>r.status==='rejected'))courseIndexPromise=null;return index;}).catch(e=>{courseIndexPromise=null;throw e;});}return courseIndexPromise;}

let quizEffectsAudioContext;
function playQuizFeedbackSound(correct, enabled) {
  if(correct && typeof document !== 'undefined') showCorrectCelebration();
  if (!enabled || typeof window === 'undefined') return;
  const Context = window.AudioContext || window.webkitAudioContext;
  if (!Context) return;
  try {
    if (!quizEffectsAudioContext) quizEffectsAudioContext = new Context();
    if (quizEffectsAudioContext.state === 'suspended') {
      quizEffectsAudioContext.resume().catch(() => {});
    }
    const now = quizEffectsAudioContext.currentTime;
    const notes = correct
      ? [[523.25,0],[659.25,.065],[783.99,.13],[1046.5,.22],[1318.51,.28]]
      : [[392, 0], [329.63, 0.15]];
    notes.forEach(([frequency, delay]) => {
      const oscillator = quizEffectsAudioContext.createOscillator();
      const volume = quizEffectsAudioContext.createGain();
      const start = now + delay;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      volume.gain.setValueAtTime(0.0001, start);
      volume.gain.exponentialRampToValueAtTime(correct ? (frequency>1000?.024:.052) : 0.052, start + 0.025);
      volume.gain.exponentialRampToValueAtTime(0.0001, start + (correct ? 0.31 : 0.31));
      oscillator.connect(volume);
      volume.connect(quizEffectsAudioContext.destination);
      oscillator.start(start);
      oscillator.stop(start + 0.36);
    });
  } catch {
    // Audio may be unavailable or blocked; the visual result always remains available.
  }
}

// A transient, accessible visual reward shared by all existing feedback callbacks.
let rewardTimer;
function showCorrectCelebration(){
 if(!document.body)return;
 document.querySelector('.vd-golden-reward')?.remove();clearTimeout(rewardTimer);
 const root=document.createElement('div');root.className='vd-golden-reward';root.setAttribute('aria-hidden','true');
 const halo=document.createElement('div');halo.className='vd-reward-halo';root.appendChild(halo);
 const badge=document.createElement('div');badge.className='vd-reward-medal';badge.textContent='✓';root.appendChild(badge);
 const label=document.createElement('div');label.className='vd-reward-label';label.textContent='Excellent!';root.appendChild(label);
 for(let i=0;i<24;i++){const star=document.createElement('i'),ang=i*Math.PI*2/24,dist=90+(i%4)*25;star.textContent=i%3===0?'✦':'•';star.style.setProperty('--dx',Math.cos(ang)*dist+'px');star.style.setProperty('--dy',Math.sin(ang)*dist+'px');star.style.setProperty('--delay',(i%5)*.025+'s');root.appendChild(star)}
 document.body.appendChild(root);rewardTimer=setTimeout(()=>root.remove(),1050);
}
// One short click and frequency sweep; triggered directly by the user's tap.
// Render a short original click + acceleration effect into a PCM WAV.
// HTMLAudio plays from the actual tap; Web Audio is a secondary route.
let universeEffectAudio, universeEffectContext, universeEffectSamples;
function universeEffectBuffer() {
  if(universeEffectSamples)return universeEffectSamples;
  const rate=24000,length=Math.floor(rate*.68),samples=new Float32Array(length);
  let phase=0,phase2=0,seed=1234567,low=0;
  for(let i=0;i<length;i++){
    const t=i/rate;seed=(Math.imul(seed,1664525)+1013904223)>>>0;
    const noise=seed/4294967296*2-1;low=low*.83+noise*.17;
    const click=t<.085?(.42*Math.sin(2*Math.PI*(1150*t-3600*t*t))+.24*noise)*Math.exp(-t*68):0;
    const u=(t-.055)/.625;
    let sweep=0;
    if(u>0&&u<1){
      const env=Math.sin(Math.PI*u)**1.1;
      phase+=2*Math.PI*(115*Math.pow(12,u))/rate;phase2+=2*Math.PI*(190*Math.pow(9,u))/rate;
      sweep=env*(.38*Math.sin(phase)+.16*Math.sin(phase2)+.21*(noise-low));
    }
    samples[i]=Math.max(-.95,Math.min(.95,click+sweep));
  }
  universeEffectSamples={rate,samples};return universeEffectSamples;
}
function universeEffectUrl(){
  const {rate,samples}=universeEffectBuffer(),buf=new ArrayBuffer(44+samples.length*2),v=new DataView(buf);
  const tag=(p,k)=>{for(let i=0;i<k.length;i++)v.setUint8(p+i,k.charCodeAt(i));};
  tag(0,'RIFF');v.setUint32(4,buf.byteLength-8,true);tag(8,'WAVE');tag(12,'fmt ');v.setUint32(16,16,true);v.setUint16(20,1,true);v.setUint16(22,1,true);v.setUint32(24,rate,true);v.setUint32(28,rate*2,true);v.setUint16(32,2,true);v.setUint16(34,16,true);tag(36,'data');v.setUint32(40,samples.length*2,true);
  for(let i=0;i<samples.length;i++)v.setInt16(44+i*2,Math.round(samples[i]*32767),true);
  return URL.createObjectURL(new Blob([buf],{type:'audio/wav'}));
}
function playUniverseLaunchSound(enabled) {
  if(!enabled||typeof window==='undefined')return;
  try{
    const Context=window.AudioContext||window.webkitAudioContext;
    if(Context&&(!universeEffectContext||universeEffectContext.state==='closed'))universeEffectContext=new Context();
    const ctx=universeEffectContext;
    // Resume within the gesture so WebKit can unlock the fallback.
    const resumed=ctx&&ctx.state!=='running'?ctx.resume().catch(()=>{}):Promise.resolve();
    const fallback=()=>resumed.then(()=>{
      if(!ctx||ctx.state!=='running')return;
      const {rate,samples}=universeEffectBuffer(),buffer=ctx.createBuffer(1,samples.length,rate);buffer.getChannelData(0).set(samples);
      const source=ctx.createBufferSource(),gain=ctx.createGain();source.buffer=buffer;gain.gain.value=.8;source.connect(gain);gain.connect(ctx.destination);source.start();source.onended=()=>{source.disconnect();gain.disconnect();};
    }).catch(()=>{});
    if(!universeEffectAudio){universeEffectAudio=new Audio(universeEffectUrl());universeEffectAudio.preload='auto';universeEffectAudio.volume=.85;}
    universeEffectAudio.pause();universeEffectAudio.currentTime=0;
    const played=universeEffectAudio.play();if(played?.catch)played.catch(fallback);
  }catch{/* effect must never block the learning workspace */}
}
function stopUniverseLaunchSound(){cancelProfileWarp();try{universeEffectAudio?.pause();}catch{/* no-op */}}
function UniverseLaunchButton({entry,onLaunch}) {
  return <span className="vu-launch-wrap"><button type="button" className="vu-launch vu-launch-round" onClick={()=>onLaunch(entry)} aria-label={entry.word+' の Voca Universe 関連語マップを開く'} aria-haspopup="dialog">
    <span className="vu-launch-symbol" aria-hidden="true"><svg viewBox="0 0 48 48" fill="none"><circle cx="24" cy="24" r="5" fill="currentColor"/><ellipse cx="24" cy="24" rx="19" ry="9" stroke="currentColor" strokeWidth="1.6" transform="rotate(-35 24 24)"/><ellipse cx="24" cy="24" rx="19" ry="9" stroke="currentColor" strokeWidth="1.6" transform="rotate(55 24 24)"/><circle cx="36" cy="13" r="2.5" fill="currentColor"/><circle cx="11" cy="30" r="2" fill="currentColor"/></svg></span>
    </button><span className="vu-launch-label" aria-hidden="true">VOCA UNIVERSE</span></span>;
}

const modes = [
  { id: 'study', label: '単語で覚える', icon: '▣' },
  { id: 'sentence', label: '例文で覚える', icon: '▤' },
  { id: 'reading', label: '例文を音読', icon: '◉' },
  { id: 'quiz', label: '確認テスト', icon: '✦' },
  { id: 'listening', label: '音声×画像', icon: '♫', masterOnly: true },
  { id: 'review', label: '復習', icon: '↻' }
];
const icons = {
  speaker: <><path d="M11 5 6 9H3v6h3l5 4V5Z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  back: <path d="m15 18-6-6 6-6"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  repeat: <><path d="m17 2 4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-3v2a3 3 0 0 1-3 3H3"/></>,
  cards: <><rect x="3" y="4" width="17" height="14" rx="2"/><path d="M7 22h11a3 3 0 0 0 3-3V8"/></>,
  list: <><path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/></>,
  close: <path d="M18 6 6 18M6 6l12 12"/>,
  sliders: <><path d="M4 7h16M4 17h16"/><circle cx="9" cy="7" r="2"/><circle cx="15" cy="17" r="2"/></>,
};
function Icon({ name, size = 19 }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" fill="none" aria-hidden="true">{icons[name] || icons.cards}</svg>;
}
function HighlightedExample({ text, word }) {
  return splitTargetSegments(text, word).map((part, index) =>
    part.highlighted
      ? <mark className="vd-target-highlight" key={index}>{part.text}</mark>
      : <React.Fragment key={index}>{part.text}</React.Fragment>
  );
}
function QuizSentence({ text, highlightWord }) {
  const turns = splitDialogueTurns(text);
  return (
    <h2 className={'vd-quiz-sentence' + (turns ? ' vd-quiz-dialogue' : '')}>
      {turns ? turns.map((turn, index) => (
        <span className="vd-quiz-turn" key={index}>
          <span className="vd-quiz-speaker">{turn.speaker}:</span>
          <span className="vd-quiz-utterance"><HighlightedExample text={turn.text} word={highlightWord}/></span>
        </span>
      )) : <HighlightedExample text={text} word={highlightWord}/>}
    </h2>
  );
}

function ProgressMedallion({ value, title, detail, variant }) {
  const percent = Math.max(0, Math.min(100, Number(value) || 0));
  const circumference = 2 * Math.PI * 67;
  const dash = circumference * percent / 100;
  const reading = variant === 'reading';
  const id = reading ? 'vd-reading' : 'vd-mastery';
  const accent = reading ? '#5ce9bf' : '#83baff';
  const endAngle = (percent / 100) * Math.PI * 2 - Math.PI / 2;
  return (
    <div className={'vd-progress-medallion '+(reading ? 'is-reading' : 'is-mastery')}
      role="meter" aria-label={title} aria-valuemin={0} aria-valuemax={100} aria-valuenow={percent}>
      <div className="vd-medallion-visual">
        <svg className="vd-medallion-svg" viewBox="0 0 180 180" aria-hidden="true">
          <defs>
            <linearGradient id={id+'-fill'} x1="0%" y1="100%" x2="100%" y2="0%">
              <stop offset="0%" stopColor={reading ? '#178f83' : '#5067da'}/>
              <stop offset="55%" stopColor={accent}/>
              <stop offset="100%" stopColor={reading ? '#b2ffe0' : '#bee4ff'}/>
            </linearGradient>
            <radialGradient id={id+'-face'} cx="35%" cy="12%" r="95%">
              <stop offset="0%" stopColor={reading ? '#174338' : '#1b365b'}/>
              <stop offset="100%" stopColor="#0b1b2e"/>
            </radialGradient>
            <linearGradient id={id+'-edge'} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor={accent} stopOpacity=".46"/>
              <stop offset="60%" stopColor={accent} stopOpacity=".12"/>
              <stop offset="100%" stopColor={accent} stopOpacity=".32"/>
            </linearGradient>
          </defs>
          <circle cx="90" cy="90" r="84" fill="none" stroke={accent} strokeWidth=".8" opacity=".14"/>
          <circle cx="90" cy="90" r="78" fill="none" stroke={accent} strokeWidth="2" strokeDasharray="1.2 7" opacity=".34"/>
          <circle cx="90" cy="90" r="67" fill="none" stroke="#263c52" strokeWidth="10"/>
          {percent>0&&<circle cx="90" cy="90" r="67" fill="none" stroke={'url(#'+id+'-fill)'} strokeWidth="10"
            strokeLinecap="round" strokeDasharray={dash+' '+circumference}
            transform="rotate(-90 90 90)" className="vd-medallion-progress"/>}
          <circle cx="90" cy="90" r="55" fill={'url(#'+id+'-face)'} stroke={'url(#'+id+'-edge)'} strokeWidth="1.5"/>
          <circle cx="90" cy="90" r="50" fill="none" stroke={accent} strokeWidth=".7" opacity=".12"/>
          <circle cx={90+67*Math.cos(endAngle)} cy={90+67*Math.sin(endAngle)} r={percent>0?4.5:3} fill={accent} opacity={percent>0?1:.7} className="vd-medallion-marker"/>
        </svg>
        <div className="vd-medallion-value">
          <strong>{percent}<span>%</span></strong>
          <small>{detail}</small>
        </div>
      </div>
      <strong className="vd-medallion-label">{title}</strong>
      <span className="vd-medallion-subtitle">{percent === 100 ? '目標達成！' : percent > 0 ? '積み重ねが成果に' : 'ここからスタート'}</span>
    </div>
  );
}
function Brand() { return <div className="vd-brand"><span className="vd-brandmark"><Icon name="cards" size={23}/></span><div><strong>VocaDash</strong><small>VOCABULARY STUDIO</small></div></div>; }
function useVocabulary(selection) {
  const [data, setData] = useState({ words: [], loading: true, error: '', key: '' });
  const [retryCount, setRetryCount] = useState(0);
  useEffect(() => {
    let active = true;
    const key=selection.courseId+':'+selection.unitId;
    const loader = unitLoader(selection.courseId, selection.unitId);
    setData({ words: [], loading: true, error: '', key });
    if (!loader) { setData({ words: [], loading: false, error: '教材データが見つかりません。', key }); return; }
    loader().then(mod => {
      if (!active) return;
      setData({ words: normalizeWords(mod.default || mod, selection.courseId, selection.unitId), loading: false, error: '', key });
    }).catch(() => { if (active) setData({ words: [], loading: false, error: '教材の読み込みに失敗しました。', key }); });
    return () => { active = false; };
  }, [selection.courseId, selection.unitId, retryCount]);
  return { ...data, retry: () => setRetryCount(n => n + 1) };
}

export default function VocaDash(props){return <Suspense fallback={<div className="vd-empty" role="status">教材を準備しています…</div>}>{new URLSearchParams(location.search).get('copeakVocabulary')==='direct'?<DirectClassroom loader={unitLoader}/>:new URLSearchParams(location.search).has('copeakVocabulary')?<ClassroomMission loader={unitLoader}/>:<VocaDashScreen {...props}/>}</Suspense>;}
function VocaDashScreen({classroomAssignment, classroomUserId} = {}) {
  const storageKey = classroomUserId ? STORAGE_KEY + ':classroom:' + classroomUserId : STORAGE_KEY;
  const [store, setStore] = useState(() => safeLoad(storageKey));
  const [selection, setSelection] = useState(() => classroomAssignment ? {courseId:classroomAssignment.course,unitId:classroomAssignment.unit} : store.lastSelection);
  const { words, loading, error, retry, key:loadedKey } = useVocabulary(selection);
  const memoryStoreRef=useRef(store),memoryWordsRef=useRef(words);
  memoryStoreRef.current=store;memoryWordsRef.current=words;
  const storeExternalAttempt=useCallback(attempt=>{const before=quizMastery(memoryStoreRef.current.records[attempt.id]?.memory,attempt.at);const next=applyMemoryAttempt(memoryStoreRef.current,attempt);if(!safeSave(next,storageKey))throw Error('Memory storage unavailable');memoryStoreRef.current=next;setStore(next);return {before,after:quizMastery(next.records[attempt.id]?.memory,attempt.at)};},[storageKey]);
  const universeMemoryAdapter=useMemo(()=>({version:1,getSnapshot:({now}={})=>memorySnapshot(memoryStoreRef.current.records,memoryWordsRef.current,now),recordAttempt:attempt=>storeExternalAttempt(universeMemoryAttempt(attempt))}),[storeExternalAttempt]);
  const pendingMode=useRef(null);
  const lastMission=store.lastMission||store.lastSelection;
  const lastMissionCourse=CATALOG.find(c=>c.id===lastMission?.courseId),lastMissionUnit=lastMissionCourse?.units.find(u=>u.id===lastMission?.unitId);
  const lastMissionKey=lastMission?.courseId+':'+lastMission?.unitId;
  const [mode, setMode] = useState('study');
  const [libraryPage,setLibraryPage]=useState(0),[libraryDensity,setLibraryDensity]=useState(6),[missionScope,setMissionScope]=useState(null);
  const [returnToLibrary,setReturnToLibrary]=useState(false);
  const [quizStudioOpen,setQuizStudioOpen]=useState(false);
  const [quizStudioWord,setQuizStudioWord]=useState('');
  const [quizPreset,setQuizPreset]=useState({});
  const [dashboardOpen, setDashboardOpen] = useState(true);
  const [grammarOpen,setGrammarOpen]=useState(false);
  const [homeCategory,setHomeCategory]=useState(null);
  const goCategory=group=>{setDashboardOpen(true);setQuizStudioOpen(false);setHomeCategory({group,stamp:Date.now()});};
  const [advancedOpen, setAdvancedOpen] = useState(false);
  const [queue, setQueue] = useState([]);
  const [cursor, setCursor] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [feedback, setFeedback] = useState(null);
  const [quizCelebration, setQuizCelebration] = useState(null);
  const [ratingFeedback, setRatingFeedback] = useState(null);
  const [quizReviewOpen, setQuizReviewOpen] = useState(false);
  const [autoplay, setAutoplay] = useState(false);
  const [wordListOpen, setWordListOpen] = useState(false);
  const [universeEntry, setUniverseEntry] = useState(null);
  const [universeInitialFilter,setUniverseInitialFilter]=useState('all');
  const [voiceDock,setVoiceDock]=useState(null);
  const [wordQuery, setWordQuery] = useState('');
  const [imageError, setImageError] = useState(false);
  const [savedError, setSavedError] = useState(false);
  const [session, setSession] = useState({ answered: 0, correct: 0 });
  const audio = useRef(null), quizTimer = useRef(null), answerLock=useRef(false);
  const swipeStart = useRef(null);
  const readingCounted = useRef(new Set());

  const course = CATALOG.find(c => c.id === selection.courseId) || CATALOG.find(c => c.id === 'eiken_2');
  const unit = course.units.find(u => u.id === selection.unitId) || course.units[0];
  const current = queue[cursor];
  const quizAnswerCorrect = feedback !== null && (mode === 'listening' ? feedback === current?.id : feedback === current?.correctIndex);
  const isFinished = !loading && queue.length > 0 && cursor >= queue.length;
  const stats = useMemo(() => summaryFor(words, store.records), [words, store.records]);
  const today = useMemo(() => Object.values(store.records).filter(r => [r?.lastSeenAt,r?.readingLastAt,r?.memory?.lastAt].some(at => at && new Date(at).toDateString() === new Date().toDateString())).length, [store.records]);
  const progress = queue.length ? Math.min(100, cursor / queue.length * 100) : 0;
  const masteryPercent = stats.total ? Math.round(stats.known / stats.total * 100) : 0;
  const readingPassed = useMemo(
    () => words.filter(w => store.records[w.id]?.readingScoreVersion === READING_SCORE_VERSION && (store.records[w.id]?.readingClearedLevel || 0) >= 1).length,
    [words,store.records]
  );
  const readingPercent = stats.total ? Math.round(readingPassed / stats.total * 100) : 0;
  const missionEligible=useMemo(()=>missionWords(words),[words]);
  const missionStats=useMemo(()=>missionCounts(missionEligible.map(w=>w.id),Object.fromEntries(missionEligible.map(w=>[w.id,store.records[w.id]?.courseMission?.sentence===w.sentence?store.records[w.id].courseMission.mark:0]))),[missionEligible,store.records]);
  const filtered = useMemo(() => words.filter(w => (w.word + ' ' + w.meaning).toLowerCase().includes(wordQuery.toLowerCase())), [words, wordQuery]);
  const options = useMemo(() => current ? shuffled(current.choices.map((text, i) => ({ id: i, text, correct: i === current.correctIndex }))) : [], [current]);
  const imageOptions = useMemo(() => {
    if (!current?.image || mode !== 'listening') return [];
    const distractors = shuffled(words.filter(w => w.id !== current.id && w.image && w.image !== current.image));
    return shuffled([current, ...distractors.slice(0, 3)]).map(w => ({
      id: w.id, image: assetImage(w.image), correct: w.id === current.id, text: w.word
    }));
  }, [mode, current, words]);

  useEffect(() => { if (!safeSave(store, storageKey)) setSavedError(true); }, [store, storageKey]);
  const stopAudio = useCallback(() => {
    if (audio.current) { audio.current.pause(); audio.current = null; }
    if (typeof window !== 'undefined') cancelModelSpeech();
  }, []);
  useEffect(() => () => { clearTimeout(quizTimer.current); stopAudio(); }, [stopAudio]);
  const openUniverse = (item,filter='all') => {
    if(!item||universeEntry)return;
    setUniverseInitialFilter(filter);setAutoplay(false);stopAudio();playUniverseLaunchSound(store.settings.universeSound!==false);setUniverseEntry(item);
  };
  const resetCard = () => {
    answerLock.current=false;
    clearTimeout(quizTimer.current);
    stopAudio();
    setRevealed(false);
    setFeedback(null);
    setQuizCelebration(null);
    setRatingFeedback(null);
    setQuizReviewOpen(false);
    setImageError(false);
  };
  useEffect(() => {
    const pending=pendingMode.current;
    if(mode==='vocasheet'&&!pending)return;
    if(pending&&(loading||loadedKey!==pending.key))return;
    const nextMode=pending?.mode||'study';
    if(pending)pendingMode.current=null;
    setQueue(makeSessionQueue(words, nextMode, store.records, categoryCourse(selection.courseId)?{...store.settings,questionCount:'all',randomOrder:false}:store.settings)); setCursor(0); setMode(nextMode); setRevealed(false);
    setFeedback(null); setQuizCelebration(null); setRatingFeedback(null); setQuizReviewOpen(false);
    setAutoplay(false); setSession({ answered: 0, correct: 0 });
  }, [words]);

  const selectCourse = id => {
    pendingMode.current=null;
    resetCard(); readingCounted.current.clear(); setAutoplay(false); setDashboardOpen(false);
    const next = { courseId: id, unitId: firstUnit(id) };
    setSelection(next); setStore(prev => ({ ...prev, lastSelection: next }));
  };
  const selectUnit = id => {
    pendingMode.current=null;
    resetCard(); readingCounted.current.clear(); setAutoplay(false); setDashboardOpen(false);
    const next = { courseId: course.id, unitId: id };
    setSelection(next); setStore(prev => ({ ...prev, lastSelection: next }));
  };
  const startMode = name => {
    if(name==='mission')setStore(prev=>({...prev,lastMission:selection}));
    if(name==='quiz'&&course.id==='eiken1_master'){name='fast';setMissionScope(null);setReturnToLibrary(mode==='library'&&!dashboardOpen);}
    pendingMode.current=null;
    if(name==='memory'){setMissionScope(null);setReturnToLibrary(mode==='library'&&!dashboardOpen);} 
    resetCard(); readingCounted.current.clear(); setDashboardOpen(false); setAutoplay(false); setMode(name); setCursor(0);
    setSession({ answered: 0, correct: 0 });
    setQueue(makeSessionQueue(words, name, store.records, categoryCourse(selection.courseId)?{...store.settings,questionCount:'all',randomOrder:false}:store.settings));
  };
  const startGuided = (courseId,unitId,name) => {
    if(!unitLoader(courseId,unitId))return;
    // A selected periodic exam now opens the one-tap cloze practice instead of the vocabulary card grid.
    const requestedMode = classroomAssignment&&name==='mission'?'fast':courseId === 'regular' && name === 'library' ? 'periodic' : courseId==='eiken1_master'&&name==='quiz'?'fast':name;
    if(requestedMode==='fast'){setMissionScope(null);setReturnToLibrary(true);}
    if(courseId!==selection.courseId||unitId!==selection.unitId)setLibraryPage(0);
    if(name==='memory'){setMissionScope(null);setReturnToLibrary(false);}
    if(courseId===selection.courseId&&unitId===selection.unitId&&!loading&&!error){startMode(requestedMode);return;}
    resetCard(); readingCounted.current.clear(); setAutoplay(false);setDashboardOpen(false);setQueue([]);setCursor(0);setMode(requestedMode);setSession({answered:0,correct:0});
    pendingMode.current={key:courseId+':'+unitId,mode:requestedMode};
    const next={courseId,unitId};setSelection(next);setStore(prev=>({...prev,lastSelection:next,...(requestedMode==='mission'?{lastMission:next}:{})}));
    if(courseId===selection.courseId&&unitId===selection.unitId)retry();
  };
  const openReadingFromSentence = () => {
    resetCard();setAutoplay(false);setMode('reading');
    readingCounted.current.clear();
    setSession({answered:0,correct:0});
  };
  const onReadingResult = (wordId,level,percent) => {
    setStore(previous => saveReadingProgress(previous,wordId,level,percent));
    if(percent >= 80 && !readingCounted.current.has(wordId)){
      readingCounted.current.add(wordId);
      setSession(previous=>({answered:previous.answered+1,correct:previous.correct+1}));
    }
  };
  const next = () => { resetCard(); setCursor(n => n + 1); };
  const previous = () => { resetCard(); setCursor(n => Math.max(0, n - 1)); };
  const handleSwipeStart = event => {
    const point = event.touches[0];
    swipeStart.current = point ? { x: point.clientX, y: point.clientY } : null;
  };
  const handleSwipeEnd = event => {
    const start = swipeStart.current;
    swipeStart.current = null;
    const point = event.changedTouches[0];
    if (!start || !point || mode === 'reading' || advancedOpen || wordListOpen || quizReviewOpen || autoplay || feedback !== null) return;
    const dx = point.clientX - start.x, dy = point.clientY - start.y;
    if (Math.abs(dx) < 85 || Math.abs(dx) < Math.abs(dy) * 1.45) return;
    if (dx < 0 && cursor < queue.length - 1) next();
    if (dx > 0 && cursor > 0) previous();
  };
  useEffect(() => { startQuestion(); }, [current?.id, mode]);
  const rate = remembered => {
    if (!current || ratingFeedback !== null) return;
    clearTimeout(quizTimer.current);
    setRatingFeedback(remembered ? 'correct' : 'retry');
    playQuizFeedbackSound(remembered,store.settings.sound);
    recordClassroom(current, remembered, mode, selection);
    setStore(prev => applyMemoryAttempt(updateRecord(prev,current.id,remembered),{id:current.id,word:current.word,meaning:current.meaning,correct:remembered,selfReported:true,kind:'recall'}));
    setSession(prev => ({ answered: prev.answered + 1, correct: prev.correct + (remembered ? 1 : 0) }));
    if (mode === 'review' && !remembered && queue.length < words.length * 3) setQueue(prev => [...prev, current]);
    quizTimer.current=setTimeout(next,remembered?1150:800);
  };
  const answer = option => {
    if (answerLock.current || feedback !== null || !current) return;
    answerLock.current=true;
    clearTimeout(quizTimer.current);
    setFeedback(option.id);
    setQuizCelebration(option.correct ? 'correct' : 'incorrect');
    playQuizFeedbackSound(option.correct, store.settings.sound);
    recordClassroom(current, option.correct, mode, selection);
    setStore(prev => applyMemoryAttempt(updateRecord(prev,current.id,option.correct),{id:current.id,word:current.word,meaning:current.meaning,correct:option.correct,kind:mode==='listening'?'listening':'meaning'}));
    setSession(prev => ({ answered: prev.answered + 1, correct: prev.correct + (option.correct ? 1 : 0) }));
    // Keep mistakes and real explanations visible; straightforward correct answers flow onward.
    quizTimer.current = setTimeout(() => {
      if(shouldAutoAdvance(option.correct,current.explanation||current.etymology)){next();return;}
      setQuizCelebration(null);
      setQuizReviewOpen(true);
    }, option.correct ? CORRECT_ADVANCE_MS : 750);
  };
  const speak = (item = current, sentence = false) => {
    if (!item || !store.settings.sound) return;
    stopAudio();
    const value = sentence ? item.english : item.word;
    const fallback = () => {
      playModelSpeech(value,{rate:Number(store.settings.speed)||0.85});
    };
    if (sentence && item.audio) {
      const player = new Audio(encodeURI(item.audio));
      audio.current = player; player.playbackRate = Number(store.settings.speed) || 0.85;
      player.play().catch(fallback);
    } else fallback();
  };
  const setSetting = (key, value) => setStore(prev => ({ ...prev, settings: { ...prev.settings, [key]: value } }));
  useEffect(() => {
    if (mode !== 'listening' || !current || !store.settings.sound) return;
    const timer = setTimeout(() => speak(current, true), 200);
    return () => clearTimeout(timer);
  }, [mode, cursor, current?.id, store.settings.sound, store.settings.speed]);

  useEffect(() => {
    if (!autoplay || !['study','sentence'].includes(mode) || !current) return;
    if (store.settings.sound) speak(current, true);
    const show = setTimeout(() => setRevealed(true), 1600);
    const advance = setTimeout(() => { setCursor(n => n + 1); setRevealed(false); }, 4900);
    return () => { clearTimeout(show); clearTimeout(advance); };
  }, [autoplay, mode, cursor, current?.id, store.settings.sound, store.settings.speed]);

  useEffect(() => {
    const handler = e => {
      if (universeEntry || quizStudioOpen) return;
      if (quizReviewOpen) {
        if (e.key === 'Escape') { e.preventDefault(); next(); }
        return;
      }
      if (mode === 'reading' || mode==='library' || mode==='memory' || mode==='vocasheet' || ratingFeedback !== null) return;
      if ((mode === 'quiz' || mode === 'listening') && feedback !== null) return;
      if (advancedOpen || dashboardOpen || wordListOpen || e.altKey || e.ctrlKey || e.metaKey || /INPUT|SELECT|TEXTAREA/.test(e.target?.tagName || '')) return;
      if (e.key === 'ArrowRight' && current) { e.preventDefault(); next(); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); previous(); }
      if (e.code === 'Space' && current && (mode === 'study' || mode === 'sentence')) { e.preventDefault(); setRevealed(true); }
      if ((mode === 'study' || mode === 'sentence') && revealed && current && !autoplay && e.key === '1') rate(false);
      if ((mode === 'study' || mode === 'sentence') && revealed && current && !autoplay && e.key === '2') rate(true);
      if ((mode === 'quiz' || mode === 'listening') && feedback === null && /^[1-4]$/.test(e.key)) {
        const opt = (mode === 'listening' ? imageOptions : options)[Number(e.key) - 1]; if (opt) answer(opt);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  });

  const jumpTo = (word,kind='study') => {
    setWordListOpen(false); setAutoplay(false); setMode(kind); setQueue(words);
    setCursor(words.findIndex(w => w.id === word.id)); resetCard(); setDashboardOpen(false);
  };

  const voiceCourseSearch=async key=>(await courseIndex()).get(key)||null;
  const resolveVocabulary=raw=>findVocabulary(raw,{words,loadCourseWords:voiceCourseSearch});
  const [linkedStatus,setLinkedStatus]=useState('');
  useEffect(()=>{const q=new URLSearchParams(window.location.search).get('universe')?.trim().slice(0,100);if(!q)return;let live=true;setLinkedStatus('「'+q+'」を語彙データから検索中…');findVocabulary(q,{loadCourseWords:voiceCourseSearch}).then(item=>{if(!live)return;if(item){const url=new URL(window.location.href);if(url.searchParams.get('universe')?.trim().slice(0,100)===q){url.searchParams.delete('universe');window.history.replaceState(window.history.state,'',url);}setUniverseInitialFilter('all');setUniverseEntry(item);setLinkedStatus('')}else setLinkedStatus('「'+q+'」は登録語彙から見つかりませんでした。');}).catch(()=>{if(live)setLinkedStatus('語彙の読み込みに失敗しました。再読み込みしてください。')});return()=>{live=false};},[]);
  const exploreFromHome=async raw=>{const item=await resolveVocabulary(raw);if(!item)return false;openUniverse(item);return true;};
  const searchAll=raw=>searchVocabulary(raw,courseIndex);
  const voiceReady=useRef(false);
  const [voiceRequested,setVoiceRequested]=useState(false);
  const [voiceActivated,setVoiceActivated]=useState(()=>new URLSearchParams(window.location.search).has("dash"));
  const activateVoice=()=>setVoiceActivated(true);
  useEffect(()=>{if(universeEntry||!dashboardOpen)activateVoice();},[universeEntry,dashboardOpen]);
  const launchDash=()=>{if(voiceReady.current)window.dispatchEvent(new Event('vd-start-dash'));else {activateVoice();setVoiceRequested(true);}};
  const voiceAppCommand=kind=>{
    if(universeEntry){stopUniverseLaunchSound();stopAudio();setUniverseEntry(null);}
    if(kind==='close')return;
    if(quizStudioOpen && kind!=='home')return;
    if(kind==='home'){resetCard();setAutoplay(false);setDashboardOpen(true);setQuizStudioOpen(false);return;}
    if(kind==='next'||kind==='back'){setAutoplay(false);if(kind==='next'&&current&&feedback===null)next();else if(kind==='back')previous();return;}
    if(['study','sentence','quiz','review'].includes(kind))startMode(kind);
  };
  if (!dashboardOpen && mode==='mission' && (loading||loadedKey!==selection.courseId+':'+selection.unitId||error)) return <main className="vd-empty" role={error?'alert':'status'}>{error||'教材を読み込み中…'} <button onClick={()=>error?retry():setDashboardOpen(true)}>{error?'再試行':'戻る'}</button></main>;
  if (!dashboardOpen && mode==='mission') return <CourseMission key={selection.courseId+':'+selection.unitId} words={words} records={store.records} savedError={savedError} title={course.label+' / '+unit.label} onExit={()=>{resetCard();setDashboardOpen(true);}} onChooseCourse={()=>{resetCard();setHomeCategory({group:'learn'});setDashboardOpen(true);}} onNextUnit={course.units.slice(course.units.findIndex(u=>u.id===unit.id)+1).find(u=>unitLoader(course.id,u.id))?()=>{const next=course.units.slice(course.units.findIndex(u=>u.id===unit.id)+1).find(u=>unitLoader(course.id,u.id));startGuided(course.id,next.id,'mission');}:undefined} onAttempt={(word,round,event)=>setStore(prev=>{const old=prev.records[word.id]||{},same=old.courseMission?.sentence===word.sentence;const kind=event.kind==='en-ja'?'meaning':event.kind==='ja-en'?'typing-choice':event.kind==='listening'?'listening-choice':event.kind;const next=applyMemoryAttempt(updateRecord(prev,word.id,event.correct),{id:word.id,word:word.word,meaning:word.meaning,correct:event.correct,kind,responseMs:event.responseMs});return {...next,records:{...next.records,[word.id]:{...next.records[word.id],courseMission:{...(same?old.courseMission:{}),sentence:word.sentence,mark:same?old.courseMission.mark:0,completedAt:same?old.courseMission.completedAt||[]:[],evidence:courseEvidence(old,word.sentence,round,event)}}}};})} onComplete={(word,mark,result)=>setStore(prev=>{const old=prev.records[word.id]||{},same=old.courseMission?.sentence===word.sentence,prior=same?old.courseMission.mark||0:0;if(prior>=mark)return prev;const completed=readingRounds(mark)>readingRounds(prior),percent=Number.isFinite(result?.percent)?result.percent:null;const next=completed&&percent!==null?saveReadingProgress(prev,word.id,1,percent):prev;const completedAt=same?[...(old.courseMission.completedAt||[])]:[];let evidence=same?old.courseMission.evidence||[]:[];if(completed){completedAt[readingRounds(mark)-1]=Date.now();evidence=courseEvidence(old,word.sentence,readingRounds(mark),{type:'reading',percent,omitted:result?.omitted===true});}return {...next,records:{...next.records,[word.id]:{...next.records[word.id],courseMission:{sentence:word.sentence,mark,completedAt,evidence}}}};})} onReset={items=>setStore(prev=>{const records={...prev.records};for(const w of items){const old=records[w.id];if(old)records[w.id]={...old,courseMission:{sentence:w.sentence,mark:0,completedAt:[],evidence:[]}};}return {...prev,records};})}/>;
  if (!dashboardOpen && mode==='vocasheet') return <VocaSheet records={store.records} sound={store.settings.sound} onSound={value=>setSetting('sound',value)} onSpeak={speak} onStopAudio={stopAudio} onClose={()=>{resetCard();setDashboardOpen(true);setMode('study');}}/>;
  if (!dashboardOpen && ['periodic','fast','fast-resume'].includes(mode)) return <PeriodicPractice
    key={selection.courseId + ':' + selection.unitId}
    words={loadedKey === selection.courseId + ':' + selection.unitId ? words : []}
    records={store.records}
    unitId={selection.unitId}
    unitLabel={unit.label}
    courseId={course.id} courseLabel={course.label} autoStart={mode!=='periodic'} resumeOnStart={mode==='fast-resume'} focusIds={mode==='periodic'?null:missionScope}
    onBack={()=>{resetCard();setDashboardOpen(!returnToLibrary);setMode(returnToLibrary?'library':'study');}}
    loading={loading || loadedKey !== selection.courseId + ':' + selection.unitId}
    error={error}
    onRetry={retry}
    sound={store.settings.sound}
    onSpeak={speak} onStopAudio={stopAudio}
    onClose={() => { resetCard(); setDashboardOpen(true); }}
    onLegacyMemory={() => startMode('memory')}
    onRecord={(word, correct, evidence) => {
      playQuizFeedbackSound(correct, store.settings.sound);
      recordClassroom(word, correct, 'quiz', selection);
      setStore(prev => applyMemoryAttempt(updateRecord(prev, word.id, correct), {
        id:word.id, word:word.word, meaning:word.meaning, correct, kind:'cloze',...evidence
      }));
    }}
  />;
  if(!dashboardOpen&&mode==='memory')return <MemoryTrainer focusIds={missionScope} sound={store.settings.sound} onSpeak={speak} onFeedback={correct=>playQuizFeedbackSound(correct,store.settings.sound)} key={selection.courseId+':'+selection.unitId} words={loadedKey===selection.courseId+':'+selection.unitId?words:[]} store={store} savedError={savedError} loading={loading||loadedKey!==selection.courseId+':'+selection.unitId} error={error} onRetry={retry} title={course.label+' / '+unit.label} onExit={()=>{resetCard();setDashboardOpen(!returnToLibrary);setMode(returnToLibrary?'library':'study');}} onRecord={(id,grade,kind,at,evidence)=>{const word=words.find(w=>w.id===id);setStore(prev=>applyMemoryAttempt(prev,{id,word:word?.word,meaning:word?.meaning,grade,kind,at,...evidence}));}}/>;
  return <div className={'vd-app'+(dashboardOpen&&!quizStudioOpen?' vd-library-home':'')+((dashboardOpen||mode==='library')?' ls-dashboard':'')+(!dashboardOpen&&mode!=='library' ? (mode === 'reading' ? ' is-reading-view' : ' is-focus-view') : '')+(!dashboardOpen && ['study','sentence','review'].includes(mode) ? ' is-compact-card' : '')}>{linkedStatus&&<div role="status" style={{position:'fixed',top:12,left:'50%',transform:'translateX(-50%)',zIndex:9999,background:'#fffdf6',border:'1px solid #a6bdae',borderRadius:12,padding:'12px 16px',maxWidth:'90vw',color:'#345d51',boxShadow:'0 4px 18px #284a3422'}}>{linkedStatus} <button type="button" onClick={()=>setLinkedStatus('')}>閉じる</button></div>}
    <aside className="vd-sidebar" hidden={dashboardOpen||mode==='library'}>
      <Brand/>
      <a className="vd-dashboard-nav" href={"/?copeakVocabulary=direct&course="+encodeURIComponent(selection.courseId)+"&unit="+encodeURIComponent(selection.unitId)}>Classroom課題</a>
      <button className={'vd-dashboard-nav' + (dashboardOpen ? ' is-active' : '')}
        onClick={() => { resetCard(); setAutoplay(false); setDashboardOpen(true);setQuizStudioOpen(false); }}>
        <span aria-hidden="true">◉</span> ダッシュボード
      </button>
      <div className="vd-overline vd-library-label">LEARNING LIBRARY</div>
      <nav aria-label="教材カテゴリー" className="vd-nav-group">{[['学年・入試','▤'],['英検対策','◎'],['ジャンル別','◈'],['品詞別','Aa'],['発展学習','✦'],['学校教材','▦']].map(([group,icon])=><button key={group} className="vd-nav-item" onClick={()=>{resetCard();setAutoplay(false);goCategory(group);}}><span className="vd-nav-glyph">{icon}</span><span>{group==='英検対策'?'資格・英検対策':group}</span></button>)}</nav>
      <div className="vd-sidebar-bottom"><span>✦</span><strong>Small steps. Big words.</strong><p>毎日少しずつ、確かな語彙力へ。</p></div>
    </aside>
    <main className="vd-main">
      <header className="vd-topbar">
        <div className="vd-mobile-brand"><Brand/></div>{(dashboardOpen&&!quizStudioOpen||mode==='library')&&<a className="vd-home-classroom" href={"/?copeakVocabulary=direct&course="+encodeURIComponent(selection.courseId)+"&unit="+encodeURIComponent(selection.unitId)}>Classroom課題</a>}{!dashboardOpen&&mode!=='library'&&<button className="vd-return-home" onClick={()=>{resetCard();setAutoplay(false);setDashboardOpen(true);}}>⌂ ホーム</button>}
        <div className="vd-breadcrumb"><span>LEARNING SPACE</span><b>/</b><strong>{course.label}</strong></div>

      </header>
      <div className="vd-page">
        {quizStudioOpen ? <QuizStudio initialLevel={course.id.startsWith('draft-')?course.short:'B1'} initialWord={quizStudioWord} preset={quizPreset} sound={store.settings.sound} onFeedback={correct=>playQuizFeedbackSound(correct,store.settings.sound)} onClose={()=>setQuizStudioOpen(false)} onAttempt={attempt=>storeExternalAttempt(quizMemoryAttempt(attempt))}/> : dashboardOpen ? (
          <LearningSpace catalog={CATALOG} selection={selection} onStart={startGuided} onVocaSheet={()=>{pendingMode.current=null;resetCard();setAutoplay(false);setDashboardOpen(false);setMode('vocasheet');}} onGrammar={()=>{setAutoplay(false);stopAudio();setGrammarOpen('chapters');}} onGrammarUniverse={()=>{setAutoplay(false);stopAudio();setGrammarOpen('universe');}}
            onQuizStudio={(preset={})=>{resetCard();setAutoplay(false);setQuizStudioWord('');setQuizPreset(preset);setQuizStudioOpen(true);}} onResume={()=>{setMissionScope(null);setReturnToLibrary(false);const target=lastMissionUnit&&unitLoader(lastMission.courseId,lastMission.unitId)?lastMission:selection;startGuided(target.courseId,target.unitId,'mission');}} resumeCourseLabel={lastMissionCourse?.label||course.label} resumeUnitLabel={lastMissionUnit?.label||unit.label} resumeProgress={lastMissionKey===selection.courseId+':'+selection.unitId&&missionStats.total?Math.floor(missionStats.complete/missionStats.total*100):null} onLibrary={()=>startMode(course.id==='regular'?'periodic':'library')} onSettings={()=>setAdvancedOpen(true)}
            courseLabel={course.label} unitLabel={unit.label} stats={stats} today={today}
            totalAnswers={store.totalAnswers} allLearned={Object.values(store.records).filter(r=>r?.seen>0||r?.readingLastAt||r?.memory?.attempts>0).length}
            allDue={Object.values(store.records).filter(r=>isDue(r)).length} readingPassed={readingPassed}
            questionCount={store.settings.questionCount} loading={loading} error={error} onRetry={retry}
            onExplore={exploreFromHome} onLookup={resolveVocabulary} onSpeak={speak} onDash={launchDash} externalCategory={homeCategory} onCategoryConsumed={()=>setHomeCategory(null)} unitAvailable={(c,u)=>Boolean(unitLoader(c,u))}
            progress={<><ProgressMedallion value={courseProgressAverage(missionEligible,store.records)} title="コース学習充実度" detail="ラウンド完了・実際の音読" variant="mastery"/><ProgressMedallion value={courseAverage(missionEligible,store.records)} title="コース定着度（推定）" detail="正誤・速度・音読の質・復習" variant="mastery"/><ProgressMedallion value={masteryPercent} title="長期記憶の推定定着率" detail="MASTERED" variant="mastery"/><ProgressMedallion value={readingPercent} title="通常音読の合格率" detail="READING" variant="reading"/></>}/>
        ) : mode==='library' ? <CourseLibrary key={selection.courseId+':'+selection.unitId} words={loadedKey===selection.courseId+':'+selection.unitId?words:[]} records={store.records} title={course.label+' / '+unit.label} loading={loading||loadedKey!==selection.courseId+':'+selection.unitId} error={error} onRetry={retry} page={libraryPage} onPage={setLibraryPage} cardDensity={libraryDensity} onCardDensity={setLibraryDensity} sound={store.settings.sound} onSpeak={speak} onExplore={openUniverse} onHome={()=>{resetCard();setDashboardOpen(true);}} onStudy={word=>jumpTo(word,'study')} onSentence={word=>jumpTo(word,'sentence')} onMode={startMode} onMission={ids=>{startMode('fast');setMissionScope(ids);setReturnToLibrary(true);}}/> : (
          <>
        <div className="vd-mobile-course"><label htmlFor="vd-course">教材</label><select id="vd-course" value={course.id} onChange={e => selectCourse(e.target.value)}>{CATALOG.map(c => <option key={c.id} value={c.id}>{c.label}</option>)}</select></div>
        <div className="vd-toolbar"><div className="vd-unit"><label htmlFor="vd-unit">学習ユニット</label><select id="vd-unit" value={unit.id} onChange={e => selectUnit(e.target.value)}>{course.units.map(u => <option key={u.id} value={u.id}>{u.label}</option>)}</select></div>
          <div className="vd-tabs" aria-label="学習モード">{modes.filter(m => !m.masterOnly || course.id === 'eiken1_master').map(m => <button key={m.id} aria-pressed={mode === m.id} className={mode === m.id ? 'selected' : ''} onClick={() => startMode(m.id)}><span>{m.icon}</span>{m.label}</button>)}</div></div>
        <div className="vd-columns"><section className="vd-study-panel" onTouchStart={handleSwipeStart} onTouchEnd={handleSwipeEnd}>
          <div className="vd-panel-head">
            <span><i/> {mode === 'study' ? 'WORD STUDY' : mode === 'sentence' ? 'SENTENCE STUDY' : mode === 'reading' ? '音読 · 80%以上で合格' : mode === 'quiz' ? 'CHECK YOUR KNOWLEDGE' : mode === 'listening' ? 'LISTEN & MATCH' : 'SPACED REVIEW'}</span>
            <div className="vd-panel-head-actions">
              {mode === 'reading' && <strong className="vd-reading-session-count">{queue.length ? Math.min(cursor+1,queue.length) : 0}<span> / {queue.length}</span></strong>}
              <button className="vd-reading-settings-button" aria-label="学習の詳細設定を開く" onClick={() => setAdvancedOpen(true)}><Icon name="sliders" size={17}/></button>
              <button className="vd-list-button" onClick={() => startMode('library')}><Icon name="list" size={17}/> 単語一覧</button>
            </div>
          </div>
          <div className="vd-progress"><span style={{ width: progress + '%' }}/></div>
          <div className="vd-panel-counter"><small>{mode === 'study' ? 'WORD CARD' : mode === 'sentence' ? 'SENTENCE CARD' : mode === 'reading' ? 'READ ALOUD' : mode === 'quiz' ? '4 CHOICE QUIZ' : mode === 'listening' ? 'IMAGE LISTENING' : 'REVIEW CARD'}</small><strong>{queue.length ? Math.min(cursor + 1, queue.length) : 0}<span> / {queue.length}</span></strong></div>
          {loading ? <div className="vd-empty"><div className="vd-spinner"/><h2>教材を準備しています</h2></div> :
            error ? <div className="vd-empty"><h2>読み込めませんでした</h2><p>{error}</p><button className="vd-primary" onClick={retry}>再試行</button></div> :
            mode === 'review' && !queue.length ? <div className="vd-empty"><div className="vd-confetti">✦</div><h2>今の復習は完了です！</h2><p>復習時期の単語はありません。新しい語彙に進みましょう。</p><button className="vd-primary" onClick={() => startMode('study')}>単語を覚える <Icon name="arrow"/></button></div> :
            !queue.length ? <div className="vd-empty"><h2>このユニットには問題がありません</h2><p>ほかのユニットを選択してください。</p></div> :
            isFinished ? <div className="vd-empty vd-finished"><div className="vd-done"><Icon name="check" size={38}/></div><div className="vd-overline">SESSION COMPLETE</div><h2>おつかれさまでした！</h2><p>{queue.length}枚のカードを確認しました。{mode === 'reading' ? '音読合格 ' + session.correct + '語（80%以上）' : session.answered ? '回答 ' + session.answered + '語 · 正解／覚えた ' + session.correct + '語' : '自動再生やスキップは習得判定されません。'}</p><div className="vd-finished-actions"><button className="vd-secondary" onClick={() => startMode('study')}>もう一度</button><button className="vd-primary" onClick={() => startMode('review')}>復習する <Icon name="arrow"/></button>{course.units[course.units.findIndex(u=>u.id===unit.id)+1]&&<button className="vd-primary" onClick={()=>startGuided(course.id,course.units[course.units.findIndex(u=>u.id===unit.id)+1].id,mode==='review'?'study':mode)}>次のユニット →</button>}</div></div> :
            mode === 'reading' ? (
              <ReadingPractice
                key={current.id}
                item={current}
                record={store.records[current.id] || {}}
                soundEnabled={store.settings.sound}
                onModelAudio={(item) => speak(item,true)}
                onBeforeRecording={stopAudio}
                onResult={onReadingResult}
                onNext={next}
              />
            ) :
            (mode === 'quiz' || mode === 'listening') ? (
              <div className="vd-quiz-body">
                {mode === 'listening' ? (
                  <div className="vd-listening-intro">
                    <span>モデル音声を聞いて、合う画像を選びましょう</span>
                    <button className="vd-listening-replay" onClick={() => speak(current, true)} disabled={!store.settings.sound}>
                      <Icon name="speaker" size={23}/> もう一度聞く
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="vd-quiz-instruction">{(categoryCourse(course.id)||course.id.startsWith('draft-'))?'日本語の意味に合う語を選んでください':'空欄に入る英単語を選んでください'}</div>
                    {(categoryCourse(course.id)||course.id.startsWith('draft-'))&&<div className="vd-quiz-instruction" style={{fontSize:19,color:"#344b74",marginTop:8}}>{current.meaning}</div>}{!course.id.startsWith('draft-')&&<QuizSentence text={current.prompt.includes('________') ? current.prompt.replace('________', '＿＿＿＿') : current.english.replace(current.word, '＿＿＿＿')}/>}
                  </>
                )}
                <div className={mode === 'listening' ? 'vd-listening-grid' : 'vd-choice-grid'}>
                  {(mode === 'listening' ? imageOptions : options).map((opt, i) => (
                    <button
                      disabled={feedback !== null}
                      key={opt.id}
                      onClick={() => answer(opt)}
                      className={(mode === 'listening' ? 'vd-image-choice ' : 'vd-choice ') + (feedback !== null && opt.correct ? 'is-correct' : '') + (feedback === opt.id && !opt.correct ? 'is-wrong' : '')}
                    >
                      {mode === 'listening' ? (
                        <><span className="vd-image-letter">{String.fromCharCode(65 + i)}</span><img src={opt.image} alt={'選択肢 ' + String.fromCharCode(65 + i)}/></>
                      ) : (
                        <><span>{i + 1}</span><strong>{opt.text}</strong></>
                      )}
                      {feedback !== null && opt.correct && <Icon name="check"/>}
                    </button>
                  ))}
                </div>
                {quizCelebration && (
                  <div className={'vd-quiz-burst vd-quiz-burst-' + quizCelebration} role="status" aria-live="polite">
                    <div className="vd-quiz-burst-content">
                      <div className="vd-quiz-result-symbol" aria-hidden="true">
                        {quizCelebration === 'correct' ? '✓' : '×'}
                      </div>
                      <strong>{quizCelebration === 'correct' ? '正解！' : 'もう一度確認しよう'}</strong>
                    </div>
                  </div>
                )}
                <div className="vd-quiz-next">
                  <button disabled={feedback !== null} onClick={next}>スキップ <Icon name="arrow" size={16}/></button>
                </div>
              </div>
            ) :
            <div className={'vd-card-area '+(mode === 'sentence' ? 'is-sentence-card' : 'is-word-card')}>
              <div className="vd-word-card">
                {mode === 'sentence' ? (
                  <div className={'vd-sentence-study'+(current.image && !imageError ? ' has-image' : '')}>
                    <div className="vd-word-eyebrow"><span>LEARN IN CONTEXT</span><span className="vd-course-badge">{course.short}</span></div>
                    {current.image && !imageError && <img className="vd-sentence-picture" src={assetImage(current.image)} alt={current.word + ' の参考画像'} onError={() => setImageError(true)}/>}
                    <div className="vd-sentence-content">
                      <QuizSentence text={current.english} highlightWord={current.word}/>
                      <div className="vd-sentence-tools">
                        <button className="vd-sentence-audio" disabled={!store.settings.sound} onClick={() => speak(current, true)}><Icon name="speaker" size={19}/> 例文を聞く</button>
                        <button className="vd-sentence-read-link" onClick={openReadingFromSentence}><Icon name="arrow" size={16}/> この例文を音読する</button>
                        <UniverseLaunchButton entry={current} onLaunch={openUniverse}/>
                      </div>
                    </div>
                    {revealed && (
                      <div className="vd-sentence-meaning">
                        <strong>{current.word}{current.meaning ? ' — ' + current.meaning : ''}</strong>
                        <p>{current.japanese}</p>
                        {current.explanation && <small>{current.explanation}</small>}
                      
                      </div>
                    )}
                  </div>
                ) : (
                  <>
                <div className="vd-word-eyebrow"><span>TODAY’S VOCABULARY</span><span className="vd-course-badge">{course.short}</span></div>
                <div className="vd-word-heading"><h2>{current.word}</h2><button className="vd-sound" disabled={!store.settings.sound} aria-label="単語の発音を聞く" onClick={() => speak(current)}><Icon name="speaker" size={26}/></button><UniverseLaunchButton entry={current} onLaunch={openUniverse}/></div>
                {current.pronunciation && <p className="vd-phonetic">{current.pronunciation}</p>}
                {revealed ? <div className="vd-word-detail"><div className="vd-meaning-caption">MEANING</div><h3>{current.meaning || current.japanese}</h3>
                  {current.image && !imageError && <img className="vd-word-image" src={assetImage(current.image)} alt={current.word + ' の参考画像'} onError={() => setImageError(true)}/>}
                  <div className="vd-example"><div><span>EXAMPLE SENTENCE</span><button disabled={!store.settings.sound} aria-label="例文を再生" onClick={() => speak(current, true)}><Icon name="speaker" size={17}/></button></div><p><HighlightedExample text={current.english} word={current.word}/></p><small>{current.japanese}</small></div>
                  {current.etymology && <p className="vd-etymology"><strong>語源・ヒント</strong> {current.etymology}</p>}
                  
                </div> : <div className="vd-card-unrevealed" onClick={() => setRevealed(true)}><span>✧</span><p>意味を思い浮かべてから確認しましょう</p></div>}
                  </>
                )}
              </div>
              {ratingFeedback && (
                <div className={'vd-rating-celebration'+(ratingFeedback === 'retry'?' is-retry':'')} role="status" aria-live="polite">
                  <div className="vd-rating-symbol" aria-hidden="true">{ratingFeedback === 'correct'?'✓':'↻'}</div>
                  <strong>{ratingFeedback === 'correct'?'CORRECT!':'もう一度！'}</strong>
                </div>
              )}
              <div className="vd-actions">{autoplay ? <div className="vd-autoplay-running"><span>● 連続再生中 · 習得判定なし</span><button onClick={() => setAutoplay(false)}>停止</button></div> : !revealed ?
                <button className="vd-reveal" onClick={() => setRevealed(true)}><Icon name="cards" size={21}/> 意味を見る <kbd>SPACE</kbd></button> :
                <div className="vd-ratings"><button className="vd-again" disabled={ratingFeedback !== null} onClick={() => rate(false)}><Icon name="repeat"/> もう一度 <kbd>1</kbd></button><button className="vd-remember" disabled={ratingFeedback !== null} onClick={() => rate(true)}><Icon name="check"/> 覚えた！ <kbd>2</kbd></button></div>}
                <div className="vd-card-navigation"><button disabled={cursor === 0} onClick={previous}><Icon name="back" size={17}/> 前へ</button><span>{autoplay ? '自動再生では記録しません' : '自分のペースで、確実に。'}</span><button onClick={next}>スキップ <Icon name="arrow" size={17}/></button></div>
              </div>
            </div>
          }
        </section>
        <aside className="vd-stats">
          <div className="vd-info-card"><div className="vd-info-head"><div><span className="vd-overline">YOUR PROGRESS</span><h3>学習の進み具合</h3></div><span className="vd-info-icon">✦</span></div><div className="vd-mastered"><strong>{stats.known}</strong><span>/ {stats.total} 語</span></div><small>2回以上の成功で定着扱い</small><div className="vd-mini-progress"><span style={{ width: (stats.total ? stats.known * 100 / stats.total : 0) + '%' }}/></div><div className="vd-stat-row"><div><strong>{stats.seen}</strong><small>学習済み</small></div><div><strong>{stats.due}</strong><small>復習待ち</small></div><div><strong>{stats.accuracy}%</strong><small>回答正答率</small></div></div></div>
          <div className="vd-reading-side-progress">
              <div><strong>音読ミッション</strong><span>{readingPassed} / {stats.total}語 合格</span></div>
              <div className="vd-reading-side-track"><span style={{width:readingPercent+'%'}}/></div>
              <button onClick={() => startMode('reading')}>例文を音読する <Icon name="arrow" size={16}/></button>
            </div>
          <div className="vd-info-card vd-tool-card"><div className="vd-info-head"><div><span className="vd-overline">STUDY TOOLS</span><h3>自分好みに学習</h3></div><button className="vd-settings-expand" aria-label="詳細設定を開く" onClick={() => setAdvancedOpen(true)}><Icon name="sliders" size={20}/></button></div>
            <button className="vd-settings-summary" onClick={() => setAdvancedOpen(true)}>出題数 <strong>{store.settings.questionCount === 'all' ? '全問' : (store.settings.questionCount ?? 10) + '問'}</strong> · 出題順 <strong>{store.settings.randomOrder ? 'ランダム' : '順番どおり'}</strong> <Icon name="arrow" size={15}/></button>
            <label className="vd-setting"><span><strong>発音・モデル音声</strong><small>既存音声を優先</small></span><input type="checkbox" checked={store.settings.sound} onChange={e => setSetting('sound', e.target.checked)}/></label>
            <div className="vd-setting"><span><strong>再生速度</strong><small>ゆっくり音声にも対応</small></span><select aria-label="再生速度" value={store.settings.speed} onChange={e => setSetting('speed', Number(e.target.value))}><option value="0.65">0.65×</option><option value="0.85">0.85×</option><option value="1">1.0×</option><option value="1.2">1.2×</option></select></div>
            <label className="vd-setting"><span><strong>連続再生モード</strong><small>自動で意味を表示・次へ</small></span><input type="checkbox" disabled={(mode !== 'study' && mode !== 'sentence') || !current} checked={autoplay} onChange={e => {setAutoplay(e.target.checked); if(e.target.checked) setRevealed(false);}}/></label>
            <p className="vd-setting-note">連続再生では覚えた扱いにしません。記憶の確認には4択テストをご利用ください。</p>
          </div>
          <button className="vd-review-link" onClick={() => startMode('review')}><span className="vd-review-icon"><Icon name="repeat" size={24}/></span><span><strong>苦手な単語を復習</strong><small>{stats.due}語が復習のタイミング</small></span><Icon name="arrow" size={18}/></button>
        </aside></div>
        <div className="vd-under-card"><span>✦ すばやく、何度でも。間違えた単語は復習に残ります。</span><small>← → カード移動 · SPACE 意味を表示</small></div>
          </>
        )}
        {!dashboardOpen&&<footer className="vd-footer">VocaDash · Built for focused learning <span>学習データはこのブラウザ内に保存されます。端末間同期はありません。</span></footer>}
      </div>
    </main>
    {(voiceActivated||voiceRequested||universeEntry||!dashboardOpen)&&<Suspense fallback={voiceRequested?<div role="status" className="vd-voice-loading">DASHを準備しています…</div>:null}><VoiceControl requested={voiceRequested} readyRef={voiceReady} onRequestHandled={()=>setVoiceRequested(false)} warpSound={store.settings.universeSound!==false&&store.settings.sound!==false} voiceDock={voiceDock} current={current} words={words} universeOpen={Boolean(universeEntry)} onOpenUniverse={openUniverse} onAppCommand={voiceAppCommand} loadCourseWords={voiceCourseSearch} resolveVocabulary={resolveVocabulary} searchAll={searchAll} dashboardOpen={dashboardOpen||mode==='library'} suspended={grammarOpen||(mode==='reading'&&!dashboardOpen)}/></Suspense>}
    {grammarOpen&&<Suspense fallback={<div role="status" className="vd-voice-loading">文法を準備しています…</div>}><GrammarSearchPanel initialView={grammarOpen} onClose={()=>setGrammarOpen(false)}/></Suspense>}
    {universeEntry && <Suspense fallback={<div role="status" className="vd-voice-loading">Universeを準備しています…</div>}><VocaUniverse onFeedback={correct=>playQuizFeedbackSound(correct,store.settings.sound)} records={store.records} memoryAdapter={universeMemoryAdapter} onProfileWarp={()=>{stopUniverseLaunchSound();playProfileWarp(store.settings.universeSound!==false);}} onCancelProfileWarp={cancelProfileWarp} onWarp={()=>playUniverseLaunchSound(store.settings.universeSound!==false)} voiceDockRef={setVoiceDock} initialFilter={universeInitialFilter} entry={universeEntry} words={words} resolveVocabulary={resolveVocabulary} onPractice={word=>{resetCard();setAutoplay(false);stopUniverseLaunchSound();setUniverseEntry(null);setQuizStudioWord(word);setQuizPreset({});setDashboardOpen(true);setQuizStudioOpen(true);}} onClose={()=>{stopUniverseLaunchSound();stopAudio();setUniverseEntry(null);}} onSpeak={item=>speak(item)} sound={store.settings.sound} effects={store.settings.universeSound!==false} onToggleEffects={()=>{const next=store.settings.universeSound===false;setSetting("universeSound",next);if(next)playUniverseLaunchSound(true);else stopUniverseLaunchSound();}}/></Suspense>}
    {quizReviewOpen && (mode === 'quiz' || mode === 'listening') && current && (
      <div className="vd-quiz-review-backdrop">
        <section className={'vd-quiz-review-dialog' + (quizAnswerCorrect ? ' is-correct' : '')} role="dialog" aria-modal="true" aria-labelledby="vd-quiz-review-title" aria-describedby="vd-quiz-review-description">
          <header className="vd-quiz-review-header">
            <span className="vd-quiz-review-symbol" aria-hidden="true">{quizAnswerCorrect ? '✓' : '×'}</span>
            <div>
              <div className="vd-quiz-review-eyebrow">LEARN FROM YOUR ANSWER</div>
              <h2 id="vd-quiz-review-title">{quizAnswerCorrect ? '正解！ 解説を確認しよう' : '日本語訳と解説を確認しよう'}</h2>
              <p id="vd-quiz-review-description">正しい英文と訳を読んで、次の問題に進みましょう。</p>
            </div>
          </header>
          <div className="vd-quiz-review-scroll">
            <div className="vd-quiz-review-word">
              <span>正解の単語</span>
              <strong>{current.word}</strong>
              {current.meaning && <p>{current.meaning}</p>}
              <UniverseLaunchButton entry={current} onLaunch={openUniverse}/>
            </div>
            <div className="vd-quiz-review-section">
              <span>COMPLETE SENTENCE</span>
              <div className="vd-quiz-review-english"><QuizSentence text={current.english} highlightWord={current.word}/></div>
            </div>
            <div className="vd-quiz-review-section vd-quiz-review-translation">
              <span>日本語訳</span>
              <p>{current.japanese || 'この例文の日本語訳はまだ登録されていません。'}</p>
            </div>
            {current.explanation && (
              <div className="vd-quiz-review-section vd-quiz-review-hint">
                <span>解き方のヒント</span>
                <p>{current.explanation}</p>
              </div>
            )}
            {!current.explanation && current.etymology && (
              <div className="vd-quiz-review-section vd-quiz-review-hint">
                <span>語源・使い方のヒント</span>
                <p>{current.etymology}</p>
              </div>
            )}
          </div>
          <footer className="vd-quiz-review-footer">
            <button autoFocus onClick={next}>解説を確認した・次の問題へ <Icon name="arrow" size={18}/></button>
          </footer>
        </section>
      </div>
    )}
    {advancedOpen && (
      <div className="vd-modal-overlay" onClick={() => setAdvancedOpen(false)}>
        <section className="vd-settings-modal" role="dialog" aria-modal="true" aria-labelledby="vd-settings-title" onClick={e => e.stopPropagation()}>
          <div className="vd-settings-modal-head">
            <div><div className="vd-overline">PERSONALIZE YOUR SESSION</div><h2 id="vd-settings-title">学習の詳細設定</h2></div>
            <button aria-label="設定を閉じる" onClick={() => setAdvancedOpen(false)}><Icon name="close"/></button>
          </div>
          <div className="vd-settings-modal-body">
            <div className="vd-settings-audio-row">
              <label>再生速度
                <select aria-label="モデル音声の速度" value={store.settings.speed} onChange={e => setSetting('speed',Number(e.target.value))}>
                  <option value="0.65">0.65×</option><option value="0.85">0.85×</option><option value="1">1.0×</option><option value="1.2">1.2×</option>
                </select>
              </label>
              <label>お手本・効果音
                <input type="checkbox" checked={store.settings.sound} onChange={e => setSetting('sound',e.target.checked)}/>
              </label>
            </div>
            <h3>1回に出題する問題数</h3>
            <p>英検1級マスターの100問も、少しずつ進められます。</p>
            <div className="vd-count-options">
              {[5,10,20,25,50,100,'all'].map(count => (
                <button key={count} aria-pressed={String(store.settings.questionCount ?? 10) === String(count)}
                  className={String(store.settings.questionCount ?? 10) === String(count) ? 'selected' : ''}
                  onClick={() => setSetting('questionCount',count)}>
                  {count === 'all' ? '全問' : count + '問'}
                </button>
              ))}
            </div>
            <label className="vd-random-setting">
              <span><strong>問題の順番をランダムにする</strong><small>確認テストとリスニングは毎回シャッフルされます</small></span>
              <input type="checkbox" checked={Boolean(store.settings.randomOrder)} onChange={e=>setSetting('randomOrder',e.target.checked)}/>
            </label>
            <p className="vd-settings-hint">設定はこの端末に保存されます。変更後に開始すると、新しい問題数が適用されます。</p>
          </div>
          <div className="vd-settings-modal-foot"><button onClick={() => {
              setAdvancedOpen(false);
              if (dashboardOpen) startMode('study');
              else if (mode !== 'reading') startMode(mode);
            }}>{mode === 'reading' && !dashboardOpen ? '設定を適用して戻る' : 'この設定で学習を開始'} <Icon name="arrow"/></button></div>
        </section>
      </div>
    )}
    {savedError && <div role="alert" className="vd-save-warning">学習記録を保存できません。ブラウザの設定をご確認ください。<button onClick={() => setSavedError(false)}>閉じる</button></div>}
    {wordListOpen && <div className="vd-modal-overlay" onClick={() => setWordListOpen(false)}><div className="vd-modal" role="dialog" aria-modal="true" aria-label="単語一覧" onClick={e => e.stopPropagation()}><div className="vd-modal-header"><div><div className="vd-overline">{course.label} / {unit.label}</div><h2>単語一覧 <small>{words.length}語</small></h2></div><button onClick={() => setWordListOpen(false)} aria-label="閉じる"><Icon name="close"/></button></div><input className="vd-search" autoFocus placeholder="英単語・日本語から探す" value={wordQuery} onChange={e => setWordQuery(e.target.value)}/><div className="vd-word-list">{filtered.map((w, i) => <button key={w.id} onClick={() => jumpTo(w)}><span className="vd-word-index">{i + 1}</span><span className="vd-word-list-label"><strong>{w.word}</strong><small>{w.meaning || '例文で確認'}</small></span><span className={'vd-learning-dot ' + ((store.records[w.id]?.level || 0) >= 2 ? 'known' : isDue(store.records[w.id]) ? 'due' : '')}/><Icon name="arrow" size={16}/></button>)}{filtered.length === 0 && <p className="vd-no-results">一致する単語がありません。</p>}</div></div></div>}
  </div>;
}
