import React from 'react';
import VocaBattle from './VocaBattle.jsx';
import {normalizePin} from '../lib/battlePeer.js';
import '../VocaDash.css';
export default function BattleGuest(){
 const code=normalizePin(new URLSearchParams(location.search).get('battleRoom')||'');
 return <VocaBattle joinCode={code||' '} records={[]} sound onClose={()=>{location.href='/';}}/>;
}
