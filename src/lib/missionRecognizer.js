import {recognitionText} from './missionPresentation.js';
export function createMissionRecognizer({Speech,onPhase,onText,onFinal,onError,setTimer=setTimeout,clearTimer=clearTimeout}){
 let active=null,disposed=false,phase='idle';
 const change=p=>{phase=p;onPhase(p);};
 const valid=s=>!disposed&&active===s&&!!s;
 function detach(s){clearTimer(s.timer);s.r.onstart=s.r.onresult=s.r.onend=s.r.onerror=null;}
 function release(s){if(!valid(s))return false;detach(s);active=null;return true;}
 function fail(s,message){if(!release(s))return;change('idle');onError(message);}
 function finish(s){if(!valid(s))return;const final=s.final.trim();if(!final){fail(s,'音声を認識できませんでした。マイクを押してもう一度お試しください。');return;}release(s);onText(final);change('idle');onFinal(final);}
 function abortFallback(s){if(!valid(s))return;clearTimer(s.timer);s.stopping=true;s.aborting=true;s.error=s.error||'認識結果を確定できませんでした。もう一度音読してください。';s.timer=setTimer(()=>fail(s,s.error),1200);try{s.r.abort();}catch{fail(s,s.error);}}
 function stop(){const s=active;if(!valid(s)||s.stopping)return;if(s.ended){finish(s);return;}s.stopping=true;change('stopping');clearTimer(s.timer);s.timer=setTimer(()=>abortFallback(s),3500);try{s.r.stop();}catch{abortFallback(s);}}
 function start(){
  if(disposed||active||phase!=='idle')return false;onText('');
  if(!Speech){onError('このブラウザでは音声認識を利用できません。');return false;}
  let r;try{r=new Speech();}catch{onError('マイクを開始できません。もう一度お試しください。');return false;}
  const s={r,final:'',ended:false,stopping:false,aborting:false,error:'',timer:null};active=s;
  r.lang='en-US';r.continuous=false;r.interimResults=true;r.maxAlternatives=1;
  r.onstart=()=>{if(valid(s)&&!s.stopping)change('listening');};
  r.onresult=e=>{if(!valid(s)||s.ended||s.error)return;if(phase==='starting'&&!s.stopping)change('listening');const data=recognitionText(e.results);if(data.final)s.final=data.final;onText(data.text||s.final);};
  r.onerror=e=>{if(!valid(s)||s.aborting)return;s.error='音声認識エラー：'+e.error+'。マイクを押して再挑戦してください。';s.stopping=true;change('stopping');clearTimer(s.timer);s.timer=setTimer(()=>abortFallback(s),1500);};
  r.onend=()=>{if(!valid(s))return;s.ended=true;clearTimer(s.timer);if(s.error){fail(s,s.error);return;}if(s.stopping){finish(s);return;}if(!s.final.trim()){fail(s,'音声を認識できませんでした。マイクを押してもう一度お試しください。');return;}change('ready');};
  try{change('starting');s.timer=setTimer(()=>{if(valid(s))stop();},90000);r.start();return true;}catch{fail(s,'マイクを開始できません。少し待ってからもう一度お試しください。');return false;}
 }
 return {start,stop,getPhase:()=>phase,dispose(){disposed=true;const s=active;active=null;if(s){detach(s);if(!s.ended)try{s.r.abort();}catch{}}}};
}
