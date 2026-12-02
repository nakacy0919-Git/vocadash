import React,{useState,useEffect,useCallback} from 'react';
import VocaSheet from './components/VocaSheet.jsx';
import {playModelSpeech,cancelModelSpeech} from './lib/modelSpeech.js';
import './VocaDash.css';
export default function LinkedVocaSheet(){
 const [sound,setSound]=useState(true);
 const [query]=useState(()=>new URLSearchParams(location.search).get('q')?.slice(0,100)||'');
 const speak=useCallback((entry,example=false)=>{if(sound)playModelSpeech(example?entry.english:entry.word);},[sound]);
 const home=useCallback(()=>{cancelModelSpeech();window.open('/','_blank','noopener,noreferrer');},[]);
 useEffect(()=>()=>cancelModelSpeech(),[]);
 return <VocaSheet embedded={window.parent!==window&&new URLSearchParams(location.search).get('embed')==='1'} initialQuery={query} sound={sound} onSound={setSound} onSpeak={speak} onStopAudio={cancelModelSpeech} onClose={home}/>;
}
