import React,{useMemo,useState} from 'react';
import {GRAMMAR_NODES,GRAMMAR_BY_ID,RELATION_LABELS,grammarRelations,findGrammarNodes,grammarRelatedVideos,GRAMMAR_VIDEO_COUNT} from '../lib/grammarUniverse.js';
import {browseFactbook} from '../lib/factbookSearch.js';
import './GrammarUniverse.css';
import GrammarConnections from './GrammarConnections.jsx';
const positions=[[18,18],[50,14],[82,18],[18,82],[50,86],[82,82]];
export default function GrammarUniverse({state,onState,onVideos,onPlayVideo}){
 const node=GRAMMAR_BY_ID.get(state.id)||GRAMMAR_NODES[0];
 const [filter,setFilter]=useState('all'),[page,setPage]=useState(0),[mode,setMode]=useState('map'),[query,setQuery]=useState(''),[why,setWhy]=useState(false);
 const all=useMemo(()=>grammarRelations(node.id),[node.id]);
 const related=all.filter(x=>filter==='all'||x.type===filter);
 const pages=Math.max(1,Math.ceil(related.length/6)),safe=Math.min(page,pages-1),shown=related.slice(safe*6,safe*6+6);
 const results=useMemo(()=>findGrammarNodes(query),[query]);
 const videos=useMemo(()=>grammarRelatedVideos(node.id),[node.id]);
 const visit=id=>{if(id===node.id){setQuery('');return;}onState({id,trail:[...state.trail,node.id]});setFilter('all');setPage(0);setQuery('');setWhy(false);};
 const back=()=>{if(!state.trail.length)return;onState({id:state.trail.at(-1),trail:state.trail.slice(0,-1)});setFilter('all');setPage(0);setQuery('');setWhy(false);};
 return <div className="gu-shell">
  <div className="gu-tools">
   <div className="gu-search"><label htmlFor="gu-search-input">文法を検索</label><input id="gu-search-input" type="search" value={query} placeholder="不定詞・関係詞・tense…" onChange={e=>setQuery(e.target.value)} onKeyDown={e=>{if(e.key==='Enter'&&results.length)visit(results[0].id);}}/>{query.trim()&&<div className="gu-results">{results.length?results.map(n=><button key={n.id} onClick={()=>visit(n.id)}><strong>{n.label}</strong><small>CH {n.chapter}</small></button>):<p>一致する文法項目がありません</p>}</div>}</div>
   <select aria-label="文法カテゴリーから選ぶ" value={'c'+node.chapter} onChange={e=>visit(e.target.value)}>{GRAMMAR_NODES.filter(n=>!n.topic).map(n=><option value={n.id} key={n.id}>{n.label}</option>)}</select>
   <button onClick={back} disabled={!state.trail.length}>← 前へ</button>
   <div className="gu-view-switch"><button aria-pressed={mode==='map'} onClick={()=>setMode('map')}>◉ マップ</button><button aria-pressed={mode==='list'} onClick={()=>setMode('list')}>☰ 一覧</button></div>
  </div>
  <div className="gu-trail"><span>学習ルート</span>{[...state.trail.slice(-3),node.id].map((id,i)=><span key={id+'-'+i}>{i>0?' › ':''}{GRAMMAR_BY_ID.get(id)?.label}</span>)}</div>
  <div className="gu-workspace">
   <section className="gu-explorer" aria-label="関連文法マップ">
    <div className="gu-filter"><button aria-pressed={filter==='all'} onClick={()=>{setFilter('all');setPage(0)}}>すべて {all.length}</button>{Object.entries(RELATION_LABELS).filter(([k])=>all.some(x=>x.type===k)).map(([k,l])=><button key={k} data-type={k} aria-pressed={filter===k} onClick={()=>{setFilter(k);setPage(0)}}>{l}</button>)}</div>
    {mode==='map'?<div className="gu-map" key={node.id}>
     <svg viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><ellipse cx="50" cy="50" rx="35" ry="35"/><ellipse cx="50" cy="50" rx="25" ry="25"/>{shown.map((edge,i)=><line key={edge.id} data-type={edge.type} x1="50" y1="50" x2={positions[i][0]} y2={positions[i][1]}/>)}</svg>
     <div className="gu-center"><small>{node.video?'VIDEO LESSON':node.topic?'GRAMMAR TOPIC':'CHAPTER '+String(node.chapter).padStart(2,'0')}</small><b>{node.symbol}</b><strong>{node.label}</strong><span>{node.video?'個別動画':node.count+' 本の動画'}</span></div>
     {shown.map((edge,i)=><button key={edge.id} className="gu-node" data-type={edge.type} style={{left:positions[i][0]+'%',top:positions[i][1]+'%'}} onClick={()=>visit(edge.id)} title={edge.reason}><small>{RELATION_LABELS[edge.type]}</small><strong>{edge.node.label}</strong><span>{edge.reason}</span></button>)}
    </div>:<div className="gu-list">{related.map(edge=><button key={edge.id} data-type={edge.type} onClick={()=>visit(edge.id)}><small>{RELATION_LABELS[edge.type]}</small><strong>{edge.node.label}</strong><span>{edge.reason}</span><b aria-hidden="true">›</b></button>)}</div>}
    <div className="gu-map-footer"><span>{related.length} 件の関連文法</span>{mode==='map'&&<div><button aria-label="前の関連項目" disabled={safe===0} onClick={()=>setPage(safe-1)}>‹</button><b>{safe+1} / {pages}</b><button aria-label="次の関連項目" disabled={safe+1>=pages} onClick={()=>setPage(safe+1)}>›</button></div>}<span>{GRAMMAR_NODES.length} 項目 · {GRAMMAR_VIDEO_COUNT} 動画</span></div>
   </section>
   <aside className="gu-detail">
    <small>GRAMMAR NOTES · CH {node.chapter}</small><h3>{node.label}</h3><p className="gu-en">{node.en}</p>
    {node.description&&<p>{node.description}</p>}
    {node.example&&<div className="gu-example"><small>オリジナル例文</small><strong lang="en">{node.example}</strong><span>{node.ja}</span></div>}
    {!node.description&&<p>この項目の詳しい解説と例文は、関連動画の学習画面で確認できます。</p>}
    <button className="gu-why-button" aria-expanded={why} onClick={()=>setWhy(v=>!v)}>✦ なぜ関連しているの？ {why?'−':'＋'}</button>
    {why&&<GrammarConnections node={node} onExplore={visit} onPlayVideo={onPlayVideo}/>}
    {node.video&&<button className="gu-watch" onClick={()=>onPlayVideo(node.video)}>▶ この解説動画を見る</button>}
    <div className="gu-video-heading"><b>関連解説動画</b><span>{videos.length} 本</span></div>
    <div className="gu-video-previews">{videos.slice(0,6).map(({video:v})=><button key={v.id} onClick={()=>onPlayVideo(v)} aria-label={v.title+' を再生'}><img src={'https://i.ytimg.com/vi/'+v.id+'/mqdefault.jpg'} alt="" loading="lazy" onError={e=>{e.currentTarget.style.visibility='hidden'}}/><span>{v.title}</span></button>)}</div>
    {videos.length>6&&<button onClick={()=>setWhy(true)}>すべての関連動画と理由を見る（{videos.length}本）</button>}
    {!node.video&&<button className="gu-watch" disabled={!node.count} onClick={()=>onVideos(node)}>▶ このテーマの動画一覧（{node.count}本）</button>}
   </aside>
  </div>
 </div>;
}
