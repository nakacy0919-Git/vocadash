// Progress is based on completed questions, not correctness or elapsed time.
export function stageMeter(total,completed){
 const n=Math.max(1,Math.floor(Number(total)||1)),done=Math.max(0,Math.min(n,Math.floor(Number(completed)||0)));
 const count=Math.min(3,n),ends=Array.from({length:count},(_,i)=>Math.ceil(n*(i+1)/count));
 const stage=done===n?count-1:ends.findIndex(end=>done<end);
 return {total:n,done,stage,clear:done===n,ends,segments:ends.map((end,i)=>({start:i?ends[i-1]:0,end,fill:Math.max(0,Math.min(1,(done-(i?ends[i-1]:0))/(end-(i?ends[i-1]:0))))}))};
}
