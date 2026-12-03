// Original synthesized game cues, no network downloads or music samples.
let context;
export function unlockBattleAudio(){
 try{const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;if(!Audio)return;context??=new Audio();if(context.state==='suspended')context.resume().catch(()=>{});}catch{}
}
export function battleSound(kind){
 if(!context||context.state!=='running')return;
 const notes={join:[660,880],start:[392,523,659,784],tick:[560],answer:[740,988],correct:[523,659,784,1047],wrong:[392,330],combo:[659,784,988,1318],finish:[392,523,659,784,1047,1318],reveal:[440,660,880]}[kind]||[];
 try{const now=context.currentTime;notes.forEach((hz,i)=>{const o=context.createOscillator(),g=context.createGain(),t=now+i*(kind==='finish'?.10:.075),duration=kind==='tick'?.09:.19;o.type='sine';o.frequency.value=hz;g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(kind==='tick'?.035:.065,t+.012);g.gain.exponentialRampToValueAtTime(.001,t+duration);o.connect(g);g.connect(context.destination);o.start(t);o.stop(t+duration+.01);});}catch{}
}
