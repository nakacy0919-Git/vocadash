import React,{useEffect,useRef} from 'react';
import atlas from 'virtual:visual-sphere-atlas';
import './VisualVocabularySphere.css';

const GOLDEN=Math.PI*(3-Math.sqrt(5));
function points(count){
 return Array.from({length:count},(_,i)=>{
  const y=1-2*(i+.5)/count,r=Math.sqrt(1-y*y),a=i*GOLDEN;
  return {x:r*Math.cos(a),y,z:r*Math.sin(a),i};
 });
}
export default function VisualVocabularySphere({active=true}){
 const canvasRef=useRef(null),enabled=useRef(active),refresh=useRef(null);
 useEffect(()=>{enabled.current=active;refresh.current?.();},[active]);
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas||!atlas?.url)return;
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  const connection=navigator.connection;
  if(connection?.saveData)return;
  const image=new Image(),vertices=points(atlas.count);
  const projected=vertices.map(v=>({...v,depth:0,px:0,py:0,scale:1}));
  const slow=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
  let fps=slow?15:24,raf=0,timer=0,idle=0,initial=0,loaded=false,disposed=false,last=0,angle=.65,width=0,height=0,over=0,visible=true;
  const clear=()=>{if(raf)cancelAnimationFrame(raf);if(timer)clearTimeout(timer);raf=timer=0;last=0;};
  const drawable=()=>!disposed&&loaded&&enabled.current&&visible&&!document.hidden&&width>0&&height>0;
  function draw(){
   if(!drawable())return;
   const start=performance.now(),R=Math.min(width,height)*.43,cx=width/2,cy=height/2,ca=Math.cos(angle),sa=Math.sin(angle),tilt=-.20,ct=Math.cos(tilt),st=Math.sin(tilt);
   ctx.clearRect(0,0,width,height);
   const halo=ctx.createRadialGradient(cx,cy,R*.15,cx,cy,R*1.22);
   halo.addColorStop(0,'rgba(252,221,161,0.05)');halo.addColorStop(.72,'rgba(240,191,108,0.12)');halo.addColorStop(1,'rgba(240,191,108,0)');
   ctx.fillStyle=halo;ctx.fillRect(0,0,width,height);
   for(const v of projected){
    const x=v.x*ca+v.z*sa,z=v.z*ca-v.x*sa,y=v.y*ct-z*st,depth=v.y*st+z*ct;
    const scale=2.9/(2.9-depth*.75);
    v.depth=depth;v.px=cx+x*R*scale;v.py=cy+y*R*scale;v.scale=scale;
   }
   projected.sort((a,b)=>a.depth-b.depth);
   const base=R*Math.sqrt(4*Math.PI/atlas.count)*.68;
   for(const v of projected){
    if(v.depth<-.12&&v.i%3!==0)continue;
    const size=base*v.scale*(.79+.21*Math.max(0,v.depth));
    ctx.globalAlpha=v.depth<0?.15+.14*(v.depth+1):.36+.57*v.depth;
    ctx.drawImage(image,(v.i%atlas.columns)*atlas.tile,Math.floor(v.i/atlas.columns)*atlas.tile,atlas.tile,atlas.tile,v.px-size/2,v.py-size/2,size,size);
   }
   ctx.globalAlpha=1;
   if(performance.now()-start>10){if(++over>=8)fps=15;}else over=Math.max(0,over-1);
  }
  function frame(now){
   raf=0;if(!drawable()||motion.matches){last=0;return;}
   if(last)angle=(angle+Math.min(now-last,200)*Math.PI*2/60000)%(Math.PI*2);
   last=now;draw();
   timer=window.setTimeout(()=>{timer=0;raf=requestAnimationFrame(frame);},Math.max(0,1000/fps-(performance.now()-now)-8));
  }
  function sync(){
   clear();if(!drawable())return;draw();if(!motion.matches)raf=requestAnimationFrame(frame);
  }
  function resize(){
   const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.4,1024/Math.max(rect.width,rect.height,1));
   const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
   if(w!==width||h!==height){width=w;height=h;canvas.width=w;canvas.height=h;sync();}
  }
  refresh.current=sync;
  const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;ro?.observe(canvas);
  const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting!==false;sync();}):null;io?.observe(canvas);
  window.addEventListener('resize',resize);document.addEventListener('visibilitychange',sync);
  if(motion.addEventListener)motion.addEventListener('change',sync);else motion.addListener?.(sync);
  image.onload=()=>{if(disposed)return;loaded=true;resize();sync();};
  image.onerror=()=>{loaded=false;clear();};
  const startLoad=()=>{if(!disposed){image.decoding='async';image.src=atlas.url;}};
  // Never block the first paint or make individual vocabulary-image requests.
  if(typeof window.requestIdleCallback==='function')idle=window.requestIdleCallback(startLoad,{timeout:1800});
  else initial=window.setTimeout(startLoad,500);
  resize();
  return ()=>{disposed=true;clear();if(idle)window.cancelIdleCallback?.(idle);if(initial)clearTimeout(initial);image.onload=image.onerror=null;ro?.disconnect();io?.disconnect();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',sync);if(motion.removeEventListener)motion.removeEventListener('change',sync);else motion.removeListener?.(sync);refresh.current=null;};
 },[]);
 if(!atlas?.url)return null;
 return <canvas ref={canvasRef} aria-hidden="true" className="lh-visual-sphere" style={active?undefined:{visibility:'hidden'}}/>;
}
