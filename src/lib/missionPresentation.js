// Display a contextual cloze without changing the versioned assignment data.
export function missionPrompt(item){
 const word=String(item?.word||'').trim();if(!word)return '';
 const source=String(item?.prompt||'');const example=String(item?.sentence||'');
 const target=word.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
 const matcher=new RegExp('(?<![\\p{L}\\p{N}])'+target+'(?![\\p{L}\\p{N}])','giu');
 const blank='________';
 if(source.includes(blank)&&source.split(blank).length===2){if(!source.replace(blank,'').match(matcher))return source;}
 const masked=example.replace(matcher,blank);
 return masked!==example?masked:'';
}
export function recognitionText(results){
 const final=[],interim=[];for(const row of Array.from(results||[])){const text=String(row?.[0]?.transcript||'').trim();if(text)(row.isFinal?final:interim).push(text);}
 return {final:final.join(' '),interim:interim.join(' '),text:[...final,...interim].join(' ')};
}
