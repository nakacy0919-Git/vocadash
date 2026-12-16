import {validateShell} from './libraryShellFormat.js';
// Exact build inventory from the application origin is the trust anchor.
// Keep HTML and root icons on the application origin to retain security headers.
export const SHELL_PACK_LIMIT=32*1024*1024;
export function shellPackPlan(inventory){
 validateShell(inventory);
 const result=[];let files=[],bytes=0;
 function flush(){if(files.length){result.push({key:'shell-packs/'+inventory.version+'/'+result.length+'.bin',bytes,files});files=[];bytes=0;}}
 for(const f of inventory.files.filter(f=>f.path.startsWith('/assets/'))){
   if(bytes+f.bytes>SHELL_PACK_LIMIT)flush();
   files.push({...f,offset:bytes});bytes+=f.bytes;
 }
 flush();return result;
}
