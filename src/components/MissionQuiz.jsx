import React,{useRef,useState} from 'react';
import {missionPrompt} from '../lib/missionPresentation.js';
import {playModelSpeech} from '../lib/modelSpeech.js';
export default function MissionQuiz({item,options,challenge,retry,feedback,onCorrect,onWrong,onNext}){
 const [chosen,setChosen]=useState(null);const locked=useRef(false);
 const prompt=missionPrompt(item);
 function answer(x){if(locked.current||feedback)return;locked.current=true;setChosen(x);if(x===item.word)onCorrect();else onWrong();}
 return <section className="vm-quiz" aria-label="語彙選択">
 <header className="vm-quiz-head"><span>STEP 01 <i/> VOCABULARY CHALLENGE</span><b>Challenge {challenge}/4{retry?' · 再挑戦':''}</b></header>
 <div className="vm-quiz-prompt"><small>{prompt?'空欄に入る英単語を選びましょう':'日本語の意味に合う英単語を選びましょう'}</small><div className="vm-quiz-meaning">{item.meaning}</div>{prompt&&<h2 lang="en">{prompt.split('________').map((part,i)=><React.Fragment key={i}>{i>0&&<span className="vm-blank" aria-label="空欄">＿＿＿＿</span>}{part}</React.Fragment>)}</h2>}</div>
 <div className="vm-quiz-options">{options.map((x,i)=><button key={x} disabled={!!feedback||chosen!==null} className={(feedback&&x===item.word?'is-correct ':'')+(feedback&&x===chosen&&x!==item.word?'is-wrong':'')} onClick={()=>answer(x)}><span className="vm-option-number">{i+1}</span><strong lang="en">{x}</strong>{feedback&&x===item.word&&<span className="vm-option-mark">✓</span>}{feedback&&x===chosen&&x!==item.word&&<span className="vm-option-mark">×</span>}</button>)}</div>
 {feedback&&<div className="vm-quiz-review" role="status"><div><span className="vm-quiz-review-label">LEARN FROM YOUR ANSWER</span><h3>{item.word} <small>{item.meaning}</small></h3><p lang="en">{item.sentence}</p>{(item.examples||[]).find(e=>e.en===item.sentence)?.ja&&<p>{item.examples.find(e=>e.en===item.sentence).ja}</p>}{item.english===item.sentence&&!(item.examples||[]).find(e=>e.en===item.sentence)?.ja&&item.japanese&&<p>{item.japanese}</p>}</div><div className="vm-quiz-review-actions"><button onClick={()=>playModelSpeech(item.sentence,{rate:.85})}>♫ 例文を聞く</button><button className="vm-quiz-next" onClick={onNext}>次へ · あとで再挑戦 →</button></div></div>}
 </section>;
}
