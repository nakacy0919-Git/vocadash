import CdnImage from './CdnImage.jsx';
import React,{useRef,useState} from 'react';
export default function WordImageGallery({images=[]}){
 const [index,setIndex]=useState(0),start=useRef(null);
 const count=images.length,current=images[Math.min(index,count-1)];
 if(!current)return null;
 const move=delta=>setIndex(i=>(i+delta+count)%count);
 return <div className="vs-gallery" onKeyDown={e=>{if(count>1&&['ArrowLeft','ArrowRight'].includes(e.key)){e.preventDefault();move(e.key==='ArrowLeft'?-1:1);}}}>
  <CdnImage key={current.src} src={current.src} alt={current.alt||''} draggable={false} onTouchStart={e=>{start.current=e.touches[0]?.clientX??null;}} onTouchEnd={e=>{const x=e.changedTouches[0]?.clientX;if(count>1&&start.current!==null&&typeof x==='number'&&Math.abs(x-start.current)>45)move(x<start.current?1:-1);start.current=null;}}/>
  {count>1&&<div className="vs-gallery-nav"><button type="button" onClick={()=>move(-1)} aria-label="前の画像">‹</button><span aria-live="polite">{index+1} / {count}</span><button type="button" onClick={()=>move(1)} aria-label="次の画像">›</button></div>}
  {current.label&&<div className="vs-gallery-label" aria-live="polite">{current.label}{current.example&&<small lang="en">{current.example}</small>}</div>}
 </div>;
}
