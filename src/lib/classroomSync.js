// Client-side batching; server remains authoritative and validates all writes.
export const syncInterval=(random=Math.random())=>60000+Math.floor(Math.max(0,Math.min(1,random))*15000);
export const syncRetryDelay=(failures,random=Math.random())=>failures>=1&&failures<=3?15000*2**(failures-1)+Math.floor(Math.max(0,Math.min(1,random))*5000):null;
export const changedMarks=(ids,local,confirmed)=>Object.fromEntries(ids.filter(id=>(local[id]||0)>(confirmed[id]||0)).map(id=>[id,local[id]]));
const key=scope=>typeof scope==='string'&&/^[a-f0-9]{64}$/.test(scope)?'vd-pending-v1:'+scope:null;
const markSet=new Set([1,3,5,7,9,11,13,15]);
export function readSyncDraft(storage,scope,ids,now=Date.now()){
 const k=key(scope);if(!k)return null;
 try{const raw=storage.getItem(k);if(!raw||raw.length>150000)return null;const d=JSON.parse(raw),a=d?.accuracy;
 if(!Number.isFinite(d?.at)||d.at>now||now-d.at>86400000||!a||typeof a.session!=='string'||!/^[0-9a-f-]{36}$/i.test(a.session)||!Number.isInteger(a.count)||a.count<0||a.count>100000||!Number.isInteger(a.sum)||a.sum<0||a.sum>a.count*100||!d.marks||typeof d.marks!=='object'||Array.isArray(d.marks))return null;
 const marks=Object.fromEntries(ids.filter(id=>markSet.has(d.marks[id])).map(id=>[id,d.marks[id]]));
 const reviewAt=Object.fromEntries(ids.filter(id=>marks[id]&&Number.isFinite(d.reviewAt?.[id])&&d.reviewAt[id]>=0&&d.reviewAt[id]<=now).map(id=>[id,d.reviewAt[id]]));
 return {marks,reviewAt,accuracy:a};
 }catch{return null;}
}
export function writeSyncDraft(storage,scope,draft){const k=key(scope);if(!k)return false;try{if(draft)storage.setItem(k,JSON.stringify({...draft,at:Date.now()}));else storage.removeItem(k);return true;}catch{return false;}}
export function mergeMarks(ids,local,server){return Object.fromEntries(ids.filter(id=>Math.max(local[id]||0,server[id]||0)>0).map(id=>[id,Math.max(local[id]||0,server[id]||0)]));}
