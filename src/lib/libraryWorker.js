const WORKER='/complete-library-sw.js';
function ours(worker){try{return !!worker&&new URL(worker.scriptURL).origin===location.origin&&new URL(worker.scriptURL).pathname===WORKER;}catch{return false;}}
export async function ensureLibraryWorker(){
  if(!navigator.serviceWorker)throw Error('端末内の教材表示に対応していないブラウザです。');
  const container=navigator.serviceWorker;
  const existing=await container.getRegistration('/');
  if(existing&&[existing.active,existing.waiting,existing.installing].filter(Boolean).some(w=>!ours(w)))throw Error('既存のオフライン設定と競合しています。');
  if(container.controller&&!ours(container.controller))throw Error('既存のオフライン設定と競合しています。');
  try{
    await container.register(WORKER,{scope:'/',type:'classic',updateViaCache:'none'});
  }catch(e){
    throw Error('教材表示の準備（SW-01）に失敗しました。'+(e?.message?' '+e.message:''));
  }
  if(ours(container.controller))return;
  await new Promise((resolve,reject)=>{
    const cleanup=()=>{clearTimeout(timer);container.removeEventListener('controllerchange',check);};
    const check=()=>{if(ours(container.controller)){cleanup();resolve();}};
    const timer=setTimeout(()=>{cleanup();reject(Error('教材表示の準備が完了していません。ページを開き直して再試行してください。'));},12000);
    container.addEventListener('controllerchange',check);check();
  });
}
export async function disableLibraryWorker(){
  const registration=await navigator.serviceWorker?.getRegistration('/');
  if(registration&&[registration.active,registration.waiting,registration.installing].filter(Boolean).every(ours))await registration.unregister();
}
