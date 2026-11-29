// Verified source identity and one-based slide mapping.
// Original PDF stays on the user's device; the app never uploads it.
export const SOURCE_PDF_NAME='Factbook PDF.pdf';
export const SOURCE_PDF_PAGES=1851;
export const SOURCE_PDF_BYTES=284293382;
export function exampleSlidePages(example){return [...new Set((example?.pages||[]).filter(p=>Number.isInteger(p)&&p>=1&&p<=SOURCE_PDF_PAGES))].sort((a,b)=>a-b);}
export function isMatchingExamplePDF(file){return Boolean(file&&file.size===SOURCE_PDF_BYTES&&/\.pdf$/i.test(file.name||''));}
export function boundedPageIndex(index,length){return Math.max(0,Math.min(Math.max(0,length-1),Math.trunc(Number(index)||0)));}
export function slideCrop(width,height,focus=false){const w=Math.max(1,Math.round(width)),h=Math.max(1,Math.round(height));const top=focus?Math.floor(h*.11):0;return {x:0,y:top,width:w,height:h-top};}
