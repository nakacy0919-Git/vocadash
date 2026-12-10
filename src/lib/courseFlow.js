import {meaningRounds,readingRounds,wordDue,CHALLENGE_ROUNDS} from './courseMission.js';
export const BATCH_SIZE=5;
export const LEARNING_MODES=['quick','smart','mastery'];
export function pendingReading(order,marks){return order.filter(id=>meaningRounds(marks[id]||0)>readingRounds(marks[id]||0));}
export function nextBatchWord(order,marks,reviewAt,now,batch=false){
 const pending=pendingReading(order,marks);
 const ready=order.filter(id=>meaningRounds(marks[id]||0)===readingRounds(marks[id]||0)&&wordDue(marks[id]||0,reviewAt[id])<=now);
 if(pending.length&&(batch||pending.length>=BATCH_SIZE||!ready.length))return pending[0];
 // Prefer the earliest unfinished round; order still determines retries within it.
 return ready.reduce((best,id)=>best===undefined||readingRounds(marks[id]||0)<readingRounds(marks[best]||0)?id:best,undefined);
}
export function needsReading(mode,round,record,retry=false){
 if(mode==='mastery')return true;
 if(round===4)return true;
 if(mode==='quick'||round<2)return false;
 if(mode==='smart'&&round===3)return true;
 const evidence=record?.courseMission?.evidence||[];
 return retry||record?.memory?.lastGrade===1||evidence.some(x=>x&&(x.attempts>x.correct||(Number.isFinite(x.reading)&&x.reading<80)||(Number.isFinite(x.responseMs)&&x.responseMs>20000)));
}
export function readLearningMode(storage,unit=''){try{const mode=storage.getItem('vd-course-learning-mode:'+unit);if(LEARNING_MODES.includes(mode))return mode;}catch{}return 'smart';}
export function saveLearningMode(storage,mode,unit=''){if(LEARNING_MODES.includes(mode))try{storage.setItem('vd-course-learning-mode:'+unit,mode);}catch{}}
export function stableWordIndex(id){return Array.from(String(id)).reduce((n,c)=>(n*31+c.charCodeAt(0))>>>0,0);}
