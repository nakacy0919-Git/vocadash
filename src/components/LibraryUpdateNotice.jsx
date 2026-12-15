import React,{useEffect,useState} from 'react';
import {libraryOrigin} from '../lib/libraryInstaller.js';
import {openLibraryStore} from '../lib/libraryStore.js';
import {withLibraryLock} from '../lib/libraryLock.js';
import {checkLibraryUpdate,autoUpdateEnabled} from '../lib/libraryUpdates.js';
const origin=libraryOrigin(import.meta.env.VITE_LIBRARY_ORIGIN,{pilot:import.meta.env.VITE_LIBRARY_PILOT==='true'});
export default function LibraryUpdateNotice(){
 const [notice,setNotice]=useState(null);
 useEffect(()=>{
   if(!origin||!navigator.locks||!navigator.serviceWorker)return;
   let live=true,running=false,controller=null;
   async function check(){
     const worker=navigator.serviceWorker.controller;
     if(!worker||new URL(worker.scriptURL).pathname!=='/complete-library-sw.js')return;
     if(!live||running||document.visibilityState!=='visible'||navigator.onLine===false)return;
     running=true;controller=new AbortController();
     try{
       await withLibraryLock({signal:controller.signal,required:false},async()=>{
         if(!live)return;
         const store=await openLibraryStore();
         try{
           const r=await checkLibraryUpdate({origin,store,automatic:autoUpdateEnabled(),connection:navigator.connection,
             signal:controller.signal,onProgress:p=>{if(live)setNotice({status:'working',progress:p});}});
           if(live&&r.status!=='skipped')setNotice(r.status==='current'||r.status==='uninstalled'?null:r);
         }finally{store.close();}
       });
     }catch{if(live)setNotice(prev=>prev?.status==='working'?{status:'available'}:prev);}
     finally{running=false;}
   }
   const timer=setTimeout(check,1500);
   function onVisibility(){if(document.visibilityState==='visible')check();else controller?.abort();}
   document.addEventListener('visibilitychange',onVisibility);
   window.addEventListener('online',check);
   navigator.serviceWorker.addEventListener('controllerchange',check);
   return()=>{live=false;clearTimeout(timer);controller?.abort();document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('online',check);navigator.serviceWorker.removeEventListener('controllerchange',check);};
 },[]);
 if(!notice)return null;
 const working=notice.status==='working',p=notice.progress;
 const percent=p?.total?Math.min(100,Math.floor((p.saved+p.received)/p.total*100)):0;
 return <aside role="status" style={{position:'fixed',left:'50%',top:14,transform:'translateX(-50%)',width:'min(90vw,490px)',boxSizing:'border-box',zIndex:10000,padding:'12px 16px',border:'1px solid #b9d8cd',borderRadius:14,background:'#eff8f3',color:'#234b3d',boxShadow:'0 6px 24px #0002',fontFamily:'system-ui',fontSize:14}}>
 {working?'教材の差分を保存中 '+percent+'%':notice.status==='updated'?'教材を最新版に更新しました。':notice.status==='repair'?'保存済み教材を再確認してください。':'新しい教材が利用できます。'}
 {!working&&notice.status!=='updated'&&<> <a href="/?completeLibrary=1" style={{color:'#216e57',fontWeight:700}}>教材を更新</a></>}
 {!working&&<button type="button" onClick={()=>setNotice(null)} style={{marginLeft:8}}>閉じる</button>}
 </aside>;
}
