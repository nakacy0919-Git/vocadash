import React,{useEffect,useMemo,useRef,useState} from 'react';
import {assetImage} from '../lib/learning.js';
import {conceptVisual} from '../lib/profileVisuals.js';
import {ProgressRing,WordProgress,CourseProgress} from './WordProgress.jsx';
import {libraryPage,posLabel,examplesFor,PAGE_SIZE,cardPageSize,wordProgress,courseProgress,formatAnswerTime} from '../lib/courseLibrary.js';
import './CourseLibrary.css';
import RedSheet from './RedSheet.jsx';
import BookExampleSettings,{useBookExampleInk} from './BookExampleSettings.jsx';
import VocaSheetDetail from './VocaSheetDetail.jsx';
import PocketSettings from './PocketSettings.jsx';
import {loadDraftRecords,draftKey} from '../lib/draftCorpus.js';
import {BOOK_PAGE_SIZE,bookWithElementary,bookWithSupplementalSenses,bookEntry,bookIsContraction} from '../lib/vocaSheet.js';
import './VocaSheet.css';

export function WordImage({word,className=''}) {
 const visual=conceptVisual(word?.word);
 const src=visual?.src||(typeof word?.image==='string'&&word.image?assetImage(word.image):'');
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[src]);
 return src&&!failed?<img className={className} src={src} alt={word.word+' の学習画像'} loading="lazy" onError={()=>setFailed(true)}/>:null;
}
function WordDetail({word,words,onMove,onClose,onSpeak,sound,onStudy,onExplore,records,onSentence}) {
 const dialog=useRef(null);const index=words.findIndex(w=>w.id===word.id),examples=examplesFor(word),data=wordProgress(records[word.id]);
 useEffect(()=>{const el=dialog.current;if(!el)return;el.showModal();return()=>{if(el.open)el.close();};},[]);
 return <dialog ref={dialog} className="cl-detail" aria-labelledby="cl-detail-title" onCancel={e=>{e.preventDefault();onClose();}}><header><small>VOCADASH / WORD PROFILE · {index+1} / {words.length}</small><button onClick={onClose} aria-label="詳細を閉じる">×</button></header><div className="cl-detail-body"><div className="cl-word-hero"><div><span className="cl-pos">{posLabel(word.partOfSpeech)}</span><h1 id="cl-detail-title">{word.word}</h1>{word.pronunciation&&<p className="cl-ipa">{word.pronunciation}</p>}<p className="cl-meaning">{word.meaning}</p><button disabled={!sound} onClick={()=>onSpeak(word)}>♫ 単語の発音</button></div><WordImage word={word} className="cl-detail-image"/></div>
 <div className="cl-detail-progress"><ProgressRing value={data.percent} unknown={!data.attempts} large/><div><b>{data.courseMeasured?'コース定着度（推定）':'記憶定着度（推定）'}</b><small>{data.status} · {data.attempts}回学習 · 正解 {data.correctCount}回</small></div><div><small>直近の計測済み正解</small><b>{formatAnswerTime(data.correctMs)}</b></div><div><small>最速の正解</small><b>{formatAnswerTime(data.bestMs)}</b></div></div>
 {word.definition&&<section><h3>ENGLISH DEFINITION</h3><p>{word.definition}</p></section>}
 <section><h3>EXAMPLES / 例文</h3>{examples.length?examples.map((ex,i)=><article key={i}><p lang="en">{ex.en}</p><small>{ex.ja}</small><button disabled={!sound} onClick={()=>onSpeak({...word,english:ex.en,audio:i===0?word.audio:''},true)}>♫ 例文を聞く</button></article>):<p>例文は未登録です。</p>}</section>
 {word.explanation&&<section><h3>使い方のヒント</h3><p>{word.explanation}</p></section>}
 {Array.isArray(word.collocations)&&word.collocations.length>0&&<section><h3>あわせて覚える表現</h3>{word.collocations.slice(0,8).map((c,i)=><p key={i}>{typeof c==='string'?c:(c?.en||c?.word||'')} {c?.ja||''}</p>)}</section>}
 </div><footer><div className="cl-detail-nav"><button disabled={index<=0} onClick={()=>onMove(words[index-1])}>← 前の語</button><button disabled={index>=words.length-1} onClick={()=>onMove(words[index+1])}>次の語 →</button></div><div className="cl-detail-actions"><button className="cl-primary" onClick={()=>onStudy(word)}>この語から単語学習</button><button onClick={()=>onSentence(word)}>例文を順番に学習</button>{onExplore&&<button onClick={()=>{onClose();onExplore(word);}}>◎ Universe</button>}</div></footer></dialog>;
}
// Keep the course's original meaning, example and learning ID; only supplement
// the display with registered senses of the same headword.
function courseBookWord(w,number,master){
 const key=draftKey(w.word),matches=master.get(key)||[];
 const exact=matches.find(s=>posLabel(s.partOfSpeech)===posLabel(w.partOfSpeech)&&draftKey(s.meaningJa)===draftKey(w.meaning));
 const courseExamples=examplesFor(w),seen=new Set(courseExamples.map(ex=>draftKey(ex.en)));
 const examples=[...courseExamples,...(exact?.examples||[]).filter(ex=>!seen.has(draftKey(ex.en)))];
 const first={...(exact||{}),wordId:exact?.wordId||w.id,senseId:exact?.senseId||w.id+':course-book',headword:w.word,partOfSpeech:w.partOfSpeech||exact?.partOfSpeech||'',meaningJa:w.meaning||exact?.meaningJa||'',cefrHeadword:exact?.cefrHeadword||matches[0]?.cefrHeadword||'',examples,audio:courseExamples.length?w.audio||'':exact?.audio||'',definitionEn:w.definition||exact?.definitionEn||'',pronunciation:w.pronunciation||exact?.pronunciation||'',etymology:w.etymology||exact?.etymology||'',synonyms:exact?.synonyms||w.synonyms,antonyms:exact?.antonyms||w.antonyms,wordFamily:exact?.wordFamily||w.wordFamily,collocations:exact?.collocations||w.collocations};
 return {id:w.id,number,headword:w.word,level:first.cefrHeadword,senses:[first,...matches.filter(s=>s.senseId!==exact?.senseId)]};
}
export default function CourseLibrary({words,records,title,loading,error,onRetry,onHome,onMission,onStudy,onSentence,onMode,onSpeak,sound,onExplore,page,onPage,cardDensity=6,onCardDensity}){
 const [query,setQuery]=useState(''),[sort,setSort]=useState('original'),[sense,setSense]=useState({}),[example,setExample]=useState(0),[settingsOpen,setSettingsOpen]=useState(false),[sheetSettingsOpen,setSheetSettingsOpen]=useState(false),[bookDetail,setBookDetail]=useState(null),[master,setMaster]=useState(()=>new Map()),[mobile,setMobile]=useState(()=>window.matchMedia('(max-width:700px)').matches),[bookSize,setBookSize]=useState(BOOK_PAGE_SIZE);
 useEffect(()=>{let active=true;loadDraftRecords().then(rows=>{if(!active)return;const index=new Map();for(const w of bookWithSupplementalSenses(bookWithElementary(rows))){const key=draftKey(w.headword);index.set(key,[...(index.get(key)||[]),...w.senses]);}setMaster(index);}).catch(()=>{/* The course's own words and examples remain available. */});return()=>{active=false;};},[]);
 useEffect(()=>{const mq=window.matchMedia('(max-width:700px)');const change=e=>setMobile(e.matches);if(mq.addEventListener)mq.addEventListener('change',change);else mq.addListener(change);return()=>{if(mq.removeEventListener)mq.removeEventListener('change',change);else mq.removeListener(change);};},[]);
 const orderedWords=useMemo(()=>{const contraction=w=>bookIsContraction({headword:w.word,senses:[w]});return [...words.filter(w=>!contraction(w)),...words.filter(contraction)];},[words]);
 const filtered=useMemo(()=>{const q=query.trim().toLowerCase();const list=q?orderedWords.filter(w=>(w.word+' '+w.meaning).toLowerCase().includes(q)):orderedWords;if(sort==='original')return list;const data=new Map(list.map(w=>[w.id,wordProgress(records[w.id])]));return [...list].sort((a,b)=>{const x=data.get(a.id),y=data.get(b.id);return sort==='weak'?x.percent-y.percent:sort==='strong'?y.percent-x.percent:(y.correctMs??-1)-(x.correctMs??-1);});},[orderedWords,query,sort,records]);
 const spreadSize=mobile?Math.min(3,bookSize):bookSize;
 const pageSize=spreadSize;
 const p=libraryPage(filtered,page,pageSize);
 const numbers=useMemo(()=>new Map(orderedWords.map((w,i)=>[w.id,i+1])),[orderedWords]);
 const bookRows=useMemo(()=>filtered.map(w=>courseBookWord(w,numbers.get(w.id)||1,master)),[filtered,numbers,master]);
 const bookPageRows=useMemo(()=>bookRows.slice(p.start,p.start+pageSize).map(w=>bookEntry(w,sense[w.id]||0)),[bookRows,p.start,pageSize,sense]);
 const nextBookRows=useMemo(()=>bookRows.slice(p.start+pageSize,p.start+pageSize*2).map(w=>bookEntry(w,sense[w.id]||0)),[bookRows,p.start,pageSize,sense]);
 const maxExamples=Math.max(1,...bookPageRows.map(w=>w.examples.length)),exIndex=Math.min(example,maxExamples-1);
 const turn=delta=>onPage(Math.max(0,Math.min(p.pages-1,p.page+delta)));
 useEffect(()=>{const handler=e=>{if(settingsOpen||sheetSettingsOpen||bookDetail||e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||document.querySelector('dialog[open],[aria-modal="true"],.vs-colloc-pop,.vs-image-preview')||e.target.closest?.('input,select,textarea,button,[contenteditable]'))return;if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1);}};window.addEventListener('keydown',handler);return()=>window.removeEventListener('keydown',handler);},[p.page,p.pages,onPage,settingsOpen,sheetSettingsOpen,bookDetail]);
 useEffect(()=>{if(page!==p.page)onPage(p.page);},[page,p.page,onPage]);
 const changeBookSize=n=>{onPage(Math.floor(p.start/(mobile?Math.min(3,n):n)));setBookSize(n);};
 const [exampleInk,setExampleInk]=useBookExampleInk();
 const tools=<div className="vs-tools"><label className="vs-select-filter">並び順<select value={sort} onChange={e=>{setSort(e.target.value);onPage(0);}}><option value="original">教材順</option><option value="weak">定着度が低い順</option><option value="strong">定着度が高い順</option><option value="slow">正解に時間がかかった順</option></select></label><label className="vs-search">検索<input type="search" placeholder="英語・日本語" value={query} onChange={e=>{setQuery(e.target.value);onPage(0);}}/></label><label className="vs-size">{mobile?'表示形式':'見開き'}<select value={spreadSize} onChange={e=>changeBookSize(Number(e.target.value))}>{mobile?<><option value={1}>1語ずつ</option><option value={3}>3語ずつ</option></>:<><option value={6}>6語</option><option value={4}>4語（大きめ）</option>{(spreadSize===1||spreadSize===3)&&<option value={spreadSize}>{spreadSize}語</option>}</>}</select></label><label className="vs-ex-choice">例文<select value={exIndex} onChange={e=>setExample(Number(e.target.value))}>{Array.from({length:maxExamples},(_,i)=><option key={i} value={i}>例文 {i+1}</option>)}</select></label><BookExampleSettings ink={exampleInk} onChange={setExampleInk}/></div>;
 return <div className={'vs-root vs-course-reader'+(mobile?' vs-pocket':'')+(mobile&&spreadSize===1?' vs-pocket-single':'')} style={{minHeight:0,width:'100%',padding:0,background:'transparent'}}><section className="vs-desk" aria-label="見開き単語帳"><div className="vs-reader-bar"><button type="button" className="vs-pick-back" onClick={onHome}>‹ ホーム</button><div className="vs-reader-title"><h1>{mobile?'ポケット単語帳':'見開き単語帳'}</h1><small>{title} · <b>{filtered.length.toLocaleString('ja-JP')}語</b></small></div><div className="vs-reader-actions"><button type="button" className="vs-reader-icon vs-sheet-icon" aria-label="赤シート設定" title="赤シート設定" aria-haspopup="dialog" aria-expanded={sheetSettingsOpen} disabled={loading||!!error||!bookPageRows.length} onClick={()=>{setSettingsOpen(false);setSheetSettingsOpen(true);}}><svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="6" width="13" height="15" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6"/><rect x="9" y="2" width="12" height="15" rx="2" fill="currentColor" opacity=".8"/></svg><span>赤シート</span></button><button type="button" className="vs-reader-icon" aria-label="表示設定" title="表示設定" aria-haspopup="dialog" aria-expanded={settingsOpen} onClick={()=>{setSheetSettingsOpen(false);setSettingsOpen(true);}}><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h16M4 18h16"/><circle cx="8" cy="6" r="2" fill="#fffaf0"/><circle cx="16" cy="12" r="2" fill="#fffaf0"/><circle cx="10" cy="18" r="2" fill="#fffaf0"/></svg><span>表示設定</span></button></div></div>
 <div className="vs-tools" aria-label="学習メニュー" style={{marginBottom:4}}><button className="vs-translation-toggle" type="button" aria-pressed="true" disabled={loading||!!error||!words.length} onClick={()=>onMission(null)}>▶ 学習開始（クイズ）</button><button type="button" disabled={loading||!!error||!p.items.length} onClick={()=>onMission(p.items.map(w=>w.id))}>このページを学習（クイズ）</button><details className="cl-more"><summary>その他の練習</summary><div>{[['memory','従来の反復学習'],['study','単語カード'],['sentence','例文カード'],['quiz','確認テスト'],['reading','音読'],['review','復習']].map(([id,label])=><button type="button" key={id} onClick={()=>onMode(id)}>{label}</button>)}</div></details></div>
 {settingsOpen&&<PocketSettings title="表示・検索設定" onClose={()=>setSettingsOpen(false)}>{tools}</PocketSettings>}
 {query&&<div className="vs-search-active"><span>検索：{query}</span><button type="button" onClick={()=>{setQuery('');setSense({});onPage(0);}}>× 解除</button></div>}
 <footer className="vs-pager"><button type="button" className="vs-turn" disabled={p.page===0} onClick={()=>turn(-1)}>← 前のページ</button><form onSubmit={e=>e.preventDefault()}><label>見開き <input aria-label="ページ番号" type="number" min="1" max={p.pages} value={p.page+1} onChange={e=>onPage(Math.max(0,Math.min(p.pages-1,(Number(e.target.value)||1)-1)))}/></label><span>/ {p.pages}</span></form><button type="button" className="vs-turn" disabled={p.page>=p.pages-1} onClick={()=>turn(1)}>次のページ →</button></footer>
 {loading?<div className="vs-status" role="status">単語帳を読み込み中…</div>:error?<div className="vs-status" role="alert">{error}<button onClick={onRetry}>再試行</button></div>:!p.items.length?<p className="vs-status">該当する語彙はありません。</p>:<div className="vs-book-frame"><RedSheet book bookRecords={records} bookCourse pocket={mobile} bookSettingsOpen={sheetSettingsOpen} onBookSettingsClose={()=>setSheetSettingsOpen(false)} items={bookPageRows} start={p.start} page={p.page} total={filtered.length} onSpeak={onSpeak} sound={sound} showExamples bookExampleIndex={exIndex} onBookSense={(id,n)=>setSense(old=>({...old,[id]:n}))} onBookSwipe={turn} bookTranslation={true} bookExampleInk={exampleInk} onBookDetail={setBookDetail} bookNextItems={nextBookRows}/><div className="vs-page-numbers"><span>PAGE {p.page*2+1}</span><span>No. {bookPageRows[0]?.bookNumber} – {bookPageRows.at(-1)?.bookNumber}</span><span>PAGE {p.page*2+2}</span></div></div>}


 {bookDetail&&<VocaSheetDetail key={bookDetail.id} entry={bookDetail} onClose={()=>setBookDetail(null)} onSpeak={onSpeak} sound={sound}/>}</section></div>;
}
