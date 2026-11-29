import React,{useEffect,useRef,useState} from 'react';
import {exampleSlidePages,boundedPageIndex,exampleSlideImage} from '../lib/exampleSlides.js';

// The source PDF is never requested by the browser. The images are pre-rendered
// from verified page mappings during asset preparation.
export function ExampleSlidesProvider({children}){return children;}
function SlideImage({pageNumber,large=false}){
 const [failed,setFailed]=useState(false);
 useEffect(()=>setFailed(false),[pageNumber]);
 const url=exampleSlideImage(pageNumber);
 return <div className={'fb-slide-canvas'+(large?' is-large':'')} style={{aspectRatio:'16 / 9'}}>
  {url&&!failed?<img src={url} alt={'教材例文画像 · PDF '+pageNumber+'ページ'} loading={large?'eager':'lazy'} decoding="async" onError={()=>setFailed(true)}/>:<span role="status">教材画像は未登録、または読み込めませんでした</span>}
 </div>;
}
export function ExampleSlidePreview({example,onPresent}){
 const pages=exampleSlidePages(example).filter(exampleSlideImage);
 const [index,setIndex]=useState(0);useEffect(()=>setIndex(0),[example?.id]);
 const selected=pages[boundedPageIndex(index,pages.length)];
 if(!pages.length)return null;
 return <section className="fb-example-slide-preview" aria-label="教材の例文画像">
  <header><div><small>VISUAL EXAMPLE</small><h4>教材の例文画像</h4></div><span>{pages.length} 枚</span></header>
  {<><button className="fb-slide-thumbnail" onClick={()=>onPresent?.(boundedPageIndex(index,pages.length))} aria-label="例文画像を大きく表示"><SlideImage pageNumber={selected}/><span>⛶ 大きく表示</span></button><div className="fb-slide-preview-pages"><button aria-label="前の画像" disabled={index===0} onClick={()=>setIndex(i=>boundedPageIndex(i-1,pages.length))}>‹</button><span>PDF {selected}ページ · {boundedPageIndex(index,pages.length)+1}/{pages.length}</span><button aria-label="次の画像" disabled={index>=pages.length-1} onClick={()=>setIndex(i=>boundedPageIndex(i+1,pages.length))}>›</button></div></>}
  <button className="fb-present-launch" onClick={()=>onPresent?.(boundedPageIndex(index,pages.length))}>⛶ 授業用・例文画像ビューア</button>
  <small className="fb-slide-note">元PDFのページ画像 · {example.referenceOnly?'参考教材（動画内の一致は未確認）':'動画との対応は索引に基づく候補'}</small>
 </section>;
}
export function ExampleSlideViewer({examples,initialIndex=0,initialPageIndex=0,video,onClose}){
 const [index,setIndex]=useState(initialIndex),[pageIndex,setPageIndex]=useState(initialPageIndex),[zoom,setZoom]=useState(1),[showText,setShowText]=useState(true),[immersive,setImmersive]=useState(false);
 const example=examples[boundedPageIndex(index,examples.length)],pages=exampleSlidePages(example).filter(exampleSlideImage),safe=boundedPageIndex(pageIndex,pages.length),page=pages[safe];
 const close=useRef(null),stage=useRef(null);useEffect(()=>{const prior=document.activeElement;close.current?.focus();return()=>prior?.focus?.();},[]);
 const changeExample=n=>{setIndex(boundedPageIndex(n,examples.length));setPageIndex(0);setZoom(1);};
 const changePage=n=>{setPageIndex(boundedPageIndex(n,pages.length));setZoom(1);};
 return <div className={'fb-slide-overlay'+(immersive?' is-immersive':'')}><section className={'fb-slide-viewer'+(immersive?' is-immersive':'')} role="dialog" aria-modal="true" aria-labelledby="fb-slide-title" onKeyDown={e=>{if(e.key==='ArrowLeft'&&e.target.tagName!=='INPUT'){e.preventDefault();changePage(safe-1);}if(e.key==='ArrowRight'&&e.target.tagName!=='INPUT'){e.preventDefault();changePage(safe+1);}}}>
  <header className="fb-slide-viewer-head"><div><small>CLASSROOM · VISUAL EXAMPLES</small><h3 id="fb-slide-title">{video?.title||'例文画像プレゼンテーション'}</h3></div><button ref={close} aria-label="例文画像を閉じる" onClick={onClose}>✕ 閉じる</button></header>
  <div className="fb-slide-toolbar"><button disabled={index<=0} onClick={()=>changeExample(index-1)}>‹ 前の例文</button><strong>例文 {index+1} / {examples.length}</strong><button disabled={index>=examples.length-1} onClick={()=>changeExample(index+1)}>次の例文 ›</button><span className="fb-slide-spacer"/><button aria-pressed={!showText} onClick={()=>setShowText(v=>!v)}>{showText?'英文欄を隠す':'英文欄を表示'}</button><button aria-pressed={immersive} onClick={()=>{setImmersive(v=>!v);setZoom(1);}}>{immersive?"全画面を終了":"⛶ 全画面"}</button></div>
  {showText&&!immersive&&example&&<div className="fb-slide-caption"><strong lang="en">{example.en}</strong>{example.ja&&<span>{example.ja}{example.translationStatus==='authored_translation'?'（参考訳）':''}</span>}</div>}
  {page?<><div ref={stage} className="fb-slide-stage"><div className="fb-slide-zoom-content" style={{width:zoom*100+'%',minHeight:zoom*100+'%'}}><SlideImage pageNumber={page} large/></div></div><div className="fb-slide-bottom"><button aria-label="前の画像" disabled={safe<=0} onClick={()=>changePage(safe-1)}>‹</button><strong>{safe+1} / {pages.length} 枚 · PDF {page}ページ</strong><button aria-label="次の画像" disabled={safe>=pages.length-1} onClick={()=>changePage(safe+1)}>›</button><span className="fb-slide-spacer"/><button aria-label="縮小" disabled={zoom<=1} onClick={()=>setZoom(z=>Math.max(1,z-.25))}>−</button><button aria-label="ズームをリセット" onClick={()=>setZoom(1)}>{Math.round(zoom*100)}%</button><button aria-label="拡大" disabled={zoom>=2.5} onClick={()=>setZoom(z=>Math.min(2.5,z+.25))}>＋</button></div></>:<div className="fb-slide-setup"><p>照合済みの教材画像はまだありません。</p></div>}
  <footer className="fb-slide-viewer-foot" hidden={immersive}><span>教材画像：元PDF · {example?.referenceOnly?'参考教材（動画内の一致は未確認）':'ページ照合に基づく表示'}</span></footer>
 </section></div>;
}
