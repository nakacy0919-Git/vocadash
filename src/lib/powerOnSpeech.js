// Recognition transport ported from PowerOn js/storyReading.js at b8bca992b640fe0a7421b7d5cab08fb044acb83a.
// Only the two speech controllers are reused; VocaDash retains its own scoring and requires final text.
export function createReadingSpeechController({
  host = window,
  onChange,
  onScore,
  calculate,
  getThreshold = () => 75,
}) {
  const state = {
    item: null,
    recognition: null,
    token: 0,
    recording: false,
    stopRequested: false,
    transcript: "",
    interimTranscript: "",
    recoveries: 0,
    emptyRestarts: 0,
    signals: { audio: false, voice: false, text: false, ready: false },
    healthTimer: null,
    stopTimer: null,
    restartTimer: null,
    readyTimer: null,
  };
  let view = {
    phase: "idle",
    transcript: "",
    status: "音読スタートを押して、英文を最後まで読みましょう。",
    signals: { ...state.signals },
  };
  const paint = (patch) => {
    view = { ...view, ...patch, signals: { ...state.signals } };
    onChange(view);
  };
  const clearTimers = () => {
    for (const key of ["healthTimer", "stopTimer", "restartTimer", "readyTimer"]) {
      host.clearTimeout(state[key]);
      state[key] = null;
    }
  };
  const detach = (r) => {
    if (r)
      r.onstart =
        r.onaudiostart =
        r.onspeechstart =
        r.onresult =
        r.onerror =
        r.onend =
          null;
  };
  function cancel() {
    state.token++;
    clearTimers();
    const r = state.recognition;
    state.recognition = null;
    state.recording = false;
    state.stopRequested = false;
    state.interimTranscript = "";
    detach(r);
    if (r)
      try {
        r.abort();
      } catch (_) {}
    paint({ phase: "idle" });
  }
  function setItem(item) {
    cancel();
    state.item = item;
    state.transcript = "";
    state.interimTranscript = "";
    state.signals = { audio: false, voice: false, text: false, ready: false };
    paint({
      phase: "idle",
      transcript: "",
      status: "音読スタートを押して、英文を最後まで読みましょう。",
    });
  }
  function finalize(token, item, timeout = false) {
    if (
      token !== state.token ||
      !state.stopRequested ||
      state.item?.id !== item.id
    )
      return;
    const recognizer = state.recognition;
    clearTimers();
    const spoken = state.transcript.trim();
    state.token++;
    state.recognition = null;
    state.recording = false;
    state.stopRequested = false;
    detach(recognizer);
    if (timeout && recognizer)
      try {
        recognizer.abort();
      } catch (_) {}
    if (!spoken) {
      paint({
        phase: "idle",
        transcript: "",
        status:
          "文字起こしを受信できませんでした。「音読スタート」で再挑戦してください。",
      });
      return;
    }
    const result = calculate(item.sentence, spoken).percent;
    paint({
      phase: "idle",
      transcript: spoken,
      status:
        result >= getThreshold()
          ? "✓ 合格！次のシーンに進めます。"
          : `${getThreshold()}%以上で合格です。もう一度挑戦しましょう。`,
    });
    onScore(result, spoken, item.id);
  }
  function begin() {
    const Speech = host.SpeechRecognition || host.webkitSpeechRecognition,
      item = state.item;
    if (!item || state.recording) return;
    if (!Speech) {
      paint({
        status:
          "音声認識を利用できません。ブラウザーのマイク設定を確認してください。",
      });
      return;
    }
    try { if(host.speechSynthesis?.speaking||host.speechSynthesis?.pending)host.speechSynthesis.cancel(); } catch (_) {}
    cancel();
    state.recording = true;
    state.stopRequested = false;
    state.recoveries = 0;
    state.emptyRestarts = 0;
    state.transcript = "";
    state.interimTranscript = "";
    state.signals = { audio: false, voice: false, text: false, ready: false };
    const token = state.token;
    paint({
      phase: "starting",
      transcript: "",
      status: "マイク準備中です。緑の Speak now! が出てから読み始めてください。",
    });
    const listen = () => {
      if (
        !state.recording ||
        state.stopRequested ||
        token !== state.token ||
        state.item?.id !== item.id
      )
        return;
      state.restartTimer = null;
      let r;
      try {
        r = new Speech();
        state.recognition = r;
        r.lang = "en-US";
        r.continuous = true;
        r.interimResults = true;
        r.maxAlternatives = 1;
      } catch (e) {
        cancel();
        paint({ status: "マイクを準備できませんでした：" + e.message });
        return;
      }
      const current = () =>
        token === state.token &&
        state.recognition === r &&
        state.item?.id === item.id;
      const previousTranscript = state.transcript;
      let sessionHasText = false;
      const prepareReady=()=>{if(!current()||state.stopRequested||state.signals.ready)return;host.clearTimeout(state.readyTimer);state.readyTimer=host.setTimeout(()=>{state.readyTimer=null;if(!current()||state.stopRequested)return;state.signals.ready=true;paint({phase:'listening',status:'Speak now! 英文を読み、終えたら終了・判定を押してください。'});},300);};
      state.signals={audio:false,voice:false,text:false,ready:false};paint({phase:'starting',status:'マイク準備中です。緑の Speak now! を待ってください。'});
      state.healthTimer = host.setTimeout(() => {
        state.healthTimer = null;
        if (!current() || state.stopRequested || sessionHasText) return;
        if (state.recoveries >= 1) {
          cancel();
          paint({
            status:
              "文字起こしが応答していません。「マイクを再接続」を押してください。",
          });
          return;
        }
        state.recoveries++;
        state.recognition = null;
        host.clearTimeout(state.readyTimer);state.readyTimer=null;state.signals.ready=false;
        detach(r);
        try {
          r.abort();
        } catch (_) {}
        paint({
          phase:"starting",status:
            "文字起こしを再接続しています。Speak now! を待ってください。",
        });
        state.restartTimer = host.setTimeout(listen, 500);
      }, 8000);
      r.onstart = () => {
        if (current() && state.recording)
          paint({
            status:
              "音声認識サービスが開始しました。マイク入力・文字起こしを確認中です。",
          });
      };
      r.onaudiostart = () => {
        if (current() && state.recording) {
          state.signals.audio = true;
          paint({status:'マイク入力開始。まもなく音読できます。'});prepareReady();
        }
      };
      r.onspeechstart = () => {
        if (current() && state.recording) {
          state.signals.voice = true;
          if(!state.signals.ready)prepareReady();paint({});
        }
      };
      r.onresult = (event) => {
        if (!current() || !state.recording) return;
        const finals = [],
          interims = [];
        for (let i = 0; i < event.results.length; i++) {
          const result = event.results[i],
            text = String(result?.[0]?.transcript || "").trim();
          if (text) (result.isFinal !== false ? finals : interims).push(text);
        }
        if (!finals.length && !interims.length) return;
        sessionHasText = true;
        host.clearTimeout(state.healthTimer);
        state.healthTimer = null;
        state.transcript = [previousTranscript, ...finals]
          .filter(Boolean)
          .join(" ")
          .trim();
        state.interimTranscript = interims.join(" ");
        state.signals = { audio: true, voice: true, text: true, ready: true };
        host.clearTimeout(state.readyTimer);state.readyTimer=null;
        state.emptyRestarts = 0;
        paint({phase:state.stopRequested?'scoring':'listening',status:state.stopRequested?'最終結果を取得しています…':'Speak now! 文字起こし中。読み終えたら終了・判定を押してください。',
          transcript: [state.transcript, state.interimTranscript]
            .filter(Boolean)
            .join(" "),
        });
      };
      r.onerror = (event) => {
        if (!current()) return;
        const error = event.error || "unknown";
        if (
          [
            "not-allowed",
            "service-not-allowed",
            "audio-capture",
            "language-not-supported",
          ].includes(error)
        ) {
          cancel();
          paint({
            status:
              "マイクを利用できません（" +
              error +
              "）。ブラウザーの権限と入力設定を確認してください。",
          });
        } else if (error !== "no-speech" && error !== "aborted")
          paint({
            status:
              "音声認識が中断されました（" + error + "）。自動で再接続します。",
          });
      };
      r.onend = () => {
        if (!current()) return;
        host.clearTimeout(state.healthTimer);host.clearTimeout(state.readyTimer);state.readyTimer=null;
        state.healthTimer = null;
        state.recognition = null;
        detach(r);
        if (state.recording && !state.stopRequested) {
          if(!sessionHasText&&++state.emptyRestarts>=3){cancel();paint({status:'音声認識が繰り返し中断されました。マイクを再接続してください。'});return;}
          state.interimTranscript = "";
          state.signals.ready=false;paint({phase:'starting',status:'マイク再接続中。Speak now! を待ってください。'});state.restartTimer = host.setTimeout(listen, 250);
        } else if (state.stopRequested) finalize(token, item);
      };
      try {
        r.start();
      } catch (e) {
        cancel();
        paint({ status: "マイクを開始できませんでした：" + e.message });
      }
    };
    // Deliberately synchronous: this preserves the user activation on iPad.
    listen();
  }
  function stop() {
    if (!state.recording || state.stopRequested) return;
    const item = state.item,
      token = state.token,
      r = state.recognition;
    state.stopRequested = true;
    paint({
      phase: "scoring",
      status: "文字起こしの最終結果を取得して判定しています…",
    });
    host.clearTimeout(state.restartTimer);
    state.restartTimer = null;
    if (r) {
      state.stopTimer = host.setTimeout(
        () => finalize(token, item, true),
        1600,
      );
      try {
        r.stop();
      } catch (_) {
        finalize(token, item, true);
      }
    } else finalize(token, item);
  }
  function reconnect() {
    cancel();
    begin();
  }
  return { begin, stop, cancel, setItem, reconnect };
}


