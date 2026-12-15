import React,{useState} from 'react';
import manifest from '../data/media-cdn.json';
import {cdnImageSource} from '../lib/mediaCdn.js';
// Keep the original source and original error handler as the final fallback.
const failed=new Set();
export default function CdnImage({src,onError,referrerPolicy,...props}){
 const [fallback,setFallback]=useState(null);
 const target=cdnImageSource(src,manifest);
 const remote=target!==src&&fallback!==target&&!failed.has(target);
 return <img {...props} src={remote?target:src} referrerPolicy={remote?'no-referrer':referrerPolicy} onError={event=>{
  if(remote){if(failed.size<2048)failed.add(target);setFallback(target);return;}
  onError?.(event);
 }}/>;
}
