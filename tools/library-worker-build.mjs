import {build} from 'esbuild';
import {resolve,dirname} from 'node:path';
import {mkdir} from 'node:fs/promises';
import {pathToFileURL} from 'node:url';
export async function buildLibraryWorker(outfile='dist/complete-library-sw.js'){
 const output=resolve(outfile);
 await mkdir(dirname(output),{recursive:true});
 await build({entryPoints:[new URL('../public/complete-library-sw.js',import.meta.url).pathname],outfile:output,bundle:true,format:'iife',platform:'browser',target:['safari15','chrome100'],legalComments:'inline',banner:{js:'/* VocaDash classic standalone service worker */'}});
 return output;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)console.log('VocaDash classic worker built: '+await buildLibraryWorker(process.argv[2]));
