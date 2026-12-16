import React from 'react';
import './BattleRelationBadge.css';

export const relationKind=format=>format==='synonym'?'synonym':format==='antonym'?'antonym':null;
export const relationCue=format=>format==='synonym'?'synonymBonus':format==='antonym'?'antonymBonus':null;

export default function BattleRelationBadge({format,points=20,large=false}){
 const kind=relationKind(format);if(!kind)return null;
 const same=kind==='synonym';
 return <span className={'brb brb-'+kind+(large?' brb-large':'')}>
  <svg className="brb-icon" viewBox="0 0 64 64" aria-hidden="true" focusable="false">
   <circle cx="32" cy="32" r="29" fill="currentColor" fillOpacity=".12" stroke="currentColor" strokeWidth="1.5"/>
   <circle cx="32" cy="32" r="25" fill="none" stroke="currentColor" strokeOpacity=".4" strokeDasharray="2 4"/>
   {same?<g fill="none" stroke="currentColor" strokeWidth="4.2" strokeLinecap="round">
    <g className="brb-left"><rect x="12" y="24" width="26" height="15" rx="7.5" transform="rotate(-34 25 31.5)"/></g>
    <g className="brb-right"><rect x="26" y="24" width="26" height="15" rx="7.5" transform="rotate(-34 39 31.5)"/></g>
    <path d="M27 29h10m-10 6h10" strokeWidth="2.4"/>
   </g>:<g fill="none" stroke="currentColor" strokeWidth="4" strokeLinecap="round" strokeLinejoin="round">
    <g className="brb-left"><path d="M30 24H12l7-7m-7 7 7 7"/></g>
    <g className="brb-right"><path d="M34 40h18l-7-7m7 7-7 7"/></g>
    <path d="m35 13-9 16 12 5-10 17" strokeWidth="2.5" strokeOpacity=".65"/>
   </g>}
   <path className="brb-spark" d="M49 9v8m-4-4h8M13 47v6m-3-3h6" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
  </svg>
  <span className="brb-copy"><small>{same?'SYNONYM':'ANTONYM'} BONUS</small><strong>{same?'類義語':'対義語'}<span>チャレンジ</span></strong></span>
  <span className="brb-points">+{points} pt</span>
 </span>;
}
