import React,{useEffect,useRef} from 'react';
import atlas from 'virtual:visual-sphere-atlas';
import './VisualVocabularySphere.css';

const TAU=Math.PI*2,clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
function surface(w,h){const c=document.createElement('canvas');c.width=w;c.height=h;return c;}
function round(ctx,x,y,w,h,r){
 ctx.beginPath();ctx.moveTo(x+r,y);ctx.lineTo(x+w-r,y);ctx.quadraticCurveTo(x+w,y,x+w,y+r);ctx.lineTo(x+w,y+h-r);ctx.quadraticCurveTo(x+w,y+h,x+w-r,y+h);ctx.lineTo(x+r,y+h);ctx.quadraticCurveTo(x,y+h,x,y+h-r);ctx.lineTo(x,y+r);ctx.quadraticCurveTo(x,y,x+r,y);ctx.closePath();
}
// Rasterize the expensive rounded gold frames once, not on every animation frame.
function makeCards(image){
 const w=124,h=96,cols=12,sheet=surface(cols*w,Math.ceil(atlas.count/cols)*h),g=sheet.getContext('2d');
 for(let i=0;i<atlas.count;i++){
  const x=i%cols*w+9,y=Math.floor(i/cols)*h+9,cw=w-18,ch=h-18;
  g.save();round(g,x,y,cw,ch,13);g.shadowColor='#ffbf43';g.shadowBlur=9;g.fillStyle='#ffe3a0';g.fill();g.restore();
  g.save();round(g,x+2,y+2,cw-4,ch-4,11);g.clip();
  // Preserve the aspect ratio of the source rather than stretching it.
  const crop=atlas.tile*ch/cw,sy=Math.floor(i/atlas.columns)*atlas.tile+(atlas.tile-crop)/2;
  g.drawImage(image,i%atlas.columns*atlas.tile,sy,atlas.tile,crop,x+2,y+2,cw-4,ch-4);
  g.restore();
  const gold=g.createLinearGradient(x,y,x+cw,y+ch);gold.addColorStop(0,'#fffbe7');gold.addColorStop(.35,'#ffe4a0');gold.addColorStop(.68,'#c88b35');gold.addColorStop(1,'#fff4c2');
  round(g,x,y,cw,ch,13);g.strokeStyle=gold;g.lineWidth=2.4;g.stroke();
 }
 return {sheet,w,h,cols};
}
function geometry(w,h){
 const cx=w*.5,cy=h*.5,rx=w*.448,ry=h*.365,tilt=-.035,co=Math.cos(tilt),si=Math.sin(tilt);
 const pos=(a,scale=1)=>{const x=rx*Math.cos(a)*scale,y=ry*Math.sin(a)*scale;return {x:cx+x*co-y*si,y:cy+x*si+y*co,depth:Math.sin(a)};};
 // Equal arc-length spacing avoids stacks of tiles at the two ends.
 const steps=480,dist=[0];let prev=pos(0);
 for(let i=1;i<=steps;i++){const q=pos(i/steps*TAU);dist.push(dist[i-1]+Math.hypot(q.x-prev.x,q.y-prev.y));prev=q;}
 const total=dist[steps];
 const angleAt=f=>{const d=((f%1+1)%1)*total;let lo=0,hi=steps;while(hi-lo>1){const m=(hi+lo)>>1;if(dist[m]<=d)lo=m;else hi=m;}return (lo+(d-dist[lo])/(dist[hi]-dist[lo]))/steps*TAU;};
 return {cx,cy,rx,ry,tilt,pos,angleAt};
}
function makeTrail(w,h,geo){
 const c=surface(w,h),g=c.getContext('2d'),{cx,cy,rx,ry,tilt}=geo;
 const aura=g.createRadialGradient(cx,cy,0,cx,cy,rx);
 aura.addColorStop(0,'rgba(255,206,102,.19)');aura.addColorStop(.55,'rgba(255,192,79,.10)');aura.addColorStop(1,'rgba(255,192,79,0)');g.fillStyle=aura;g.fillRect(0,0,w,h);
 g.save();g.translate(cx,cy);g.rotate(tilt);
 for(const [factor,opacity] of [[1,1],[.91,.65]]){
  const trace=()=>{g.beginPath();g.ellipse(0,0,rx*factor,ry*factor,0,0,TAU);};
  g.globalAlpha=opacity;
  trace();g.strokeStyle='rgba(255,164,35,.16)';g.lineWidth=14;g.shadowColor='#ffb52d';g.shadowBlur=15;g.stroke();
  trace();g.shadowBlur=5;g.strokeStyle='rgba(255,202,79,.7)';g.lineWidth=4;g.stroke();
  trace();g.shadowBlur=0;g.strokeStyle='#ffe6a1';g.lineWidth=1.6;g.stroke();
  g.beginPath();g.ellipse(0,0,rx*factor,ry*factor,0,0,Math.PI);g.strokeStyle='#fff7d0';g.lineWidth=2.2;g.stroke();
 }
 g.restore();return c;
}
function comet(g,geo,head,scale,strength){
 // A flowing gold ribbon with a long soft tail and a bright white-gold head.
 const length=.82,segments=20;
 g.save();g.lineCap='round';
 for(let i=0;i<segments;i++){
  const f=i/segments,a=head-length*(1-f),b=head-length*(1-(i+1)/segments),p=geo.pos(a,scale),q=geo.pos(b,scale);
  g.beginPath();g.moveTo(p.x,p.y);g.lineTo(q.x,q.y);g.globalAlpha=strength*f*f;
  g.strokeStyle='#ffb52a';g.lineWidth=7;g.stroke();g.strokeStyle='#fff2ae';g.lineWidth=2.2;g.stroke();
 }
 const p=geo.pos(head,scale);g.globalAlpha=strength;g.beginPath();g.arc(p.x,p.y,2.7,0,TAU);g.fillStyle='#fffbe8';g.fill();g.restore();
}
export default function VisualVocabularySphere({active=true}){
 const canvasRef=useRef(null),enabled=useRef(active),refresh=useRef(null);
 useEffect(()=>{enabled.current=active;refresh.current?.();},[active]);
 useEffect(()=>{
  const canvas=canvasRef.current;if(!canvas||!atlas?.url)return;
  const ctx=canvas.getContext('2d',{alpha:true});if(!ctx)return;
  const motion=window.matchMedia('(prefers-reduced-motion: reduce)');
  if(navigator.connection?.saveData)return;
  const image=new Image();
  let raf=0,idle=0,initial=0,disposed=false,last=0,elapsed=0,width=0,height=0,visible=true,cards=null,geo=null,trail=null;
  const clear=()=>{if(raf)cancelAnimationFrame(raf);raf=0;last=0;};
  const drawable=()=>!disposed&&!!cards&&!!trail&&enabled.current&&visible&&!document.hidden&&width>0&&height>0;
  function draw(){
   if(!drawable())return;
   ctx.clearRect(0,0,width,height);ctx.drawImage(trail,0,0);
   const mobile=width/height<3.1,count=Math.min(atlas.count,mobile?14:22);
   const phase=elapsed/52000,spin=elapsed/7500*TAU;
   comet(ctx,geo,spin,1,.95);comet(ctx,geo,spin+Math.PI,.91,.68);
   const tiles=[];
   for(let i=0;i<count;i++){
    const turn=i/count+phase,a=geo.angleAt(turn),v=geo.pos(a),near=(v.depth+1)/2;
    // Swap images only at the farthest rear point and crossfade there.
    const shifted=turn+.25,lap=Math.floor(shifted),frac=shifted-lap;
    const stride=Math.max(1,Math.floor(atlas.count/count)),idx=(i*stride+lap*count)%atlas.count;
    tiles.push({...v,near,a,idx,prev:(idx-count+atlas.count)%atlas.count,mix:clamp(frac/.035,0,1)});
   }
   tiles.sort((a,b)=>a.depth-b.depth);
   for(const v of tiles){
    const near=v.near,base=Math.min(width*(mobile?.075:.078),height*.35),w=base*(.60+.40*near),h=w*cards.h/cards.w;
    const alpha=.30+.70*Math.pow(near,.72);
    ctx.save();ctx.translate(v.x,v.y);
    ctx.rotate(Math.cos(v.a)*.16);
    // Perspective narrows the edge-on cards at the left and right.
    ctx.scale(.52+.48*Math.abs(Math.sin(v.a)),1);
    const paint=(idx,opacity)=>{ctx.globalAlpha=opacity;ctx.drawImage(cards.sheet,idx%cards.cols*cards.w,Math.floor(idx/cards.cols)*cards.h,cards.w,cards.h,-w/2,-h/2,w,h);};
    if(v.mix<1)paint(v.prev,alpha*(1-v.mix));paint(v.idx,alpha*v.mix);ctx.restore();
   }
  }
  function frame(now){
   raf=0;if(!drawable()||motion.matches){last=0;return;}
   if(last)elapsed+=Math.min(now-last,100);last=now;draw();raf=requestAnimationFrame(frame);
  }
  function sync(){clear();if(!drawable())return;draw();if(!motion.matches)raf=requestAnimationFrame(frame);}
  function resize(){
   const rect=canvas.getBoundingClientRect(),dpr=Math.min(window.devicePixelRatio||1,1.75,1600/Math.max(rect.width,1),520/Math.max(rect.height,1));
   const w=Math.round(rect.width*dpr),h=Math.round(rect.height*dpr);
   if(w===width&&h===height)return;
   width=w;height=h;canvas.width=w;canvas.height=h;
   if(w>0&&h>0){geo=geometry(w,h);trail=makeTrail(w,h,geo);}else{geo=trail=null;}sync();
  }
  refresh.current=sync;
  const ro=typeof ResizeObserver==='function'?new ResizeObserver(resize):null;ro?.observe(canvas);
  const io=typeof IntersectionObserver==='function'?new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting!==false;sync();}):null;io?.observe(canvas);
  window.addEventListener('resize',resize);document.addEventListener('visibilitychange',sync);
  if(motion.addEventListener)motion.addEventListener('change',sync);else motion.addListener?.(sync);
  image.onload=()=>{if(disposed)return;cards=makeCards(image);resize();sync();};
  image.onerror=()=>{cards=null;clear();};
  const load=()=>{if(!disposed){image.decoding='async';image.src=atlas.url;}};
  if(typeof window.requestIdleCallback==='function')idle=window.requestIdleCallback(load,{timeout:1200});else initial=window.setTimeout(load,250);
  resize();
  return ()=>{disposed=true;clear();if(idle)window.cancelIdleCallback?.(idle);if(initial)clearTimeout(initial);image.onload=image.onerror=null;ro?.disconnect();io?.disconnect();window.removeEventListener('resize',resize);document.removeEventListener('visibilitychange',sync);if(motion.removeEventListener)motion.removeEventListener('change',sync);else motion.removeListener?.(sync);refresh.current=null;};
 },[]);
 if(!atlas?.url)return null;
 return <canvas ref={canvasRef} aria-hidden="true" className="lh-visual-orbit" style={active?undefined:{visibility:'hidden'}}/>;
}
