import React,{useEffect,useState} from 'react';
const KEY='vd-book-example-ink-v1';
const defaults={english:'target',japanese:false};
export function useBookExampleInk(){
 const [ink,setInk]=useState(()=>{try{const v=JSON.parse(localStorage.getItem(KEY)||'null');return {english:['normal','target','all'].includes(v?.english)?v.english:defaults.english,japanese:v?.japanese===true};}catch{return defaults;}});
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify(ink));}catch{}},[ink]);
 return [ink,setInk];
}
export default function BookExampleSettings({ink,onChange}){
 return <div className="vs-example-settings"><label>英文の文字色<select value={ink.english} onChange={e=>onChange({...ink,english:e.target.value})}><option value="normal">通常色（隠さない）</option><option value="target">対象単語だけ隠せる色</option><option value="all">英文全体を隠せる色</option></select></label><label>日本語訳の文字色<select value={ink.japanese?'hide':'normal'} onChange={e=>onChange({...ink,japanese:e.target.value==='hide'})}><option value="normal">通常色（隠さない）</option><option value="hide">赤シートで隠せる色</option></select></label><small>和訳は常に表示します。隠せる色の文字は、赤シート（選択中のカラーシート）を重ねると見えなくなります。</small></div>;
}
