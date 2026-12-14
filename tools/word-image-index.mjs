import {existsSync,readdirSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
export const normalizeWord=value=>String(value||'').normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\s+/g,' ');
// Reviewed Grade 1 master media. Dedicated headword images take priority.
const masterImages={
  "calamitous": "/images/adjective/10.webp",
  "preeminent": "/images/adjective/14.webp",
  "spurious": "/images/adjective/15.webp",
  "latent": "/images/adjective/16.webp",
  "impervious": "/images/adjective/19.webp",
  "magnanimous": "/images/adjective/21.webp",
  "impoverished": "/images/adjective/23.webp",
  "deficient": "/images/adjective/31.webp",
  "rickety": "/images/adjective/43.webp",
  "palatable": "/images/adjective/57.webp",
  "abject": "/images/adjective/62.webp",
  "unwavering": "/images/adjective/70.webp",
  "belligerent": "/images/adjective/72.webp",
  "arcane": "/images/adjective/77.webp",
  "commensurate": "/images/adjective/78.webp",
  "motley": "/images/adjective/83.webp",
  "equable": "/images/adjective/87.webp",
  "impediment": "/images/noun/23.webp",
  "remorse": "/images/noun/37.webp",
  "quarry": "/images/noun/42.webp",
  "derision": "/images/noun/53.webp",
  "fatality": "/images/noun/96.webp",
  "succumb": "/images/verb/5.webp",
  "encompass": "/images/verb/14.webp",
  "refurbish": "/images/verb/15.webp",
  "embed": "/images/verb/16.webp",
  "proscribe": "/images/verb/25.webp",
  "emulate": "/images/verb/26.webp",
  "curate": "/images/verb/32.webp",
  "elude": "/images/verb/33.webp",
  "proliferate": "/images/verb/67.webp",
  "contrive": "/images/verb/73.webp",
  "ingratiate": "/images/verb/85.webp",
  "glean": "/images/verb/94.webp",
  "lament": "/images/verb/96.webp",
  "mull over": "/images/phrasal_verb/99.webp"
};
// Reviewed photos shared with the Grade 1 course; never replace a dedicated visual.
const sharedPhotos={
  "domesticity": "domestic",
  "dynamically": "dynamic",
  "ecstatically": "ecstatic",
  "enduringly": "enduring",
  "ethical": "ethic",
  "ethically": "ethic",
  "exotically": "exotic",
  "explosively": "explosive",
  "fabulously": "fabulous",
  "fiercely": "fierce",
  "figuratively": "figurative",
  "gravitational": "gravitation",
  "gravitationally": "gravitation",
  "gutsy": "guts",
  "hauntingly": "haunting",
  "impressionistic": "impressionist",
  "indulgently": "indulgent",
  "neglectful": "neglect",
  "oddity": "odd",
  "ornamental": "ornament",
  "reluctantly": "reluctant"
};
// Grade 4: share existing conceptual imagery for inflections and equivalent forms.
const grade4SharedPhotos={
  "celebrate":"celebration",
  "message":"text message",
  "pictures":"album",
  "tallest":"tall",
  "p.m.":"afternoon",
  "pm":"afternoon",
  "p.m./p.m./pm/pm":"afternoon"
};
const authoredExamples=new Set(['important-sleep-learning','important-team-meeting']);
// Explicit equivalents only; do not let approximate matches override an actual image.
const equivalents={'color_colour':['color','colour'],'eat ate':['eat','ate'],'enjoy enjoyed':['enjoy','enjoyed'],'go went':['go','went'],'have had':['have','had'],'make made':['make','made'],'watch watched':['watch','watched'],'see saw':['see']};
export function wordImageIndex(root=fileURLToPath(new URL('../public/images/word-profiles/',import.meta.url)),all=false){
 const exact=new Map(),concept=new Map(),aliases=new Map(),gallery=new Map();
 const add=(word,src)=>{if(!gallery.has(word))gallery.set(word,[]);if(!gallery.get(word).includes(src))gallery.get(word).push(src);};
 function scan(folder=''){
  let entries;try{entries=readdirSync(join(root,folder),{withFileTypes:true});}catch(e){if(e.code==='ENOENT')return;throw e;}
  // Root uploads take precedence over older nested assets for the same headword.
  for(const entry of entries.sort((a,b)=>a.name.localeCompare(b.name,'en'))){
   if(!entry.isFile()||!/\.webp$/i.test(entry.name))continue;
   const stem=normalizeWord(entry.name.replace(/\.webp$/i,''));
   if(stem==='hot2'||authoredExamples.has(stem)||/(?:-|_)ex(?:[-_\d]|$)/.test(stem))continue;
   const src='/images/word-profiles/'+[...folder.split('/').filter(Boolean),entry.name].map(encodeURIComponent).join('/');
   if(/(?:-concept|[_-]word)$/.test(stem)){
    const k=stem.replace(/(?:-concept|[_-]word)$/,'');if(!concept.has(k))concept.set(k,src);add(k,src);
   }else{
    if(!exact.has(stem))exact.set(stem,src);add(stem,src);
    for(const alias of equivalents[stem]||[]){if(!aliases.has(alias))aliases.set(alias,src);add(alias,src);}
   }
  }
  for(const entry of entries)if(entry.isDirectory())scan(folder?folder+'/'+entry.name:entry.name);
 }
 scan();
 for(const [word,src] of Object.entries(masterImages)){
  if(!exact.has(word)&&!concept.has(word)&&existsSync(join(root,'..','..',src))){
   aliases.set(word,src);add(word,src);
  }
 }
 for(const [word,source] of Object.entries({...sharedPhotos,...grade4SharedPhotos})){
  const src=exact.get(source);
  if(src&&!exact.has(word)&&!concept.has(word)&&!aliases.has(word)){
   aliases.set(word,src);add(word,src);
  }
 }
 const primary=Object.fromEntries([...aliases,...concept,...exact]);
 return all?Object.fromEntries([...gallery].map(([word,images])=>[word,[...new Set([primary[word],...images].filter(Boolean))]])):primary;
}

export const wordImageGalleryIndex=root=>wordImageIndex(root,true);
