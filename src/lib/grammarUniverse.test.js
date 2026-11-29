import test from 'node:test';
import assert from 'node:assert/strict';
import {GRAMMAR_NODES,GRAMMAR_BY_ID,GRAMMAR_VIDEO_COUNT,grammarRelations,grammarRelatedVideos,grammarVideoNode,findGrammarNodes,grammarComparisonStats} from './grammarUniverse.js';
import {FACTBOOK_BROWSE_CHAPTERS,browseFactbook} from './factbookSearch.js';

test('individual video coverage excludes only unnamed lessons and promotional video',()=>{
 const expected=FACTBOOK_BROWSE_CHAPTERS.flatMap(c=>browseFactbook(c.chapter)).filter(v=>v.id&&!v.title.includes('題名に詳細なし')&&!v.title.includes('新FACTBOOKの案内'));
 assert.equal(GRAMMAR_VIDEO_COUNT,expected.length);
 assert.equal(GRAMMAR_VIDEO_COUNT,341);
 assert.equal(GRAMMAR_NODES.length,423);
 assert.equal(GRAMMAR_BY_ID.size,GRAMMAR_NODES.length);
 for(const v of expected)assert.ok(grammarVideoNode(v),v.title);
});
test('every node has meaningful reciprocal links and no duplicates or self loops',()=>{
 for(const n of GRAMMAR_NODES){
  const edges=grammarRelations(n.id);assert.ok(edges.length,n.label);
  assert.equal(new Set(edges.map(e=>e.id)).size,edges.length);
  for(const e of edges){assert.ok(e.node&&e.id!==n.id&&e.reason);assert.ok(grammarRelations(e.id).some(x=>x.id===n.id));}
 }
});
test('numbered video recommendations retain explicit contrast and comparison examples',()=>{
 const get=num=>GRAMMAR_NODES.find(n=>n.video?.number===num);
 const from=get(107),to=get(126);
 const link=grammarRelatedVideos(from.id).find(e=>e.video.id===to.video.id);
 assert.equal(link.type,'contrast');assert.equal(link.examples.length,2);
 assert.match(link.reason,/目的語/);
 assert.ok(grammarRelatedVideos('c5').some(e=>e.node.chapter===6));
 assert.ok(findGrammarNodes('不定詞の名詞的用法：目的語').some(n=>n.id===from.id));
});
test('related video suggestions never duplicate or recommend the current lesson',()=>{
 for(const n of GRAMMAR_NODES){const related=grammarRelatedVideos(n.id);assert.equal(new Set(related.map(e=>e.video.id)).size,related.length);assert.ok(related.every(e=>e.video.id!==n.video?.id&&e.reason));}
});

test('structured comparisons explain common points, differences and safe rewrite guidance',()=>{const stats=grammarComparisonStats();assert.ok(stats.detailedPairs>=100);assert.ok(stats.directPairs>=240);assert.ok(stats.unlinked<=2);const nodes=GRAMMAR_NODES.filter(n=>n.video?.chapter);for(const n of nodes)for(const e of grammarRelations(n.id).filter(e=>e.comparison)){for(const k of ['common','difference','rewrite','sourceA','sourceB','first','second'])assert.ok(e.comparison[k],k);assert.ok(grammarRelations(e.id).find(x=>x.id===n.id)?.comparison);}});
