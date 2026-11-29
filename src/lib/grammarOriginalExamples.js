// Original VocaDash examples based on the indexed lesson titles, not transcriptions.
// Square brackets mark the target construction. Supplemental videos use explicit mappings.
import rows from '../data/grammarOriginalExamples.json' with {type:'json'};
const supplemental={"XHJgLr0rWWg":298,"pjH_929qRYc":88,"Xfnq90lk7JE":188,"q6VkbsxRoRs":293,"PCWzyAdgBpA":296,"vmFXQky_G3o":298,"DCLFpKB7zxQ":58,"Arx_F-VK8Ac":302,"4KswFGah4c8":295,"Crp_CsuqSdc":276,"G7vcQvKx050":54,"Woefw2TwWa4":282,"PdrdFncMiw4":294,"YYFCwYDvTeE":291,"7yovFukGG0Q":280,"Fpq8YPc9YTA":304,"9ciCBHIzBXg":278,"mk8YQvA5XhQ":59,"Q7tsbwW2s2A":300,"mDVOeIFWeQs":299,"-E1NfRKp5FA":279,"djLUcopJzC4":286,"EijuM6z7SfA":292,"qtiBqRUBcIg":284,"Er4AqDbtQOc":303,"PLF_7tUXMH0":277,"drvbpzFiDa4":285,"WQlWyNDjGa8":288,"902ODisrUVo":290,"N_68E1T-dvM":307,"9kcRhoO68sg":283,"zwP6Q2KHNNQ":287};
export function originalGrammarExamples(video){
 if(!video||video.title?.includes('題名に詳細なし'))return [];
 const key=rows[video.id]?video.id:video.chapter&&video.number?String(video.number):String(supplemental[video.id]||'');
 return (rows[key]||[]).map((e,i)=>({id:'vd-'+key+'-'+i,en:e.english.replace(/[\[\]]/g,''),marked:e.english,ja:e.ja,point:e.point,source:'VocaDash original',lessonTitle:video.title}));
}
export function markedExampleParts(value){return String(value||'').split(/(\[[^\]]+\])/g).filter(Boolean).map(s=>({text:s.startsWith('[')&&s.endsWith(']')?s.slice(1,-1):s,focus:s.startsWith('[')&&s.endsWith(']')}));}
export function grammarExampleMode(preferred,hasSource,hasOriginal){return preferred==='compare'&&hasSource&&hasOriginal?'compare':preferred==='source'&&hasSource?'source':preferred==='original'&&hasOriginal?'original':hasSource?'source':hasOriginal?'original':'none';}
