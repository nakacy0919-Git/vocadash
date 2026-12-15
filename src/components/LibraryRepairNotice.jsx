import React,{useEffect,useState} from 'react';
export default function LibraryRepairNotice(){
 const [missing,setMissing]=useState(false);
 useEffect(()=>{
   if(!navigator.serviceWorker)return;
   const listen=event=>{if(event.data?.type==='VOCADASH_LIBRARY_REPAIR'&&event.source===navigator.serviceWorker.controller)setMissing(true);};
   navigator.serviceWorker.addEventListener('message',listen);
   return()=>navigator.serviceWorker.removeEventListener('message',listen);
 },[]);
 if(!missing)return null;
 return <aside role="status" style={{position:'fixed',left:'50%',bottom:18,transform:'translateX(-50%)',width:'min(92vw,520px)',boxSizing:'border-box',zIndex:10001,padding:'14px 18px',border:'1px solid #c5a765',borderRadius:14,background:'#fff9e9',color:'#493e28',boxShadow:'0 6px 24px #0002',fontFamily:'system-ui',fontSize:14}}>
  保存済み教材の一部が見つかりません。<a style={{fontWeight:700,color:'#245e50'}} href="/?completeLibrary=1">教材を再保存</a> <button type="button" onClick={()=>setMissing(false)} style={{marginLeft:8}}>閉じる</button>
 </aside>;
}
