import React from 'react';
import {wordProgress} from '../lib/courseLibrary.js';
export default function BookMastery({entry,records,course,filtered,now}){
 const p=wordProgress(records?.[course?entry.bookId:entry.id],now);
 const percent=Number.isFinite(p.percent)?Math.round(Math.max(0,Math.min(100,p.percent))):0;
 const tone=percent===0?'empty':percent<30?'low':percent<60?'building':percent<80?'good':'high';
 const label=entry.word+' の定着率 '+percent+'%（'+p.status+'）';
 return <span className="rs-book-mastery" data-tone={tone} role={filtered?undefined:'img'} aria-label={filtered?undefined:label} aria-hidden={filtered?true:undefined} title={filtered?undefined:label}><svg viewBox="0 0 48 48" aria-hidden="true" focusable="false"><circle className="rs-mastery-track" cx="24" cy="24" r="20" fill="none" strokeWidth="3.5"/>{percent>0&&<circle className="rs-mastery-fill" cx="24" cy="24" r="20" fill="none" strokeWidth="3.5" strokeLinecap="round" pathLength="100" strokeDasharray={percent+' 100'} transform="rotate(-90 24 24)"/>}<text x="24" y="25" dy=".32em" textAnchor="middle" className="rs-mastery-number">{percent}%</text></svg><small>定着率</small></span>;
}
