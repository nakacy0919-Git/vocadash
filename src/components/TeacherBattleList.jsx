import React,{useMemo,useState} from 'react';
import {parseTeacherWords,matchTeacherWords,selectedTeacherRows,MIN_TEACHER_WORDS,MAX_TEACHER_WORDS,courseTeacherRecord} from '../lib/teacherBattle.js';
import {bookConceptVisual,exampleVisual} from '../lib/profileVisuals.js';
import {assetImage} from '../lib/learning.js';
import LearningImage from './LearningImage.jsx';
import './TeacherBattleList.css';

export function teacherMedia(r){
 if(!r)return {};
 const example=r.examples?.find(e=>e.en&&e.ja);
 const image=assetImage(r.image||'')||bookConceptVisual({word:r.headword,meaning:r.meaningJa,partOfSpeech:r.partOfSpeech,sense:r})?.src||'';
 return {image,example,exampleImage:example?exampleVisual(r.headword,example.en)?.src||'':''};
}
export default function TeacherBattleList({records,initialRows=[],onApply,loadCourseIndex}){
 const [raw,setRaw]=useState(()=>initialRows.map(r=>r.headword).join('\n'));
 const [selected,setSelected]=useState(()=>Object.fromEntries(initialRows.map(r=>[parseTeacherWords(r.headword).words[0]?.key,r.senseId])));
 const [confirmed,setConfirmed]=useState(false),[extra,setExtra]=useState(()=>initialRows.filter(r=>r.senseId.startsWith('teacher-course:'))),[searching,setSearching]=useState(false),[searched,setSearched]=useState(false),[searchError,setSearchError]=useState(false);
 const allRecords=useMemo(()=>extra.length?[...records,...extra]:records,[records,extra]);
 const parsed=useMemo(()=>parseTeacherWords(raw),[raw]);
 const matches=useMemo(()=>matchTeacherWords(parsed.words,allRecords),[parsed,allRecords]);
 const rows=useMemo(()=>selectedTeacherRows(matches,selected),[matches,selected]);
 const missing=matches.filter(m=>!m.senses.length),unresolved=matches.length-missing.length-rows.length;
 function change(v){setRaw(v);setConfirmed(false);setSearched(false);}
 async function searchCourses(){setSearching(true);setSearchError(false);try{const index=await loadCourseIndex();const found=missing.map(m=>courseTeacherRecord(index.get(m.key))).filter(Boolean);setExtra(prev=>[...new Map([...prev,...found].map(r=>[r.senseId,r])).values()]);setSearched(true);}catch{setSearchError(true);}finally{setSearching(false);}}
 return <section className="teacher-list" aria-label="先生の単語リスト">
  <div className="teacher-list-input"><h3>単語リストを貼り付け</h3><p>1行に1語・熟語、またはカンマ区切り。最大{MAX_TEACHER_WORDS}語。</p>
   <textarea aria-label="英単語リスト" value={raw} disabled={searching} onChange={e=>change(e.target.value)} placeholder={'environment\nprotect\ntake care of\nachieve'} maxLength={30000} spellCheck={false}/>
   <div className="teacher-list-stats" role="status"><strong>{rows.length}語 確定</strong><span>{unresolved}語 意味選択待ち</span><span>{missing.length}語 未登録</span></div>
   {parsed.overflow&&<p role="alert">200語以内にしてください。</p>}
   {missing.length>0&&loadCourseIndex&&!searched&&<button className="teacher-list-search" disabled={searching} onClick={searchCourses}>{searching?'教材を検索中…':'未登録語を他の教材からも検索'}</button>}{searchError&&<small role="alert">教材の追加検索に失敗しました。再試行できます。</small>}{missing.length>0&&<label className="teacher-list-confirm"><input type="checkbox" checked={confirmed} onChange={e=>setConfirmed(e.target.checked)}/> 未登録の{missing.length}語を除外して作成する</label>}
   <button className="teacher-list-apply" disabled={searching||rows.length<MIN_TEACHER_WORDS||unresolved>0||parsed.overflow||(missing.length>0&&!confirmed)} onClick={()=>onApply(rows)}>この{rows.length}語で対戦する →</button>
   {rows.length<MIN_TEACHER_WORDS&&<small>対戦には登録済みの単語が4語以上必要です。</small>}
  </div>
  <div className="teacher-list-preview" aria-label="照合結果"><h3>教材との照合結果</h3>{!matches.length&&<p>貼り付けた英単語の意味・画像・例文がここに表示されます。</p>}
   {matches.map(m=>{
    const r=rows.find(r=>m.senses.includes(r)),media=teacherMedia(r);
    return <article key={m.key} className="teacher-list-row"><div className="teacher-list-word"><strong>{m.word}</strong>{!m.senses.length?<span className="teacher-list-missing">未登録</span>:m.senses.length>1?<span>{r?'意味選択済み':'意味を選択'}</span>:<span>リンク済み</span>}</div>
    {m.senses.length>1&&<div className="teacher-list-senses" role="group" aria-label={m.word+' の意味'}>{m.senses.map(s=><button key={s.senseId} aria-pressed={r?.senseId===s.senseId} onClick={()=>setSelected(prev=>({...prev,[m.key]:s.senseId}))}>{s.partOfSpeech} · {s.meaningJa}</button>)}</div>}
    {r&&<div className="teacher-list-detail"><LearningImage key={r.senseId} src={media.image||media.exampleImage} className="teacher-list-image" compact/><div><b>{r.partOfSpeech} · {r.meaningJa}</b>{media.example&&<><p>{media.example.en}</p><small>{media.example.ja}</small></>}</div></div>}
    </article>;
   })}
  </div>
 </section>;
}
