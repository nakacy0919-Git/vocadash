import React,{useMemo,useState} from 'react';
import {createPortal} from 'react-dom';
import {GRAMMAR_NODES,GRAMMAR_BY_ID,RELATION_LABELS,grammarRelations,findGrammarNodes,grammarNodeVideos,GRAMMAR_VIDEO_COUNT} from '../lib/grammarUniverse.js';
import './GrammarUniverse.css';
import GrammarConnections from './GrammarConnections.jsx';
const positions=[[17,16.67],[50,16.67],[83,16.67],[17,83.33],[50,83.33],[83,83.33]];
function NodeCard({node,edge,center=false,position,onVisit,onPlay,onAll,preferredVideoId}){
 const videos=useMemo(()=>grammarNodeVideos(node.id).sort((a,b)=>Number(b.id===preferredVideoId)-Number(a.id===preferredVideoId)),[node.id,preferredVideoId]);
 const previews=videos.slice(0,center?3:2);
 return <article className={center?'gu-center gu-visual-card':'gu-node gu-visual-card'} data-type={edge?.type} style={position?{gridColumn:position[0]<30?1:position[0]>70?3:2,gridRow:position[1]<50?1:3}:undefined}>
  <button type="button" className="gu-card-title" onClick={()=>node.video?onPlay(node.video):center?onAll(node):onVisit(node.id)} title={edge?.reason}><small>{center?'CURRENT TOPIC':RELATION_LABELS[edge.type]}</small><strong>{node.label}</strong></button>
  <div className={'gu-card-shots'+(node.video?' is-single':'')}>{previews.map(v=><button key={v.id} type="button" title={v.title} aria-label={v.title+' を再生'} onClick={()=>onPlay(v)}><span className="gu-thumb-fallback">{v.number?'No. '+v.number:'Video'}</span><img loading="lazy" alt="" src={'https://i.ytimg.com/vi/'+v.id+'/mqdefault.jpg'} onError={e=>{e.currentTarget.style.visibility='hidden'}}/><b aria-hidden="true">▶</b></button>)}</div>
  <div className="gu-card-foot">{node.video?<button onClick={()=>onVisit(node.id)} disabled={center}>関連図を探索 ›</button>:<><span>{videos.length} 本</span><button onClick={()=>onAll(node)}>動画一覧 ›</button></>}</div>
 </article>;
}
export default function GrammarUniverse({state,onState,onPlayVideo,preferredVideoId,toolbarHost}){
 const node=GRAMMAR_BY_ID.get(state.id)||GRAMMAR_NODES[0];
 const [filter,setFilter]=useState('all'),[page,setPage]=useState(0),[mode,setMode]=useState('map'),[query,setQuery]=useState(''),[why,setWhy]=useState(false),[catalog,setCatalog]=useState(null);
 const all=useMemo(()=>grammarRelations(node.id),[node.id]);
 const related=all.filter(x=>filter==='all'||x.type===filter);
 const pages=Math.max(1,Math.ceil(related.length/6)),safe=Math.min(page,pages-1),shown=related.slice(safe*6,safe*6+6);
 const results=useMemo(()=>findGrammarNodes(query),[query]);
 const catalogVideos=useMemo(()=>catalog?grammarNodeVideos(catalog.id):[],[catalog]);
 const visit=id=>{if(id===node.id){setQuery('');return;}onState({id,trail:[...state.trail,node.id]});setFilter('all');setPage(0);setQuery('');setWhy(false);};
 const back=()=>{if(!state.trail.length)return;onState({id:state.trail.at(-1),trail:state.trail.slice(0,-1)});setFilter('all');setPage(0);setQuery('');setWhy(false);};
 const toolbar=<div className="gu-tools gu-compact-tools">
   <div className="gu-search"><label htmlFor="gu-search-input">文法を検索</label><input id="gu-search-input" type="search" value={query} placeholder="不定詞・関係詞・tense…" onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&results.length)visit(results[0].id);}}/>{query.trim()&&<div className="gu-results">{results.length?results.map(n=><button key={n.id} onClick={()=>visit(n.id)}><strong>{n.label}</strong><small>CH {n.chapter}</small></button>):<p>一致する文法項目がありません</p>}</div>}</div>
   <select aria-label="文法カテゴリーから選ぶ" value={'c'+node.chapter} onChange={e=>visit(e.target.value)}>{GRAMMAR_NODES.filter(n=>!n.topic).map(n=><option value={n.id} key={n.id}>{n.label}</option>)}</select>
   <button onClick={back} disabled={!state.trail.length}>← 前へ</button>
   <div className="gu-view-switch"><button aria-pressed={mode==='map'} onClick={()=>setMode('map')}>◉ マップ</button><button aria-pressed={mode==='list'} onClick={()=>setMode('list')}>☰ 一覧</button></div>
  </div>;
 return <div className="gu-shell gu-fit-shell">
  {toolbarHost?createPortal(toolbar,toolbarHost):toolbar}
  <div className="gu-trail"><span>学習ルート</span>{[...state.trail.slice(-3),node.id].map((id,i)=><span key={id+'-'+i}>{i>0?' › ':''}{GRAMMAR_BY_ID.get(id)?.label}</span>)}</div>
  <div className="gu-workspace">
   <section className="gu-explorer" aria-label="関連文法マップ">
    <div className="gu-filter"><button aria-pressed={filter==='all'} onClick={()=>{setFilter('all');setPage(0)}}>すべて {all.length}</button>{Object.entries(RELATION_LABELS).filter(([k])=>all.some(x=>x.type===k)).map(([k,l])=><button key={k} data-type={k} aria-pressed={filter===k} onClick={()=>{setFilter(k);setPage(0)}}>{l}</button>)}</div>
    {mode==='map'?<div className="gu-map gu-grid-map" key={node.id}>
     <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="50" cy="50" rx="35" ry="35"/><ellipse cx="50" cy="50" rx="25" ry="25"/>{shown.map((edge,i)=><line key={edge.id} data-type={edge.type} x1="50" y1="50" x2={positions[i][0]} y2={positions[i][1]}/>)}</svg>
     <NodeCard node={node} center preferredVideoId={preferredVideoId} onVisit={visit} onPlay={onPlayVideo} onAll={setCatalog}/>
     {shown.map((edge,i)=><NodeCard key={edge.id} node={edge.node} edge={edge} position={positions[i]} onVisit={visit} onPlay={onPlayVideo} onAll={setCatalog}/>)}
    </div>:<div className="gu-list gu-visual-list">{related.map(edge=><NodeCard key={edge.id} node={edge.node} edge={edge} onVisit={visit} onPlay={onPlayVideo} onAll={setCatalog}/>)}</div>}
    <div className="gu-map-footer"><span>{related.length} 件の関連文法</span>{mode==='map'&&<div><button aria-label="前の関連項目" disabled={safe===0} onClick={()=>setPage(safe-1)}>‹</button><b>{safe+1} / {pages}</b><button aria-label="次の関連項目" disabled={safe+1>=pages} onClick={()=>setPage(safe+1)}>›</button></div>}<span>{GRAMMAR_NODES.length} 項目 · {GRAMMAR_VIDEO_COUNT} 動画</span></div>
   </section>
   <aside className="gu-detail">
    <small>GRAMMAR NOTES · CH {node.chapter}</small><h3>{node.label}</h3><p className="gu-en">{node.en}</p>
    {node.description&&<p>{node.description}</p>}
    {node.example&&<div className="gu-example"><small>オリジナル例文</small><strong lang="en">{node.example}</strong><span>{node.ja}</span></div>}
    {!node.description&&<p>この項目の詳しい解説と例文は、関連動画の学習画面で確認できます。</p>}
    <button className="gu-why-button" aria-expanded={why} onClick={()=>setWhy(v=>!v)}>✦ なぜ関連しているの？ {why?'−':'＋'}</button>
    {why&&<GrammarConnections node={node} onExplore={visit} onPlayVideo={onPlayVideo}/>}
    <p className="gu-map-tip">カードのタイトルで関連図を移動。サムネイルを押すと、その場で動画を再生できます。</p>
   </aside>
  </div>
  {catalog&&<div className="gu-connection-overlay"><section className="gu-connection-sheet gu-catalog" role="dialog" aria-label={catalog.label+'の動画一覧'}><header><div><small>{catalogVideos.length} VIDEOS</small><h3>{catalog.label}</h3></div><button autoFocus className="gu-catalog-close" onClick={()=>setCatalog(null)}>✕ 閉じる</button></header><div className="gu-catalog-grid">{catalogVideos.map(v=><button key={v.id} onClick={()=>{setCatalog(null);onPlayVideo(v)}}><img src={'https://i.ytimg.com/vi/'+v.id+'/mqdefault.jpg'} alt="" loading="lazy"/><strong>{v.title}</strong></button>)}</div></section></div>}
 </div>;
}
