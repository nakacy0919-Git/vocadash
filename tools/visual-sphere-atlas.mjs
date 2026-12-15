import {readFileSync,existsSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve,sep} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createRequire} from 'node:module';
import {execFileSync} from 'node:child_process';
import {wordImageIndex} from './word-image-index.mjs';

const root=fileURLToPath(new URL('../',import.meta.url));
const publicRoot=resolve(root,'public');
const LIMIT=220*1024,COLS=12;
const hash=s=>{let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0;};
function localImage(url){
 if(typeof url!=='string'||!url.startsWith('/images/'))return null;
 try{const p=resolve(publicRoot,'.'+decodeURIComponent(url));return p.startsWith(publicRoot+sep)&&existsSync(p)?p:null;}catch{return null;}
}
function distinct(paths){return [...new Set(paths.filter(Boolean))].sort((a,b)=>hash(a)-hash(b)||a.localeCompare(b));}
function sourcePaths(){
 // Curated concrete headwords only: no portraits, distressing scenes or random faces.
 const words=wordImageIndex();
 const safe=[
  'apple','banana','orange','strawberry','grape','lemon','peach','watermelon','pineapple','cherry','bread','cake','pancake','sandwich','pizza','rice','milk','coffee','tea','juice','ice cream','chocolate','carrot','tomato','potato','corn','flower','sunflower','rose','tree','forest','mountain','river','lake','sea','ocean','beach','island','waterfall','sky','cloud','rainbow','snow','sun','moon','star','desert','garden','park','dog','cat','rabbit','bird','butterfly','horse','elephant','giraffe','panda','penguin','dolphin','whale','fish','turtle','lion','zebra','airplane','train','bicycle','bus','ship','boat','car','bridge','castle','tower','museum','library','school','book','textbook','notebook','pencil','pen','clock','camera','computer','globe','map','umbrella','guitar','piano','soccer ball','basketball','tennis','baseball','football','ball','kite','balloon','gift','cup','plate','chair','table','lamp','window','door','house','village','farm','windmill','lighthouse','volcano','water','leaf','bamboo','sakura','tulip','owl','deer','squirrel','bee','dragonfly','swan','duck','peacock','koala','kangaroo','seal','sailboat','rocket','tram','truck','helicopter','guitar','violin','drum','flute','puzzle','racket','skateboard','helmet','backpack','suitcase','basket','bottle','kettle','spoon','fork','bowl','cookie','donut','noodle','soup','salad','cheese','egg','pumpkin','mushroom','broccoli','cucumber','onion','pear','plum','mango','kiwi','blueberry','raspberry','coconut','avocado','chestnut','almond','peanut','wheat','grass','field','hill','valley','coast','harbor','pond','stream','cliff','cave','rain','sunshine','sunset','sunrise','oasis','meadow','petal','shell','coral','cactus','fern','moss'
 ];
 const preferred=['sunflower','mountain','dog','apple','airplane','castle','beach','soccer ball','pancake','waterfall','island','train','butterfly','cat','rainbow','bridge','strawberry','panda','ocean','flower','lighthouse','balloon','bicycle','bird','forest','guitar','cherry','penguin','sunset','book','garden','ship'];
 const first=[...new Set(preferred.map(word=>localImage(words[word])).filter(Boolean))];
 return [...new Set([...first,...distinct(safe.map(word=>localImage(words[word])))])].slice(0,96);
}
async function makeAtlas(){
 const candidates=sourcePaths();if(!candidates.length)return null;
 let sharp,temp;
 try{
  try{sharp=createRequire(import.meta.url)('sharp');}catch{
   // Build-only dependency, isolated from application packages and lockfile.
   temp=mkdtempSync(join(tmpdir(),'voca-sphere-'));
   execFileSync('npm',['install','--prefix',temp,'--no-save','--no-package-lock','--ignore-scripts','--no-audit','--no-fund','--fetch-retries=0','sharp@0.34.5'],{timeout:90000,stdio:'pipe'});
   sharp=createRequire(join(temp,'package.json'))('sharp');
  }
  const tile=88,tiles=[];
  for(let i=0;i<candidates.length&&tiles.length<96;i+=8){
   const batch=await Promise.all(candidates.slice(i,i+8).map(async path=>{
    try{return await sharp(path,{limitInputPixels:16000000}).resize(tile,tile,{fit:'cover',position:'centre'}).png().toBuffer();}catch{return null;}
   }));
   tiles.push(...batch.filter(Boolean).slice(0,96-tiles.length));
  }
  if(tiles.length<12)return null;
  const rows=Math.ceil(tiles.length/COLS);
  const canvas=await sharp({create:{width:COLS*tile,height:rows*tile,channels:3,background:'#b99b78'}}).composite(tiles.map((input,i)=>({input,left:(i%COLS)*tile,top:Math.floor(i/COLS)*tile}))).png().toBuffer();
  for(const quality of [82,75,68,60,50,40,30,20,15]){
   const data=await sharp(canvas).webp({quality,effort:4}).toBuffer();
   if(data.length<=LIMIT){console.log('[visual orbit] '+tiles.length+' images, '+Math.round(data.length/1024)+' KiB');return {data,count:tiles.length,tile,columns:COLS};}
  }
  console.warn('[visual orbit] atlas exceeded budget; decorative background disabled');
  return null;
 }finally{if(temp)rmSync(temp,{recursive:true,force:true});}
}
export function visualSpherePlugin(){
 let building=false;
 const virtual='virtual:visual-sphere-atlas';
 return {name:'vocadash-visual-sphere-atlas',
  configResolved(config){building=config.command==='build';},
  resolveId(id){if(id===virtual)return '\0'+virtual;},
  async load(id){
   if(id!=='\0'+virtual)return;
   if(!building)return 'export default null;';
   try{
    const atlas=await makeAtlas();if(!atlas)return 'export default null;';
    const ref=this.emitFile({type:'asset',name:'visual-orbit.webp',source:atlas.data});
    return 'export default {url:import.meta.ROLLUP_FILE_URL_'+ref+',count:'+atlas.count+',tile:'+atlas.tile+',columns:'+atlas.columns+'};';
   }catch(e){console.warn('[visual orbit] disabled: '+String(e?.message||e).slice(0,250));return 'export default null;';}
  }
 };
}
