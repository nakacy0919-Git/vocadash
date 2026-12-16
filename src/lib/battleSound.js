// Original synthesized game cues, no network downloads or music samples.
let context;
export function unlockBattleAudio(){
 try{const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;context??=new Audio();if(context.state==='suspended')context.resume().catch(()=>{});}catch{}
}
export function battleSound(kind){
 if(!context||context.state!=='running')return;
 if(kind==='victory'){
  // Original brass-like arpeggio and final major chord, synthesized locally.
  try{const now=context.currentTime,melody=[[0,523.25,.16],[.18,659.25,.16],[.36,783.99,.16],[.54,1046.50,.26],[.86,783.99,.13],[1.02,1046.50,.54]];
  for(const [offset,hz,duration] of [...melody,[1.02,523.25,.54],[1.02,659.25,.54],[1.02,783.99,.54]]){const t=now+offset,o=context.createOscillator(),g=context.createGain();o.type='triangle';o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.055,t+.025);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+duration+.02);}}catch{}return;
 }
 if(['combo3','combo5','combo10'].includes(kind)){
  const notes=kind==='combo3'?[523,659,784,1047]:kind==='combo5'?[523,659,784,1047,1319]:[392,523,659,784,1047,1319,1568];
  try{const now=context.currentTime,step=kind==='combo10'?.075:.085;
   notes.forEach((hz,i)=>{const t=now+i*step,o=context.createOscillator(),g=context.createGain();o.type=i===notes.length-1?'triangle':'sine';o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.055,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+.17);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+.19);});
   if(kind!=='combo3'){for(const hz of [523,659,784]){const t=now+(notes.length-1)*step,o=context.createOscillator(),g=context.createGain();o.type='triangle';o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.035,t+.02);g.gain.exponentialRampToValueAtTime(.001,t+.23);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+.25);}}
  }catch{}return;
 }
 if(kind==='synonymBonus'||kind==='antonymBonus'){
  const same=kind==='synonymBonus',tones=same?[[0,660],[.07,880],[.15,1047],[.15,1319]]:[[0,880],[.08,440],[.16,988],[.23,523]];
  try{const now=context.currentTime;for(const [offset,hz] of tones){const t=now+offset,o=context.createOscillator(),g=context.createGain();o.type=same?'sine':'triangle';o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.045,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+.13);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+.15);}}catch{}return;
 }
 const notes={join:[660,880],start:[392,523,659,784],tick:[560],answer:[740,988],correct:[523,659,784,1047],wrong:[392,330],combo:[659,784,988,1318],finish:[392,523,659,784,1047,1318],reveal:[440,660,880]}[kind]||[];
 try{const now=context.currentTime;notes.forEach((hz,i)=>{const o=context.createOscillator(),g=context.createGain(),t=now+i*(kind==='finish'?.10:.075),duration=kind==='tick'?.09:.19;o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(kind==='tick'?.035:.065,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+duration+.01);});}catch{}
}
