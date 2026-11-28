import React,{useEffect,useMemo,useRef,useState} from 'react';
import {FACTBOOK_CHAPTERS,FACTBOOK_COVERAGE,searchFactbook} from '../lib/factbookSearch.js';
import './GrammarSearchPanel.css';

const prompts=['主語','関係詞','現在分詞','仮定法','形容詞','副詞','前置詞','現在完了'];
export default function GrammarSearchPanel({initialQuery='',onClose}){
 const [query,setQuery]=useState(initialQuery),[chapter,setChapter]=useState(''),[limit,setLimit]=useState(15),[selected,setSelected]=useState(null);
 const searchRef=useRef(null);
 const result=useMemo(()=>searchFactbook(query,{chapter:chapter?Number(chapter):null,limit}),[query,chapter,limit]);
 const choose=q=>{setQuery(q);setLimit(15);setSelected(null);setChapter('');};
 useEffect(()=>{searchRef.current?.focus();const prior=document.activeElement;const key=e=>{if(e.key==='Escape')onClose();};document.addEventListener('keydown',key);return()=>{document.removeEventListener('keydown',key);if(prior instanceof HTMLElement)prior.focus();};},[]);
 const clip=v=>v.examples?.filter(e=>e.textVerification==='visual')||[];
 const example=e=><details key={e.id}><summary>{e.exampleType==='counterexample'?'誤用例：':''}{e.en}</summary>{e.ja&&<p>{e.ja}{e.translationStatus==='authored_translation'&&'（参考訳）'}</p>}<p>構文：{e.structure}</p>{e.tags?.length>0&&<p>{e.tags.join('・')}</p>}{e.roles&&<p>{Object.entries(e.roles).filter(([,p])=>p.length).map(([r,p])=>`${r}: ${p.join(' / ')}`).join(' · ')}</p>}{!!e.phrases?.length&&<p>フレーズ：{e.phrases.join(' / ')}</p>}<div className="fb-grammar-tokens">{e.tokens.map((t,i)=><span key={i}><b>{t.surface}</b><small>{t.lemma||t.lemmas?.join('/')||'原形未確認'} · {t.pos} · {t.role}</small></span>)}</div><small>出典：PDF {e.pages.join('・')}ページ。品詞・構文は分析候補。{e.videoIds?.length?'動画との対応はタイトルによる候補。':'動画との対応未確認。'}</small></details>;
 return <div className="fb-grammar-backdrop" onClick={e=>{if(e.target===e.currentTarget)onClose();}}>
 <section role="dialog" aria-modal="true" aria-labelledby="fb-grammar-title" className="fb-grammar">
   <header className="fb-grammar-header"><div><small>VOCADASH · DASH ASSISTANT</small><h2 id="fb-grammar-title">Grammar Search</h2><p>FACTBOOK · 英文法をイメージで理解する</p></div><button type="button" onClick={onClose} aria-label="英文法検索を閉じる">×</button></header>
   <div className="fb-grammar-search"><label htmlFor="fb-query">文法・英文・語彙・フレーズで検索</label><input id="fb-query" ref={searchRef} value={query} onChange={e=>{setQuery(e.target.value);setLimit(15);setSelected(null);}} placeholder="例：関係詞 / present participle / natto" autoComplete="off"/>
   <div className="fb-grammar-chips">{prompts.map(q=><button type="button" key={q} onClick={()=>choose(q)} aria-pressed={query===q}>{q}</button>)}</div>
   <label htmlFor="fb-chapter">章で絞り込み</label><select id="fb-chapter" value={chapter} onChange={e=>{setChapter(e.target.value);setLimit(15);setSelected(null);}}><option value="">すべての章</option>{FACTBOOK_CHAPTERS.map(c=><option key={c.chapter} value={c.chapter}>Chapter {c.chapter} · {c.category}</option>)}</select>
   <small className="fb-grammar-meta">動画索引 {FACTBOOK_COVERAGE.videos} 本 · 画像確認済み英文 {FACTBOOK_COVERAGE.examples} 件 · OCR {FACTBOOK_COVERAGE.renderedPages||0}/{FACTBOOK_COVERAGE.sourcePages} ページ（確認継続中）</small></div>
   {selected&&<section className="fb-grammar-player"><div><strong>{selected.title}</strong><button type="button" onClick={()=>setSelected(null)}>閉じる</button></div><iframe title={selected.title} src={'https://www.youtube-nocookie.com/embed/'+selected.id+'?rel=0'} loading="lazy" allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; web-share" allowFullScreen/><a href={selected.url} target="_blank" rel="noopener noreferrer">YouTubeで見る（埋め込み再生できない場合）</a></section>}
   <div className="fb-grammar-count" role="status"><strong>{result.total} 件</strong><span>関連度順 · 基礎テーマを優先</span></div>
   <div className="fb-grammar-results">
   {!result.results.length&&<p className="fb-grammar-empty">該当する動画は現在の索引にありません。別の文法名や語彙で検索してください。</p>}
   {result.results.map(v=><article key={v.id} className="fb-grammar-card"><button type="button" className="fb-grammar-thumb" onClick={()=>setSelected(v)} aria-label={v.title+'を再生'}><img loading="lazy" alt="" src={'https://i.ytimg.com/vi/'+v.id+'/mqdefault.jpg'}/><span>▶</span></button><div className="fb-grammar-info"><small>{v.chapter?'Chapter '+v.chapter+' · ':''}{v.number?'No. '+String(v.number).padStart(3,'0'):v.kind}</small><h3><button type="button" onClick={()=>setSelected(v)}>{v.title}</button></h3><p>{v.reason}</p>{clip(v).slice(0,5).map(example)}{!clip(v).length&&<small>動画タイトルに基づく候補 · 例文未照合</small>}</div></article>)}
   {!!result.unlinkedExamples?.length&&<section className="fb-grammar-info"><h3>PDF例文（動画対応未確認）</h3>{result.unlinkedExamples.map(example)}</section>}
   </div>
   {result.results.length<result.total&&limit<100&&<button type="button" className="fb-grammar-more" onClick={()=>setLimit(v=>Math.min(100,v+15))}>さらに表示</button>}
   <footer className="fb-grammar-footer">英文はPDFから確認できたもののみ表示。未確認の例文は生成しません。<br/><button type="button" onClick={onClose}>Dashへ戻る</button></footer>
 </section></div>;
}
