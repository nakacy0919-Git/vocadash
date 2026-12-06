import test from 'node:test';
import assert from 'node:assert/strict';
import {createUniverseCardIndex,atlasPageCount,atlasNodes} from './universeCardData.js';
const data=createUniverseCardIndex([
 ['book','noun','本','volume',[['read a book','本を読む']]],
 ['book','verb','予約する','reserve',[]],
 ['volume','noun','巻','',[]],
 ['reserve','verb','予約する','',[]]
]);
test('card metadata uses matching sense and keeps other senses distinct',()=>{
 assert.deepEqual(data.metadata({word:'book',meaning:'予約する'}).positions,['verb']);
 assert.deepEqual(data.metadata({word:'book'}).positions,['noun','verb']);
 assert.equal(data.metadata({word:'book'}).meaning,'');
 assert.equal(data.metadata({word:'missing'}).positions.length,0);
});
test('relations retain registered classification; unreviewed terms never become confirmed synonyms',()=>{
 const result=data.expand({word:'book'},[{word:'volume',type:'synonym',tier:'core'}]);
 assert.equal(result.filter(x=>x.word==='volume').length,1);
 assert.equal(result.find(x=>x.word==='volume').type,'synonym');
 assert.equal(result.find(x=>x.word==='reserve').type,'related');
 assert.equal(result.find(x=>x.word==='read a book').meaning,'本を読む');
 const back=data.expand({word:'read a book'},[]);
 assert.equal(back[0].type,'related');assert.equal(back[0].candidate,true);
});

test('eight card pages preserve every relation with separated slots',()=>{
 const links=Array.from({length:23},(_,i)=>({word:'word'+i}));
 const result=Array.from({length:atlasPageCount(links)},(_,i)=>atlasNodes(links,i)).flat();
 assert.deepEqual(result.map(x=>x.word),links.map(x=>x.word));
 for(let p=0;p<atlasPageCount(links);p++){
  const boxes=[{x:50,y:50,w:38,h:42},...atlasNodes(links,p).map(n=>({...n,w:28,h:22}))];
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
   const a=boxes[i],b=boxes[j];assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2||Math.abs(a.y-b.y)>=(a.h+b.h)/2);
  }
 }
});

test('known multiword expressions get a phrase badge, rather than an unregistered POS',()=>{
 assert.deepEqual(data.metadata({word:'read a book',type:'collocation'}).positions,['phrase']);
 assert.deepEqual(data.metadata({word:'get better'}).positions,['phrase']);
 assert.deepEqual(data.metadata({word:'unknown'}).positions,[]);
});

test('phone orbit fits all six cards and the center without overlapping, preserving every link',()=>{
 const links=Array.from({length:33},(_,i)=>({word:'word'+i}));
 assert.equal(atlasPageCount(links,true),6);
 const result=Array.from({length:atlasPageCount(links,true)},(_,i)=>atlasNodes(links,i,true)).flat();
 assert.deepEqual(result.map(x=>x.word),links.map(x=>x.word));
 for(let p=0;p<atlasPageCount(links,true);p++){
  const boxes=[{x:50,y:50,w:40,h:42},...atlasNodes(links,p,true).map(n=>({...n,w:n.slot==='side'?26:46,h:n.slot==='side'?32:25}))];
  for(const b of boxes){assert.ok(b.x-b.w/2>=0&&b.x+b.w/2<=100&&b.y-b.h/2>=0&&b.y+b.h/2<=100);}
  for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
   const a=boxes[i],b=boxes[j];assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2||Math.abs(a.y-b.y)>=(a.h+b.h)/2);
  }
 }
});

test('wide labels move out of narrow phone slots',()=>{const words=['short','small','important consideration','important contribution','key','big'];const nodes=atlasNodes(words.map(word=>({word})),0,true);assert.ok(nodes.filter(n=>n.slot==='side').every(n=>n.word.length<10));});
