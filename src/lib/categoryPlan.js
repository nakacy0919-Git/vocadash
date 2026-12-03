// Curriculum recommendations, not official grade-specific word lists.
import {inferredTopic,TOPIC_DEFINITIONS} from './bookTopics.js';
export const CATEGORY_UNIT_SIZE=20;
export const GRADE_ROUTES=[
 ['middle','高校受験・中学基礎',['A1','A2']],
 ['high1','高校1年・基礎',['A2']],
 ['high2','高校2年・標準',['B1']],
 ['high3','高校3年・大学受験',['B2']],
 ['advanced','大学受験・発展',['C1','C2']]
];
const POS_ROUTES=[['v','動詞',['v','verb']],['n','名詞',['n','noun']],['a','形容詞',['a','adj','adjective']],['r','副詞',['r','adv','adverb']],['phrase','熟語・句',['phrase','idiom','phrasal verb']],['other','その他の品詞',[]]];
const norm=x=>String(x||'').normalize('NFKC').trim().toLowerCase().replace(/[’‘]/g,"'").replace(/\\s+/g,' ');
const pos=x=>norm(x).replace(/\\.$/,'');
const rank=x=>['A1','A2','B1','B2','C1','C2'].indexOf(x);
export function buildCategoryPlan(records,legacy=[],holdIds=[]){
 const held=new Set(holdIds),seenIds=new Set();
 const rows=records.filter(r=>r.wordId&&r.senseId&&r.headword&&r.meaningJa&&!held.has(r.wordId)&&rank(r.cefrHeadword)>=0).sort((a,b)=>rank(a.cefrHeadword)-rank(b.cefrHeadword)||a.wordId.localeCompare(b.wordId,'en',{numeric:true})||a.senseId.localeCompare(b.senseId,'en',{numeric:true}));
 for(const r of rows){if(seenIds.has(r.senseId))throw Error('Duplicate category sense '+r.senseId);seenIds.add(r.senseId);}
 const routes=[
 ...GRADE_ROUTES.map(([id,label,levels],i)=>({id:'level_'+id,label,group:'学年・入試',match:r=>levels.includes(r.cefrHeadword),legacyMatch:r=>r.level===i+1})),
 ...TOPIC_DEFINITIONS.map(([id,label])=>({id:'topic_'+id,label,group:'ジャンル別',match:r=>inferredTopic(r)===id,legacyMatch:r=>r.topic===id})),
 ...POS_ROUTES.map(([id,label,aliases])=>({id:'pos_'+id,label,group:'品詞別',match:r=>id==='other'?!POS_ROUTES.slice(0,-1).some(([, ,p])=>p.includes(pos(r.partOfSpeech))):aliases.includes(pos(r.partOfSpeech)),legacyMatch:r=>r.pos===id}))
 ];
 const output={};
 for(const route of routes){
  const ids=[],seen=new Set();
  // Preserve existing authored entries and their learning IDs; do not duplicate the headword within a route.
  for(const r of legacy.filter(route.legacyMatch)){const k=norm(r.word);if(!k||seen.has(k))continue;seen.add(k);ids.push('legacy:'+r.word);}
  for(const r of rows){if(!route.match(r))continue;const k=norm(r.headword);if(seen.has(k))continue;seen.add(k);ids.push(r.senseId);}
  if(!ids.length)continue;
  const units=[];for(let i=0;i<ids.length;i+=CATEGORY_UNIT_SIZE){const chunk=ids.slice(i,i+CATEGORY_UNIT_SIZE);units.push({id:String(units.length+1),label:'Unit '+(units.length+1)+' · '+chunk.length+'語',count:chunk.length,ids:chunk});}
  output[route.id]={id:route.id,label:route.label,short:route.label,group:route.group,wordCount:ids.length,units};
 }
 return output;
}
