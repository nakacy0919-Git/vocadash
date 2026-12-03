// Pinned, integrity-checked PeerJS browser client. The public PeerJS Cloud is
// used only for signaling / ICE; the host browser holds the ephemeral game.
let loader;
export function loadPeer(){
 if(globalThis.Peer)return Promise.resolve(globalThis.Peer);
 if(loader)return loader;
 loader=new Promise((resolve,reject)=>{
  const el=document.createElement('script');
  el.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
  el.integrity='sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';
  el.crossOrigin='anonymous';el.async=true;
  const timeout=setTimeout(()=>{el.remove();reject(new Error('通信ライブラリの読み込みがタイムアウトしました。'));},12000);
  el.onload=()=>{clearTimeout(timeout);globalThis.Peer?resolve(globalThis.Peer):reject(new Error('通信ライブラリを利用できません。'));};
  el.onerror=()=>{clearTimeout(timeout);el.remove();reject(new Error('通信ライブラリに接続できません。'));};
  document.head.appendChild(el);
 }).catch(e=>{loader=null;throw e;});
 return loader;
}
export function roomCode(){
 const chars='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';const bytes=crypto.getRandomValues(new Uint8Array(8));
 return Array.from(bytes,n=>chars[n%chars.length]).join('');
}
export const peerRoomId=code=>'vocadash-battle-v1-'+code.toUpperCase();
