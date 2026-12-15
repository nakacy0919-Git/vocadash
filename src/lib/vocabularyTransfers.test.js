import test from 'node:test';
import assert from 'node:assert/strict';
import {mergeVoiceBatches} from './vocabularyTransfers.js';
const batch=(id)=>({records:[{senseId:id,headword:'run',meaningJa:id,examples:[{en:'I run.',ja:'走る'}]}]});
const ok=(paths,parts)=>({status:'fulfilled',value:{paths,default:parts}});
test('canonical and supplemental modules preserve original file order and every record',()=>{
 const a=batch('a'),b=batch('b'),c=batch('c');
 assert.deepEqual(mergeVoiceBatches([ok(['batches/c.json','batches/a.json'],[c,a]),ok(['batches/b.json'],[b])]),[a,b,c]);
});
test('partial module failures retain available records for voice lookup',()=>{
 const a=batch('a');
 assert.deepEqual(mergeVoiceBatches([{status:'rejected',reason:new Error('offline')},ok(['batches/a.json'],[a])]),[a]);
 assert.deepEqual(mergeVoiceBatches([ok([],[])]),[]);
});
