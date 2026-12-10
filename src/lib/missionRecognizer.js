import {recognitionText} from './missionPresentation.js';
export function isAppleMobile(navigator){
 return /iPad|iPhone|iPod/i.test(navigator?.userAgent||'')||(navigator?.platform==='MacIntel'&&navigator?.maxTouchPoints>1);
}
// Apple mobile workaround: a brief audible prompt followed by a single utterance;
// let the browser end the recognition naturally rather than cutting its audio session.
export function createMissionRecognizer({Speech,onPhase,onText,onFinal,onError,onSignal=()=>{},naturalEnd=false,prepare=null,setTimer=setTimeout,clearTimer=clearTimeout}){
 let active=null,disposed=false,phase='idle';
 const change=p=>{phase=p;onPhase(p);};
 const valid=s=>!disposed&&active===s&&!!s;
 function detach(s){clearTimer(s.timer);s.r.onstart=s.r.onaudiostart=s.r.onspeechstart=s.r.onresult=s.r.onend=s.r.onerror=null;}
 function release(s){if(!valid(s))return false;detach(s);active=null;return true;}
 function fail(s,message){if(!release(s))return;change('idle');onError(message);}
 const empty='音声を認識できませんでした。マイクを押して再挑戦してください。';
 const stalled='音声認識から応答がありません。マイク設定を確認してください。iPadではChromeを完全終了して開き直すと復旧する場合があります。';
 function finish(s){if(!valid(s))return;const final=s.final.trim();if(!final){fail(s,empty);return;}release(s);onText(final);change('idle');onFinal(final);}
 function abortFallback(s){if(!valid(s))return;clearTimer(s.timer);s.stopping=true;s.aborting=true;s.error=s.error||stalled;s.timer=setTimer(()=>fail(s,s.error),1200);try{s.r.abort();}catch{fail(s,s.error);}}
 function arm(s,ms){clearTimer(s.timer);s.timer=setTimer(()=>{if(!valid(s))return;onSignal('timeout');abortFallback(s);},ms);}
 function stop(){const s=active;if(!valid(s)||s.stopping||!s.started)return;if(s.ended){finish(s);return;}s.stopping=true;change('stopping');clearTimer(s.timer);
  if(naturalEnd){onSignal('waiting-end');arm(s,12000);return;}
  s.timer=setTimer(()=>abortFallback(s),3500);try{s.r.stop();}catch{abortFallback(s);}
 }
 function start(){
  if(disposed||active||phase!=='idle')return false;onText('');
  if(!Speech){onError('このブラウザでは音声認識を利用できません。');return false;}
  let r;try{r=new Speech();}catch{onError('マイクを開始できません。もう一度お試しください。');return false;}
  const s={r,final:'',ended:false,stopping:false,aborting:false,error:'',timer:null,started:false,heard:false};active=s;
  r.lang='en-US';r.continuous=false;r.interimResults=true;r.maxAlternatives=1;
  r.onstart=()=>{if(valid(s)&&!s.stopping){change('listening');onSignal('started');}};
  r.onaudiostart=()=>{if(valid(s))onSignal('audio');};
  r.onspeechstart=()=>{if(valid(s)){onSignal('speech');if(!s.stopping)arm(s,25000);}};
  r.onresult=e=>{if(!valid(s)||s.ended||s.error)return;if(phase==='starting'&&!s.stopping)change('listening');const data=recognitionText(e.results);if(data.final)s.final=data.final;if(data.text){s.heard=true;onSignal('result');}onText(data.text||s.final);if(!s.stopping)arm(s,25000);};
  r.onerror=e=>{if(!valid(s)||s.aborting)return;s.error='音声認識エラー：'+(e.error||'unknown')+'。マイクを押して再挑戦してください。';s.stopping=true;change('stopping');clearTimer(s.timer);s.timer=setTimer(()=>abortFallback(s),1500);};
  r.onend=()=>{if(!valid(s))return;s.ended=true;clearTimer(s.timer);if(s.error){fail(s,s.error);return;}if(s.stopping){finish(s);return;}if(!s.final.trim()){fail(s,empty);return;}change('ready');};
  function begin(){if(!valid(s)||s.started)return;s.started=true;try{arm(s,12000);r.start();}catch{fail(s,'マイクを開始できません。少し待ってからもう一度お試しください。');}}
  change('starting');
  if(prepare){s.timer=setTimer(()=>{if(valid(s)&&!s.started)fail(s,'開始音声を再生できませんでした。もう一度お試しください。');},10000);try{prepare(begin,()=>{if(valid(s)&&!s.started)fail(s,'開始音声を再生できませんでした。もう一度お試しください。');});}catch{fail(s,'マイクの準備に失敗しました。');}}
  else begin();
  return true;
 }
 return {start,stop,getPhase:()=>phase,dispose(){disposed=true;const s=active;active=null;if(s){detach(s);if(s.started&&!s.ended)try{s.r.abort();}catch{}}}};
}
