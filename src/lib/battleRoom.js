// Host-authoritative local room state. No answer keys are sent before reveal.
export const ROUND_MS=20000,MAX_PLAYERS=6;
export function createRoom(code,name,hostId='host'){
 return {code,hostId,phase:'lobby',round:-1,questions:[],deadline:0,startedAt:0,players:[{id:hostId,name,connected:true,score:0,correct:0,ms:0}],answers:{}};
}
export function joinRoom(room,id,name){
 if(room.phase!=='lobby'||room.players.length>=MAX_PLAYERS||room.players.some(p=>p.id===id))return false;
 const clean=String(name||'').trim().slice(0,20);if(!clean)return false;
 room.players.push({id,name:clean,connected:true,score:0,correct:0,ms:0});return true;
}
export function leaveRoom(room,id){
 if(room.phase==='lobby')room.players=room.players.filter(p=>p.id!==id);
 else {const p=room.players.find(p=>p.id===id);if(p)p.connected=false;}
}
export function startRound(room,now=Date.now()){
 if(room.phase!=='lobby'&&room.phase!=='reveal')return false;
 if(room.phase==='lobby'&&(room.players.filter(p=>p.connected).length<2||!room.questions.length))return false;
 room.round++;room.answers={};
 if(room.round>=room.questions.length){room.phase='finished';room.deadline=0;return true;}
 room.phase='question';room.startedAt=now;room.deadline=now+ROUND_MS;return true;
}
export function submitRound(room,id,round,choice,now=Date.now()){
 if(room.phase!=='question'||room.round!==round||now>room.deadline||Object.hasOwn(room.answers,id)||!Number.isInteger(choice)||choice<0||choice>3)return false;
 const player=room.players.find(p=>p.id===id&&p.connected);if(!player)return false;
 const correct=choice===room.questions[round].correct,ms=Math.max(0,Math.min(ROUND_MS,now-room.startedAt));
 const points=correct?1000+Math.floor(500*(ROUND_MS-ms)/ROUND_MS):0;
 room.answers[id]={choice,correct,ms,points};player.score+=points;player.correct+=Number(correct);if(correct)player.ms+=ms;
 return true;
}
export function shouldReveal(room,now=Date.now()){
 return room.phase==='question'&&(now>=room.deadline||room.players.filter(p=>p.connected).every(p=>Object.hasOwn(room.answers,p.id)));
}
export function reveal(room){if(room.phase!=='question')return false;room.phase='reveal';return true;}
export function rankedPlayers(players){return [...players].sort((a,b)=>b.score-a.score||b.correct-a.correct||a.ms-b.ms||a.name.localeCompare(b.name));}
export function publicRoom(room,recipient,now=Date.now()){
 const q=room.questions[room.round],revealed=room.phase==='reveal'||room.phase==='finished';
 const visiblePlayers=room.players.map(p=>{const a=room.answers[p.id];return {...p,score:p.score-(room.phase==='question'?(a?.points||0):0),correct:p.correct-(room.phase==='question'?Number(!!a?.correct):0),ms:p.ms-(room.phase==='question'&&a?.correct?a.ms:0),answered:!!a};});
 return {code:room.code,phase:room.phase,round:room.round,total:room.questions.length,remainingMs:Math.max(0,room.deadline-now),settings:room.settings||{},players:rankedPlayers(visiblePlayers),selfId:recipient,ownAnswer:revealed?room.answers[recipient]||null:null,question:q?{prompt:q.prompt,options:q.options,format:q.format,...(revealed?{correct:q.correct,meaning:q.meaning,word:q.word}: {})}:null};
}
