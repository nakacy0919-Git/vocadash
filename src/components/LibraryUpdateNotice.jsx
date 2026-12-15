import React,{useEffect,useRef,useState} from 'react';
import {libraryOrigin,loadLibraryRelease,loadLibraryManifest,planPackInstall,savedPackKeys,installLibrary} from '../lib/libraryInstaller.js';
import {openLibraryStore} from '../lib/libraryStore.js';
import {withLibraryLock} from '../lib/libraryLock.js';
import {ensureLibraryWorker} from '../lib/libraryWorker.js';
import {saveAppShell} from '../lib/libraryShellInstaller.js';
import {checkLibraryUpdate,autoUpdateEnabled,setAutoUpdate,canStartInitialDownload,automaticUpdateLimit,allowAutomaticDownload,FOREGROUND_DOWNLOAD_LIMIT} from '../lib/libraryUpdates.js';
const origin=libraryOrigin(import.meta.env.VITE_LIBRARY_ORIGIN,{pilot:import.meta.env.VITE_LIBRARY_PILOT==='true'});
const shellR2=import.meta.env.VITE_LIBRARY_SHELL_R2==='true';
const RETRY_MS=15*60*1000;
const RETRY_KEY='vocadash.library.foreground-attempt.v1';
function claimAttempt(force){
  try{const now=Date.now(),last=Number(localStorage.getItem(RETRY_KEY)||0);
    if(!force&&now>=last&&now-last<RETRY_MS)return false;
    localStorage.setItem(RETRY_KEY,String(now));return true;
  }catch{return false;}
}
export default function LibraryUpdateNotice(){
 const [notice,setNotice]=useState(null);
 const [dismissed,setDismissed]=useState(false);
 const controls=useRef(null);
 useEffect(()=>{
   if(!origin||!navigator.locks||!navigator.serviceWorker||!globalThis.crypto?.subtle)return;
   let live=true,running=false,controller=null;
   const publish=value=>{if(live)setNotice(value);};
   async function check(force=false){
     if(!live||running||document.visibilityState!=='visible'||navigator.onLine===false||!autoUpdateEnabled())return;
     if(!allowAutomaticDownload(navigator.connection))return;
     running=true;controller=new AbortController();
     const signal=controller.signal;
     let stage='initial',lastProgress=0;
     const progress=p=>{const now=Date.now();if(now-lastProgress>=300){lastProgress=now;publish({status:'working',progress:p});}};
     try{
       await withLibraryLock({signal,required:false},async()=>{
         const store=await openLibraryStore();
         try{
           const active=await store.active();
           if(!active){
             if(!canStartInitialDownload(navigator.connection)){publish({status:'offer'});return;}
             if(!claimAttempt(force))return;
             stage='media';
             const release=await loadLibraryRelease(origin,{signal});
             const manifest=await loadLibraryManifest(origin,{version:release.version,signal});
             const plan=planPackInstall(manifest,await savedPackKeys(store,manifest,{signal}));
             if(plan.needed>FOREGROUND_DOWNLOAD_LIMIT){publish({status:'available'});return;}
             await ensureLibraryWorker();
             signal.throwIfAborted();
             await installLibrary({origin,store,manifest,signal,onProgress:progress});
             await store.setUpdateState(origin,{checkedAt:Date.now(),pending:null});
             stage='shell';
             await saveAppShell({origin:location.origin,mediaOrigin:shellR2?origin:null,store,signal,onProgress:progress});
             publish({status:'updated'});
             return;
           }
           if(!navigator.serviceWorker.controller||new URL(navigator.serviceWorker.controller.scriptURL).pathname!=='/complete-library-sw.js'){
             if(!canStartInitialDownload(navigator.connection))return;
             await ensureLibraryWorker();
           }
           stage='update';
           const result=await checkLibraryUpdate({origin,store,automatic:true,connection:navigator.connection,maxAutomaticBytes:automaticUpdateLimit(navigator.connection),signal,onProgress:progress});
           if(result.status==='repair'){publish(result);return;}
           if(result.status==='available'){publish(result);return;}
           const savedShell=await store.shellState();
           // Shell updates on a checked release; pilot avoids repeated Vercel shell traffic.
           if((!savedShell&&canStartInitialDownload(navigator.connection)&&claimAttempt(force))||
              result.status==='updated'||(shellR2&&result.status==='current')){
             stage='shell';
             await saveAppShell({origin:location.origin,mediaOrigin:shellR2?origin:null,store,signal,onProgress:progress});
           }
           if(result.status==='updated')publish({status:'updated'});
           else if(result.status!=='skipped')publish(null);
           else setNotice(prev=>prev?.status==='working'?null:prev);
         }finally{store.close();}
       });
     }catch(e){if(live){if(signal.aborted)publish(null);else if(stage!=='initial')publish({status:'paused'});}}
     finally{running=false;}
   }
   controls.current={start:()=>{try{setAutoUpdate(true);setDismissed(false);check(true);}catch{publish({status:'paused'});}},stop:()=>{try{setAutoUpdate(false);}finally{controller?.abort();publish(null);}}};
   const trigger=()=>check();
   const timer=setTimeout(trigger,12000);
   const interval=setInterval(trigger,5*60*1000);
   function onVisibility(){if(document.visibilityState==='visible')trigger();else controller?.abort();}
   function onOffline(){controller?.abort();}
   document.addEventListener('visibilitychange',onVisibility);
   window.addEventListener('online',trigger);window.addEventListener('offline',onOffline);
   navigator.connection?.addEventListener?.('change',trigger);
   return()=>{live=false;controls.current=null;clearTimeout(timer);clearInterval(interval);controller?.abort();document.removeEventListener('visibilitychange',onVisibility);window.removeEventListener('online',trigger);window.removeEventListener('offline',onOffline);navigator.connection?.removeEventListener?.('change',trigger);};
 },[]);
 useEffect(()=>{if(notice?.status!=='updated')return;const id=setTimeout(()=>setNotice(null),4500);return()=>clearTimeout(id);},[notice?.status]);
 if(!notice||dismissed)return null;
 const working=notice.status==='working',p=notice.progress;
 const percent=p?.total?Math.min(100,Math.floor((p.saved+(p.received||0))/p.total*100)):0;
 const button={border:0,borderRadius:8,padding:'5px 9px',background:'#dcefe5',color:'#17553d',fontWeight:750,cursor:'pointer',fontSize:12};
 const offer=notice.status==='offer';
 return <aside role="status" style={{position:'fixed',right:12,bottom:'max(12px, env(safe-area-inset-bottom))',maxWidth:'min(92vw,380px)',zIndex:10000,padding:'7px 10px',border:'1px solid #c6e4d2',borderRadius:12,background:'#f5fcf7',color:'#234b3d',boxShadow:'0 3px 12px #0001',fontFamily:'system-ui',fontSize:12,display:'flex',alignItems:'center',gap:7,flexWrap:'wrap'}}>
 {working?<><span>教材を保存中 {percent}%</span><progress value={percent} max={100} style={{width:60,height:7,accentColor:'#1b9c61'}}/><button type="button" style={button} onClick={()=>controls.current?.stop()}>停止</button></>:offer?<><span>Wi-Fi推奨 · 初回約358 MB</span><button type="button" style={button} onClick={()=>controls.current?.start()}>学習しながら保存</button></>:<span>{notice.status==='updated'?'教材を最新版に更新しました。':notice.status==='repair'?'保存済み教材を再確認してください。':notice.status==='paused'?'教材保存を一時停止しました。':'新しい教材が利用できます。'}</span>}
 {!working&&!offer&&notice.status!=='updated'&&<a href="/?completeLibrary=1" style={{color:'#216e57',fontWeight:700}}>教材設定</a>}
 {!working&&notice.status!=='updated'&&<button type="button" style={{...button,background:'transparent'}} onClick={()=>setDismissed(true)}>閉じる</button>}
 </aside>;
}
