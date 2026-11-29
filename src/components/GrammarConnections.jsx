import React,{useMemo,useState} from 'react';
import {grammarRelations,grammarRelatedVideos,RELATION_LABELS} from '../lib/grammarUniverse.js';

export default function GrammarConnections({node,onExplore,onPlayVideo}){
 const [tab,setTab]=useState('videos'),[query,setQuery]=useState(''),[page,setPage]=useState(0);
 const relations=useMemo(()=>grammarRelations(node.id),[node.id]);
 const videos=useMemo(()=>grammarRelatedVideos(node.id),[node.id]);
 const items=tab==='videos'?videos:relations.filter(e=>!e.node.video);
 const q=query.trim().toLowerCase(),filtered=items.filter(e=>!q||(e.node.label+' '+e.reason).toLowerCase().includes(q));
 const size=8,pages=Math.max(1,Math.ceil(filtered.length/size)),safe=Math.min(page,pages-1);
 return <div className="gu-connections">
  <div className="gu-current-relation"><small>現在の学習項目</small><strong>{node.label}</strong><p>関連する文法を一緒に学ぶ理由を確認し、気になる動画や文法へ進みましょう。</p></div>
  <div className="gu-connection-tabs"><button aria-pressed={tab==='videos'} onClick={()=>{setTab('videos');setPage(0);}}>関連動画 {videos.length}</button><button aria-pressed={tab==='topics'} onClick={()=>{setTab('topics');setPage(0);}}>関連文法 {relations.filter(e=>!e.node.video).length}</button></div>
  <input aria-label="関連項目を絞る" placeholder="文法・理由で絞り込み" value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/>
  {filtered.slice(safe*size,(safe+1)*size).map(e=><article className="gu-connection-row" data-type={e.type} key={e.node.id}>
   {e.video&&<img alt="" loading="lazy" src={'https://i.ytimg.com/vi/'+e.video.id+'/mqdefault.jpg'} onError={ev=>{ev.currentTarget.style.visibility='hidden'}}/>}
   <div><small>{RELATION_LABELS[e.type]||'関連学習'}{e.video?.number?' · No. '+e.video.number:''}</small><strong>{e.node.label}</strong><p>{e.reason}</p>{e.examples&&<div className="gu-comparison"><small>オリジナル比較例文</small>{e.examples.map((x,i)=><span lang="en" key={i}>{x}</span>)}</div>}
   <div className="gu-connection-actions">{e.video&&<button onClick={()=>onPlayVideo(e.video)}>▶ 動画を見る</button>}<button onClick={()=>onExplore(e.node.id)}>✦ マップで探究</button></div></div>
  </article>)}
  {!filtered.length&&<p>該当する関連項目はありません。</p>}
  <div className="gu-map-footer"><span>{filtered.length} 件</span><div><button aria-label="前の関連項目" disabled={!safe} onClick={()=>setPage(safe-1)}>‹</button><b>{safe+1} / {pages}</b><button aria-label="次の関連項目" disabled={safe+1>=pages} onClick={()=>setPage(safe+1)}>›</button></div></div>
 </div>
}