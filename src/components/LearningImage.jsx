import CdnImage from './CdnImage.jsx';
import React,{useState} from 'react';
import {assetImage} from '../lib/learning.js';
import {bookConceptVisual} from '../lib/profileVisuals.js';

export const STAGE5_PREFIX='regular:regular5:';
export const stage5Word=word=>String(word?.bookId||word?.id||'').startsWith(STAGE5_PREFIX);
export function learningImageSource(word){
 const authored=typeof word?.image==='string'&&word.image?assetImage(word.image):'';
 return authored||bookConceptVisual({...word,word:word?.headword||word?.word})?.src||'';
}
export default function LearningImage({src='',className='',alt='学習用の参考画像',caption='',compact=false}){
 const [failed,setFailed]=useState('');
 if(src&&failed!==src)return <><CdnImage key={src} className={className} src={src} alt={alt} loading="lazy" decoding="async" onError={()=>setFailed(src)}/>{caption&&<figcaption>{caption}</figcaption>}</>;
 return <div className={className+' vd-image-pending'} role="img" aria-label="VocaDash：学習画像は順次追加予定です。" style={{display:'flex',flexDirection:'column',alignItems:'center',justifyContent:'center',gap:compact?3:5,minWidth:0,minHeight:compact?64:96,padding:compact?4:8,boxSizing:'border-box',background:'#f7f5ef',border:'1px solid #e4dfd3',borderRadius:10,textAlign:'center'}}>
  <CdnImage src="/vocadash-brand-icon-20261203.png" alt="" draggable={false} style={{width:compact?30:49,height:compact?30:49,maxWidth:'75%',maxHeight:'55%',objectFit:'contain',borderRadius:7,margin:0}}/>
  <small style={{color:'#69655b',fontSize:compact?9:10,lineHeight:1.35,fontWeight:500,letterSpacing:0,whiteSpace:'normal'}}>学習画像は順次追加予定です。</small>
 </div>;
}
