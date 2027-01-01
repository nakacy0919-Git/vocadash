import test from 'node:test';
import assert from 'node:assert/strict';
import {emptyGemBoard,createGemGame,gemStep,gemLanding,resolveGems,GEM_ROWS,GEM_COLS} from './gemCascade.js';
test('four adjacent matching stones clear, others fall, and the input is immutable',()=>{
 const board=emptyGemBoard(),r=GEM_ROWS-1;
 board[r][0]=1;board[r][1]=1;board[r-1][0]=1;board[r-1][1]=1;board[r-2][0]=2;
 const before=structuredClone(board),result=resolveGems(board);
 assert.equal(result.points,40);assert.equal(result.cleared,4);assert.equal(result.board[r][0],2);assert.equal(result.board[r-1][0],0);assert.deepEqual(board,before);
});
test('disconnected three or diagonal stones do not clear',()=>{
 const board=emptyGemBoard();board[7][0]=1;board[7][1]=1;board[6][2]=1;board[5][3]=1;
 assert.equal(resolveGems(board).points,0);
});
test('move, tick, drop, pause and restart are independent from other sessions',()=>{
 const first=createGemGame(()=>0),other=createGemGame(()=>.9);
 assert.equal(gemStep(first,'tick'),first);
 let state=gemStep(first,'start');state=gemStep(state,'left');
 assert.equal(state.piece.c,1);state=gemStep(state,'tick');assert.equal(state.piece.r,1);
 assert.equal(gemLanding(state.board,state.piece),7);
 state=gemStep(state,'drop',()=>.5);assert.equal(state.board[7][1],1);assert.equal(other.board[7][1],0);
 state=gemStep(state,'pause');assert.equal(gemStep(state,'drop'),state);
 state=gemStep(state,'resume');assert.equal(state.status,'playing');
 state=gemStep(state,'restart',()=>0);assert.equal(state.score,0);assert.equal(state.board.flat().filter(Boolean).length,0);
});
test('edge and occupied cells prevent moves; fully blocked spawn ends game',()=>{
 let s=gemStep(createGemGame(()=>0),'start');
 for(let i=0;i<10;i++)s=gemStep(s,'left');
 assert.equal(s.piece.c,0);assert.equal(gemStep(s,'left'),s);
 const board=Array.from({length:GEM_ROWS},(_,r)=>Array.from({length:GEM_COLS},(_,c)=>(r+c)%4+1));
 board[0][0]=0;
 s={...s,board,piece:{r:0,c:0,color:1}};
 assert.equal(gemStep(s,'right'),s);
 assert.equal(gemStep(s,'drop',()=>0).status,'over');
});
