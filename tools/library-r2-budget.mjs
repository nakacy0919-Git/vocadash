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
if(process.argv[1]?.endsWith('library-r2-budget.mjs'))console.log(JSON.stringify(estimateR2(process.argv[2]?JSON.parse(process.argv[2]):{}),null,2));
