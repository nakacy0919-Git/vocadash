// Verified source identity and one-based slide mapping.
// Pre-rendered, verified source pages only; no PDF download or upload at runtime.
import imageManifest from '../data/factbookSlideImages.json' with {type:'json'};
const imagePages=new Set(imageManifest.pages);
export function exampleSlideImage(page){return imagePages.has(page)?'/images/factbook-slides/'+page+'.webp':null;}
export const SOURCE_PDF_NAME='Factbook PDF.pdf';
export const SOURCE_PDF_PAGES=1851;
export const SOURCE_PDF_BYTES=284293382;
export function exampleSlidePages(example){return [...new Set((example?.pages||[]).filter(p=>Number.isInteger(p)&&p>=1&&p<=SOURCE_PDF_PAGES))].sort((a,b)=>a-b);}
export function isMatchingExamplePDF(file){return Boolean(file&&file.size===SOURCE_PDF_BYTES&&/\.pdf$/i.test(file.name||''));}
export function boundedPageIndex(index,length){return Math.max(0,Math.min(Math.max(0,length-1),Math.trunc(Number(index)||0)));}
export function slideCrop(width,height,focus=false,trimMargins=false){const w=Math.max(1,Math.round(width)),h=Math.max(1,Math.round(height));const centered=trimMargins&&w/h>1.38&&w/h<1.45;const slideHeight=centered?Math.min(h,Math.round(w*9/16)):h;const margin=Math.floor((h-slideHeight)/2);const header=focus?Math.floor(slideHeight*.11):0;return {x:0,y:margin+header,width:w,height:slideHeight-header};}
