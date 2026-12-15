// One award per milestone, not every subsequent correct answer.
export function comboAward(streak,online=false){
 if(!Number.isInteger(streak)||streak<3)return 0;
 const points=streak===3?10:streak===5?20:streak>=10&&streak%5===0?50:0;
 return online?({10:500,20:1000,50:2000}[points]||0):points;
}
export const comboTitle=streak=>streak>=10?'MEGA COMBO':streak>=5?'SUPER COMBO':'COMBO';
export const comboSound=streak=>streak>=10?'combo10':streak>=5?'combo5':'combo3';
