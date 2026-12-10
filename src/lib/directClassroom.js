export const CLASSROOM_ORIGIN='https://cc.pic-speak-story.com';
export function assignmentMatchesUnit(a,course,unit){return !!course&&!!unit&&a?.course_id===course&&(a.unit_id===unit||(Array.isArray(a.unit_ids)&&a.unit_ids.includes(unit)));}
export function createDirectClassroomTransport(host,nonce){const url=new URL('/vocadash-connect.html',CLASSROOM_ORIGIN);url.searchParams.set('nonce',nonce);const popup=host.open(url.href,'_blank');if(!popup)return null;return {kind:'popup',focus:()=>{try{popup.focus();}catch{}},accept:e=>e.origin===CLASSROOM_ORIGIN&&e.source===popup&&e.data?.nonce===nonce,send:d=>{if(!popup.closed)popup.postMessage({...d,nonce},CLASSROOM_ORIGIN);},closed:()=>popup.closed,close:()=>{if(!popup.closed)popup.close();}};}

// A local hint is not an authentication credential and never grants access.
export const CLASSROOM_LINK_HINT='vd-classroom-linked-v1';
export function rememberClassroom(storage){try{storage.setItem(CLASSROOM_LINK_HINT,'1');}catch{}}
export function hasClassroomLink(storage){try{return storage.getItem(CLASSROOM_LINK_HINT)==='1';}catch{return false;}}
export function forgetClassroom(storage){try{storage.removeItem(CLASSROOM_LINK_HINT);}catch{}}
export function createEmbeddedClassroomTransport(host,nonce){const doc=host.document,url=new URL('/vocadash-connect.html',CLASSROOM_ORIGIN);url.searchParams.set('nonce',nonce);url.searchParams.set('embed','1');const frame=doc.createElement('iframe');frame.title='Classroom session connection';frame.hidden=true;frame.setAttribute('aria-hidden','true');frame.setAttribute('referrerpolicy','no-referrer');frame.src=url.href;doc.body.append(frame);let closed=false;return {kind:'embedded',accept:e=>!closed&&e.origin===CLASSROOM_ORIGIN&&e.source===frame.contentWindow&&e.data?.nonce===nonce,send:d=>{if(!closed)frame.contentWindow?.postMessage({...d,nonce},CLASSROOM_ORIGIN);},closed:()=>closed,close:()=>{closed=true;frame.remove();}};}
