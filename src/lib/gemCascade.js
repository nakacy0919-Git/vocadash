// Gem Cascade: drop single rune stones, connect four adjacent matching runes,
// then let the remaining stones cascade. Nothing here changes vocabulary scores.
export const GEM_ROWS=8,GEM_COLS=6,GEM_TYPES=4;
export const emptyGemBoard=()=>Array.from({length:GEM_ROWS},()=>Array(GEM_COLS).fill(0));
const gem=random=>Math.min(GEM_TYPES,1+Math.floor(random()*GEM_TYPES));
const spawn=color=>({r:0,c:Math.floor(GEM_COLS/2)-1,color});
const inside=(r,c)=>r>=0&&r<GEM_ROWS&&c>=0&&c<GEM_COLS;
const open=(board,r,c)=>inside(r,c)&&board[r][c]===0;
export function resolveGems(board){
 let grid=board.map(row=>[...row]),points=0,chains=0,cleared=0;
 while(true){
  const seen=new Set(),remove=[];
  for(let r=0;r<GEM_ROWS;r++)for(let c=0;c<GEM_COLS;c++){
   const color=grid[r][c],key=r*GEM_COLS+c;
   if(!color||seen.has(key))continue;
   const group=[[r,c]];seen.add(key);
   for(let j=0;j<group.length;j++){
    const [y,x]=group[j];
    for(const [dy,dx] of [[1,0],[-1,0],[0,1],[0,-1]]){
     const yy=y+dy,xx=x+dx,k=yy*GEM_COLS+xx;
     if(inside(yy,xx)&&grid[yy][xx]===color&&!seen.has(k)){seen.add(k);group.push([yy,xx]);}
    }
   }
   if(group.length>=4)remove.push(...group);
  }
  if(!remove.length)break;
  chains++;cleared+=remove.length;points+=remove.length*10*chains;
  for(const [r,c] of remove)grid[r][c]=0;
  for(let c=0;c<GEM_COLS;c++){
   const stack=grid.map(row=>row[c]).filter(Boolean);
   for(let r=0;r<GEM_ROWS;r++)grid[r][c]=stack[r-(GEM_ROWS-stack.length)]||0;
  }
 }
 return {board:grid,points,chains,cleared};
}
export function createGemGame(random=Math.random){
 return {board:emptyGemBoard(),piece:spawn(gem(random)),next:gem(random),score:0,cleared:0,chains:0,status:'ready'};
}
export function gemLanding(board,piece){
 let r=piece.r;
 while(open(board,r+1,piece.c))r++;
 return r;
}
export function gemStep(state,action,random=Math.random){
 if(action==='start')return state.status==='ready'?{...state,status:'playing'}:state;
 if(action==='restart')return {...createGemGame(random),status:'playing'};
 if(action==='pause')return state.status==='playing'?{...state,status:'paused'}:state;
 if(action==='resume')return state.status==='paused'?{...state,status:'playing'}:state;
 if(state.status!=='playing')return state;
 const {board,piece}=state;
 if(action==='left'||action==='right'){
  const c=piece.c+(action==='left'?-1:1);
  return open(board,piece.r,c)?{...state,piece:{...piece,c}}:state;
 }
 if(action!=='tick'&&action!=='drop')return state;
 if(action==='tick'&&open(board,piece.r+1,piece.c))return {...state,piece:{...piece,r:piece.r+1}};
 const r=gemLanding(board,piece),placed=board.map(row=>[...row]);placed[r][piece.c]=piece.color;
 const result=resolveGems(placed);
 // Choose nearest free entry column so one tall stack does not end the game prematurely.
 const nextPiece=spawn(state.next);
 const columns=Array.from({length:GEM_COLS},(_,i)=>i).sort((a,b)=>Math.abs(a-nextPiece.c)-Math.abs(b-nextPiece.c));
 const free=columns.find(c=>open(result.board,0,c));
 return {board:result.board,piece:{...nextPiece,c:free??nextPiece.c},next:gem(random),score:state.score+result.points,
  cleared:state.cleared+result.cleared,chains:result.chains,status:free===undefined?'over':'playing'};
}
