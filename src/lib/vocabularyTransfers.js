// Merge the disjoint build chunks in the order of the original sorted glob.
export function mergeVoiceBatches(results){
 return results.filter(x=>x.status==='fulfilled')
  .flatMap(({value:m})=>m.paths.map((path,i)=>[path,m.default[i]]))
  .sort(([a],[b])=>a<b?-1:a>b?1:0)
  .map(([,part])=>part);
}
