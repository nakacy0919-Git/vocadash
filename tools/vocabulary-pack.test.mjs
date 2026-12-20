import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {createVocabularyPack} from './vocabulary-pack.mjs';
test('pack preserves every active sense including examples and images, and is content-addressed',()=>{
 const pack=createVocabularyPack();
 const root=new URL('../data/vocabulary-drafts/',import.meta.url);
 const manifest=JSON.parse(readFileSync(new URL('manifest.json',root),'utf8'));
 const expected=manifest.batchFiles.flatMap(p=>JSON.parse(readFileSync(new URL(p,root),'utf8')).records||[]).filter(r=>r.senseId&&r.headword&&r.meaningJa);
 assert.deepEqual(JSON.parse(pack.body),expected);
 assert.equal(pack.hash,createHash('sha256').update(pack.body).digest('hex'));
 assert.equal(pack.count,expected.length);assert.equal(pack.bytes,Buffer.byteLength(pack.body));
 assert.equal(createVocabularyPack().hash,pack.hash);
});
