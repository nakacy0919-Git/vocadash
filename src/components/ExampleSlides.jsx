import React,{createContext,useCallback,useContext,useEffect,useRef,useState} from 'react';
import {SOURCE_PDF_NAME,SOURCE_PDF_PAGES,isMatchingExamplePDF,exampleSlidePages,boundedPageIndex,slideCrop} from '../lib/exampleSlides.js';

// Version pinned. The module and worker are fetched, not the selected PDF.
// A range transport reads just the chunks required for the current slide.
const PDF_BASE='https://cdn.jsdelivr.net/npm/pdfjs-dist@5.4.624/';
const Context=createContext(null);
let pdfModule;
function pdfLibrary(){if(!pdfModule){pdfModule=import(/* @vite-ignore */ PDF_BASE+'legacy/build/pdf.min.mjs').then(lib=>{lib.GlobalWorkerOptions.workerSrc=PDF_BASE+'legacy/build/pdf.worker.min.mjs';return lib;}).catch(e=>{pdfModule=null;throw e;});}return pdfModule;}
function storage(){return new Promise((resolve,reject)=>{const req=indexedDB.open('vocadash-example-slides',1);req.onupgradeneeded=()=>{req.result.createObjectStore('source')};req.onsuccess=()=>resolve(req.result);req.onerror=()=>reject(req.error);});}
async function storedPDF(action,file){const db=await storage();try{return await new Promise((resolve,reject)=>{const tx=db.transaction('source',action==='get'?'readonly':'readwrite'),store=tx.objectStore('source');const request=action==='get'?store.get('factbook'):action==='put'?store.put(file,'factbook'):store.delete('factbook');let value;request.onsuccess=()=>{value=request.result};tx.oncomplete=()=>resolve(value);tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error||new Error('保存に失敗しました'));});}finally{db.close()}}
export function ExampleSlidesProvider({children}){
 const [doc,setDoc]=useState(null),[status,setStatus]=useState('idle'),[notice,setNotice]=useState(''),[stored,setStored]=useState(false),[file,setFile]=useState(null);
 const session=useRef({version:0,task:null}),mounted=useRef(true);
 const load=useCallback(async source=>{
  if(!isMatchingExamplePDF(source)){setNotice('登録済みの元PDF（'+SOURCE_PDF_NAME+'、約284MB）とファイルサイズが一致しません。別の資料との誤対応を防ぐため、元のPDFを選択してください。');return;}
  const version=++session.current.version;const old=session.current.task;session.current.task=null;setDoc(null);setFile(null);setStatus('loading');setNotice('');
  try{
   await old?.destroy?.();
   const lib=await pdfLibrary();if(!mounted.current||version!==session.current.version)return;
   const initial=new Uint8Array(await source.slice(0,65536).arrayBuffer());
   if(!mounted.current||version!==session.current.version)return;
   class LocalRange extends lib.PDFDataRangeTransport{
    constructor(){super(source.size,initial,false);this.stopped=false;}
    requestDataRange(begin,end){source.slice(begin,end).arrayBuffer().then(bytes=>{if(!this.stopped)this.onDataRange(begin,new Uint8Array(bytes));}).catch(()=>{if(!this.stopped&&mounted.current&&version===session.current.version){setStatus('error');setNotice('PDFの読み込みに失敗しました。もう一度ファイルを選んでください。');session.current.task?.destroy?.().catch(()=>{});}});}
    abort(){this.stopped=true;}
   }
   const task=lib.getDocument({range:new LocalRange(),disableStream:true,disableAutoFetch:true,rangeChunkSize:65536,isEvalSupported:false,cMapUrl:PDF_BASE+'cmaps/',cMapPacked:true,standardFontDataUrl:PDF_BASE+'standard_fonts/',wasmUrl:PDF_BASE+'wasm/'});
   session.current.task=task;const pdf=await task.promise;
   if(!mounted.current||version!==session.current.version){await task.destroy();return;}
   if(pdf.numPages!==SOURCE_PDF_PAGES){await task.destroy();throw Error('元PDFのページ数と一致しません。');}
   setDoc(pdf);setFile(source);setStatus('ready');
  }catch(e){if(mounted.current&&version===session.current.version){setStatus('error');setNotice('PDFを開けませんでした。元PDF・通信環境を確認して再試行してください。');}}
 },[]);
 useEffect(()=>{mounted.current=true;let canceled=false;const startVersion=session.current.version;storedPDF('get').then(f=>{if(!canceled&&f&&session.current.version===startVersion){setStored(true);load(f);}}).catch(()=>{});return()=>{canceled=true;mounted.current=false;session.current.version++;session.current.task?.destroy?.().catch(()=>{});}},[load]);
 const save=async()=>{if(!file)return;try{await storedPDF('put',file);setStored(true);setNotice('この端末のブラウザーに保存しました。');}catch{setNotice('端末の空き容量などのため保存できませんでした。今回の閲覧は引き続き利用できます。');}};
 const remove=async()=>{try{await storedPDF('delete');setStored(false);setNotice('端末内の保存データを削除しました。');}catch{setNotice('保存データを削除できませんでした。ブラウザーのサイトデータから削除できます。');}};
 return <Context.Provider value={{doc,status,notice,stored,load,save,remove}}>{children}</Context.Provider>;
}
function SourceControls({compact=false}){
 const {status,notice,stored,load,save,remove}=useContext(Context);const picker=useRef(null);
 return <div className={'fb-slide-source'+(compact?' is-compact':'')}>
  <input type="file" ref={picker} accept="application/pdf,.pdf" hidden onChange={e=>{const f=e.target.files?.[0];if(f)load(f);e.target.value='';}}/>
  {status!=='ready'?<><button type="button" onClick={()=>picker.current?.click()} disabled={status==='loading'}>{status==='loading'?'PDFを読み込み中…':'＋ 元PDFを選択'}</button><p>初回のみ、元の {SOURCE_PDF_NAME}（1,851ページ）を選択してください。PDFは外部へ送信しません。</p></>:<div className="fb-slide-source-actions"><span>✓ PDF接続済み</span>{!stored&&<button onClick={save}>この端末に保存</button>}{stored&&<button onClick={remove}>保存を解除</button>}<button onClick={()=>picker.current?.click()}>PDF変更</button></div>}
  {notice&&<p role="status">{notice}</p>}
 </div>;
}
function SlideCanvas({pageNumber,focus=false,large=false,fullPage=false}){
 const {doc}=useContext(Context);const ref=useRef(null);const [state,setState]=useState('loading');const [ratio,setRatio]=useState('16 / 9');
 useEffect(()=>{if(!doc||!pageNumber)return;let canceled=false,renderTask,work;setState('loading');
  (async()=>{try{const page=await doc.getPage(pageNumber);if(canceled)return;
   const natural=page.getViewport({scale:1});const viewport=page.getViewport({scale:Math.min((large?1800:640)/Math.max(natural.width,natural.height),3)});
   work=document.createElement('canvas');work.width=Math.ceil(viewport.width);work.height=Math.ceil(viewport.height);
   renderTask=page.render({canvasContext:work.getContext('2d',{alpha:false}),canvas:work,viewport});await renderTask.promise;
   if(canceled||!ref.current)return;
   const crop=slideCrop(work.width,work.height,focus,!fullPage),out=ref.current;out.width=crop.width;out.height=crop.height;
   out.getContext('2d',{alpha:false}).drawImage(work,crop.x,crop.y,crop.width,crop.height,0,0,crop.width,crop.height);setRatio(crop.width+' / '+crop.height);setState('ready');
  }catch(e){if(!canceled)setState('error');}finally{if(work){work.width=0;work.height=0;}}})();
  return()=>{canceled=true;renderTask?.cancel();if(ref.current){ref.current.width=0;ref.current.height=0;}};
 },[doc,pageNumber,focus,large,fullPage]);
 return <div className={'fb-slide-canvas'+(large?' is-large':'')} style={{aspectRatio:ratio}} aria-busy={state==='loading'}><canvas ref={ref} aria-label={'元PDF '+pageNumber+'ページの例文画像'} style={{visibility:state==='ready'?'visible':'hidden'}}/>{state!=='ready'&&<span role="status">{state==='loading'?'画像を読み込み中…':'画像を読み込めませんでした'}</span>}</div>;
}
export function ExampleSlidePreview({example,onPresent}){
 const {doc,status}=useContext(Context),pages=exampleSlidePages(example);
 const [index,setIndex]=useState(0);useEffect(()=>setIndex(0),[example?.id]);
 const selected=pages[boundedPageIndex(index,pages.length)];
 if(!pages.length)return null;
 return <section className="fb-example-slide-preview" aria-label="教材の例文画像">
  <header><div><small>VISUAL EXAMPLE</small><h4>教材の例文画像</h4></div><span>{pages.length} 枚</span></header>
  {doc&&status==='ready'?<><button className="fb-slide-thumbnail" onClick={()=>onPresent?.(boundedPageIndex(index,pages.length))} aria-label="例文画像を大きく表示"><SlideCanvas pageNumber={selected}/><span>⛶ 大きく表示</span></button><div className="fb-slide-preview-pages"><button aria-label="前の画像" disabled={index===0} onClick={()=>setIndex(i=>boundedPageIndex(i-1,pages.length))}>‹</button><span>PDF {selected}ページ · {boundedPageIndex(index,pages.length)+1}/{pages.length}</span><button aria-label="次の画像" disabled={index>=pages.length-1} onClick={()=>setIndex(i=>boundedPageIndex(i+1,pages.length))}>›</button></div></>:<SourceControls compact/>}
  <button className="fb-present-launch" onClick={()=>onPresent?.(boundedPageIndex(index,pages.length))}>⛶ 授業用・例文画像ビューア</button>
  <small className="fb-slide-note">元PDFのページ画像 · 動画との対応は索引に基づく候補</small>
 </section>;
}
export function ExampleSlideViewer({examples,initialIndex=0,initialPageIndex=0,video,onClose}){
 const {doc,status}=useContext(Context);const [index,setIndex]=useState(initialIndex),[pageIndex,setPageIndex]=useState(initialPageIndex),[focus,setFocus]=useState(false),[zoom,setZoom]=useState(1),[showText,setShowText]=useState(true),[fullPage,setFullPage]=useState(false),[immersive,setImmersive]=useState(false);
 const example=examples[boundedPageIndex(index,examples.length)],pages=exampleSlidePages(example),safe=boundedPageIndex(pageIndex,pages.length),page=pages[safe];
 const close=useRef(null),stage=useRef(null);useEffect(()=>{const prior=document.activeElement;close.current?.focus();return()=>prior?.focus?.();},[]);
 const changeExample=n=>{setIndex(boundedPageIndex(n,examples.length));setPageIndex(0);setZoom(1);};
 const changePage=n=>{setPageIndex(boundedPageIndex(n,pages.length));setZoom(1);};
 return <div className={'fb-slide-overlay'+(immersive?' is-immersive':'')}><section className={'fb-slide-viewer'+(immersive?' is-immersive':'')} role="dialog" aria-modal="true" aria-labelledby="fb-slide-title" onKeyDown={e=>{if(e.key==='ArrowLeft'&&e.target.tagName!=='INPUT'){e.preventDefault();changePage(safe-1);}if(e.key==='ArrowRight'&&e.target.tagName!=='INPUT'){e.preventDefault();changePage(safe+1);}}}>
  <header className="fb-slide-viewer-head"><div><small>CLASSROOM · VISUAL EXAMPLES</small><h3 id="fb-slide-title">{video?.title||'例文画像プレゼンテーション'}</h3></div><button ref={close} aria-label="例文画像を閉じる" onClick={onClose}>✕ 閉じる</button></header>
  <div className="fb-slide-toolbar"><button disabled={index<=0} onClick={()=>changeExample(index-1)}>‹ 前の例文</button><strong>例文 {index+1} / {examples.length}</strong><button disabled={index>=examples.length-1} onClick={()=>changeExample(index+1)}>次の例文 ›</button><span className="fb-slide-spacer"/><button aria-pressed={focus} onClick={()=>{setFocus(v=>!v);setZoom(1);}}>{focus?'スライド全体':'例文領域を拡大'}</button><button aria-pressed={!showText} onClick={()=>setShowText(v=>!v)}>{showText?'英文欄を隠す':'英文欄を表示'}</button><button aria-pressed={fullPage} onClick={()=>{setFullPage(v=>!v);setFocus(false);setZoom(1);}}>{fullPage?"余白を除く":"元PDF全ページ"}</button><button aria-pressed={immersive} onClick={()=>{setImmersive(v=>!v);setZoom(1);}}>{immersive?"全画面を終了":"⛶ 全画面"}</button></div>
  {showText&&!immersive&&example&&<div className="fb-slide-caption"><strong lang="en">{example.en}</strong>{example.ja&&<span>{example.ja}{example.translationStatus==='authored_translation'?'（参考訳）':''}</span>}</div>}
  {doc&&status==='ready'&&page?<><div ref={stage} className="fb-slide-stage"><div className="fb-slide-zoom-content" style={{width:zoom*100+'%',minHeight:zoom*100+'%'}}><SlideCanvas pageNumber={page} focus={focus} fullPage={fullPage} large/></div></div><div className="fb-slide-bottom"><button aria-label="前の画像" disabled={safe<=0} onClick={()=>changePage(safe-1)}>‹</button><strong>{safe+1} / {pages.length} 枚 · PDF {page}ページ</strong><button aria-label="次の画像" disabled={safe>=pages.length-1} onClick={()=>changePage(safe+1)}>›</button><span className="fb-slide-spacer"/><button aria-label="縮小" disabled={zoom<=1} onClick={()=>setZoom(z=>Math.max(1,z-.25))}>−</button><button aria-label="ズームをリセット" onClick={()=>setZoom(1)}>{Math.round(zoom*100)}%</button><button aria-label="拡大" disabled={zoom>=2.5} onClick={()=>setZoom(z=>Math.min(2.5,z+.25))}>＋</button></div></>:<div className="fb-slide-setup"><div><h4>元PDFから教材画像を表示</h4><p>例文に登録されたページをそのまま画像化します。ページ番号：{pages.join('・')||'未登録'}</p><SourceControls/></div></div>}
  <footer className="fb-slide-viewer-foot" hidden={immersive}><span>教材画像：元PDF · ページ照合に基づく表示</span>{doc&&status==='ready'&&<SourceControls compact/>}</footer>
 </section></div>;
}
