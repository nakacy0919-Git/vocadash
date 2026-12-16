import React,{useEffect,useRef,useState} from 'react';
import {libraryOrigin,loadLibraryRelease,loadLibraryManifest,installLibrary,planPackInstall,savedPackKeys} from '../lib/libraryInstaller.js';
import {openLibraryStore} from '../lib/libraryStore.js';
import {withLibraryLock} from '../lib/libraryLock.js';
import {ensureLibraryWorker,disableLibraryWorker} from '../lib/libraryWorker.js';
import {autoUpdateEnabled,setAutoUpdate} from '../lib/libraryUpdates.js';
import {saveAppShell} from '../lib/libraryShellInstaller.js';
import './CompleteLibrary.css';
const origin=libraryOrigin(import.meta.env.VITE_LIBRARY_ORIGIN,{pilot:import.meta.env.VITE_LIBRARY_PILOT==='true'});
const size=n=>new Intl.NumberFormat('ja-JP',{maximumFractionDigits:1}).format(n/1e6)+' MB';
export default function CompleteLibrary(){
  const [state,setState]=useState('checking'),[message,setMessage]=useState(''),[progress,setProgress]=useState(null),[installed,setInstalled]=useState(false);
  const [shell,setShell]=useState(null),[shellProgress,setShellProgress]=useState(null);
  const [automatic,setAutomatic]=useState(autoUpdateEnabled);
  const abort=useRef(null),busy=useRef(false),mounted=useRef(false);
  useEffect(()=>{
    mounted.current=true;let live=true;
    (async()=>{let store;try{
      store=await openLibraryStore();const m=await store.active();
      const savedShell=await store.shellState();
      if(live&&savedShell)setShell(savedShell);
      if(!live)return;
      if(m){const p=planPackInstall(m,await savedPackKeys(store,m));if(!live)return;setInstalled(p.needed===0);setProgress({...p,received:0});if(p.needed)setMessage('保存済み教材の一部が見つかりません。再保存できます。');}
      setState('idle');
    }catch(e){if(live){setState('error');setMessage(e.message||'端末内保存を確認できません。');}}
    finally{store?.close();}})();
    return()=>{live=false;mounted.current=false;abort.current?.abort();};
  },[]);
  async function start(){
    if(busy.current||!origin)return;
    if(!navigator.locks||!globalThis.crypto?.subtle){setMessage('このブラウザでは安全な教材保存に対応していません。最新のSafariまたはChromeをご利用ください。');return;}
    busy.current=true;
    const controller=new AbortController();abort.current=controller;
    setMessage('');setState('working');setProgress(null);setShellProgress(null);
    let store,stage='端末保存の準備';
    try{
      await withLibraryLock({signal:controller.signal},async()=>{
        stage='教材表示の準備';
        setMessage('教材表示の準備中…');
        await ensureLibraryWorker();
        controller.signal.throwIfAborted();
        await navigator.storage?.persist?.().catch(()=>false);
        controller.signal.throwIfAborted();
        store=await openLibraryStore();
        stage='R2教材一覧の取得';
        setMessage('Cloudflare R2に接続しています…');
        const release=await loadLibraryRelease(origin,{signal:controller.signal});
        const active=await store.active();
        const manifest=active?.version===release.version?active:await loadLibraryManifest(origin,{version:release.version,signal:controller.signal});
        stage='画像・音声の保存';
        setMessage('画像・音声を保存・検証しています…');
        await installLibrary({origin,store,manifest,signal:controller.signal,verifyExisting:true,onProgress:p=>{if(mounted.current)setProgress(p);}});
        await store.setUpdateState(origin,{checkedAt:Date.now(),pending:null});
        if(mounted.current)setInstalled(true);
        stage='アプリ本体の保存';
        setMessage('アプリ本体を保存しています…');
        const savedShell=await saveAppShell({origin:location.origin,mediaOrigin:import.meta.env.VITE_LIBRARY_SHELL_R2==='true'?origin:null,store,signal:controller.signal,onProgress:p=>{if(mounted.current)setShellProgress(p);}});
        if(mounted.current)setShell(savedShell);
      });
      if(mounted.current){setInstalled(true);setState('idle');setMessage('画像・音声とアプリ本体の保存が完了しました。保存済み教材を優先して表示します。');}
    }catch(e){if(mounted.current){setState('idle');setMessage(controller.signal.aborted?'一時停止しました。保存済みパッケージは次回も利用できます。':(e.name==='QuotaExceededError'?'端末の空き容量が不足しています。':stage+'：'+(e.message||'教材を保存できませんでした。')));}}
    finally{store?.close();abort.current=null;busy.current=false;}
  }
  const working=state==='working',ratio=progress?.total?Math.min(100,Math.floor((progress.saved+progress.received)/progress.total*100)):0;
  return <main className="cl-page"><section className="cl-card">
    <a href="/" className="cl-back">← VocaDash ホーム</a>
    <p className="cl-kicker">VOCADASH · COMPLETE LIBRARY</p>
    <h1>すべての教材を、<br/>あなたの端末に。</h1>
    <p className="cl-desc">検定級を選ぶ必要はありません。公開画像・音声をまとめて保存します。</p>
    <div className="cl-details"><span>全公開画像・音声</span><strong>{progress?size(progress.total):'約 358 MB（初回の参考値）'}</strong></div>
    <div className="cl-details"><span>保存済み</span><strong>{progress?size(progress.saved):state==='checking'?'確認中':'未保存'}</strong></div>
    {progress&&<><progress value={ratio} max={100} aria-label="教材保存の進捗"/><p role="status" className="cl-small">{ratio}% · {progress.completed}/{progress.count} パッケージ{working?' · 保存・検証中':''}</p></>}
    <div className="cl-details"><span>アプリ本体・学習データ</span><strong>{shell?size(shell.bytes)+' 保存済み':'未保存'}</strong></div>
    {shellProgress&&<><progress value={shellProgress.saved} max={shellProgress.total} aria-label="アプリ本体保存の進捗"/><p role="status" className="cl-small">アプリ本体：{size(shellProgress.saved)} / {size(shellProgress.total)}</p></>}
    {!origin&&<p className="cl-notice">教材配信先を準備中です。まだダウンロードは開始されません。</p>}
    <button className="cl-primary" onClick={start} disabled={!origin||working||state==='checking'}>{working?'教材を保存しています…':installed?'教材・アプリの更新を確認':'全教材をダウンロード'}</button>
    {installed&&origin&&<label className="cl-small" style={{display:'flex',gap:8,alignItems:'flex-start',marginTop:16}}><input type="checkbox" checked={automatic} disabled={working} onChange={e=>{try{setAutoUpdate(e.target.checked);setAutomatic(e.target.checked);}catch{setMessage('自動更新設定を保存できません。');}}}/> <span>学習中に追加教材を自動保存する（通常は少量、Wi-Fiまたは自動保存の許可がある場合は最大512MiB）。通信節約中は停止します。</span></label>}
    {working&&<button className="cl-secondary" onClick={()=>abort.current?.abort()}>一時停止</button>}
    {installed&&!working&&<button className="cl-secondary" onClick={async()=>{try{setAutoUpdate(false);await disableLibraryWorker();location.href="/";}catch(e){setMessage(e.message);}}}>オンライン表示に戻す（教材は保持）</button>}
    {installed&&!working&&<p className="cl-small">更新・再保存時は端末内の教材も検査し、破損した部分だけを取得します。</p>}
    {message&&<p className="cl-notice" role="status">{message}</p>}
    <p className="cl-small">Wi-Fi推奨。空き容量を確認してください。保存は無料です。ブラウザが保存データを削除する場合があります。</p>
    <p className="cl-small">開発版：保存済みの一般学習画面はオフライン起動に対応します。音声認識・対戦・Classroomなどには通信が必要な場合があります。</p>
  </section></main>;
}
