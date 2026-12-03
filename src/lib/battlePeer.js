// Pinned PeerJS client; use the same explicit signaling endpoint on all devices.
let loader;
export function loadPeer(){
 if(globalThis.Peer)return Promise.resolve(globalThis.Peer);
 if(loader)return loader;
 loader=new Promise((resolve,reject)=>{
  const el=document.createElement('script');
  el.src='https://cdn.jsdelivr.net/npm/peerjs@1.5.5/dist/peerjs.min.js';
  el.integrity='sha384-x0YgkOr/3UOZP2CRDxGW9e0Q+2Qjyr3uJrm4xU32Y7ZCNAo7Cc7bjhrZMi/dwczu';
  el.crossOrigin='anonymous';el.async=true;
  const timeout=setTimeout(()=>{el.remove();reject(new Error('通信ライブラリを読み込めません。'));},12000);
  el.onload=()=>{clearTimeout(timeout);globalThis.Peer?resolve(globalThis.Peer):reject(new Error('通信ライブラリを利用できません。'));};
  el.onerror=()=>{clearTimeout(timeout);el.remove();reject(new Error('通信ライブラリに接続できません。'));};
  document.head.appendChild(el);
 }).catch(e=>{loader=null;throw e;});
 return loader;
}
export const PIN_LENGTH=6;
export const normalizePin=value=>String(value??'').normalize('NFKC').replace(/[^0-9]/g,'').slice(0,PIN_LENGTH);
export const validPin=value=>/^[0-9]{6}$/.test(value);
export function roomCode(random=globalThis.crypto){
 const x=new Uint32Array(1),limit=Math.floor(0x100000000/1000000)*1000000;
 do{random.getRandomValues(x);}while(x[0]>=limit);
 return String(x[0]%1000000).padStart(PIN_LENGTH,'0');
}
export function peerRoomId(pin){
 if(!validPin(pin))throw new Error('Invalid room PIN');
 return 'vocadash-battle-v3-'+pin;
}
// Preserve the library's default ICE configuration. TURN is optional and must
// be separately provisioned; no public relay credentials are embedded.
export function peerOptions(Peer){
 return {host:'0.peerjs.com',port:443,path:'/',key:'peerjs',secure:true,debug:0,pingInterval:5000};
}
export function connectionError(stage,error){
 const type=error?.type||'';
 if(type==='peer-unavailable')return 'ルームが見つかりません。ホストと同じ最新版を開き、6桁の番号を確認してください。';
 if(type==='unavailable-id')return 'ルーム番号が重複しました。再作成してください。';
 if(stage==='signaling'||type==='network'||type==='server-error'||type==='socket-error'||type==='socket-closed')return '接続仲介サーバーに接続できません。インターネット接続を確認してください。';
 if(stage==='channel'||type==='webrtc')return '端末間通信を確立できませんでした。別の回線を試すか、学校の通信制限を確認してください。';
 if(stage==='admission')return 'ホストへの通信は接続できましたが、参加確認が届きません。ルームを作り直すか再参加してください。';
 return '接続できませんでした。もう一度参加してください。';
}
