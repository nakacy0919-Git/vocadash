import React,{useEffect,useMemo,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {FACTBOOK_BROWSE_CHAPTERS,FACTBOOK_COVERAGE,browseFactbook,searchFactbook} from '../lib/factbookSearch.js';
import './GrammarSearchPanel.css';
import GrammarUniverse from './GrammarUniverse.jsx';
import {grammarVideoNode} from '../lib/grammarUniverse.js';
import {ExampleSlidesProvider,ExampleSlidePreview,ExampleSlideViewer} from './ExampleSlides.jsx';
import {originalGrammarExamples,markedExampleParts,grammarExampleMode} from '../lib/grammarOriginalExamples.js';
import {factbookReferenceExamples} from '../lib/factbookReferenceSlides.js';
import {exampleSlideImage,exampleSlidePages} from '../lib/exampleSlides.js';

const chapterIcons=['S V O','TENSE','CAN','BE + PP','TO','-ING','V-ING','AS / THAN','WHO','IF','NOT','WH?','!','NOUN','ADJ','ADV','IN / ON','AND'];
const roles={S:'主語',V:'動詞',O:'目的語',C:'補語',M:'修飾語'};
const labelNo=v=>v.number?`No. ${String(v.number).padStart(3,'0')}`:v.kind;
function windowSize(){return {width:window.innerWidth,height:window.innerHeight};}
function useWindowSize(){const [size,setSize]=useState(windowSize);useEffect(()=>{const update=()=>setSize(windowSize());window.addEventListener('resize',update);return()=>window.removeEventListener('resize',update);},[]);return size;}
function pageLayout(width,height,mode){
 const small=width<650,short=height<540;
 if(mode==='chapters')return {cols:small?2:width<1000?4:5,rows:short?2:small?(height<740?4:5):height<690?3:width<1000&&height>=900?5:4};
 return {cols:small?2:width<900?3:width<1450?4:5,rows:short?1:small?(height<730?2:3):height<600?1:2};
}
function Pager({page,total,size,onPage,label='ページ'}){
 const count=Math.max(1,Math.ceil(total/size));
 return <div className="fb-pager"><button type="button" onClick={()=>onPage(page-1)} disabled={page<=0} aria-label="前のページ">‹</button><span><strong>{page+1}</strong> / {count} {label} <small>　{total?`${page*size+1}–${Math.min((page+1)*size,total)} / ${total}`:'0 件'}</small></span><button type="button" onClick={()=>onPage(page+1)} disabled={page+1>=count} aria-label="次のページ">›</button></div>;
}
function ChapterCard({chapter:c,onClick}){
 const previews=useMemo(()=>{
  const videos=browseFactbook(c.chapter);
  const count=Math.min(3,videos.length);
  return Array.from({length:count},(_,i)=>videos[Math.floor(i*videos.length/count)]);
 },[c.chapter]);
 return <button type="button" className="fb-chapter-card" onClick={onClick}>
  <div className="fb-chapter-preview" aria-hidden="true">
   {previews.map(v=><span className="fb-chapter-shot" key={v.id}>
    <span className="fb-chapter-shot-fallback">{c.chapter?chapterIcons[c.chapter-1]:'＋'}</span>
    <img alt="" loading="lazy" decoding="async" src={`https://i.ytimg.com/vi/${v.id}/mqdefault.jpg`} onError={e=>{e.currentTarget.style.visibility='hidden';}}/>
   </span>)}
   <span className="fb-chapter-play">▶</span>
  </div>
  <div className="fb-chapter-caption">
   <span className="fb-chapter-icon" aria-hidden="true">{c.chapter?chapterIcons[c.chapter-1]:'＋'}</span>
   <div className="fb-chapter-copy"><small>{c.chapter?`CHAPTER ${String(c.chapter).padStart(2,'0')}`:'EXTRAS'}</small><strong>{c.category}</strong><span>{c.count} 本 · 動画を見る ›</span></div>
  </div>
 </button>;
}
function Thumb({video,onClick,active=false,compact=false,recommended=false}){
 return <button type="button" className={`fb-video-card${compact?' fb-video-mini':''}${active?' is-active':''}${recommended?' is-recommended':''}`} onClick={onClick} aria-label={`${recommended?'最も関連するおすすめ動画：':''}${video.title} を見る`} aria-current={active?'true':undefined}>
  {recommended&&<span className="fb-recommended-badge">✦ 最も関連する動画</span>}
  <div className="fb-video-image"><div className="fb-thumbnail-fallback" aria-hidden="true"><span>{video.chapter?chapterIcons[video.chapter-1]:'GRAMMAR'}</span><small>{labelNo(video)}</small></div><img alt="" loading="lazy" src={`https://i.ytimg.com/vi/${video.id}/mqdefault.jpg`} onError={e=>{e.currentTarget.style.visibility='hidden';}}/><span className="fb-play-mark" aria-hidden="true"/>{active&&<b className="fb-playing">選択中</b>}</div>
  <div className="fb-video-caption"><small>{labelNo(video)}{video.chapter?` · CH ${video.chapter}`:''}</small><strong>{video.title}</strong>{!compact&&<span>{video.examples?.length?`教材 ${video.examples.length}例`:'動画解説'}{originalGrammarExamples(video).length?` · 独自 ${originalGrammarExamples(video).length}例`:''}</span>}</div>
 </button>;
}
function OriginalExampleCard({example}){return <section className="fb-original-card"><div className="fb-original-label">VOCADASH ORIGINAL</div><p lang="en">{markedExampleParts(example.marked).map((part,i)=>part.focus?<mark key={i}>{part.text}</mark>:<React.Fragment key={i}>{part.text}</React.Fragment>)}</p><div className="fb-original-ja">{example.ja}</div><div className="fb-original-point"><small>文法ポイント</small><span>{example.point}</span></div></section>;}
function LessonExampleGallery({examples,index,onSelect}){
 const cards=examples.map((e,i)=>({e,i,pages:exampleSlidePages(e).filter(exampleSlideImage)})).filter(c=>c.pages.length);
 if(cards.length<2)return null;
 const pageCount=new Set(cards.flatMap(c=>c.pages)).size;
 return <section className="fb-example-gallery" aria-label="教材例文画像一覧"><header><strong>例文画像一覧</strong><small>{cards.length}例・{pageCount}枚</small></header><div className="fb-example-gallery-strip">{cards.map(({e,i,pages})=><button type="button" key={e.id} aria-label={`例文 ${i+1}: ${e.en}`} aria-pressed={i===index} onClick={()=>onSelect(i)}><img src={exampleSlideImage(pages[0])} alt="" loading="lazy" decoding="async"/><span>例文 {i+1}{pages.length>1?` · ${pages.length}枚`:''}</span></button>)}</div></section>;
}
function LessonDetail({video,onPresent}){
 const [exampleIndex,setExampleIndex]=useState(0),[tab,setTab]=useState('sentence'),[wordPage,setWordPage]=useState(0);
 const references=useMemo(()=>factbookReferenceExamples(video),[video]);
 const examples=video.examples?.length?video.examples:references,example=examples[exampleIndex],tokens=example?.tokens||[];
 const original=useMemo(()=>originalGrammarExamples(video),[video.id,video.number,video.title]);
 const [preferredMode,setPreferredMode]=useState('source'),[originalIndex,setOriginalIndex]=useState(0);
 const mode=grammarExampleMode(preferredMode,!!examples.length,!!original.length),originalExample=original[originalIndex];
 const step=n=>{setExampleIndex(n);setWordPage(0);};
 return <aside className="fb-detail" aria-label="例文と詳細情報">
  <header className="fb-detail-head"><div><span>LESSON NOTES</span><h3>例文・文法解説</h3></div><small>{labelNo(video)}</small></header>
  <div className="fb-example-source-tabs" role="tablist" aria-label="例文の種類"><button role="tab" aria-selected={mode==='source'} disabled={!examples.length} onClick={()=>setPreferredMode('source')}>{references.length?'参考教材':'教材例文'} <small>{examples.length}</small></button><button role="tab" aria-selected={mode==='original'} disabled={!original.length} onClick={()=>setPreferredMode('original')}>VocaDash例文 <small>{original.length}</small></button><button role="tab" aria-selected={mode==='compare'} disabled={!examples.length||!original.length||!!references.length} onClick={()=>setPreferredMode('compare')}>比較表示</button></div>
  {!!references.length&&<small className="fb-detail-source">{references[0].referenceReason}です。動画内の一致は未確認です。</small>}
  {mode==='original'||mode==='compare'?<div className="fb-detail-content fb-original-content" role="tabpanel">
   {mode==='compare'&&example&&<><div className="fb-compare-topic"><small>共通の学習テーマ</small><strong>{video.title}</strong><p>同じ動画テーマで例文を比べます。教材例文との動画対応は索引に基づく候補で、同義の言い換えとは限りません。</p></div><section className="fb-compare-source"><header><b>教材例文</b><span>{exampleIndex+1} / {examples.length}</span><button aria-label="前の教材例文" disabled={exampleIndex===0} onClick={()=>step(exampleIndex-1)}>‹</button><button aria-label="次の教材例文" disabled={exampleIndex+1>=examples.length} onClick={()=>step(exampleIndex+1)}>›</button></header><div className="fb-example"><p lang="en">{example.exampleType==='counterexample'&&<small className="fb-warning">誤用例</small>}{example.en}</p>{example.ja&&<span>{example.ja}{example.translationStatus==='authored_translation'?'（参考訳）':''}</span>}</div>{!!example.tags?.length&&<div className="fb-tags">{example.tags.map(tag=><span key={tag}>{tag}</span>)}</div>}<ExampleSlidePreview example={example} onPresent={pageIndex=>onPresent({examples,index:exampleIndex,pageIndex,video})}/></section></>}
   {originalExample&&<><div className="fb-original-nav"><b>オリジナル例文</b><span>{originalIndex+1} / {original.length}</span><button aria-label="前のオリジナル例文" disabled={originalIndex===0} onClick={()=>setOriginalIndex(i=>i-1)}>‹</button><button aria-label="次のオリジナル例文" disabled={originalIndex+1>=original.length} onClick={()=>setOriginalIndex(i=>i+1)}>›</button></div><OriginalExampleCard example={originalExample}/></>}
   {mode==='compare'&&<div className="fb-compare-note"><b>見比べるポイント</b><p>対象の文法表現、主語・動詞・修飾語、場面や意味の違いを確認しましょう。緑色の強調部分はVocaDash例文で学ぶ文法の目印です。</p></div>}
   {!examples.length&&<small className="fb-original-notice">この動画の教材例文は未照合です。表示中の例文は独自作成したものです。</small>}
   <small className="fb-original-notice">VocaDash独自作成 · 動画タイトルに対応した学習例文 · PDFや動画の引用ではありません。</small>
  </div>:example?<><div className="fb-example-nav"><span>例文 {exampleIndex+1} / {examples.length}</span><div><button aria-label="前の例文" disabled={exampleIndex===0} onClick={()=>step(exampleIndex-1)}>‹</button><button aria-label="次の例文" disabled={exampleIndex+1>=examples.length} onClick={()=>step(exampleIndex+1)}>›</button></div></div>
   <div className="fb-detail-tabs" role="tablist"><button role="tab" aria-selected={tab==='sentence'} onClick={()=>setTab('sentence')}>例文・構文</button><button role="tab" aria-selected={tab==='words'} onClick={()=>setTab('words')}>語彙・品詞</button></div>
   <div className="fb-detail-content" role="tabpanel">
    {tab==='sentence'?<><LessonExampleGallery examples={examples} index={exampleIndex} onSelect={step}/><div className="fb-example"><p lang="en">{example.exampleType==='counterexample'&&<small className="fb-warning">誤用例</small>}{example.en}</p>{example.ja&&<span>{example.ja}{example.translationStatus==='authored_translation'?'（参考訳）':''}</span>}</div>
     <ExampleSlidePreview example={example} onPresent={pageIndex=>onPresent({examples,index:exampleIndex,pageIndex,video})}/>
     <section className="fb-detail-section"><h4>文の構造 <b>{example.structure||'—'}</b></h4><div className="fb-roles">{Object.entries(example.roles||{}).filter(([,phrases])=>phrases.length).map(([role,phrases])=><div key={role} className={`fb-role fb-role-${role}`}><span>{role} · {roles[role]||role}</span><strong>{phrases.join(' / ')}</strong></div>)}</div></section>
     {!!example.tags?.length&&<section className="fb-detail-section"><h4>文法ポイント</h4><div className="fb-tags">{example.tags.map(tag=><span key={tag}>{tag}</span>)}</div></section>}
     {!!example.phrases?.length&&<section className="fb-detail-section"><h4>重要フレーズ</h4><p>{example.phrases.join(' · ')}</p></section>}
    </>:<><div className="fb-example fb-example-small"><p lang="en">{example.en}</p></div><div className="fb-word-table"><div className="fb-word-header"><span>単語・原形</span><span>品詞 / 文要素</span></div>{tokens.slice(wordPage*5,(wordPage+1)*5).map((t,i)=><div className="fb-word-row" key={`${wordPage}-${i}`}><span><b>{t.surface}</b><small>{t.lemma||t.lemmas?.join(' / ')||'原形未確認'}</small></span><span>{t.pos}<small>{t.role}</small></span></div>)}</div><Pager page={wordPage} total={tokens.length} size={5} onPage={setWordPage} label="語彙"/></>}
   </div><footer className="fb-detail-source">PDF {example.pages?.join('・')}ページ · {example.referenceOnly?'参考教材（動画内の一致は未確認）':['Shorts','サンプル'].includes(video.kind)?'同テーマの教材画像（動画内の一致は未確認）':example.videoMatchStatus==='topic_candidate'?'動画との対応候補':'PDF確認済み'} · 品詞・構文は解析情報</footer>
  </>:<div className="fb-detail-content fb-notes-unavailable"><div className="fb-note-symbol">Aa</div><h4>{video.title}</h4><p>{video.kind==='教材紹介'?'教材紹介動画のため、例文画像の対象外です。':video.summary||'この動画の例文は現在照合中です。動画の解説を視聴できます。'}</p><small>確認できた例文のみを掲載します。</small></div>}
 </aside>;
}

export default function GrammarSearchPanel({initialQuery='',initialView='chapters',initialWarp=false,onClose,closeLabel='⌂ ホーム',voiceEnabled=false,voiceTranscript='',onVoiceToggle,onPlaybackChange}){
 const {width,height}=useWindowSize(),initial=initialQuery.trim();
 const [warp,setWarp]=useState(initialWarp);
 const [split,setSplit]=useState(()=>{try{const saved=Number(localStorage.getItem('vd-grammar-split'));return saved>=35&&saved<=70?saved:58;}catch{return 58;}}),[resizing,setResizing]=useState(false);
 const theaterRef=useRef(null);const setRatio=value=>{const next=Math.max(35,Math.min(70,value));setSplit(next);try{localStorage.setItem('vd-grammar-split',String(next));}catch{}};
 const resizeAt=e=>{const rect=theaterRef.current?.getBoundingClientRect();if(rect?.width)setRatio((e.clientX-rect.left)/rect.width*100);};
 useEffect(()=>{if(!initialWarp)return;const t=setTimeout(()=>setWarp(false),740);return()=>clearTimeout(t);},[initialWarp]);
 const [view,setView]=useState(initial?'gallery':initialView==='universe'?'universe':'chapters'),[chapter,setChapter]=useState(null),[topic,setTopic]=useState(null),[query,setQuery]=useState(initial),[page,setPage]=useState(0),[selectedId,setSelectedId]=useState(null),[expanded,setExpanded]=useState(false);
 const [universeToolbar,setUniverseToolbar]=useState(null);
 const [universeState,setUniverseState]=useState({id:'c1',trail:[]}),[fromUniverse,setFromUniverse]=useState(false),[presentation,setPresentation]=useState(null),[universeVideo,setUniverseVideo]=useState(null);
 const playback=view==='player'||Boolean(universeVideo);
 const playbackCallback=useRef(onPlaybackChange);playbackCallback.current=onPlaybackChange;
 useEffect(()=>{playbackCallback.current?.(playback);},[playback]);
 const dialogRef=useRef(null),playerRef=useRef(null),closeRef=useRef(onClose),presentationRef=useRef(false),universeVideoRef=useRef(null);universeVideoRef.current=universeVideo;closeRef.current=onClose;presentationRef.current=Boolean(presentation);
 const layout=pageLayout(width,height,view==='chapters'?'chapters':'gallery'),size=layout.cols*layout.rows;
 const selectedChapter=FACTBOOK_BROWSE_CHAPTERS.find(c=>c.chapter===chapter);
 const videos=useMemo(()=>query?searchFactbook(query,{limit:FACTBOOK_COVERAGE.videos}).results:chapter===null?[]:browseFactbook(chapter,topic),[query,chapter,topic]);
 const list=view==='chapters'?FACTBOOK_BROWSE_CHAPTERS:videos;
 const safePage=Math.min(page,Math.max(0,Math.ceil(list.length/size)-1)),visible=list.slice(safePage*size,(safePage+1)*size);
 const activeIndex=videos.findIndex(v=>v.id===selectedId),selected=videos[activeIndex];
 useEffect(()=>{const prior=document.activeElement;dialogRef.current?.focus();const overflow=document.body.style.overflow;document.body.style.overflow='hidden';const onKey=e=>{if(e.key==='Escape'&&!document.fullscreenElement){if(presentationRef.current){e.preventDefault();setPresentation(null);return;}if(universeVideoRef.current){e.preventDefault();setUniverseVideo(null);return;}const catalogClose=dialogRef.current?.querySelector('.gu-catalog-close');if(catalogClose){e.preventDefault();catalogClose.click();return;}closeRef.current();}if(e.key==='Tab'){const scope=presentationRef.current?dialogRef.current.querySelector('.fb-slide-viewer')||dialogRef.current:universeVideoRef.current?dialogRef.current.querySelector('.gu-video-popup')||dialogRef.current:dialogRef.current.querySelector('.gu-catalog')||dialogRef.current;const items=[...scope.querySelectorAll('button:not([disabled]),input:not([disabled]),select,a[href],iframe,[role="separator"]')].filter(el=>el.getClientRects().length);if(!items.length)return;const first=items[0],last=items.at(-1);if(e.shiftKey&&(document.activeElement===first||document.activeElement===dialogRef.current)){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}};document.addEventListener('keydown',onKey);return()=>{document.body.style.overflow=overflow;document.removeEventListener('keydown',onKey);prior?.focus?.();};},[]);
 useEffect(()=>{if(page!==safePage)setPage(safePage);},[page,safePage]);
 function chapters(){setFromUniverse(false);setView('chapters');setPage(0);setQuery('');setChapter(null);setTopic(null);setSelectedId(null);setExpanded(false);}
 function chooseChapter(c){setFromUniverse(false);setChapter(c.chapter);setQuery('');setTopic(null);setPage(0);setView('gallery');}
 function openUniverse(){setExpanded(false);if(query&&view==='gallery'){const first=grammarVideoNode(videos[0]);if(first)setUniverseState({id:first.topicId||first.id,trail:[]});}setView('universe');}
 function exploreGrammar(id){setUniverseState(prev=>({id,trail:prev.id===id?prev.trail:[...prev.trail,prev.id]}));setFromUniverse(true);openUniverse();}
 function playRelatedVideo(video){setUniverseVideo(video);}
 function universeVideos(node){setChapter(node.chapter);setTopic(node.topic||null);setQuery('');setPage(0);setSelectedId(null);setFromUniverse(true);setView('gallery');}
 function selectVideo(v){setSelectedId(v.id);setView('player');setExpanded(false);}
 function changeVideo(index){if(index<0||index>=videos.length)return;setSelectedId(videos[index].id);setPage(Math.floor(index/size));}
 function gallery(){if(activeIndex>=0)setPage(Math.floor(activeIndex/size));setView('gallery');setSelectedId(null);setExpanded(false);}
 async function fullScreen(){if(expanded){setExpanded(false);return;}const el=playerRef.current;try{if(el?.requestFullscreen){await el.requestFullscreen();return;}if(el?.webkitRequestFullscreen){el.webkitRequestFullscreen();return;}}catch{/* fallback to in-app theater */}setExpanded(true);}
 const title=selectedChapter?.category||(query?`「${query}」`:'文法カテゴリー');
 const miniSize=width<650?2:width<1000?3:5,miniStart=Math.floor(Math.max(0,activeIndex)/miniSize)*miniSize;
 return createPortal(<ExampleSlidesProvider><div className="fb-grammar-backdrop">
  {warp&&<div className="fb-dash-warp" aria-hidden="true"><div className="fb-warp-ring"/><div className="fb-warp-ring is-second"/>{Array.from({length:36},(_,i)=><i key={i} style={{'--angle':(i*10)+'deg','--length':(16+(i*11)%32)+'vmin','--delay':(i%6)*.017+'s','--color':i%3===0?'#f5d887':i%3===1?'#92f2bb':'#76d9ef'}}/>)}<div className="fb-warp-label"><small>DASH ASSISTANT · WARP</small><strong>{videos[0]?.directTopic||'Grammar Library'}</strong><span>関連動画へ移動</span></div></div>}
  <section className={`fb-grammar fb-view-${view}${expanded?' fb-expanded':''}`} role="dialog" aria-modal="true" aria-labelledby="fb-grammar-title" ref={dialogRef} tabIndex={-1}>
   <header className="fb-grammar-header"><div className="fb-brand"><span className="fb-brand-icon" aria-hidden="true">G</span><div><small>VOCADASH · ENGLISH GRAMMAR</small><h2 id="fb-grammar-title">{view==='universe'?'Grammar Universe':'Grammar Library'} <span>{view==='universe'?'文法のつながり':'英文法動画'}</span></h2></div></div>{view==='universe'&&<div className="gu-header-slot" ref={setUniverseToolbar}/>}<div className="fb-header-controls"><button type="button" className="gu-switch" onClick={view==='universe'?chapters:view==='player'&&grammarVideoNode(selected)?()=>exploreGrammar(grammarVideoNode(selected).id):openUniverse}>{view==='universe'?'動画一覧':'✦ Universe'}</button><button className="fb-home" onClick={onClose} aria-label={closeLabel==='⌂ ホーム'?'VocaDashホームへ戻る':closeLabel}>{closeLabel}</button></div></header>
   {view!=='player'&&view!=='universe'&&<nav className="fb-breadcrumb" aria-label="現在の場所"><button onClick={chapters} aria-current={view==='chapters'?'page':undefined}>全カテゴリー</button>{view==='universe'?<><span>›</span><b>Grammar Universe</b></>:view!=='chapters'&&<><span>›</span><button onClick={gallery} aria-current={view==='gallery'?'page':undefined}>{title}</button></>}{view==='player'&&selected&&<><span>›</span><b>{labelNo(selected)}</b></>}{fromUniverse&&view!=='universe'&&<button type="button" onClick={openUniverse}>✦ マップへ戻る</button>}</nav>}
   {onVoiceToggle&&view!=='player'&&<div className="fb-voice-return"><button type="button" disabled={playback} aria-pressed={voiceEnabled} onClick={onVoiceToggle}>{playback?'動画再生中 · マイク一時停止':voiceEnabled?'● マイク ON':'○ マイク OFF'}</button><span>{playback?'動画一覧に戻ると音声操作を再開':voiceEnabled?'「戻って」でDashへ · 別の文法動画も検索可能':'マイクをオンにして音声で操作'}</span>{!playback&&voiceTranscript&&<small>{voiceTranscript}</small>}</div>}
   {view==='universe'?<GrammarUniverse toolbarHost={universeToolbar} state={universeState} onState={setUniverseState} preferredVideoId={query?videos[0]?.id:undefined} onPlayVideo={playRelatedVideo}/>:view==='chapters'?<><div className="fb-section-heading"><div><h3>英文法のカテゴリー</h3><p>学びたい文法を選ぶだけで解説動画を一覧表示。</p></div><b>18 CHAPTERS</b></div><div className="fb-chapter-grid" style={{'--cols':layout.cols,'--rows':layout.rows}}>{visible.map(c=><ChapterCard key={c.chapter} chapter={c} onClick={()=>chooseChapter(c)}/>)}</div><Pager page={safePage} total={list.length} size={size} onPage={setPage}/></>:view==='gallery'?<><div className="fb-section-heading"><div><h3>{title}</h3><p>{videos.length} 本の動画から選択</p></div>{selectedChapter?.topics?.length>0&&<label className="fb-topic-picker"><span>詳細カテゴリー</span><select value={topic?.start??'all'} onChange={e=>{setTopic(selectedChapter.topics.find(t=>String(t.start)===e.target.value)||null);setPage(0);}}><option value="all">すべてのテーマ</option>{selectedChapter.topics.map(t=><option key={t.start} value={t.start}>{t.label}（{browseFactbook(chapter,t).length}本）</option>)}</select></label>}</div>
   {!!selectedChapter?.topics?.length&&<div className="fb-topic-chips"><button aria-pressed={!topic} onClick={()=>{setTopic(null);setPage(0);}}>すべて</button>{selectedChapter.topics.map(t=><button key={t.start} aria-pressed={topic?.start===t.start} onClick={()=>{setTopic(t);setPage(0);}}>{t.label}</button>)}</div>}
   <div className="fb-video-grid" style={{'--cols':layout.cols,'--rows':layout.rows}}>{visible.map((v,i)=><Thumb key={v.id} video={v} recommended={Boolean(query&&safePage===0&&i===0&&(v.directTopic||v.score>=75))} onClick={()=>selectVideo(v)}/>)}{!visible.length&&<p className="fb-empty">該当する動画がありません。カテゴリーを選び直してください。</p>}</div><Pager page={safePage} total={list.length} size={size} onPage={setPage}/></>:selected?<><div className="fb-lesson-title fb-shared-lesson-title"><button className="fb-player-back" onClick={gallery}>‹ 動画一覧</button><div className="fb-player-heading"><small>{labelNo(selected)}{selected.chapter?` · CHAPTER ${selected.chapter}`:''} · {activeIndex+1} / {videos.length}</small><h3>{selected.title}</h3></div><button onClick={fullScreen} aria-label={expanded?'通常表示に戻る':'動画を全画面にする'}>{expanded?'縮小':'⛶ 全画面'}</button></div><div className="fb-theater-shell"><div ref={theaterRef} className={"fb-theater"+(resizing?" is-resizing":"")} style={{"--fb-split":split+"%"}}><section className="fb-player-column"><div className="fb-video-frame" ref={playerRef}><iframe key={selected.id} title={selected.title} src={`https://www.youtube-nocookie.com/embed/${selected.id}?rel=0`} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div></section><div className="fb-resize-bar" role="separator" tabIndex={0} aria-label="動画と例文の幅を調整" aria-orientation="vertical" aria-valuemin={35} aria-valuemax={70} aria-valuenow={Math.round(split)} onPointerDown={e=>{e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);setResizing(true);resizeAt(e)}} onPointerMove={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))resizeAt(e)}} onPointerUp={e=>{if(e.currentTarget.hasPointerCapture(e.pointerId))e.currentTarget.releasePointerCapture(e.pointerId);setResizing(false)}} onLostPointerCapture={()=>setResizing(false)} onDoubleClick={()=>setRatio(58)} onKeyDown={e=>{if(e.key==="ArrowLeft"||e.key==="ArrowRight"){e.preventDefault();setRatio(split+(e.key==="ArrowRight"?3:-3))}else if(e.key==="Home"||e.key==="End"){e.preventDefault();setRatio(e.key==="Home"?35:70)}}}><span aria-hidden="true">⋮</span></div><LessonDetail key={selected.id} video={selected} onPresent={setPresentation}/></div></div><div className="fb-lesson-strip"><button onClick={()=>changeVideo(activeIndex-1)} disabled={activeIndex<=0} aria-label="前の動画">‹</button><div className="fb-mini-grid" style={{'--mini-cols':miniSize}}>{videos.slice(miniStart,miniStart+miniSize).map(v=><Thumb key={v.id} video={v} compact active={v.id===selectedId} onClick={()=>changeVideo(videos.findIndex(x=>x.id===v.id))}/>)}</div><button onClick={()=>changeVideo(activeIndex+1)} disabled={activeIndex+1>=videos.length} aria-label="次の動画">›</button></div></>:null}
   {universeVideo&&<div className="gu-video-overlay" onClick={e=>{if(e.target===e.currentTarget)setUniverseVideo(null)}}><section className="gu-video-popup" role="dialog" aria-modal="true" aria-label={universeVideo.title}><header><div><small>GRAMMAR UNIVERSE · {labelNo(universeVideo)}</small><h3>{universeVideo.title}</h3></div><button autoFocus onClick={()=>setUniverseVideo(null)}>✕ マップに戻る</button></header><div className="gu-popup-content"><div className="gu-popup-player"><iframe key={universeVideo.id} title={universeVideo.title} src={`https://www.youtube-nocookie.com/embed/${universeVideo.id}?rel=0`} allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share; fullscreen" allowFullScreen referrerPolicy="strict-origin-when-cross-origin"/></div><LessonDetail key={universeVideo.id} video={universeVideo} onPresent={setPresentation}/></div></section></div>}
   {presentation&&<ExampleSlideViewer examples={presentation.examples} initialIndex={presentation.index} initialPageIndex={presentation.pageIndex} video={presentation.video} onClose={()=>setPresentation(null)}/>}
  </section></div></ExampleSlidesProvider>,document.body);
}
