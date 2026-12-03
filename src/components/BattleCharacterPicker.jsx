import React,{useState} from 'react';
import {BATTLE_CHARACTERS,CHARACTER_FILTERS,battleCharacter,characterPosition} from '../lib/battleCharacters.js';
export function CharacterPortrait({id,className=''}){const c=battleCharacter(id);return c?<span aria-hidden="true" className={'vb-character-portrait '+className} style={{backgroundPosition:characterPosition(c.index)}}/>:null;}
export default function BattleCharacterPicker({selected,onSelect,onContinue}){
 const [filter,setFilter]=useState('all'),[page,setPage]=useState(0);
 const choices=BATTLE_CHARACTERS.filter(c=>filter==='all'||c.category===filter),perPage=14,pages=Math.max(1,Math.ceil(choices.length/perPage)),current=Math.min(page,pages-1),character=battleCharacter(selected);
 return <section className="vb-character-picker" aria-label="対戦キャラクター選択">
  <div className="vb-character-heading"><small>CHARACTER SELECT / 28 ORIGINAL HEROES</small><h2>対戦で使うキャラクターを選ぼう！</h2><p>好きな相棒を選んで、Voca Battleに参加しよう。</p></div>
  <div className="vb-character-tabs" role="group" aria-label="キャラクター分類">{CHARACTER_FILTERS.map(([id,label])=><button key={id} aria-pressed={filter===id} onClick={()=>{setFilter(id);setPage(0);}}>{label}</button>)}</div>
  <div className="vb-character-grid">{choices.slice(current*perPage,(current+1)*perPage).map(c=><button key={c.id} className={'vb-character-card'+(selected===c.id?' selected':'')} aria-pressed={selected===c.id} onClick={()=>onSelect(c.id)}><CharacterPortrait id={c.id}/><strong>{c.name}</strong>{selected===c.id&&<span className="vb-character-check">✓</span>}</button>)}</div>
  <div className="vb-character-pages"><button disabled={!current} onClick={()=>setPage(current-1)}>‹ 前へ</button><b>{current+1} / {pages}</b><button disabled={current+1>=pages} onClick={()=>setPage(current+1)}>次へ ›</button></div>
  <div className="vb-character-footer"><div>{character?<><CharacterPortrait id={character.id}/><strong>{character.name}</strong></>:<span>キャラクターを1体選択してください</span>}</div><button className="vb-primary" disabled={!character} onClick={onContinue}>このキャラクターでバトルに進む →</button></div>
 </section>;
}
