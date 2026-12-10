import {createReadingSpeechController,createNaturalReadingController} from './powerOnSpeech.js';
export function appleMobile(n){return /iPad|iPhone|iPod/i.test(n?.userAgent||'')||(/Mac/.test(n?.platform||n?.userAgent||'')&&(n?.maxTouchPoints||0)>1);}
const KEY='vd_mission_mic_style_v1';
export function readMicStyle(host){try{const v=host.localStorage?.getItem(KEY);if(v==='natural'||v==='normal')return v;}catch{}return appleMobile(host.navigator)?'natural':'normal';}
export function saveMicStyle(host,style){try{host.localStorage?.setItem(KEY,style);}catch{}}
// Adapt PowerOn's automatic natural-end score to VocaDash's explicit end-button UX.
export function createPowerOnMissionSpeech({host,item,style,calculate,threshold=100,onPhase,onText,onStatus,onFinal}){
 let phase='idle',controller,disposed=false,starting=false,resetting=false,stopRequested=false,pending='',timer=null;
 const setPhase=p=>{phase=p;onPhase(p);};
 const clear=()=>{if(timer!==null){host.clearTimeout(timer);timer=null;}};
 const reset=(message)=>{clear();pending='';stopRequested=false;resetting=true;controller.cancel();resetting=false;setPhase('idle');if(message)onStatus(message);};
 const arm=ms=>{clear();timer=host.setTimeout(()=>reset('文字起こしの応答がありません。マイクを押して再挑戦するか、認識方式を変更してください。'),ms);};
 const deliver=()=>{const text=pending;pending='';clear();setPhase('idle');if(text){onText(text);onFinal(text);}};
 const create=style==='natural'?createNaturalReadingController:createReadingSpeechController;
 controller=create({host,calculate,getThreshold:()=>threshold,onChange:view=>{
  if(disposed||resetting||(starting&&view.phase==='idle'))return;
  onText(view.transcript||'');onStatus(view.status||'');
  if(view.phase==='idle'){clear();setPhase('idle');}
  else if(stopRequested){setPhase('stopping');}
  else if(view.phase==='scoring')setPhase('stopping');
  else if(view.signals?.ready)setPhase('listening');
  else setPhase('starting');
 },onScore:(_score,spoken,id)=>{
  if(disposed||resetting||id!==item.id||!spoken.trim())return;pending=spoken;clear();
  if(style==='natural'&&!stopRequested){setPhase('ready');onStatus('文字起こし完了。終了アイコンを押すと採点します。');}
  else deliver();
 }});
 controller.setItem(item);
 function start(){if(disposed||phase!=='idle')return false;pending='';stopRequested=false;onText('');starting=true;setPhase('starting');arm(style==='natural'?25000:45000);try{controller.begin();}finally{starting=false;}return true;}
 function stop(){if(disposed)return;if(phase==='ready'){deliver();return;}if(phase!=='listening')return;stopRequested=true;setPhase('stopping');arm(style==='natural'?15000:5000);controller.stop();}
 return {start,stop,getPhase:()=>phase,cancel:()=>reset('音読を中断しました。もう一度マイクを押してください。'),dispose(){disposed=true;clear();controller.cancel();}};
}
