import React,{useEffect,useMemo,useState,useRef} from 'react';
import {loadDraftRecords} from '../lib/draftCorpus.js';
import {BOOK_PAGE_SIZE,BOOK_STORAGE,BOOK_TOPICS,BOOK_POS_OPTIONS,BOOK_SCHOOLS,bookWithElementary,bookWithSupplementalSenses,bookFilter,bookPage,bookEntry,pocketPageSize,remapBookPage} from '../lib/vocaSheet.js';
import RedSheet from './RedSheet.jsx';
import PocketSettings from './PocketSettings.jsx';
import VocaSheetDetail from './VocaSheetDetail.jsx';
import './VocaSheet.css';
import VocaSheetPicker from './VocaSheetPicker.jsx';
const savedPlace=()=>{try{return JSON.parse(localStorage.getItem(BOOK_STORAGE)||'{}')||{}}catch{return {}}};
export default function VocaSheet({sound,onSound,onSpeak,onStopAudio,onClose,initialQuery=null,embedded=false}){
 const linked=initialQuery!==null;const initial=useRef(linked?{level:'all',pos:'all',topic:'all',school:'all',layout:'book',translation:true}:savedPlace());
 const pickerTop=useRef(null);
 const [mobile,setMobile]=useState(()=>window.matchMedia('(max-width:700px)').matches),[mobileSize,setMobileSize]=useState(embedded?1:pocketPageSize(initial.current.mobileSize)),[settingsOpen,setSettingsOpen]=useState(false),[sheetSettingsOpen,setSheetSettingsOpen]=useState(false);
 const desktopSize=embedded?2:initial.current.size===4?4:BOOK_PAGE_SIZE;
 const initialSize=mobile?mobileSize:desktopSize;
 const [all,setAll]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(''),[retry,setRetry]=useState(0);
 const [level,setLevel]=useState(initial.current.level||'all'),[page,setPage]=useState(()=>remapBookPage(Number(initial.current.page)||0,initial.current.effectiveSize||desktopSize,initialSize)),[size,setSize]=useState(desktopSize),[query,setQuery]=useState(initialQuery||''),[sense,setSense]=useState({}),[example,setExample]=useState(0),[jump,setJump]=useState(''),[pageInput,setPageInput]=useState(''),[note,setNote]=useState(''),[direction,setDirection]=useState(0);
 useEffect(()=>{let active=true;setLoading(true);setError('');loadDraftRecords().then(rows=>{if(active)setAll(bookWithSupplementalSenses(bookWithElementary(rows)));}).catch(e=>{if(active)setError(e.message||'教材を読み込めませんでした。');}).finally(()=>{if(active)setLoading(false);});return()=>{active=false};},[retry]);
 const [picker,setPicker]=useState(!linked),[topic,setTopic]=useState(BOOK_TOPICS.some(([id])=>id===initial.current.topic)?initial.current.topic:'all'),[school,setSchool]=useState(BOOK_SCHOOLS.some(([id])=>id===initial.current.school)?initial.current.school:'all');
 useEffect(()=>{if(picker)pickerTop.current?.scrollIntoView({block:'start',behavior:'instant'});},[picker]);
 const [layout,setLayout]=useState(initial.current.layout==='book'?'book':'cards');
 const [pos,setPos]=useState(initial.current.pos||'all'),[sort,setSort]=useState(initial.current.sort||'number'),[detail,setDetail]=useState(null),[translation,setTranslation]=useState(initial.current.translation===true);
 const filtered=useMemo(()=>{
 const rows=bookFilter(all,level,query,pos,sort,topic,school);
 if(!linked||!query.trim())return rows;
 const q=query.trim().normalize('NFKC').toLowerCase();
 const exact=w=>w.headword.toLowerCase()===q||w.headword.toLowerCase().split('/').includes(q);
 return [...rows.filter(exact),...rows.filter(w=>!exact(w))];
 },[all,level,query,pos,sort,topic,school,linked]);
 const linkedSuggestions=useMemo(()=>{
 if(!linked||!query||filtered.some(w=>w.headword.toLowerCase()===query.toLowerCase()))return [];
 const q=query.toLowerCase(),irregular={went:['go'],gone:['go'],made:['make'],took:['take'],taken:['take'],gave:['give'],given:['give'],better:['good','well'],children:['child'],people:['person'],was:['be'],were:['be'],been:['be'],is:['be'],are:['be'],has:['have'],had:['have'],does:['do'],did:['do']};
 const guesses=new Set(irregular[q]||[]);if(q.endsWith('ies'))guesses.add(q.slice(0,-3)+'y');
 for(const suffix of ['s','es','ed','ing'])if(q.endsWith(suffix)&&q.length>suffix.length+1){const stem=q.slice(0,-suffix.length);guesses.add(stem);guesses.add(stem+'e');if(/(.)\1$/.test(stem))guesses.add(stem.slice(0,-1));}
 return [...new Set(all.filter(w=>guesses.has(w.headword.toLowerCase())).map(w=>w.headword))].slice(0,8);
 },[linked,query,filtered,all]);
 const effectiveSize=mobile?mobileSize:size;
 useEffect(()=>{if(!linked)return;const origins=new Set(['https://copeak.pic-speak-story.com','https://copeak.vercel.app']);
 const handler=e=>{if(e.source!==window.parent||!origins.has(e.origin)||e.data?.type!=='copeak:vocasheet:search'||typeof e.data.query!=='string'||e.data.query.length>100)return;onStopAudio?.();setLevel('all');setPos('all');setTopic('all');setSchool('all');setQuery(e.data.query);setPage(0);setPicker(false);setDetail(null);setSense({});setExample(0);setLayout('book');setSettingsOpen(false);setSheetSettingsOpen(false);};
 window.addEventListener('message',handler);if(window.parent!==window&&origins.has(document.referrer?new URL(document.referrer).origin:''))window.parent.postMessage({type:'vocadash:vocasheet:ready'},new URL(document.referrer).origin);
 return()=>window.removeEventListener('message',handler);},[linked,onStopAudio]);
 useEffect(()=>{const mq=window.matchMedia('(max-width:700px)');const update=e=>{setPage(old=>remapBookPage(old,effectiveSize,e.matches?mobileSize:size));setMobile(e.matches);setSettingsOpen(false);setSheetSettingsOpen(false);};if(mq.addEventListener)mq.addEventListener('change',update);else mq.addListener(update);return()=>{if(mq.removeEventListener)mq.removeEventListener('change',update);else mq.removeListener(update);};},[effectiveSize,mobileSize,size]);
 const p=useMemo(()=>bookPage(filtered,page,effectiveSize),[filtered,page,effectiveSize]);
 const items=useMemo(()=>p.items.map(w=>bookEntry(w,sense[w.id]||0)),[p.items,sense]);
 const nextItems=useMemo(()=>filtered.slice(p.start+effectiveSize,p.start+effectiveSize*2).map(w=>bookEntry(w,sense[w.id]||0)),[filtered,p.start,effectiveSize,sense]);
 // If a long row or a shorter tablet viewport would push the page controls below the fold,
 // paginate at one entry instead of clipping or shrinking the vocabulary to unreadable sizes.
 useEffect(()=>{
  if(!embedded||picker||loading||error||effectiveSize<=1||items.length<=1)return;
  const root=pickerTop.current;if(!root)return;
  let raf=0;const fit=()=>{cancelAnimationFrame(raf);raf=requestAnimationFrame(()=>{
   if(root.getBoundingClientRect().height>window.innerHeight+3){setPage(p.start);if(mobile)setMobileSize(1);else setSize(1);}
  });};
  const observer=typeof ResizeObserver==='function'?new ResizeObserver(fit):null;observer?.observe(root);
  window.addEventListener('resize',fit);fit();
  return()=>{cancelAnimationFrame(raf);observer?.disconnect();window.removeEventListener('resize',fit);};
 },[embedded,picker,loading,error,effectiveSize,items.length,p.start,mobile,layout]);
 const maxExamples=Math.max(1,...items.map(w=>w.examples.length));
 const exIndex=Math.min(example,maxExamples-1);
 useEffect(()=>{if(!linked&&!picker&&!loading&&all.length&&!query){try{localStorage.setItem(BOOK_STORAGE,JSON.stringify({level,page:p.page,size,mobileSize,effectiveSize,pos,sort,translation,layout,topic,school}));}catch{}}},[linked,picker,loading,all.length,query,level,p.page,size,mobileSize,effectiveSize,pos,sort,translation,layout,topic,school]);
 useEffect(()=>{if(!picker&&!loading&&page!==p.page)setPage(p.page);},[picker,loading,page,p.page]);
 useEffect(()=>setPageInput(String(p.page+1)),[p.page,p.pages]);
 const turn=delta=>{const next=Math.min(p.pages-1,Math.max(0,p.page+delta));if(next===p.page)return;onStopAudio?.();setDirection(Math.sign(delta));setPage(next);setNote('');};
 useEffect(()=>{const handler=e=>{if(picker||detail||settingsOpen||sheetSettingsOpen||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.target.closest?.('input,select,textarea,button,[role=button]'))return;if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1);}else if(e.key==='Escape'){onStopAudio?.();onClose?.();}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);},[p.page,p.pages,onClose,onStopAudio,detail,settingsOpen,sheetSettingsOpen,picker]);
 const changeSize=value=>{setPage(Math.floor(p.start/value));if(mobile)setMobileSize(pocketPageSize(value));else setSize(value);};
 const goNumber=e=>{e.preventDefault();const n=Number(jump);const index=filtered.findIndex(w=>w.number===n);if(!Number.isInteger(n)||index<0){setNote('現在の学習範囲にその番号はありません。');return;}onStopAudio?.();setPage(Math.floor(index/effectiveSize));setNote('No.'+n+' のページへ移動しました。');setSettingsOpen(false);};
 const goPage=e=>{e.preventDefault();const n=Number(pageInput);if(Number.isInteger(n)&&n>=1&&n<=p.pages)turn(n-1-p.page);else setPageInput(String(p.page+1));};
 const beginSelection=({level:nextLevel,pos:nextPos,topic:nextTopic,school:nextSchool='all'},resume=false)=>{onStopAudio?.();setLevel(nextLevel);setPos(nextPos);setTopic(nextTopic);setSchool(nextSchool);setQuery('');setSense({});setExample(0);setNote('');setDirection(0);setSettingsOpen(false);setSheetSettingsOpen(false);if(!resume||nextLevel!==level||nextPos!==pos||nextTopic!==topic||nextSchool!==school)setPage(0);setPicker(false);};
 const changeSense=(id,n)=>{onStopAudio?.();setSense(old=>({...old,[id]:n}));};
 const switchLayout=next=>{if(next===layout)return;onStopAudio?.();setLayout(next);setDirection(0);setSheetSettingsOpen(false);};
 const tools=<div className="vs-tools"><label className="vs-select-filter">並び順<select value={sort} onChange={e=>{onStopAudio?.();setSort(e.target.value);setPage(0);}}><option value="number">通し番号</option><option value="level">A1 → C2</option><option value="alpha">A → Z</option><option value="pos">品詞順</option></select></label><label className="vs-search">検索<input type="search" placeholder="英語・日本語" value={query} onChange={e=>{setQuery(e.target.value);setSense({});setPage(0);setNote('');}}/></label><form onSubmit={goNumber} className="vs-jump"><label>No. <input type="number" min="1" max={all.length} value={jump} onChange={e=>setJump(e.target.value)} placeholder="番号" required/></label><button type="submit">移動</button></form>{note&&<small className="vs-setting-note" role="status">{note}</small>}<label className="vs-size">{mobile?"表示形式":"見開き"}<select value={effectiveSize} onChange={e=>changeSize(Number(e.target.value))}>{embedded?<><option value={1}>1語ずつ</option>{!mobile&&<option value={2}>2語ずつ（自動調整）</option>}</>:mobile?<><option value={1}>1語ずつ</option><option value={3}>3語ずつ</option></>:<><option value={6}>6語</option><option value={4}>4語（大きめ）</option></>}</select></label><label className="vs-ex-choice">例文<select value={exIndex} onChange={e=>{onStopAudio?.();setExample(Number(e.target.value));}}>{Array.from({length:maxExamples},(_,i)=><option key={i} value={i}>例文 {i+1}</option>)}</select></label><button type="button" className="vs-translation-toggle" aria-pressed={translation} onClick={()=>setTranslation(x=>!x)}>和訳 {translation?"表示":"非表示"}</button></div>;
 return <main ref={pickerTop} className={'vs-root'+(embedded&&!picker?' vs-embedded-fit':'')+(mobile?' vs-pocket':'')+(mobile&&mobileSize===1?' vs-pocket-single':'')+(layout==='cards'?' vs-card-edition':'')}><header className="vs-topbar"><button className="vs-home" onClick={()=>{onStopAudio?.();onClose?.();}}>⌂ VocaDash</button><div className="vs-brand"><span className="vs-brand-icon" aria-hidden="true">▤</span><div><strong>VocaSheet</strong><small>THE VOCABULARY BOOK</small></div></div><button className="vs-sound" aria-pressed={sound} onClick={()=>{if(sound)onStopAudio?.();onSound?.(!sound);}}>♫ 音声 {sound?'ON':'OFF'}</button></header>
 {picker?<VocaSheetPicker all={all} loading={loading} error={error} onRetry={()=>setRetry(n=>n+1)} current={{level,pos,topic,school}} onStart={beginSelection} hasResume={!!initial.current.effectiveSize||page>0}/>:<section className="vs-desk" aria-label="見開き単語帳"><div className="vs-reader-bar"><button type="button" className="vs-pick-back" onClick={()=>{onStopAudio?.();setSettingsOpen(false);setSheetSettingsOpen(false);setPicker(true);}}>‹ 学習範囲</button><div className="vs-reader-title"><h1>{layout==='cards'?'ビジュアル単語帳':mobile?'ポケット単語帳':'見開き単語帳'}</h1><small>{school==='all'?'全学校段階':BOOK_SCHOOLS.find(([id])=>id===school)?.[1]} · {level==='all'?'全レベル':level}{topic!=='all'?' · '+BOOK_TOPICS.find(([id])=>id===topic)?.[1]:''}{pos!=='all'?' · '+BOOK_POS_OPTIONS.find(([id])=>id===pos)?.[1]:''} · <b>{filtered.length.toLocaleString('ja-JP')}語</b></small></div><div className="vs-reader-actions"><div className="vs-layout-switch" role="group" aria-label="単語帳の表示形式"><button type="button" aria-label="単語カード" title="単語カード" aria-pressed={layout==='cards'} onClick={()=>switchLayout('cards')}>▦ <span>カード</span></button><button type="button" aria-label="見開き単語帳" title="見開き単語帳" aria-pressed={layout==='book'} onClick={()=>switchLayout('book')}>▤ <span>見開き</span></button></div><button type="button" className="vs-reader-icon vs-sheet-icon" aria-label="赤シート設定" title="赤シート設定" aria-haspopup="dialog" aria-expanded={sheetSettingsOpen} disabled={loading||!!error||!items.length} onClick={()=>{setSettingsOpen(false);setSheetSettingsOpen(true);}}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="5" width="13" height="15" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6"/><rect x="9" y="2" width="12" height="15" rx="2" fill="currentColor" opacity=".8"/></svg><span>赤シート</span></button><button type="button" className="vs-reader-icon" aria-label="表示設定" title="表示設定" aria-haspopup="dialog" aria-expanded={settingsOpen} onClick={()=>{setSheetSettingsOpen(false);setSettingsOpen(true);}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="#fffaf0"/><circle cx="16" cy="12" r="2" fill="#fffaf0"/><circle cx="10" cy="18" r="2" fill="#fffaf0"/></svg><span>表示設定</span></button></div></div>
 {loading?<div className="vs-status" role="status">単語帳を読み込み中…</div>:error?<div className="vs-status" role="alert">{error}<button onClick={()=>setRetry(n=>n+1)}>再試行</button></div>:<>
 {settingsOpen&&<PocketSettings title="表示・検索設定" onClose={()=>setSettingsOpen(false)}>{tools}</PocketSettings>}
 {query&&<div className="vs-search-active"><span>検索：{query}</span><button type="button" onClick={()=>{setQuery('');setSense({});setPage(0);setNote('');}}>× 解除</button></div>}
 {linkedSuggestions.length>0&&<div className="vs-search-active"><span>原形候補：</span>{linkedSuggestions.map(w=><button key={w} type="button" onClick={()=>{onStopAudio?.();setQuery(w);setPage(0);setSense({});}}>{w}</button>)}</div>}
 <div className="vs-book-frame">
 {items.length?<RedSheet key={layout} book bookCards={layout==='cards'} pocket={mobile} bookSettingsOpen={sheetSettingsOpen} onBookSettingsClose={()=>setSheetSettingsOpen(false)} items={items} start={p.start} page={p.page} total={filtered.length} showExamples bookExampleIndex={exIndex} onBookSense={changeSense} onBookSwipe={turn} bookTranslation={translation} onBookTranslation={setTranslation} onBookDetail={setDetail} onSpeak={onSpeak} sound={sound} onStopAudio={onStopAudio} bookNextItems={nextItems}/>:<p className="vs-status">該当する単語がありません。</p>}
 {layout==='book'&&!mobile&&direction!==0&&<div key={p.page+':'+level+':'+size} className={'vs-turn-leaf '+(direction<0?'reverse':'')} aria-hidden="true"/>}<div className="vs-page-numbers"><span>PAGE {layout==='cards'?p.page+1:p.page*2+1}</span><span>{items.length?'No. '+items[0].bookNumber+' – '+items.at(-1).bookNumber:'—'}</span><span>{layout==='cards'?p.pages+' PAGES':'PAGE '+(p.page*2+2)}</span></div></div>
 <footer className="vs-pager"><button className="vs-turn" disabled={p.page===0} onClick={()=>turn(-1)}>{mobile?'‹ 前へ':'← 前のページ'}</button><form onSubmit={goPage}><label>{mobile?'ページ':'見開き'} <input type="number" min="1" max={p.pages} value={pageInput} onChange={e=>setPageInput(e.target.value)}/></label><span>/ {p.pages}</span><button type="submit">移動</button></form><button className="vs-turn" disabled={p.page>=p.pages-1} onClick={()=>turn(1)}>{mobile?'次へ ›':'次のページ →'}</button></footer><div className="vs-reading-progress"><span>読書位置</span><progress max={p.pages} value={filtered.length?p.page+1:0}/><small>{note||'しおりは端末に保存 · 左右スワイプでもページ移動'}</small></div>
 </>}
 <div className="vs-editorial">VocaDashオリジナル語彙・例文とPicSpeak小学校向け語彙（編集確認中）。未登録の品詞・例文は順次整備します。</div></section>}{detail&&<VocaSheetDetail entry={detail} onClose={()=>{onStopAudio?.();setDetail(null);}} onSpeak={onSpeak} sound={sound}/>}</main>;
}
