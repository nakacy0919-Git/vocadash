import {loadLibraryRelease,loadLibraryManifest,planPackInstall,installLibrary,savedPackKeys} from './libraryInstaller.js';
export const CHECK_INTERVAL=24*60*60*1000;
export const AUTO_UPDATE_LIMIT=32*1024*1024;
export const AUTO_UPDATE_KEY='vocadash.library.auto-update.v1';
export function autoUpdatePreference(){try{return localStorage.getItem(AUTO_UPDATE_KEY);}catch{return 'false';}}
export function autoUpdateEnabled(){return autoUpdatePreference()!=='false';}
export const FOREGROUND_DOWNLOAD_LIMIT=512*1024*1024;
export function canStartInitialDownload(connection,preference=autoUpdatePreference()){
  return preference!=='false'&&allowAutomaticDownload(connection)&&(preference==='true'||connection?.type==='wifi'||connection?.type==='ethernet');
}
export function automaticUpdateLimit(connection,preference=autoUpdatePreference()){
  return canStartInitialDownload(connection,preference)?FOREGROUND_DOWNLOAD_LIMIT:AUTO_UPDATE_LIMIT;
}
export function setAutoUpdate(value){localStorage.setItem(AUTO_UPDATE_KEY,String(Boolean(value)));}
export function allowAutomaticDownload(connection){
  return !connection?.saveData&&connection?.type!=='cellular'&&!['slow-2g','2g','3g'].includes(connection?.effectiveType);
}
// Call under LIBRARY_LOCK, shared with the manual installer.
export async function checkLibraryUpdate({origin,store,now=Date.now(),automatic=false,connection,
    signal,fetcher=fetch,storage,onProgress=()=>{},maxAutomaticBytes=AUTO_UPDATE_LIMIT}){
  const active=await store.active();
  if(!active)return {status:'uninstalled'};
  const keys=await savedPackKeys(store,active,{signal});
  if(planPackInstall(active,keys).needed)return {status:'repair'};
  const old=await store.updateState(origin);
  if(old&&Number.isFinite(old.checkedAt)&&now>=old.checkedAt&&now-old.checkedAt<(automatic&&old.retry===true&&allowAutomaticDownload(connection)?15*60*1000:CHECK_INTERVAL)){
    return old.pending&&old.pending!==active.version?{status:'available',version:old.pending}:{status:'skipped'};
  }
  await store.setUpdateState(origin,{checkedAt:now,pending:old?.pending||null});
  const release=await loadLibraryRelease(origin,{signal,fetcher});
  if(release.version===active.version){
    await store.setUpdateState(origin,{checkedAt:now,pending:null});
    return {status:'current'};
  }
  await store.setUpdateState(origin,{checkedAt:now,pending:release.version});
  if(!automatic||!allowAutomaticDownload(connection))return {status:'available',version:release.version};
  const manifest=await loadLibraryManifest(origin,{version:release.version,signal,fetcher});
  const plan=planPackInstall(manifest,await savedPackKeys(store,manifest,{signal}));
  if(plan.needed>maxAutomaticBytes)return {status:'available',version:release.version,needed:plan.needed};
  await store.setUpdateState(origin,{checkedAt:now,pending:release.version,retry:true});
  await installLibrary({origin,store,manifest,signal,fetcher,storage,onProgress});
  await store.setUpdateState(origin,{checkedAt:now,pending:null});
  return {status:'updated',version:manifest.version,downloaded:plan.needed};
}
