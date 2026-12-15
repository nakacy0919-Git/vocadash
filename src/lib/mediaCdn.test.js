import test from 'node:test';
import assert from 'node:assert/strict';
import {cdnImageSource,publicMediaPath,mediaObjectKey} from './mediaCdn.js';
const hash='a'.repeat(64),src='/images/word-profiles/watch%20TV.webp';
const manifest={origin:'https://assets.example.com',objects:{'/images/word-profiles/watch TV.webp':hash}};
test('verified content is addressed by its hash; original URL remains available',()=>{
 assert.equal(publicMediaPath(src),'/images/word-profiles/watch TV.webp');
 assert.equal(cdnImageSource(src,manifest),'https://assets.example.com/media/'+hash+'.webp');
 assert.equal(mediaObjectKey(hash,src),'media/'+hash+'.webp');
});
test('empty manifest or new image retains origin',()=>{
 assert.equal(cdnImageSource(src,{origin:'',objects:{}}),src);
 assert.equal(cdnImageSource('/images/new.webp',manifest),'/images/new.webp');
});
test('private, external and ambiguous URLs never route to CDN',()=>{
 for(const path of ['/api/classroom/a.png','https://example.com/a.png','/images/../private.png','/images/%2e%2e/private.png','/images/x%2fy.png','/images/a.png?secret=1','/images/file.json','//other/images/a.png']){
  assert.equal(publicMediaPath(path),null);
  assert.equal(cdnImageSource(path,manifest),path);
 }
 assert.equal(cdnImageSource(src,{...manifest,origin:'https://test.r2.dev'}),src);
 assert.equal(cdnImageSource(src,{...manifest,origin:'http://assets.example.com'}),src);
});