/* Apple WebKit compatibility: spoken cue then a one-shot native recognition
   session allowed to finish naturally. See WebKit bug 321436. */
export function createNaturalReadingController({host,onChange,onScore,calculate,getThreshold=()=>75}){
 let item=null,rec=null,cue=null,token=0,phase="idle",spoken="",timer=null,readyTimer=null,signals={audio:false,voice:false,text:false,ready:false};
 const clear=()=>{if(timer!==null){host.clearTimeout(timer);timer=null;}if(readyTimer!==null){host.clearTimeout(readyTimer);readyTimer=null;}};
 const paint=status=>onChange({phase,transcript:spoken,status,signals:{...signals}});
 const detach=r=>{if(r)r.onstart=r.onaudiostart=r.onspeechstart=r.onresult=r.onerror=r.onend=null;};
 function cancel(){token++;clear();const r=rec,u=cue;rec=null;cue=null;phase="idle";detach(r);if(r)try{r.abort();}catch(_){}if(u){u.onend=u.onerror=null;try{host.speechSynthesis?.cancel();}catch(_){}}}
 function setItem(next){cancel();item=next;spoken="";signals={audio:false,voice:false,text:false,ready:false};paint("音読スタートを押してください。");}
 function begin(){
  if(!item||phase!=="idle")return;
  const C=host.webkitSpeechRecognition||host.SpeechRecognition;if(!C){paint("音声認識に対応したブラウザでお試しください。");return;}
  const id=++token,target=item;spoken="";signals={audio:false,voice:false,text:false,ready:false};phase="starting";
  const valid=()=>id===token&&item?.id===target.id;
  const fail=message=>{if(!valid())return;clear();phase="idle";paint(message);};
  const listen=()=>{
   if(!valid()||phase!=="starting")return;clear();cue=null;
   let r;try{r=new C();r.lang="en-US";r.continuous=false;r.interimResults=true;r.maxAlternatives=1;}catch(_){fail("マイクを準備できません。再接続してください。");return;}
   rec=r;phase="starting";const current=()=>valid()&&rec===r;let error="",confirmed="";
   const prepareReady=()=>{if(!current()||signals.ready)return;host.clearTimeout(readyTimer);readyTimer=host.setTimeout(()=>{readyTimer=null;if(!current())return;signals.ready=true;phase="listening";paint("Speak now! 英文を読み、読み終えたら少し静かにしてください。");},300);};
   r.onstart=()=>{if(current())paint("マイク接続中 · Speak now! を待ってください。");};
   r.onaudiostart=()=>{if(current()){signals.audio=true;paint("マイク入力開始。まもなく音読できます。");prepareReady();}};
   r.onspeechstart=()=>{if(current()){signals.voice=true;prepareReady();paint("音声を検出しました。");}};
   r.onresult=event=>{if(!current())return;const words=Array.from(event.results||[]).map(x=>String(x?.[0]?.transcript||"").trim()).filter(Boolean);if(!words.length)return;spoken=words.join(" ");confirmed=Array.from(event.results||[]).filter(x=>x.isFinal!==false).map(x=>String(x?.[0]?.transcript||"").trim()).filter(Boolean).join(" ");signals={audio:true,voice:true,text:true,ready:true};host.clearTimeout(readyTimer);readyTimer=null;phase="listening";paint("Speak now! 文字起こし中 · 英文を最後まで読みましょう。");};
   r.onerror=event=>{if(!current())return;error=String(event.error||"unknown");paint("音声認識: "+error+" · 終了を待っています。");};
   r.onend=()=>{if(!current())return;clear();detach(r);rec=null;phase="idle";
    if(!confirmed||["not-allowed","service-not-allowed","audio-capture","language-not-supported"].includes(error)){paint(error?"認識終了: "+error+"。再接続して試してください。":"文字起こしがありません。再試行してください。");return;}
    spoken=confirmed;const result=calculate(target.sentence,spoken).percent;paint(result>=getThreshold()?"✓ 合格！次のシーンへ進めます。":`${getThreshold()}%以上で合格です。再挑戦しましょう。`);onScore(result,spoken,target.id);
   };
   timer=host.setTimeout(()=>{if(current())paint(signals.text?"自然終了を待っています。読み終えたら少し静かにしてください。":"文字起こしが届いていません。マイクを再接続するか、Safariを完全終了して再度お試しください。");},12000);
   paint("マイク準備中 · Speak now! が出るまで待ってください。");try{r.start();}catch(error){detach(r);rec=null;fail("マイク開始エラー: "+(error.message||"再接続してください。"));}
  };
  paint("マイク準備中 · 緑の Speak now! が出るまで待ってください。");const synth=host.speechSynthesis,U=host.SpeechSynthesisUtterance;
  if(!synth||!U){listen();return;}
  try{const u=new U("Please wait.");cue=u;u.lang="en-US";u.rate=1;u.volume=.65;u.onend=()=>{if(valid()&&cue===u)listen();};u.onerror=()=>{if(valid()&&cue===u)listen();};
   timer=host.setTimeout(()=>{if(!valid()||cue!==u)return;cue=null;u.onend=u.onerror=null;try{synth.cancel();}catch(_){}listen();},5000);synth.speak(u);
  }catch(_){cue=null;listen();}
 }
 function stop(){if(phase==="listening")paint("読み終えたら静かにしてください。自動で判定します。");}
 return {begin,stop,cancel,setItem,reconnect(){cancel();begin();}};
}

