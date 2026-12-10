// Original, short synthesized feedback. No audio asset, request or shared mic context.
export function playCorrectChime(host=globalThis){
 let context,closed=false;
 const stop=()=>{if(closed)return;closed=true;try{const p=context?.close();p?.catch?.(()=>{});}catch{}};
 try{
  const Audio=host.AudioContext||host.webkitAudioContext;if(!Audio)return stop;
  context=new Audio();
  const resumed=context.resume();resumed?.catch?.(stop);
  const now=context.currentTime+.015;
  const notes=[523.25,659.25,783.99,1046.5];
  notes.forEach((freq,i)=>{
   const start=now+i*.075,osc=context.createOscillator(),gain=context.createGain();
   osc.type='sine';osc.frequency.value=freq;
   gain.gain.setValueAtTime(.0001,start);
   gain.gain.exponentialRampToValueAtTime(i===3?.045:.065,start+.018);
   gain.gain.exponentialRampToValueAtTime(.0001,start+.22);
   osc.connect(gain);gain.connect(context.destination);
   if(i===notes.length-1)osc.onended=stop;
   osc.start(start);osc.stop(start+.235);
  });
 }catch{stop();}
 return stop;
}
