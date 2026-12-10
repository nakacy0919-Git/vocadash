export const CLASSROOM_ORIGIN='https://cc.pic-speak-story.com';
export function assignmentMatchesUnit(a,course,unit){return !!course&&!!unit&&a?.course_id===course&&(a.unit_id===unit||(Array.isArray(a.unit_ids)&&a.unit_ids.includes(unit)));}
export function createDirectClassroomTransport(host,nonce){const url=new URL('/vocadash-connect.html',CLASSROOM_ORIGIN);url.searchParams.set('nonce',nonce);const popup=host.open(url.href,'_blank');if(!popup)return null;return {kind:'popup',focus:()=>{try{popup.focus();}catch{}},accept:e=>e.origin===CLASSROOM_ORIGIN&&e.source===popup&&e.data?.nonce===nonce,send:d=>{if(!popup.closed)popup.postMessage({...d,nonce},CLASSROOM_ORIGIN);},closed:()=>popup.closed,close:()=>{if(!popup.closed)popup.close();}};}

// A local hint is not an authentication credential and never grants access.
export const CLASSROOM_LINK_HINT='vd-classroom-linked-v1';
export function rememberClassroom(storage){try{storage.setItem(CLASSROOM_LINK_HINT,'1');}catch{}}
export function hasClassroomLink(storage){try{return storage.getItem(CLASSROOM_LINK_HINT)==='1';}catch{return false;}}
export function forgetClassroom(storage){try{storage.removeItem(CLASSROOM_LINK_HINT);}catch{}}
export function createEmbeddedClassroomTransport(host,nonce){const doc=host.document,url=new URL('/vocadash-connect.html',CLASSROOM_ORIGIN);url.searchParams.set('nonce',nonce);url.searchParams.set('embed','1');const frame=doc.createElement('iframe');frame.title='Classroom session connection';frame.hidden=true;frame.setAttribute('aria-hidden','true');frame.setAttribute('referrerpolicy','no-referrer');frame.src=url.href;doc.body.append(frame);let closed=false;return {kind:'embedded',accept:e=>!closed&&e.origin===CLASSROOM_ORIGIN&&e.source===frame.contentWindow&&e.data?.nonce===nonce,send:d=>{if(!closed)frame.contentWindow?.postMessage({...d,nonce},CLASSROOM_ORIGIN);},closed:()=>closed,close:()=>{closed=true;frame.remove();}};}

export function assignmentCardState(a,now=Date.now()){
 const total=Math.max(0,Number(a.word_count)||0)*4,complete=Math.max(0,Number(a.progress?.challenge_complete_count)||0),pct=total?Math.min(100,Math.floor(complete*100/total)):0;
 const done=total>0&&complete>=total,late=now>Date.parse(a.due_at),started=Number(a.progress?.challenge_meaning_count||0)>0||complete>0;
 const due=Number.isFinite(a.nextReviewAt)?a.nextReviewAt:null;
 const ready=!done&&!late&&(Number(a.ready)>0||due!==null&&due<=now||!started);
 return {pct,done,late,started,ready,due,group:done?'done':late?'late':'active'};
}
export function sortClassroomAssignments(items,now=Date.now()){
 const rank={active:0,done:1,late:2};return [...items].sort((a,b)=>rank[assignmentCardState(a,now).group]-rank[assignmentCardState(b,now).group]||Date.parse(a.due_at)-Date.parse(b.due_at)||String(a.id).localeCompare(String(b.id)));
}
// Badge counts are fetched once on home entry, after the existing connection hint.
// No student data or stale count is stored locally.
export function requestClassroomBadge(host,onResult){
 let link,timer,closed=false,request=null;
 function stop(){if(closed)return;closed=true;clearTimeout(timer);host.removeEventListener('message',receive);link?.close();}
 function finish(value){stop();onResult(value);}
 function receive(e){if(closed||!link?.accept(e))return;const d=e.data;
  if(d.type==='vd-direct-login'||d.type==='vd-direct-error'){finish(null);return;}
  if(d.type==='vd-direct-ready'&&!request){request=host.crypto.randomUUID();link.send({type:'vd-direct-summary',request});}
  if(d.type==='vd-direct-reply'&&request&&d.request===request){finish(d.ok&&Number.isInteger(d.unfinished)&&d.unfinished>=0?{count:d.unfinished,truncated:!!d.truncated}:null);}
 }
 try{host.addEventListener('message',receive);link=createEmbeddedClassroomTransport(host,host.crypto.randomUUID());timer=setTimeout(()=>finish(null),10000);}catch{finish(null);}
 return stop;
}
