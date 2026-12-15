import {normalize,shuffle} from './quiz/engine.js';
const key=q=>normalize(q?.word||q?.headword||q?.senseId||'');
// Same vocabulary bank and number of bonus opportunities for each player.
// Split balanced bonus/no-bonus streams, then exchange halves in the second lap.
export function pairedDecks(bank,random=Math.random){
 const yes=shuffle(bank.filter(q=>q.bonusQuestion),random),no=shuffle(bank.filter(q=>!q.bonusQuestion),random);
 const halves=[[],[]];for(const stream of [yes,no])stream.forEach((q,i)=>halves[i%2].push(q));
 const mix=rows=>{const y=rows.filter(q=>q.bonusQuestion),n=rows.filter(q=>!q.bonusQuestion),out=[];let i=0,j=0;while(i<n.length||j<y.length){if(i<n.length)out.push(n[i++]);if(j<y.length)out.push(y[j++]);if(i<n.length)out.push(n[i++]);}return out;};
 const a=mix(halves[0]),b=mix(halves[1]);
 const clone=q=>({...q,options:shuffle(q.options,random),bonusQuestion:q.bonusQuestion?{...q.bonusQuestion,options:shuffle(q.bonusQuestion.options,random)}:null});
 return [[...a,...b].map(clone),[...b,...a].map(clone)];
}
export function avoidOpponent(deck,index,opponent,recent=[]){
 const current=deck[index];if(!current)return deck;
 const blocked=new Set([key(opponent),...recent].filter(Boolean));if(!blocked.has(key(current)))return deck;
 // Prefer an equivalent bonus opportunity, and preserve every question exactly once.
 let next=deck.findIndex((q,i)=>i>index&&!blocked.has(key(q))&&!!q.bonusQuestion===!!current.bonusQuestion);
 if(next<0)next=deck.findIndex((q,i)=>i>index&&key(q)!==key(opponent)&&!!q.bonusQuestion===!!current.bonusQuestion);
 if(next<0)next=deck.findIndex((q,i)=>i>index&&key(q)!==key(opponent));
 if(next<0)return deck;
 const result=[...deck];[result[index],result[next]]=[result[next],result[index]];return result;
}
export const questionWordKey=key;
