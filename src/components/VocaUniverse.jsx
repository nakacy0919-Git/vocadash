import React, {lazy,Suspense,useEffect,useSyncExternalStore,useLayoutEffect,useId,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {getRelations,ORBIT_RADII,lookupUniverse,universeEntries,types,tierLabels,getWordForms} from '../lib/universe';
import {assetImage} from '../lib/learning';
import {bookConceptVisual} from '../lib/profileVisuals.js';
import {createUniverseCardIndex,atlasPageCount,atlasNodes,ATLAS_COMPACT_WIDTH} from '../lib/universeCardData.js';
import {posLabel} from '../lib/courseLibrary.js';
import {centerFromRelation} from '../lib/universeNavigation.js';
import './VocaUniverse.css';
import UniverseLearning from './UniverseLearning';
import UniverseWordProfile from './UniverseWordProfile.jsx';
import {warmVocabularyIndex,initialVocabularyProfile} from '../lib/vocabularyLookup.js';
import {pushProfileHistory,popProfileHistory} from '../lib/wordProfile.js';
import {playModelSpeech} from '../lib/modelSpeech.js';
const UniverseSenseExplorer=lazy(()=>import('./UniverseSenseExplorer'));
import {planetState,memoryLabels,indexMemorySnapshot,getUniverseMemoryAdapter,subscribeUniverseMemory} from '../lib/universeMemory.js';
function UniverseThumbnail({item,fallback,className=''}) {
 const concept=bookConceptVisual({...fallback,...item,meaning:item.meaning||fallback?.meaning}),local=fallback?.image||item?.image;
 const src=concept?.src||(local?assetImage(local):'');
 const [failed,setFailed]=useState('');
 if(!src||failed===src)return null;
 return <img className={'vu-word-thumb '+className} src={src} alt={item.word+' の学習画像'} decoding="async" loading={className==='vu-hero-photo'?'eager':'lazy'} onError={()=>setFailed(src)}/>;
}
const mapPos=raw=>({動詞:'verb',名詞:'noun',形容詞:'adjective',副詞:'adverb',v:'verb',verb:'verb',n:'noun',noun:'noun',a:'adjective',adj:'adjective',adjective:'adjective',r:'adverb',adv:'adverb',adverb:'adverb','phrasal verb':'phrase',phrase:'phrase',idiom:'phrase',prep:'preposition',preposition:'preposition',conj:'conjunction',conjunction:'conjunction',pron:'pronoun',pronoun:'pronoun'}[String(raw||'').toLowerCase().replace(/\.$/,'')]||'other');
let cardIndexPromise;
const loadCardIndex=()=>cardIndexPromise??=(import('virtual:universe-card-data').then(m=>createUniverseCardIndex(m.default)).catch(e=>{cardIndexPromise=null;throw e;}));
const preferredView=()=> 'map';
const compactQuery='(max-width: '+ATLAS_COMPACT_WIDTH+'px)';
const getCompact=()=>typeof window!=='undefined'&&window.matchMedia(compactQuery).matches;
const subscribeCompact=fn=>{const query=window.matchMedia(compactQuery);if(query.addEventListener){query.addEventListener('change',fn);return()=>query.removeEventListener('change',fn);}query.addListener(fn);return()=>query.removeListener(fn);};
function CardBadges({info,relation}){return <span className="vu-card-badges">{info.positions.length?info.positions.map(p=><small key={p} className="vu-pos-badge" data-pos={mapPos(p)}>{posLabel(p)}</small>):<small className="vu-pos-badge">品詞未登録</small>}{relation&&<small className="vu-relation-badge" data-relation={relation.type}>{types[relation.type]}</small>}</span>;}
function WordTitle({word}){return <strong className={'vu-card-word'+(word.length>18?' is-long':'')} title={word}>{word}</strong>;}
export default function VocaUniverse({entry,words,resolveVocabulary,onClose,onSpeak,onPractice,onFeedback,sound,effects=true,onToggleEffects,onWarp,onProfileWarp,onCancelProfileWarp,voiceDockRef,initialFilter='all',records={},memoryAdapter=null}) {
 const [center,setCenter]=useState(entry);
 const displayedProfilePage=useRef(null);
 const [profile,setProfile]=useState(()=>initialFilter==='profile'?{word:entry.word,seed:entry}:null),[profilePage,setProfilePage]=useState(0),[profileData,setProfileData]=useState(()=>initialFilter==='profile'?entry:null);
 const registeredAdapter=useSyncExternalStore(subscribeUniverseMemory,getUniverseMemoryAdapter,()=>null);
 const activeAdapter=memoryAdapter||registeredAdapter;
 const [snapshot,setSnapshot]=useState({});
 const [learningCommand,setLearningCommand]=useState(null);
 const [learningOpen,setLearningOpen]=useState(false);
 const [draftOpen,setDraftOpen]=useState(false);
 const [navOpen,setNavOpen]=useState(false);
 const [candidateData,setCandidateData]=useState(null);
 const [candidateError,setCandidateError]=useState(false);
 useEffect(()=>{let alive=true;let revision=0;setSnapshot({});async function refresh(){const current=++revision;if(!activeAdapter)return;try{const data=await activeAdapter.getSnapshot({version:1,now:Date.now()});if(alive&&current===revision)setSnapshot(data||{});}catch{if(alive)setSnapshot({});}}refresh();const unsub=activeAdapter?.subscribe?.(refresh);const id=setInterval(()=>{if(!document.hidden)refresh();},60000);return()=>{alive=false;clearInterval(id);unsub?.();};},[activeAdapter]);
 const indexedSnapshot=useMemo(()=>indexMemorySnapshot(snapshot),[snapshot]);
 const memoryFor=w=>planetState(index.get(w.word.toLowerCase())||w,records,indexedSnapshot);
 const [trail,setTrail]=useState([]);
 const [query,setQuery]=useState('');
 const catalog=useMemo(()=>universeEntries(),[]);
 const searchResults=useMemo(()=>{const q=query.trim().toLowerCase();if(!q)return [];return catalog.filter(w=>w.word.includes(q)||w.meaning.includes(q)).sort((a,b)=>Number(b.word.startsWith(q))-Number(a.word.startsWith(q))||a.word.localeCompare(b.word)).slice(0,8);},[catalog,query]);
 const [filter,setFilter]=useState(['forms','profile'].includes(initialFilter)?'all':initialFilter);
 const [warpVersion,setWarpVersion]=useState(0);
 const [instantBack,setInstantBack]=useState(false);
 const [profileWarp,setProfileWarp]=useState(null);
 const [showImages,setShowImages]=useState(true);
 const [view,setView]=useState(initialFilter==='forms'?'list':'map');
 const compact=useSyncExternalStore(subscribeCompact,getCompact,()=>false);
 const [page,setPage]=useState(0);
 const dialog=useRef(null), close=useRef(null), overlay=useRef(null), titleId=useId();
 const [searchOpen,setSearchOpen]=useState(false),[searchBusy,setSearchBusy]=useState(false),[searchNotice,setSearchNotice]=useState('');
 const index=useMemo(()=>new Map(words.map(w=>[w.word.toLowerCase(),w])),[words]);
 const registeredLinks=useMemo(()=>getRelations(center),[center]);
 const needsCandidates=true;
 useEffect(()=>{if(!needsCandidates||candidateData||candidateError)return;let alive=true;loadCardIndex().then(data=>{if(alive)setCandidateData(data);}).catch(()=>{if(alive)setCandidateError(true);});return()=>{alive=false;};},[needsCandidates,candidateData,candidateError]);
 const links=useMemo(()=>candidateData?candidateData.expand(center,registeredLinks):registeredLinks,[registeredLinks,candidateData,center]);
 const cardInfo=item=>{const local=index.get(item.word.toLowerCase());return candidateData?.metadata(item,local)||{meaning:item.meaning||local?.meaning||'',positions:[item.partOfSpeech||item.pos||local?.partOfSpeech||local?.pos||(item.type==='collocation'||/\s/.test(item.word.trim())?'phrase':'')].filter(Boolean)};};
 const cardPos=item=>{const pos=cardInfo(item).positions.map(mapPos);return new Set(pos).size===1?pos[0]:'other';};
 const applyFilter=id=>{setDraftOpen(false);setLearningOpen(false);setFilter(id);setPage(0);setNavOpen(false);};
 const mapSense=lookupUniverse(center.word)?.meaning;
 const formRows=useMemo(()=>getWordForms(center.word),[center.word]);
 const visible=useMemo(()=>links.filter(x=>filter==='all'||x.type===filter),[links,filter]);
 const pageCount=useMemo(()=>atlasPageCount(visible,compact),[visible,compact]);
 const currentPage=Math.min(page,pageCount-1);
 const nodes=useMemo(()=>atlasNodes(visible,currentPage,compact),[visible,currentPage,compact]);
 useEffect(()=>{if(page!==currentPage)setPage(currentPage);},[page,currentPage]);
 useEffect(()=>{
   const before=document.activeElement;
   const body=document.body,root=document.documentElement;
   const oldBody=body.style.overflow,oldRoot=root.style.overflow;
   body.style.overflow='hidden';root.style.overflow='hidden';
   const viewport=window.visualViewport;
   const fit=()=>{const el=overlay.current;if(!el)return;el.style.setProperty('--vu-vw',(viewport?.width||window.innerWidth)+'px');el.style.setProperty('--vu-vh',(viewport?.height||window.innerHeight)+'px');el.style.setProperty('--vu-vx',(viewport?.offsetLeft||0)+'px');el.style.setProperty('--vu-vy',(viewport?.offsetTop||0)+'px');};
   fit();window.addEventListener('resize',fit);viewport?.addEventListener('resize',fit);viewport?.addEventListener('scroll',fit);
   close.current?.focus({preventScroll:true});
   return ()=>{window.removeEventListener('resize',fit);viewport?.removeEventListener('resize',fit);viewport?.removeEventListener('scroll',fit);body.style.overflow=oldBody;root.style.overflow=oldRoot;before?.focus?.({preventScroll:true});};
 },[]);

 const screen=()=>({center,filter,view,page,draftOpen,profile,profilePage,learningOpen});
 const remember=()=>setTrail(t=>pushProfileHistory(t,screen()));
 const change=(next,{back=false}={})=>{if(!next)return;setInstantBack(back);setProfileWarp(null);onCancelProfileWarp?.();setProfile(null);setProfileData(null);const changed=next.word.toLowerCase()!==center.word.toLowerCase();setCenter(next);setDraftOpen(false);setLearningOpen(false);setFilter('all');setPage(0);setQuery('');setSearchOpen(false);if(changed&&!back){setWarpVersion(v=>v+1);onWarp?.();}};
 const searchFull=async()=>{const text=query.trim();if(!text||searchBusy)return;setSearchBusy(true);setSearchNotice('');try{const item=await resolveVocabulary?.(text);if(item){if(profile||item.word.toLowerCase()!==center.word.toLowerCase())remember();change(item);setView(preferredView());}else setSearchNotice('登録済みの語が見つかりません。');}catch{setSearchNotice('検索に失敗しました。もう一度お試しください。');}finally{setSearchBusy(false);}};
 const explore=node=>{const next=centerFromRelation(node,lookupUniverse,index);if(!next)return;if(profile||next.word.toLowerCase()!==center.word.toLowerCase())remember();change(next);};
 const showProfile=(word,seed)=>{const target=String(word||center.word).trim();if(!target)return;if(profile?.word.toLowerCase()===target.toLowerCase())return;const initial=initialVocabularyProfile(target,{words,seed});void warmVocabularyIndex().catch(()=>{});remember();setProfileWarp({word:target,id:performance.now()});onProfileWarp?.();setProfile({word:target,seed:initial||seed});setProfileData(initial);setProfilePage(0);setLearningOpen(false);setDraftOpen(false);setSearchOpen(false);};
 const goBack=()=>{const {screen:prior,remaining}=popProfileHistory(trail);if(!prior)return false;setTrail(remaining);change(prior.center,{back:true});setFilter(prior.filter);setView(prior.view);setPage(prior.page);setDraftOpen(prior.draftOpen);setLearningOpen(prior.learningOpen);setProfile(prior.profile);setProfilePage(prior.profilePage||0);return true;};
 useLayoutEffect(()=>{
   const handler=e=>{
    const c=e.detail, kind=c.kind,value=c.value;
    if(['personal','weak','mission','review','quiz'].includes(kind)){setLearningOpen(true);setLearningCommand({kind,at:Date.now()});c.handled=true;return;}
    const done=msg=>{c.handled=true;c.message=msg||'OK';};
    if(kind==='profile'||kind==='examples'||kind==='meaning'){const target=value||profile?.word||center.word;showProfile(target,c.resolvedEntry||(target.toLowerCase()===center.word.toLowerCase()?center:null));done('Word profile: '+target);return;}
    if(profile&&['next','pageBack'].includes(kind)){setProfilePage(p=>Math.max(0,p+(kind==='next'?1:-1)));done();return;}
    if(profile&&kind==='read'){const item=profileData||profile.seed;if(!item){done('教材を利用できません');return;}const index={first:0,second:1,third:2}[value];const pageData=displayedProfilePage.current;const text=index===undefined?item.word:(pageData?.examples?.[index]?.en||item.examples?.[index]?.en);if(text){const ok=playModelSpeech(text);done(ok?'Reading aloud':'モデル音声を再生できません');}else done('例文は未登録です');return;}
    if(kind==='filter'){if(profile)remember();setProfile(null);setProfileData(null);if(value==='forms'){applyFilter('family');setView('list');}else{applyFilter(value);setView(preferredView());}done(value==='forms'?'Word forms':value==='all'?'All relations':(types[value]||value)+' · '+links.filter(x=>x.type===value).length);return;}
    if(kind==='list'||kind==='map'){if(profile)remember();setProfile(null);setProfileData(null);setDraftOpen(false);setView(kind);done();return;}
    if(kind==='images'){setShowImages(value==='show');done();return;}
    if(kind==='next'){setPage(p=>Math.min(p+1,pageCount-1));done();return;}
    if(kind==='previous'||kind==='back'){if(goBack()){const previous=trail.at(-1);c.entry=previous?.center;c.relations=getRelations(previous?.center);done('Previous screen');}else{c.returnHome=true;done('Back to Dash Assistant');}return;}
    if(kind==='pageBack'){setPage(p=>Math.max(0,p-1));done('Previous page');return;}
    if(kind==='dashHome'||kind==='close'){c.returnHome=true;done('Back to Dash Assistant');return;}
    if(['focus','search','universe'].includes(kind)&&value){
     const k=value.trim().toLowerCase(),link=links.find(x=>x.word.toLowerCase()===k),item=lookupUniverse(k),local=index.get(k),resolved=c.resolvedEntry;
     if(!link&&!item&&!local&&!resolved){if(!c.localOnly)done('未登録: '+value);return;}
     if(profile||center.word.toLowerCase()!==k)remember();const next={...link,...item,...local,...resolved,word:resolved?.word||local?.word||item?.word||link?.word||k,meaning:resolved?.meaning||local?.meaning||item?.meaning||link?.meaning||''};change(next);if(c.relation){applyFilter(c.relation==='forms'?'family':c.relation);setView(c.relation==='forms'?'list':preferredView());}else setView(preferredView());c.entry=next;c.relations=getRelations(next);if(candidateData)c.relations=candidateData.expand(next,c.relations);done('Focus: '+k);return;
    }
    if(kind==='read'){const item=center;if(!sound){done('音声設定がオフです');return;}if(value){if(value==='first'&&item.english){const u=new SpeechSynthesisUtterance(item.english);u.lang='en-US';window.speechSynthesis.speak(u);}else{done('この画面にはその例文がありません');return;}}else onSpeak(item);done();return;}
    if(kind==='universe'){if(profile)remember();setProfile(null);setProfileData(null);setView('map');done();return;}
   };
   window.addEventListener('vd-universe-voice',handler);
   return()=>window.removeEventListener('vd-universe-voice',handler);
 });
 const key=(e)=>{
   e.stopPropagation();
   if(e.key==='Escape'){e.preventDefault();onClose();}
   if(e.key==='Tab'){
     const buttons=[...dialog.current.querySelectorAll('button:not([disabled]), summary, input')].filter(el=>el.getClientRects().length>0);
     const first=buttons[0],last=buttons.at(-1);
     if(e.shiftKey&&document.activeElement===first){e.preventDefault();last?.focus();}
     else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first?.focus();}
   }
 };
 return createPortal(<div ref={overlay} className={"vu-overlay vu-portal-open vu-library-atlas vu-premium"+(profile?" vu-insight-open":"")} onClick={onClose}>
  {profile&&profileWarp&&<div key={profileWarp.id} className="vu-profile-warp" aria-hidden="true"><div className="vp-warp-ring"/><div className="vp-warp-ring vp-warp-ring-alt"/>{Array.from({length:40},(_,i)=><i key={i} style={{'--pw-angle':(i*9)+'deg','--pw-length':(12+(i*11)%28)+'vmin','--pw-delay':(i%5)*.014+'s','--pw-color':i%3===0?'#b7a3ff':'#78e3ff'}}/>)}<div className="vp-warp-label"><small>ACCESSING WORD PROFILE</small><strong>{profileWarp.word}</strong><span>DEFINITION · EXAMPLES</span></div></div>}
  {!instantBack&&<div key={warpVersion} className="vu-warp" aria-hidden="true"><div className="vu-warp-core"/>{Array.from({length:24},(_,i)=><i key={i} style={{"--vu-angle":(i*15)+"deg","--vu-delay":(i%6)*.024+"s","--vu-length":(18+(i*7)%21)+"vmin"}}/>)}<span>{warpVersion===0?"ENTERING VOCA UNIVERSE":center.word.toUpperCase()}</span></div>}
  <section className={"vu-dialog vu-dialog-warp"+(instantBack?" vu-instant-back":"")} role="dialog" aria-modal="true" aria-labelledby={titleId} ref={dialog} onKeyDown={key} onClick={e=>e.stopPropagation()}>
   <div className="vu-space" aria-hidden="true"><div className="vu-space-nebula"/><div className="vu-space-stars near"/><div className="vu-space-stars far"/></div>
   <header className="vu-header"><div><small>{profile?"VOCADASH / WORD INSIGHT":"VOCADASH / SEMANTIC EXPLORER"}</small><h2 id={titleId}><span className="vu-atlas-mark" aria-hidden="true"><svg viewBox="0 0 32 32" width="29" height="29" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M16 26C11 22 6 22 3 23V7c5-1 10 1 13 4 3-3 8-5 13-4v16c-3-1-8-1-13 3ZM16 11v15"/><path d="m24 1 1.5 3.5L29 6l-3.5 1.5L24 11l-1.5-3.5L19 6l3.5-1.5Z" fill="currentColor" stroke="none"/></svg></span> Voca Universe</h2></div><div ref={voiceDockRef} className="vu-voice-dock vu-voice-header"/><div className="vu-header-actions">{profile&&<button className="vu-premium-map-button" onClick={()=>{if(!goBack())setProfile(null);}}>◉ 関連マップ</button>}<button className="vu-effects-toggle" aria-pressed={effects} onClick={onToggleEffects} aria-label={effects?"ワープ効果音をオフ":"ワープ効果音をオン"}>{effects?"♫ 効果音 ON":"♪ 効果音 OFF"}</button>{!profile&&<button aria-expanded={searchOpen} aria-controls={titleId+"-search-panel"} onClick={()=>{setSearchOpen(v=>!v);setQuery("");}}>⌕ 検索</button>}<button className="vu-close" ref={close} onClick={onClose} aria-label="閉じる">✕</button></div></header>
   <div className="vu-search-anchor">{searchOpen&&<div className="vu-search-wrap" id={titleId+"-search-panel"}><label htmlFor={titleId+'-search'}>登録済みの語彙を探す</label><input id={titleId+'-search'} type="search" value={query} onChange={e=>setQuery(e.target.value)} placeholder="英単語・日本語で検索" autoComplete="off" onKeyDown={e=>{if(e.key==='Enter'){e.preventDefault();searchFull();}}}/><button type="button" disabled={searchBusy||!query.trim()} onClick={searchFull}>{searchBusy?'検索中…':'全教材から検索'}</button>{searchNotice&&<p role="status">{searchNotice}</p>}{query.trim()&&<div className="vu-search-results">{searchResults.length?searchResults.map(item=><button key={item.word} onClick={()=>explore(item)}><strong>{item.word}</strong><small>{item.meaning}</small></button>):<p>ネットワークの候補なし。全教材から検索できます。</p>}</div>}</div>}</div>
   {profile?<UniverseWordProfile key={profile.word} request={profile} words={words} resolveVocabulary={resolveVocabulary} onBack={()=>{if(!goBack())setProfile(null);}} onSpeak={onSpeak} sound={sound} page={profilePage} onPage={setProfilePage} onReady={setProfileData} onPageData={p=>{displayedProfilePage.current=p;}} onPractice={onPractice} onOpenWord={word=>showProfile(word,null)} memoryLabel={memoryLabels[memoryFor(profileData||profile.seed||center).status]} onExplore={item=>{remember();change(item);setView(preferredView());}}/>:<div className="vu-workspace vu-wide-workspace">
    <div className="vu-mobile-toolbar"><button className="vu-nav-toggle" aria-expanded={navOpen} onClick={()=>setNavOpen(v=>!v)}>☰ {filter==='all'?'すべて':types[filter]||'フィルター'}</button>{trail.length>0&&<button onClick={()=>{goBack();setNavOpen(false);}} aria-label="前の語に戻る">← 戻る</button>}<div className="vu-mobile-views"><button aria-pressed={!draftOpen&&view==='map'} onClick={()=>{setDraftOpen(false);setLearningOpen(false);setView('map');setNavOpen(false);}}>◉ マップ</button><button aria-pressed={!draftOpen&&view==='list'} onClick={()=>{setDraftOpen(false);setLearningOpen(false);setView('list');setNavOpen(false);}}>一覧</button></div></div>
    <nav className={'vu-sidebar'+(navOpen?' is-open':'')} aria-label="関連語カテゴリー">
     <small className="vu-side-caption">RELATIONS</small>
     <div className="vu-filters"><button aria-pressed={filter==='all'} onClick={()=>applyFilter('all')}><span className="vu-filter-dot"/>すべて <small>{links.length}</small></button>{Object.entries(types).map(([id,label])=><button key={id} data-type={id} aria-pressed={filter===id} onClick={()=>applyFilter(id)}><span className="vu-filter-dot"/>{label} <small>{links.filter(x=>x.type===id).length}</small></button>)}</div>
     <div className="vu-side-separator"/>
     <div className="vu-view-switch"><button aria-pressed={!draftOpen&&view==='map'} onClick={()=>{setDraftOpen(false);setLearningOpen(false);setView('map');setNavOpen(false);}}>◉ マップ</button><button aria-pressed={!draftOpen&&view==='list'} onClick={()=>{setDraftOpen(false);setLearningOpen(false);setView('list');setNavOpen(false);}}>☰ 一覧</button></div>
     <label className="vu-image-toggle"><input type="checkbox" checked={showImages} onChange={e=>setShowImages(e.target.checked)}/> 画像を表示</label>
     {trail.length>0&&<div className="vu-side-history"><button onClick={()=>{goBack();setNavOpen(false);}}>← 前の語</button><button onClick={()=>{change(entry);setTrail([]);setNavOpen(false);}}>最初の語へ</button></div>}
    </nav>
    <div className={"vu-stage"+(view==="list"||draftOpen?" is-list":"")}>
   {draftOpen?<Suspense fallback={<p className="vu-empty">語義を読み込み中…</p>}><UniverseSenseExplorer key={center.word} initialWord={center.word} onSpeak={onSpeak} sound={sound} onBack={()=>setDraftOpen(false)} onPractice={onPractice}/></Suspense>:<>
   {view==='map' && <><div className="vu-map-scroll"><div className={"vu-map vu-premium-grid"+(compact?" vu-map-compact":"")} key={center.word}>
    <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true" className="vu-orbits">
      {ORBIT_RADII.map(r=><circle key={r} cx="50" cy="50" r={r} className="vu-ring"/>)}
      {nodes.map(n=><path key={n.word} d={'M50 50 C'+(n.x<50?35:65)+' 50 '+(n.x<50?35:65)+' '+n.y+' '+n.x+' '+n.y} fill="none" className={'vu-line '+n.type}/>)}
    </svg>
    <div className="vu-center vu-lexical-card" data-pos={cardPos(center)} data-memory={memoryFor(center).status} style={{'--vu-memory-light':memoryFor(center).brightness}}><div className="vu-card-copy"><button className="vu-center-word" title="単語の詳しい情報（イメージ・例文・類義語）" onClick={()=>showProfile(center.word,center)}><WordTitle word={center.word}/></button><CardBadges info={cardInfo(center)}/><span title={mapSense||cardInfo(center).meaning}>{mapSense||cardInfo(center).meaning}</span><small>{memoryLabels[memoryFor(center).status]}</small><button className="vu-hero-speak" disabled={!sound} aria-label={center.word+' の発音'} onClick={()=>onSpeak(center)}>♫</button></div>{showImages&&<UniverseThumbnail className="vu-hero-photo" item={center} fallback={index.get(center.word.toLowerCase())}/>}</div>
    {nodes.map((n,i)=><button key={n.word} data-type={n.type} data-memory={memoryFor(n).status} className="vu-node vu-lexical-card" data-slot={n.slot} data-pos={cardPos(n)} style={{'--vu-memory-light':memoryFor(n).brightness,left:n.x+'%',top:n.y+'%','--vu-column':i%2===0?1:3,'--vu-row':Math.floor(i/2)+1,animationDelay:instantBack?'0ms':(i*9)+'ms','--vu-from-x':(50-n.x)/100*100+'cqw','--vu-from-y':(50-n.y)/100*100+'cqh'}} onClick={()=>explore(n)} aria-label={n.word+" "+(n.meaning||types[n.type])+" を中心に表示"} title={n.word+" · "+(n.meaning||types[n.type])}><span className="vu-card-copy"><WordTitle word={n.word}/><CardBadges info={cardInfo(n)} relation={n}/><small className="vu-card-ja" title={cardInfo(n).meaning}>{cardInfo(n).meaning||"和訳未登録"}</small><small className="vu-node-memory">{n.candidate?"未校閲候補 · ":""}{memoryLabels[memoryFor(n).status]}</small></span>{showImages&&<UniverseThumbnail item={n} fallback={index.get(n.word.toLowerCase())}/>}</button>)}
   </div></div>
   <footer className="vu-map-footer"><button onClick={()=>setView("list")}>全{visible.length}件を見る →</button><span>{visible.length?visible.length+'件': '関連語 0件'}{needsCandidates&&!candidateData&&!candidateError?' · 読込中…':''}{candidateError?' · 追加教材の読込に失敗':''}</span><div className="vu-pagination"><button disabled={currentPage===0} onClick={()=>{setPage(p=>Math.max(0,p-1));}}>← 前へ</button><span>{Math.min(page+1,pageCount)} / {pageCount}</span><button disabled={currentPage>=pageCount-1} onClick={()=>{setPage(p=>Math.min(pageCount-1,p+1));}}>次へ →</button></div>{onPractice&&<button className="vu-practice-short" onClick={()=>onPractice(center.word)}>クイズ →</button>}</footer></>}
   {view==='list'&&<section className="vu-list-center vu-lexical-card" data-pos={cardPos(center)}>{showImages&&<UniverseThumbnail item={center} fallback={index.get(center.word.toLowerCase())}/>}<button onClick={()=>showProfile(center.word,center)}><WordTitle word={center.word}/> ↗</button><CardBadges info={cardInfo(center)}/><span>{cardInfo(center).meaning}</span><button disabled={!sound} onClick={()=>onSpeak(center)}>♫ 発音</button>{onPractice&&<button onClick={()=>onPractice(center.word)}>この単語をクイズで練習 →</button>}{formRows.length>0&&<details><summary>語形変化</summary>{formRows.map(row=><p key={row.label}><small>{row.label}：</small> {row.forms.join(" / ")}</p>)}</details>}</section>}
   {view==='list'&&center.draft&&<p className="vu-empty">追加教材β・未校閲</p>}{view==='list'&&center.english&&<details className="vu-center-example"><summary>例文を見る</summary><p>{center.english}</p><small>{center.japanese}</small></details>}{!visible.length&&view==='list'&&<p className="vu-empty">{links.length?'この種類の関連語は未登録です。':'この単語の関連語データはまだ登録されていません。'}</p>}

   {view==='list'&&<p className="vu-list-count" role="status">{visible.length}件のつながり {needsCandidates&&!candidateData&&!candidateError?" · 追加語彙を準備中…":""}{candidateError?" · 追加語彙の読込に失敗":""}</p>}{visible.length>0&&view==='list'&&<div className="vu-full-list">{Object.entries(tierLabels).map(([tier,label])=>{const group=visible.filter(n=>n.tier===tier);return group.length>0&&<section key={tier}><h3>{label} <small>{group.length}語</small></h3>{group.map(n=><button key={n.word} onClick={()=>explore(n)} aria-label={n.word+" を中心に表示"} data-type={n.type} className="vu-lexical-card" data-pos={cardPos(n)}><span className="vu-card-copy"><WordTitle word={n.word}/><CardBadges info={cardInfo(n)} relation={n}/><span className="vu-card-ja">{cardInfo(n).meaning||"和訳未登録"}</span>{n.candidate&&<small className="vu-candidate-label">未校閲候補{n.via?" · "+n.via:""}{n.candidateSense?" · "+n.candidateSense:""}</small>}</span>{showImages&&<UniverseThumbnail item={n} fallback={index.get(n.word.toLowerCase())}/>}</button>)}</section>})}</div>}
  </>}
  </div>
  {learningOpen&&<UniverseLearning center={center} catalog={catalog} words={words} records={records} adapter={activeAdapter} links={links} onExplore={explore} snapshot={indexedSnapshot} onSnapshot={setSnapshot} command={learningCommand} onFeedback={onFeedback} onClose={()=>setLearningOpen(false)}/>}
  </div>}
  </section></div>,document.body);
}
