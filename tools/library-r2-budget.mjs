// Conservative origin-operation estimate (no CDN hits assumed).
export function estimateR2({packs=15,newUsers=100000,dailyInstalled=100000,days=30,updatedUsers=0,deltaPacks=1,extraReads=0,otherReads=0,storageGB=.4,otherStorageGB=0,writes=0,otherWrites=0}={}){
 const numbers=[packs,newUsers,dailyInstalled,days,updatedUsers,deltaPacks,extraReads,otherReads,storageGB,otherStorageGB,writes,otherWrites];
 if(numbers.some(n=>!Number.isFinite(n)||n<0))throw Error('Invalid usage input');
 const installReads=newUsers*(packs+2),checks=dailyInstalled*days,updateReads=updatedUsers*(1+deltaPacks);
 const reads=installReads+checks+updateReads+extraReads+otherReads;
 const storage=storageGB+otherStorageGB,operationsA=writes+otherWrites;
 return {installReads,checks,updateReads,reads,storageGB:storage,operationsA,
  remainingReads:10000000-reads,remainingStorageGB:10-storage,remainingWrites:1000000-operationsA,
  withinStandardFreeTier:reads<=10000000&&storage<=10&&operationsA<=1000000};
}

/** Forecast only; immutable hit rates must come from real CDN metrics, not assumptions.
 * Direct R2 custom domain avoids invoking Workers for bulk reads.
 * Pointer reads bypass CDN for publication safety. Other traffic is conservatively uncached.
 */
export function estimateDelivery({dailyInstalled=100000,dailyNew=3334,days=30,mediaPacks=15,shellPacks=2,
 dailyUpdates=0,deltaPacks=1,immutableHitRate=0,extraDailyReads=0,otherMonthlyR2Reads=0,
 otherDailyWorkerRequests=0,delivery='direct'}={}){
 const counts=[dailyInstalled,dailyNew,days,mediaPacks,shellPacks,dailyUpdates,deltaPacks,extraDailyReads,otherMonthlyR2Reads,otherDailyWorkerRequests];
 if(counts.some(n=>!Number.isSafeInteger(n)||n<0)||days===0||!Number.isFinite(immutableHitRate)||immutableHitRate<0||immutableHitRate>1||!['direct','worker'].includes(delivery))throw Error('Invalid delivery forecast');
 const pointerDaily=dailyInstalled+dailyNew;
 const immutableDaily=dailyNew*(1+mediaPacks+shellPacks)+dailyUpdates*(1+deltaPacks);
 const dailyRequests=pointerDaily+immutableDaily+extraDailyReads;
 const monthlyR2Reads=Math.ceil(days*(pointerDaily+immutableDaily*(1-immutableHitRate)+extraDailyReads))+otherMonthlyR2Reads;
 // Assume every request invokes a Worker in pilot mode, even cache hits.
 const dailyWorkerRequests=otherDailyWorkerRequests+(delivery==='worker'?dailyRequests:0);
 return {pointerDaily,immutableDaily,dailyRequests,monthlyR2Reads,dailyWorkerRequests,
  withinR2ReadFreeTier:monthlyR2Reads<=10000000,withinWorkersFreeTier:dailyWorkerRequests<=100000,
  note:'Read/request forecast only; storage, writes, retries, peak traffic and shared account usage need separate measurement.'};
}

if(process.argv[1]?.endsWith('library-r2-budget.mjs'))console.log(JSON.stringify((process.argv[2]==='--delivery'?estimateDelivery(process.argv[3]?JSON.parse(process.argv[3]):{}):estimateR2(process.argv[2]?JSON.parse(process.argv[2]):{})),null,2));
