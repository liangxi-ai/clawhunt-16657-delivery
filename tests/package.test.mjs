import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile,readdir } from 'node:fs/promises';
import { once } from 'node:events';
import { inflateSync } from 'node:zlib';
import { sky } from '../art/sky.mjs';
import { island, millBlades } from '../art/islands.mjs';
import { letter, plane } from '../art/post.mjs';
import { server } from '../server.mjs';
import { routes } from '../src/routes.mjs';

const root=new URL('../',import.meta.url);
const read=path=>readFile(new URL(path,root));
const manifest=JSON.parse(await read('assets/MANIFEST_MEDIA.json'));

test('清单逐项溯源：资源齐全、格式正确、运行时岛屿覆盖',async()=>{
  assert.deepEqual(manifest.failed,[]);
  assert.deepEqual(manifest.skipped,[]);
  const listed=new Set(manifest.assets.map(a=>a.path));
  assert.equal(listed.size,manifest.assets.length);
  const files=(await readdir(new URL('assets/',root))).filter(f=>f!=='MANIFEST_MEDIA.json');
  assert.deepEqual(listed,new Set(['cover.svg',...files.map(f=>`assets/${f}`)]));
  assert.deepEqual(new Set(routes.flatMap(r=>r.nodes.map(n=>n.art))),new Set(['port','home','mill','inn','garden','station','grove','tower']));
  for(const item of manifest.assets) {
    assert.ok(item.prompt_summary && item.provider);
    assert.equal(item.license,'self-generated');
    const audio=item.path.endsWith('.mp3');
    assert.equal(item.kind,audio?'audio':'image');
    const provider=audio?'local_flite_slt_ffmpeg':item.path==='cover.svg'?'original_art_mjs':'original_art_mjs_librsvg';
    assert.equal(item.provider,provider,item.path);
    const data=await read(item.path);
    assert.ok(data.length>2500);
    if(item.path.endsWith('.png')) {
      assert.equal(data.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
      assert.equal(data.subarray(12,16).toString(),'IHDR');
      assert.ok(data.readUInt32BE(16)>=256);
      assert.equal(data[25],6);
    } else if(audio) {
      assert.equal(data.subarray(0,3).toString(),'ID3');
    } else if(item.path.endsWith('.webp')) assert.equal(data.subarray(8,12).toString(),'WEBP');
    else {
      assert.match(data.toString(),/viewBox="0 0 1600 900"/);
      assert.doesNotMatch(data.toString(),/<text|<script|<image/);
    }
  }
});

test('无字封面：游戏矢量原稿、清单与 1280×720 PNG 一致',async()=>{
  const entry=manifest.assets.find(a=>a.path==='assets/cover.png');
  assert.equal(entry?.prompt_summary,'风屿邮局 16:9 原创封面插画（由 cover.svg 渲染）');
  const svg=(await read('cover.svg')).toString();
  for(const part of [sky,plane,letter,island('tower'),island('home'),island('mill'),millBlades]) {
    assert.ok(svg.includes(part));
  }

  const png=await read(entry.path);
  assert.equal(png.readUInt32BE(16),1280);
  assert.equal(png.readUInt32BE(20),720);
  assert.deepEqual([...png.subarray(24,29)],[8,6,0,0,0]); // 8-bit RGBA, non-interlaced
  const chunks=[];
  for(let i=8;i<png.length;) {
    const size=png.readUInt32BE(i), type=png.toString('ascii',i+4,i+8);
    assert.ok(i+size+12<=png.length,type);
    if(type==='IDAT') chunks.push(png.subarray(i+8,i+8+size));
    i+=size+12;
  }
  assert.equal(png.toString('ascii',png.length-8,png.length-4),'IEND');
  const bytes=(1+1280*4)*720; // One filter byte per scanline.
  assert.equal(inflateSync(Buffer.concat(chunks),{maxOutputLength:bytes}).length,bytes);
});

test('无外部依赖：浏览器模块与资源引用均可在交付目录中解析',async()=>{
  const files=['index.html','style.css',...(await readdir(new URL('src/',root))).map(f=>'src/'+f)];
  const sources=await Promise.all(files.map(async f=>(await read(f)).toString()));
  for(const source of sources) {
    assert.doesNotMatch(source,/https?:\/\/|\bfetch\(|\bXMLHttpRequest\b|\bWebSocket\b|sendBeacon\(/);
    for(const [,m] of source.matchAll(/from ['"](.*?)['"]/g)) {
      assert.match(m,/^\.\//);
      assert.ok(files.includes('src/'+m.slice(2)));
    }
    for(const [path] of source.matchAll(/assets\/[a-z]+\.\w+/g)) assert.ok(manifest.assets.some(a=>a.path===path));
  }
  assert.match(sources[0],/<html lang="zh-Hans">/);
  assert.equal(sources[0].match(/<canvas/g).length,1);
});

test('离线本机 HTTP：入口、模块 MIME、图像和音频可读，工程资料不对外服务',async t=>{
  const app=server();
  app.listen(0,'127.0.0.1');
  await once(app,'listening');
  t.after(()=>app.close());
  const base=`http://127.0.0.1:${app.address().port}/`;
  for(const path of ['', 'style.css', ...(await readdir(new URL('src/',root))).map(f=>'src/'+f),...manifest.assets.map(a=>a.path).filter(p=>p.startsWith('assets/'))]) {
    const resp=await fetch(base+path);
    assert.equal(resp.status,200,path);
    const data=Buffer.from(await resp.arrayBuffer());
    assert.deepEqual(data,await read(path||'index.html'));
    if(path.endsWith('mjs')) assert.match(resp.headers.get('content-type'),/javascript/);
    if(path.endsWith('mp3')) assert.equal(resp.headers.get('content-type'),'audio/mpeg');
    if(path.endsWith('png')) assert.equal(resp.headers.get('content-type'),'image/png');
  }
  for(const path of ['README.md','assets/MANIFEST_MEDIA.json','art/render.mjs','docs/HISTORY.md']) {
    assert.equal((await fetch(base+path)).status,404,path);
  }
  assert.equal((await fetch(base,{method:'POST'})).status,405);
  assert.equal((await fetch(base,{method:'HEAD'})).status,200);
});
