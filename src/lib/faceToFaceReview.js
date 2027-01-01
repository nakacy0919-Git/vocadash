import {normalize} from './quiz/engine.js';

export const emptyPostBattle=()=>({view:'score',index:0,feedback:null,autoPuzzleDismissed:false});
export const isPerfectPlayer=p=>p.correct>0&&p.wrong.length===0;
export const canPlayPuzzle=p=>isPerfectPlayer(p)||(p.wrong.length>0&&p.post.index>=p.wrong.length);
export function reviewChoices(q,index){
 const offset=(index%Math.max(1,q.options.length-1))+1;
 return [...q.options.slice(offset),...q.options.slice(0,offset)];
}
// The finished battle's learning activity is separate from scores and statistics.
export function reducePostBattle(players,action){
 const i=action.player,p=players[i];
 if(!p)return players;
 const post=p.post;
 let next=post;
 switch(action.type){
  case 'post-open-review':
   if(!p.wrong.length)return players;
   next={...post,view:'review'};
   break;
  case 'post-open-puzzle':
   if(!canPlayPuzzle(p))return players;
   next={...post,view:'puzzle'};
   break;
  case 'post-score':
   next={...post,view:'score',autoPuzzleDismissed:post.autoPuzzleDismissed||post.view==='puzzle'};
   break;
  case 'post-answer': {
   const q=p.wrong[post.index]?.q;
   if(post.view!=='review'||post.feedback||!q||action.id!==q.id||!q.options.includes(action.value))return players;
   next={...post,feedback:{value:action.value,correct:q.answers.some(a=>normalize(a)===normalize(action.value))}};
   break;
  }
  case 'post-next':
   if(post.view!=='review'||!post.feedback)return players;
   next={...post,index:post.index+Number(post.feedback.correct),feedback:null};
   break;
  default:return players;
 }
 return players.map((v,j)=>{
  if(j===i)return {...v,post:next};
  if(action.type==='post-open-review'&&post.index<p.wrong.length&&isPerfectPlayer(v)&&v.post.view==='score'&&!v.post.autoPuzzleDismissed)
   return {...v,post:{...v.post,view:'puzzle'}};
  return v;
 });
}
