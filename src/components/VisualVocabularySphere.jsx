import React,{useEffect,useRef} from 'react';
import atlas from 'virtual:visual-sphere-atlas';
import './VisualVocabularySphere.css';

const TAU=Math.PI*2;
function tilePath(ctx,x,y,w,h,r){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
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
  const image=new Image();
  const projected=[];
  const slow=(navigator.deviceMemory||8)<=4||(navigator.hardwareConcurrency||8)<=4;
  let fps=slow?15:24,raf=0,timer=0,idle=0,initial=0,loaded=false,disposed=false,last=0,angle=.65,width=0,height=0,over=0,visible=true;
  const clear=()=>{if(raf)cancelAnimationFrame(raf);if(timer)clearTimeout(timer);raf=timer=0;last=0;};
  const drawable=()=>!disposed&&loaded&&enabled.current&&visible&&!document.hidden&&width>0&&height>0;
  function draw(){
   if(!drawable())return;
   const start=performance.now(),cx=width*.5,cy=height*.5,rx=width*.445,ry=height*.36;
   ctx.clearRect(0,0,width,height);
   const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,Math.max(rx,ry));
   glow.addColorStop(0,'rgba(255,221,153,.13)');glow.addColorStop(.7,'rgba(255,219,143,.07)');glow.addColorStop(1,'rgba(255,219,143,0)');
   ctx.fillStyle=glow;ctx.fillRect(0,0,width,height);
   // Two narrow elliptical light trails, with a deliberately empty centre.
   const rotation=-.035;
   ctx.save();ctx.translate(cx,cy);ctx.rotate(rotation);
   for(const [r,alpha,stroke] of [[1,.82,1.4],[.89,.37,.8]]){
    ctx.beginPath();ctx.ellipse(0,0,rx*r,ry*r,0,0,TAU);
    ctx.strokeStyle='rgba(255,222,135,'+alpha+')';ctx.lineWidth=stroke*Math.max(1,width/900);
    ctx.shadowColor='rgba(255,191,73,.65)';ctx.shadowBlur=5;ctx.stroke();
   }
   ctx.restore();
   projected.length=0;
   const count=Math.min(atlas.count,width<540?12:22);
   for(let i=0;i<count;i++){
    const t=i*TAU/count+angle,depth=Math.sin(t),x=rx*Math.cos(t),y=ry*depth;
    // Select different artwork on each completed lap, never flash mid-orbit.
    const index=(i*Math.max(1,Math.floor(atlas.count/count))+Math.floor((angle+i*TAU/count+Math.PI/2)/TAU)*count)%atlas.count;
    projected.push({i:index,depth,x:cx+x*Math.cos(rotation)-y*Math.sin(rotation),y:cy+x*Math.sin(rotation)+y*Math.cos(rotation)});
   }
   projected.sort((a,b)=>a.depth-b.depth);
   for(const v of projected){
    const near=(v.depth+1)/2,base=Math.min(width*.049,height*.235),w=base*(.68+.32*near),h=w*.78;
    const x=v.x-w/2,y=v.y-h/2,r=Math.max(2,w*.13);
    ctx.save();ctx.globalAlpha=.44+.51*near;
    tilePath(ctx,x,y,w,h,r);ctx.clip();
    ctx.fillStyle='#ead9ab';ctx.fillRect(x,y,w,h);
    ctx.drawImage(image,(v.i%atlas.columns)*atlas.tile,Math.floor(v.i/atlas.columns)*atlas.tile,atlas.tile,atlas.tile,x,y,w,h);
    ctx.fillStyle='rgba(255,213,144,.065)';ctx.fillRect(x,y,w,h);ctx.restore();
    ctx.save();ctx.globalAlpha=.38+.52*near;tilePath(ctx,x,y,w,h,r);
    ctx.strokeStyle='#fff0c5';ctx.lineWidth=Math.max(.8,width/1200);
    ctx.shadowColor='rgba(255,193,89,.68)';ctx.shadowBlur=near*4;ctx.stroke();ctx.restore();
   }
   if(performance.now()-start>10){if(++over>=8)fps=15;}else over=Math.max(0,over-1);
  }
  function frame(now){
   raf=0;if(!drawable()||motion.matches){last=0;return;}
   if(last)angle=(angle+Math.min(now-last,200)*TAU/60000)%(TAU*atlas.count);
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
 return <canvas ref={canvasRef} aria-hidden="true" className="lh-visual-orbit" style={active?undefined:{visibility:'hidden'}}/>;
}
