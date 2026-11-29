import React,{useMemo,useState} from 'react';
import {grammarRelations,grammarRelatedVideos,RELATION_LABELS} from '../lib/grammarUniverse.js';

export default function GrammarConnections({node,onExplore,onPlayVideo}){
 const [tab,setTab]=useState('videos'),[query,setQuery]=useState(''),[page,setPage]=useState(0);
 const relations=useMemo(()=>grammarRelations(node.id),[node.id]);
 const videos=useMemo(()=>grammarRelatedVideos(node.id),[node.id]);
 const items=tab==='videos'?videos:relations.filter(e=>!e.node.video);
 const [onlyDetailed,setOnlyDetailed]=useState(false);
 const q=query.trim().toLowerCase(),filtered=items.filter(e=>(!onlyDetailed||e.comparison)&&(!q||[e.node.label,e.reason,e.comparison?.common,e.comparison?.difference,e.comparison?.rewrite].filter(Boolean).join(' ').toLowerCase().includes(q)));
 const size=8,pages=Math.max(1,Math.ceil(filtered.length/size)),safe=Math.min(page,pages-1);
 return <div className="gu-connections">
  <div className="gu-current-relation"><small>現在の学習項目</small><strong>{node.label}</strong><p>関連する文法を一緒に学ぶ理由を確認し、気になる動画や文法へ進みましょう。</p></div>
  <div className="gu-connection-tabs"><button aria-pressed={tab==='videos'} onClick={()=>{setTab('videos');setPage(0);}}>関連動画 {videos.length}</button><button aria-pressed={tab==='topics'} onClick={()=>{setTab('topics');setPage(0);}}>関連文法 {relations.filter(e=>!e.node.video).length}</button></div>
  <label className="gu-detail-filter"><input type="checkbox" checked={onlyDetailed} onChange={e=>{setOnlyDetailed(e.target.checked);setPage(0)}}/> 比較解説が充実した項目のみ</label>
  <input aria-label="関連項目を絞る" placeholder="文法・理由で絞り込み" value={query} onChange={e=>{setQuery(e.target.value);setPage(0)}}/>
  {filtered.slice(safe*size,(safe+1)*size).map(e=><article className="gu-connection-row" data-type={e.type} key={e.node.id}>
   {e.video&&<img alt="" loading="lazy" src={'https://i.ytimg.com/vi/'+e.video.id+'/mqdefault.jpg'} onError={ev=>{ev.currentTarget.style.visibility='hidden'}}/>}
   <div><small>{RELATION_LABELS[e.type]||'関連学習'}{e.video?.number?' · No. '+e.video.number:''}</small><strong>{e.node.label}</strong><div className="gu-why-explanation"><small>01 · なぜつながるの？</small><p>{e.reason}</p></div>{e.comparison?<div className="gu-four-points"><section><h4>02 · 共通点</h4><p>{e.comparison.common}</p></section><section><h4>03 · 相違点</h4><p>{e.comparison.difference}</p></section><section className="gu-comparison"><h4>04 · 言い換え・使い分け</h4><div className="gu-example-pair"><small>{e.comparison.sourceA}</small><span lang="en">{e.comparison.first}</span><small>{e.comparison.sourceB}</small><span lang="en">{e.comparison.second}</span></div><p>{e.comparison.rewrite}</p></section><small className="gu-source-notice">文法知識に基づくオリジナル解説・例文</small></div>:<><small className="gu-source-notice">詳細比較は未登録。言い換え可能とは限りません。</small>{e.examples&&<div className="gu-comparison"><small>オリジナル比較例文（同義とは限りません）</small>{e.examples.map((x,i)=><span lang="en" key={i}>{x}</span>)}</div>}</>}
   <div className="gu-connection-actions">{e.video&&<button onClick={()=>onPlayVideo(e.video)}>▶ 動画を見る</button>}<button onClick={()=>onExplore(e.node.id)}>✦ マップで探究</button></div></div>
  </article>)}
  {!filtered.length&&<p>該当する関連項目はありません。</p>}
  <div className="gu-map-footer"><span>{filtered.length} 件</span><div><button aria-label="前の関連項目" disabled={!safe} onClick={()=>setPage(safe-1)}>‹</button><b>{safe+1} / {pages}</b><button aria-label="次の関連項目" disabled={safe+1>=pages} onClick={()=>setPage(safe+1)}>›</button></div></div>
 </div>
}