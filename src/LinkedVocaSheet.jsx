import React,{useState,useEffect,useCallback} from 'react';
import VocaSheet from './components/VocaSheet.jsx';
import {playModelSpeech,cancelModelSpeech} from './lib/modelSpeech.js';
import './VocaDash.css';
import {safeLoad,STORAGE_KEY} from './lib/learning.js';
export default function LinkedVocaSheet(){
 const [sound,setSound]=useState(true);
 const [records,setRecords]=useState(()=>safeLoad().records);
 useEffect(()=>{const update=e=>{if(e.type==='focus'||e.key===STORAGE_KEY||e.key===null)setRecords(safeLoad().records)};window.addEventListener('storage',update);window.addEventListener('focus',update);return()=>{window.removeEventListener('storage',update);window.removeEventListener('focus',update)};},[]);
 const [query]=useState(()=>new URLSearchParams(location.search).get('q')?.slice(0,100)||'');
 const speak=useCallback((entry,example=false)=>{if(sound)playModelSpeech(example?entry.english:entry.word);},[sound]);
 const home=useCallback(()=>{cancelModelSpeech();window.open('/','_blank','noopener,noreferrer');},[]);
 useEffect(()=>()=>cancelModelSpeech(),[]);
 return <VocaSheet records={records} embedded={window.parent!==window&&new URLSearchParams(location.search).get('embed')==='1'} initialQuery={query} sound={sound} onSound={setSound} onSpeak={speak} onStopAudio={cancelModelSpeech} onClose={home}/>;
}
