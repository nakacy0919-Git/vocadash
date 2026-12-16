import test from 'node:test';
import assert from 'node:assert/strict';
import {estimateR2} from './library-r2-budget.mjs';
test('budget includes shared storage and origin reads, not free egress as a blanket guarantee',()=>{
 const base=estimateR2();assert.equal(base.installReads,1700000);assert.equal(base.checks,3000000);assert.equal(base.reads,4700000);assert.equal(base.withinStandardFreeTier,true);
 assert.equal(estimateR2({otherReads:6000000}).withinStandardFreeTier,false);
 assert.equal(estimateR2({otherStorageGB:10}).withinStandardFreeTier,false);
 assert.equal(estimateR2({newUsers:3000000}).withinStandardFreeTier,false);
});
