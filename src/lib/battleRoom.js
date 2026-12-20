import {comboAward} from './battleCombo.js';
// Host-authoritative room state. No answer keys or choice history before reveal.
import {battleCharacter,characterName} from "./battleCharacters.js";
export const ROUND_MS=20000,MAX_PLAYERS=6;
const BONUS_POINTS=20;
const player=(id,name,characterId=null)=>({id,name,characterId,connected:true,score:0,correct:0,answeredCount:0,streak:0,bestStreak:0,comboPoints:0,ms:0,seat:0});
export function createRoom(code,name,hostId='host',hostMode='player',characterId=null){
 const mode=hostMode==='theater'?'theater':'player';
 if(characterId!==null&&!battleCharacter(characterId))throw Error('Invalid character');
 if(characterId)name=characterName(characterId);
 return {code,hostId,hostName:name,hostCharacterId:characterId,hostMode:mode,phase:'lobby',round:-1,questions:[],deadline:0,startedAt:0,players:mode==='player'?[player(hostId,name,characterId)]:[],answers:Object.create(null)};
}
export function joinRoom(room,id,name,characterId=null){
 if(room.phase!=='lobby'||id===room.hostId||room.players.length>=MAX_PLAYERS||room.players.some(p=>p.id===id))return false;
 if(characterId!==null&&!battleCharacter(characterId))return false;
 const clean=characterId?characterName(characterId,room.players):String(name||'').trim().slice(0,20);if(!clean)return false;
 const p=player(id,clean,characterId);p.seat=Array.from({length:MAX_PLAYERS},(_,i)=>i).find(i=>!room.players.some(v=>v.seat===i));room.players.push(p);return true;
}
export function leaveRoom(room,id){
 if(room.phase==='lobby')room.players=room.players.filter(p=>p.id!==id);
 else {const p=room.players.find(p=>p.id===id);if(p)p.connected=false;}
}
export function startRound(room,now=Date.now()){
 if(room.phase!=='lobby'&&room.phase!=='reveal')return false;
 if(room.phase==='lobby'&&(room.players.filter(p=>p.connected).length<2||!room.questions.length))return false;
 // A shared bonus opens only if at least one player answered the preceding question correctly.
 if(room.phase==='reveal'&&room.questions[room.round+1]?.bonus&&!Object.values(room.answers).some(a=>a.correct))room.questions.splice(room.round+1,1);
 room.round++;room.answers=Object.create(null);
 if(room.round>=room.questions.length){room.phase='finished';room.deadline=0;return true;}
 room.phase='question';room.startedAt=now;room.deadline=now+ROUND_MS;return true;
}
export function submitRound(room,id,round,choice,now=Date.now()){
 if(room.phase!=='question'||room.round!==round||now>=room.deadline||Object.hasOwn(room.answers,id)||!Number.isInteger(choice)||choice<0||choice>3)return false;
 const p=room.players.find(p=>p.id===id&&p.connected);if(!p)return false;
 const correct=choice===room.questions[round].correct,ms=Math.max(0,Math.min(ROUND_MS,now-room.startedAt));
 const basePoints=correct?(room.questions[round].bonus?BONUS_POINTS:1000+Math.floor(500*(ROUND_MS-ms)/ROUND_MS)):0;
 const combo=correct?comboAward(p.streak+1,true):0;
 room.answers[id]={choice,correct,ms,points:basePoints+combo,combo,basePoints};return true;
}
export function shouldReveal(room,now=Date.now()){
 return room.phase==='question'&&(now>=room.deadline||room.players.filter(p=>p.connected).every(p=>Object.hasOwn(room.answers,p.id)));
}
export function reveal(room){
 if(room.phase!=='question')return false;
 for(const p of room.players){const a=room.answers[p.id];if(a){p.answeredCount++;p.score+=a.points;p.comboPoints+=a.combo||0;p.correct+=Number(a.correct);if(a.correct)p.ms+=a.ms;}p.streak=a?.correct?p.streak+1:0;p.bestStreak=Math.max(p.bestStreak,p.streak);}
 room.phase='reveal';return true;
}
export function rankedPlayers(players){return [...players].sort((a,b)=>b.score-a.score||b.correct-a.correct||a.ms-b.ms||a.seat-b.seat);}
export function resultRows(players,total){
 const n=Math.max(0,total||0),rank=(p,key)=>1+players.filter(x=>x[key]>p[key]).length;
 return rankedPlayers(players).map(p=>({...p,pointRank:rank(p,'score'),accuracyRank:rank(p,'correct'),accuracy:n?100*p.correct/n:0,incorrect:Math.max(0,p.answeredCount-p.correct),unanswered:Math.max(0,n-p.answeredCount),avgCorrectMs:p.correct?p.ms/p.correct:null}));
}
export function publicRoom(room,recipient,now=Date.now()){
 const q=room.questions[room.round],revealed=room.phase==='reveal'||room.phase==='finished';
 const players=rankedPlayers(room.players).map(p=>({...p,answered:Object.hasOwn(room.answers,p.id),...(room.phase==='reveal'?{roundAnswer:room.answers[p.id]||null}: {})}));
 return {code:room.code,hostName:room.hostName,hostCharacterId:room.hostCharacterId,hostMode:room.hostMode,phase:room.phase,round:room.round,total:room.questions.length,remainingMs:Math.max(0,room.deadline-now),settings:room.settings||{},players,selfId:recipient,ownAnswer:revealed?room.answers[recipient]||null:null,question:q?{prompt:q.prompt,options:q.options,format:q.format,bonus:!!q.bonus,...(revealed?{correct:q.correct,meaning:q.meaning,word:q.word,...(q.example?{example:q.example,exampleJa:q.exampleJa,image:q.image}: {})}: {})}:null};
}
