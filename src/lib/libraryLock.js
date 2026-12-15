// Web Locks forbids combining ifAvailable with AbortSignal. Use immediate
// acquisition and cancel the actual operation (not the lock request).
import {LIBRARY_LOCK} from './libraryStore.js';
export async function withLibraryLock({locks=globalThis.navigator?.locks,signal,required=true},work){
  signal?.throwIfAborted();
  if(!locks)throw Error('このブラウザでは安全な教材保存に対応していません。');
  return locks.request(LIBRARY_LOCK,{mode:'exclusive',ifAvailable:true},async lock=>{
    signal?.throwIfAborted();
    if(!lock){if(required)throw Error('別のタブで教材を保存しています。');return;}
    return work();
  });
}
