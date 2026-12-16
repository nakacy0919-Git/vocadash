import test from 'node:test';
import assert from 'node:assert/strict';
import {estimateR2,estimateDelivery} from './library-r2-budget.mjs';
test('budget includes shared storage and origin reads, not free egress as a blanket guarantee',()=>{
 const base=estimateR2();assert.equal(base.installReads,1700000);assert.equal(base.checks,3000000);assert.equal(base.reads,4700000);assert.equal(base.withinStandardFreeTier,true);
 assert.equal(estimateR2({otherReads:6000000}).withinStandardFreeTier,false);
 assert.equal(estimateR2({otherStorageGB:10}).withinStandardFreeTier,false);
 assert.equal(estimateR2({newUsers:3000000}).withinStandardFreeTier,false);
});

test('direct CDN avoids Worker limits and only immutable traffic gets assumed cache hits',()=>{
 const direct=estimateDelivery({dailyNew:1000,immutableHitRate:.9});
 assert.equal(direct.pointerDaily,101000);
 assert.equal(direct.immutableDaily,18000);
 assert.equal(direct.monthlyR2Reads,3084000);
 assert.equal(direct.dailyWorkerRequests,0);
 const worker=estimateDelivery({dailyNew:1000,immutableHitRate:1,delivery:'worker'});
 assert.equal(worker.dailyWorkerRequests,119000);
 assert.equal(worker.withinWorkersFreeTier,false);
 assert.equal(estimateDelivery({dailyNew:100000}).withinR2ReadFreeTier,false);
 assert.throws(()=>estimateDelivery({immutableHitRate:1.1}));
 assert.throws(()=>estimateDelivery({dailyNew:-1}));
});
