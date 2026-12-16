import React,{useEffect,useMemo,useRef,useState} from 'react';
import {findVocabularyProfile,initialVocabularyProfile,peekVocabularyProfile,registeredRelationGlosses} from '../lib/vocabularyLookup.js';
import {profilePages,profileLayout,profileRelationRows,profileTextPages} from '../lib/wordProfile.js';
import {getRelations} from '../lib/universe.js';
import {playModelSpeech,cancelModelSpeech} from '../lib/modelSpeech.js';
import {posLabel} from '../lib/courseLibrary.js';
import {assetImage} from '../lib/learning.js';
import {bookConceptVisual,conceptVisual,exampleVisual} from '../lib/profileVisuals.js';
import './UniverseWordProfile.css';
// Text overflow is exposed by a visible control, never a hidden scroll region.
function BoundedText({text,className='',onFull}){
 const ref=useRef(null),[clipped,setClipped]=useState(false);
 useEffect(()=>{const el=ref.current;if(!el)return;const fit=()=>setClipped(el.scrollHeight>el.clientHeight+1||el.scrollWidth>el.clientWidth+1);fit();const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(fit);observer?.observe(el);window.addEventListener('resize',fit);return()=>{observer?.disconnect();window.removeEventListener('resize',fit);};},[text]);
 return <div className={'vp-bounded '+className}><p ref={ref}>{text}</p>{clipped&&<button type="button" className="vp-text-more" onClick={onFull}>全文 ↗</button>}</div>;
}
function VisualThumb({visual,onOpen}){
 const [failed,setFailed]=useState(false);
 if(!visual||failed)return null;
 return <button type="button" className="vp-visual-thumb" aria-label={visual.alt+'（拡大）'} title="画像を拡大" onClick={onOpen}><img src={visual.src} alt={visual.alt} width="800" height="450" decoding="async" onError={()=>setFailed(true)}/><span aria-hidden="true">↗</span></button>;
}
export default function UniverseWordProfile({request,words,resolveVocabulary,onBack,onSpeak,sound,page,onPage,onExplore,onReady,onPageData,onPractice,memoryLabel,onOpenWord}){
 const [data,setData]=useState(()=>initialVocabularyProfile(request.word,{words,seed:request.seed})),[loading,setLoading]=useState(()=>!peekVocabularyProfile(request.word,{words,seed:request.seed})),[error,setError]=useState(false),[size,setSize]=useState({width:1024,height:650}),[badImage,setBadImage]=useState(false);
 const panel=useRef(null),readyRef=useRef(onReady),inputsRef=useRef({words,resolveVocabulary});readyRef.current=onReady;inputsRef.current={words,resolveVocabulary};
 // Parent callbacks are recreated during microphone and UI updates; never clear/reload because of their identity.
 useEffect(()=>{let alive=true;const {words,resolveVocabulary}=inputsRef.current,options={words,seed:request.seed,resolveVocabulary};setError(false);setBadImage(false);const cached=peekVocabularyProfile(request.word,options);if(cached){setData(cached);setLoading(false);readyRef.current?.(cached);return;}setLoading(true);const first=initialVocabularyProfile(request.word,options);if(first){setData(first);readyRef.current?.(first);}findVocabularyProfile(request.word,options).then(result=>{if(alive){setLoading(false);if(result){setData(result);readyRef.current?.(result);}else if(!first)setError(true);}}).catch(()=>{if(alive){setLoading(false);if(!first)setError(true);}});return()=>{alive=false;};},[request.word,request.seed]);
 useEffect(()=>{const el=panel.current;if(!el)return;const fit=()=>{const rect=el.getBoundingClientRect();setSize(old=>Math.abs(old.width-rect.width)<2&&Math.abs(old.height-rect.height)<2?old:{width:rect.width,height:rect.height});};fit();const observer=typeof ResizeObserver==='undefined'?null:new ResizeObserver(fit);observer?.observe(el);window.addEventListener('resize',fit);return()=>{observer?.disconnect();window.removeEventListener('resize',fit);};},[]);
 const layout=profileLayout(size.width,size.height);
 const pages=useMemo(()=>data?profilePages(data,layout.examples):[],[data,layout.examples]),index=Math.max(0,Math.min(page,Math.max(0,pages.length-1))),p=pages[index];
 const [detail,setDetail]=useState(null),[detailPage,setDetailPage]=useState(0);
 const [audio,setAudio]=useState({value:'',status:'idle'});const audioToken=useRef(0);
 const aliveAudio=useRef(true);useEffect(()=>{aliveAudio.current=true;return()=>{aliveAudio.current=false;};},[]);
 useEffect(()=>{if(data&&index!==page)onPage(index);},[data,index,page,onPage]);
 useEffect(()=>{onPageData?.(p||null);},[data,index,layout.examples]);
 useEffect(()=>{setDetail(null);setDetailPage(0);},[request.word,index]);
 const pronounce=text=>{if(!text)return;const token=++audioToken.current;if(audio.value===text&&['starting','playing'].includes(audio.status)){cancelModelSpeech();setAudio({value:'',status:'idle'});return;}setAudio({value:text,status:'starting'});playModelSpeech(text,{onStatus:status=>{if(aliveAudio.current&&audioToken.current===token)setAudio({value:text,status});}});};
 const lexicalLinks=useMemo(()=>data?getRelations(data):[],[data]);
 const baseGroups=p?[{label:'Synonyms',ja:'類義語',rows:p.synonyms,type:'synonym'},{label:'Antonyms',ja:'対義語',rows:p.antonyms,type:'contrast'},{label:'Word family',ja:'派生・語形',rows:p.family,type:'family'},{label:'Collocations',ja:'コロケーション',rows:p.collocations,type:'collocation'}].map(g=>({...g,rows:profileRelationRows(g.rows,lexicalLinks.filter(l=>l.type===g.type))})):[];
 const [glosses,setGlosses]=useState({});
 const termKeys=[...new Set(baseGroups.flatMap(g=>g.rows.map(r=>r.word.toLowerCase())))].sort().join('|');
 useEffect(()=>{let live=true;setGlosses({});if(termKeys)registeredRelationGlosses(termKeys.split('|')).then(v=>{if(live)setGlosses(v);});return()=>{live=false;};},[termKeys]);
 const groups=baseGroups.map(g=>({...g,rows:g.rows.map(r=>({...r,meaning:r.meaning||glosses[r.word.toLowerCase()]?.meaning||'',glossSource:!r.meaning?glosses[r.word.toLowerCase()]?.source:null}))}));
 const relationImage=row=>conceptVisual(row.word);
 const openDetail=value=>{setDetail(value);setDetailPage(0);};
 const sense=data?.records?.[p?.senseIndex];
 const concept=bookConceptVisual({word:data?.word,meaning:p?.meaning,partOfSpeech:p?.pos,sense})||(!data?.records?.length&&data?.image?{src:assetImage(data.image),alt:data.word+' の単語イメージ'}:null);
 const conceptNote=sense?.usageNoteJa||sense?.imageHint||data?.usageNoteJa||data?.imageHint||'';
 const miniLinks=lexicalLinks.slice(0,6);
 const openVisual=(visual,title,sentence='',translation='')=>openDetail({type:'image',title,visual,sentence,translation});
 const fullText=(title,text,speech='')=>openDetail({type:'text',title,text,speech});
 const activeGroup=groups.find(g=>g.type===detail?.group);
 const textPages=detail?.type==='text'?profileTextPages(detail.text,layout.tiny?140:layout.tight?240:layout.portrait?420:460):[];
 const detailCount=detail?.type==='relations'?Math.max(1,Math.ceil((activeGroup?.rows.length||0)/layout.detailTerms)):detail?.type==='text'?textPages.length:1;
 const di=Math.max(0,Math.min(detailPage,detailCount-1));
 const changePage=n=>{setDetail(null);setDetailPage(0);onPage(n);};
 const speakButton=(value,label)=>{const status=audio.value===value?audio.status:'idle',active=['starting','playing'].includes(status),failed=status==='error';return <button type="button" className="vp-sound" data-audio={status} aria-pressed={active} aria-label={active?'音声停止':failed?label+'（再試行）':label} title={active?'音声停止':failed?'音声再生に失敗・再タップ':label} onClick={()=>pronounce(value)}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="currentColor" stroke="none"/>{failed?<path d="m16 9 5 6m0-6-5 6"/>:<><path className="vp-sound-wave" d="M15 9a4 4 0 0 1 0 6"/><path className="vp-sound-wave vp-sound-wave-outer" d="M18 6a8 8 0 0 1 0 12"/></>}</svg></button>;};
 return <section ref={panel} className={'vu-profile vp-single vp-premium-insight'+(layout.portrait?' vp-portrait':'')+(layout.tight?' vp-tight':'')+(layout.tiny?' vp-tiny':'')+(detail?' vp-detail-open':'')} aria-label={request.word+' の語義と例文'}>
 <header className="vp-bar"><button type="button" onClick={detail?()=>setDetail(null):onBack}>← {detail?'概要':'マップに戻る'}</button><span>WORD PROFILE{p?' · 語義 '+(p.senseIndex+1)+'/'+p.senseCount:''}</span><span className="vp-bar-spacer" aria-hidden="true"/></header>
 {!p?<div className="vp-state" role="status"><h2>{request.word}</h2><p>{error?'登録済みの語義・例文が見つかりませんでした。':'語義と例文を読み込み中…'}</p></div>:<>
 <div className="vp-summary">
  <article className={"vp-word-card"+(concept?" vp-with-concept":"")}>
   <div className="vp-word-copy"><div className="vp-word-heading"><div><h1 title={data.word}>{data.word}</h1>{data.word.length>24&&<button type="button" className="vp-link" onClick={()=>fullText('Headword',data.word,data.word)}>語彙全文 ↗</button>}<div className="vp-badges"><span className="vp-cefr">CEFR {p.cefr||'未登録'}</span><small>{posLabel(p.pos)||'品詞未登録'}</small>{memoryLabel&&<small className="vp-memory-pill">{memoryLabel}</small>}</div></div>{speakButton(data.word,data.word+' の発音')}</div>
   <p className="vp-ipa">IPA: {p.pronunciation||data.pronunciation||data.ipa||'未登録'}</p>
   <BoundedText className="vp-meaning" text={p.meaning||'日本語訳未登録'} onFull={()=>fullText('日本語の意味',p.meaning||'未登録')}/><BoundedText className="vp-hero-definition" text={p.definition||'英英定義未登録'} onFull={()=>fullText('English definition',p.definition||'未登録',p.definition)}/></div>{concept&&<VisualThumb key={concept.src} visual={concept} onOpen={()=>openVisual(concept,data.word+' · 語彙イメージ')}/>}
  </article>
  <article className="vp-definition"><div className="vp-card-heading"><h2>◇ イメージ <small>/ Concept</small></h2>{data.image&&!badImage&&<button type="button" className="vp-link" onClick={()=>openDetail({type:'image',title:'学習画像'})}>画像 ↗</button>}</div>
   <div className="vp-concept-line">{concept?<VisualThumb key={concept.src+'-concept'} visual={concept} onOpen={()=>openVisual(concept,data.word+' · イメージ解説')}/>:<span aria-hidden="true" className="vp-concept-icon">◇</span>}<BoundedText className="vp-definition-text" text={conceptNote||p.meaning||'イメージ解説未登録'} onFull={()=>fullText('イメージ / Concept',conceptNote||p.meaning||'未登録')}/></div>
   <div className="vp-meta"><span>{p.draft?'教材β・未校閲':''}{loading?' · 教材読込中':''}</span><span className="vp-sr-status" role="status">{audio.status==='error'?'音声再生に失敗しました。スピーカーボタンを再タップしてください。':audio.status==='playing'?'音声再生中':''}</span></div>
  </article>
 </div>
 {!detail?<div className="vp-content">
  <section className="vp-relations-column" aria-label="関連語"><div className="vp-card-heading vp-section-heading"><h2>WORD CONNECTIONS <small>関連語</small></h2></div><div className="vp-relations">{groups.map(g=><article className={'vp-lexical-group vp-type-'+g.type} key={g.type}><div className="vp-card-heading"><h2><span className="vp-category-icon" aria-hidden="true">{{synonym:'≈',contrast:'↔',family:'◇',collocation:'∞'}[g.type]}</span><span>{g.ja}<small> / {g.label}</small></span></h2>{g.rows.length>0&&<button type="button" className="vp-link" onClick={()=>openDetail({type:'relations',group:g.type,title:g.label+' / '+g.ja})}>{g.rows.length}件 ↗</button>}</div>
  <div className="vp-term-list">{g.rows.length?g.rows.slice(0,layout.previewTerms).map(row=><button type="button" className="vp-term" key={row.word} title={row.word+(row.meaning?' · '+row.meaning:'')} onClick={()=>openDetail({type:'relations',group:g.type,title:g.label+' / '+g.ja})}>{relationImage(row)&&<img className="vp-term-photo" src={relationImage(row).src} alt="" decoding="async" loading="lazy" onError={e=>{e.currentTarget.hidden=true;}}/>}<span className="vp-term-copy"><b>{row.word}</b><small>{row.meaning||'詳細で確認'}</small></span></button>):<span className="vp-unregistered">未登録</span>}</div></article>)}</div></section>
  <section className="vp-examples" aria-label="例文" style={{'--vp-example-rows':Math.max(1,p.examples.length)}}><div className="vp-card-heading"><h2>❝ 例文 <small>/ Examples</small></h2><span className="vp-example-count">{p.examples.length?p.exampleOffset+1+'–'+(p.exampleOffset+p.examples.length)+' / '+p.exampleCount:'0件'}</span></div>
   {p.examples.length?p.examples.map((ex,i)=>{const visual=exampleVisual(data.word,ex.en);return <article key={ex.en+'|'+i} className={'vp-example'+(visual?' vp-with-example-image':'')}><div className="vp-example-copy"><div className="vp-example-top"><small className="vp-example-number">{p.exampleOffset+i+1}</small>{speakButton(ex.en,'例文 '+(p.exampleOffset+i+1)+' の発音')}</div>
    <BoundedText className="vp-example-en" text={ex.en} onFull={()=>fullText('Example '+(p.exampleOffset+i+1),ex.en+'\n\n'+(ex.ja||'日本語訳未登録'),ex.en)}/>
    <BoundedText className="vp-example-ja" text={ex.ja||'日本語訳未登録'} onFull={()=>fullText('Example '+(p.exampleOffset+i+1),ex.en+'\n\n'+(ex.ja||'日本語訳未登録'),ex.en)}/>
   </div>{visual&&<VisualThumb key={visual.src} visual={visual} onOpen={()=>openVisual(visual,'Example '+(p.exampleOffset+i+1),ex.en,ex.ja)}/>}</article>}):<article className="vp-example"><p>{loading?'例文を読み込み中…':'例文は未登録です。'}</p></article>}
  </section>
 <section className="vp-mini-map" aria-label="関連マップ"><div className="vp-card-heading"><h2>◇ 関連マップ <small>/ Semantic Map</small></h2></div><div className="vp-mini-grid"><svg viewBox="0 0 100 60" preserveAspectRatio="none" aria-hidden="true">{miniLinks.map((l,i)=><path key={l.word} d={'M50 30 Q'+(i%2?72:28)+' 30 '+(i%2?86:14)+' '+(10+Math.floor(i/2)*20)} />)}</svg><button className="vp-mini-center" onClick={()=>onExplore(data)}>{data.word}</button>{miniLinks.map((l,i)=><button key={l.word} className="vp-mini-node" style={{gridColumn:i%2?3:1,gridRow:Math.floor(i/2)+1}} title={l.word+' · '+l.meaning} onClick={()=>onExplore({...l,word:l.word,meaning:l.meaning})}>{l.word}</button>)}</div></section>
 </div>:<section className="vp-detail" aria-label={detail.title}>
  <div className="vp-card-heading"><h2>{detail.title}</h2><button type="button" className="vp-link" onClick={()=>setDetail(null)}>概要に戻る ↗</button></div>
  {detail.type==='relations'?<div className="vp-detail-grid">{(activeGroup?.rows||[]).slice(di*layout.detailTerms,(di+1)*layout.detailTerms).map(row=><article className="vp-detail-term" key={row.word}>{relationImage(row)&&<img className="vp-detail-photo" src={relationImage(row).src} alt={row.word+' の参考画像'} decoding="async" loading="lazy" onError={e=>{e.currentTarget.hidden=true;}}/>}<div><BoundedText className="vp-detail-word" text={row.word} onFull={()=>fullText(activeGroup.label,row.word+'\n\n'+row.meaning,row.word)}/><BoundedText className="vp-detail-meaning" text={row.meaning||'日本語訳未登録'} onFull={()=>fullText(activeGroup.label,row.word+'\n\n'+row.meaning,row.word)}/>{row.headOnly&&<small>見出し語全体の関連語</small>}{row.glossSource==='registered'&&<small>登録語義から補完</small>}<button className="vp-relation-open" type="button" onClick={()=>onOpenWord?.(row.word)}>単語の詳細 ↗</button></div>{speakButton(row.word,row.word+' の発音')}</article>)}</div>:detail.type==='text'?<div className="vp-full-text"><p>{textPages[di]}</p>{detail.speech&&speakButton(detail.speech,'モデル音声を再生')}</div>:<div className="vp-image-panel">{detail.visual?<div className="vp-expanded-visual"><img key={detail.visual.src} src={detail.visual.src} alt={detail.visual.alt} width="800" height="450"/>{detail.sentence&&<div className="vp-visual-caption"><div><strong>{detail.sentence}</strong><p>{detail.translation}</p></div>{speakButton(detail.sentence,'例文の発音')}</div>}</div>:data.image&&!badImage?<img src={assetImage(data.image)} alt={data.word+' の学習画像'} onError={()=>setBadImage(true)}/>:<p>画像を表示できません</p>}</div>}
 </section>}
 </>}
 <footer className="vp-pager">{detail?<><button type="button" disabled={di===0} onClick={()=>setDetailPage(di-1)}>← 前へ</button><span>{di+1} / {detailCount} · 詳細</span><button type="button" disabled={di>=detailCount-1} onClick={()=>setDetailPage(di+1)}>次へ →</button></>:<><button type="button" disabled={index===0||!data} onClick={()=>changePage(index-1)}>← 前のページ</button><span>{data?index+1+' / '+pages.length:'—'} · 語義・例文</span><button type="button" disabled={!data||index>=pages.length-1} onClick={()=>changePage(index+1)}>次のページ →</button>{onPractice&&data&&<button type="button" className="vp-practice" onClick={()=>onPractice(data.word)}>クイズへ →</button>}</>}</footer></section>;
}
