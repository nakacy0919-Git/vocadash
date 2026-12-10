import React,{useEffect,useRef,useState} from 'react';
import {createPortal} from 'react-dom';
import {playCorrectChime} from '../lib/missionCelebration.js';
import {missionPrompt} from '../lib/missionPresentation.js';
import {playModelSpeech} from '../lib/modelSpeech.js';
export default function MissionQuiz({item,options,challenge,retry,feedback,onCorrect,onWrong,onNext}){
 const [chosen,setChosen]=useState(null),[celebrate,setCelebrate]=useState(false);const locked=useRef(false),sound=useRef(null);
 useEffect(()=>()=>sound.current?.(),[]);
 useEffect(()=>{if(!celebrate)return;const id=setTimeout(()=>setCelebrate(false),1250);return()=>clearTimeout(id);},[celebrate]);
 const prompt=missionPrompt(item),correct=feedback?.kind==='correct';
 function answer(x){if(locked.current||feedback)return;locked.current=true;setChosen(x);if(x===item.word){setCelebrate(true);sound.current=playCorrectChime(window);onCorrect();}else onWrong();}
 return <section className="vm-quiz" aria-label="語彙選択">
 {celebrate&&correct&&createPortal(<div className="vd-correct-overlay" aria-hidden="true"><div className="vd-correct-burst"><div className="vd-correct-halo"/><div className="vd-correct-rays"/>{Array.from({length:16},(_,i)=><i key={i} className="vd-correct-spark" style={{'--angle':i*22.5+'deg','--distance':(i%2?132:108)+'px','--spark-color':['#99e831','#f9cf43','#2dc77b','#fff'][i%4]}}/>)}<div className="vd-correct-medallion"><svg viewBox="0 0 100 100"><path d="M25 51 43 69 77 33" fill="none" stroke="white" strokeWidth="11" strokeLinecap="round" strokeLinejoin="round"/></svg></div><div className="vd-correct-caption">正解！</div><div className="vd-correct-sub">EXCELLENT!</div></div></div>,document.body)}
 <header className="vm-quiz-head"><div><div className="vm-step-caption"><span>STEP 01</span><em>/</em> VOCABULARY CHALLENGE</div><h2><svg viewBox="0 0 28 28" aria-hidden="true"><path d="M14 6C10 2 4 3 2 5v18c4-3 8-3 12 0 4-3 8-3 12 0V5c-2-2-8-3-12 1Z M14 6v17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round"/></svg>単語チャレンジ</h2></div><b>⚡ Challenge {challenge}/4{retry?' · 再挑戦':''}</b></header><div className="vm-quiz-body">
 <div className="vm-quiz-prompt"><small>{prompt?'空欄に入る英単語を選びましょう':'日本語の意味に合う英単語を選びましょう'}</small><div className="vm-quiz-meaning">{item.meaning}</div>{prompt&&<h2 lang="en">{prompt.split('________').map((part,i)=><React.Fragment key={i}>{i>0&&<span className="vm-blank" aria-label="空欄">{correct?item.word:""}</span>}{part}</React.Fragment>)}</h2>}</div>
 <div className="vm-quiz-options">{options.map((x,i)=><button key={x} disabled={!!feedback||chosen!==null} className={(feedback&&x===item.word?'is-correct ':'')+(feedback&&x===chosen&&x!==item.word?'is-wrong':'')} onClick={()=>answer(x)}><span className="vm-option-number">{i+1}</span><strong lang="en">{x}</strong>{feedback&&x===item.word&&<span className="vm-option-mark">✓</span>}{feedback&&x===chosen&&x!==item.word&&<span className="vm-option-mark">×</span>}</button>)}</div>
 </div>
 {correct?<div className="vm-correct-celebration" role="status"><strong><span aria-hidden="true">✓</span>正解！</strong><button type="button" className="vm-next-audio" onClick={onNext}>例文音読へ →</button></div>:feedback&&<div className="vm-quiz-review" role="status"><div><span className="vm-quiz-review-label">LEARN FROM YOUR ANSWER</span><h3>{item.word} <small>{item.meaning}</small></h3><p lang="en">{item.sentence}</p>{(item.examples||[]).find(e=>e.en===item.sentence)?.ja&&<p>{item.examples.find(e=>e.en===item.sentence).ja}</p>}{item.english===item.sentence&&!(item.examples||[]).find(e=>e.en===item.sentence)?.ja&&item.japanese&&<p>{item.japanese}</p>}</div><div className="vm-quiz-review-actions"><button onClick={()=>playModelSpeech(item.sentence,{rate:.85})}>♫ 例文を聞く</button><button className="vm-quiz-next" onClick={onNext}>次へ · あとで再挑戦 →</button></div></div>}
 </section>;
}
