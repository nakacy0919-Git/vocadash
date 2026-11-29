import catalog from '../data/factbookVideoIndex.json' with {type:'json'};
import corpus from '../data/factbookExamples.json' with {type:'json'};

// Explicit same-number alternatives. These are reference slides, not claims
// that the untitled upload contains the same sentence or animation.
const peers={hijVWposdlY:'2CnJ69_h2Gs',HEr0pu4iA2o:'1UJzsLGzpgw',aSWnP_pjV9A:'1CSHqlcA_M0',EhwfuIu6Hz4:'Qhjf5Wge9Yo',bbADDv5rFPc:'YZdfQuW-Wbg','6u_s4np_Ias':'0e4hrhhxMkQ',HMoZLAeZAMw:'C8AOgqam4mE','5SVfumuoRcI':'TAj8nqtc9OQ'};
export function factbookReferenceExamples(video){
 if(!video||video.examples?.length||video.kind!=='numbered'||video.title!=='題名に詳細なし')return [];
 const target=catalog.videos.find(v=>v.id===video.id);
 if(!target||target.chapter!==video.chapter||target.number!==video.number)return [];
 if(target.id==='RtKFTAqHcfw'&&target.chapter===16&&target.number===265)return [{id:'fb-reference-1595',chapter:16,number:265,en:'They argued bitterly in the café last night.',pages:[1595],tags:['副詞の語順'],textVerification:'visual',referenceOnly:true,referenceReason:'前後の教材ページに基づく候補'}];
 const peer=catalog.videos.find(v=>v.id===peers[target.id]);
 if(!peer||peer.chapter!==target.chapter||peer.number!==target.number)return [];
 return corpus.examples.filter(e=>e.textVerification==='visual'&&e.chapter===peer.chapter&&e.number===peer.number&&e.videoIds?.includes(peer.id)).map(e=>({...e,referenceOnly:true,referenceReason:'同じ番号の別動画に対応する教材画像'}));
}
