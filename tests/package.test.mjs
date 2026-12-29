import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { readFile, readdir } from 'node:fs/promises';
import { inflateSync } from 'node:zlib';
import { server } from '../server.mjs';
import { VERSION, rating, replay } from '../src/flight.mjs';
import { routes } from '../src/routes.mjs';

const root = new URL('../',import.meta.url);
const read = path => readFile(new URL(path,root));
const text = async path => (await read(path)).toString();
const manifest = JSON.parse(await text('assets/MANIFEST_MEDIA.json'));
const sources = ['index.html','style.css',...(await readdir(new URL('src/',root))).map(f=>`src/${f}`)];
const code = (await Promise.all(sources.map(text))).join('\n');
const speech = {
  takeoff:'风屿邮机准备完毕，出发啦！', mail:'叮咚，收到一封金信封！', seal:'太棒了，拿到星章啦！', ready:'信件收齐啦，全速飞往灯塔！', arrive:'投递成功，完美送达！',
  vo_chapter:'新航域已解锁，云海深处还有人在等这封信。', vo_storm:'前方雷暴气旋，注意双倍油耗！', vo_upgrade:'邮机改装完成，准备起飞！', vo_perfect:'全星满贯！整座群岛都在为你亮灯！'
};

function unpack(png) {
  const width = png.readUInt32BE(16), height = png.readUInt32BE(20), channels = {2:3,6:4}[png[25]], data = [];
  for(let i=8;i<png.length;) {
    const size = png.readUInt32BE(i);
    if(png.toString('latin1',i+4,i+8)==='IDAT') data.push(png.subarray(i+8,i+8+size));
    i += size+12;
  }
  return {width,height,channels,bytes:inflateSync(Buffer.concat(data)).length};
}

test('素材零孤儿：目录、清单与源码引用三方一致',async()=>{
  assert.deepEqual(manifest.failed,[]);
  assert.deepEqual(manifest.skipped,[]);
  const files = (await readdir(new URL('assets/',root))).filter(f=>f!=='MANIFEST_MEDIA.json').map(f=>`assets/${f}`).sort();
  assert.deepEqual(manifest.assets.map(a=>a.path).sort(),files);
  assert.equal(files.length,21);
  for(const path of files) assert.ok(code.includes(path) || /plane_(red|gold)\.png$/.test(path) && code.includes('assets/plane_${'),`${path} 未被引用`);
  for(const [path] of code.matchAll(/assets\/[a-z_]+\.(?:png|webp|mp3)/g)) assert.ok(files.includes(path),path);
});

test('清单署名、格式与尺寸：12 件 AI 画作，9 条中文语音',async()=>{
  for(const item of manifest.assets) {
    assert.ok(item.prompt_summary.length>4 && item.usage.length>4,item.path);
    assert.equal(item.license,'self-generated');
    const audio = item.path.endsWith('.mp3'), bytes = await read(item.path);
    assert.equal(item.kind,audio?'audio':'image');
    assert.equal(item.provider,audio?'local_voice':'agnes_ai',item.path);
    if(item.path.endsWith('.webp')) assert.equal(bytes.toString('latin1',8,12),'WEBP');
    if(item.path.endsWith('.png')) {
      const {width,height,channels,bytes:size} = unpack(bytes);
      assert.equal(size,(width*channels+1)*height);
      if(item.path.endsWith('cover.png')) assert.deepEqual([width,height],[1280,720]);
      else assert.deepEqual([Math.max(width,height),channels],[512,4]);
    }
  }
  assert.equal(manifest.assets.filter(a=>a.kind==='image').length,12);
});

test('九条中文台词与成品对应，MPEG 音频帧完整且内容各异',async()=>{
  const clips = new Set();
  for(const [id,line] of Object.entries(speech)) {
    const path = `assets/${id}.mp3`, bytes = await read(path);
    assert.equal(manifest.assets.find(a=>a.path===path).prompt_summary,line);
    assert.equal(bytes.toString('latin1',0,3),'ID3');
    const start = 10+bytes.subarray(6,10).reduce((n,b)=>n*128+b,0), frame = 384;
    assert.equal((bytes.length-start)%frame,0);
    for(let i=start;i<bytes.length;i+=frame) assert.equal(bytes.readUInt16BE(i),0xfff3);
    clips.add(bytes.subarray(start).toString('base64'));
  }
  assert.equal(clips.size,9);
  assert.doesNotMatch(code,/speechSynthesis/);
});

test('离线自足：无外部请求，模块引用均在包内',()=>{
  assert.doesNotMatch(code,/https?:\/\/|\bfetch\(|XMLHttpRequest|WebSocket|sendBeacon/);
  for(const [,path] of code.matchAll(/from '(.*?)'/g)) assert.ok(sources.includes(`src/${path.slice(2)}`),path);
  assert.match(code,/<html lang="zh-Hans">/);
});

test('本机 HTTP：游戏文件可读且类型正确，工程资料不对外',async t=>{
  const app = server();
  app.listen(0,'127.0.0.1');
  await once(app,'listening');
  t.after(()=>app.close());
  const base = `http://127.0.0.1:${app.address().port}/`;
  const types = {html:'text/html',css:'text/css',mjs:'text/javascript',png:'image/png',webp:'image/webp',mp3:'audio/mpeg'};
  for(const path of [...sources,...manifest.assets.map(a=>a.path)]) {
    const reply = await fetch(base+path);
    assert.equal(reply.status,200,path);
    assert.ok(reply.headers.get('content-type').startsWith(types[path.split('.').at(-1)]),path);
    assert.deepEqual(Buffer.from(await reply.arrayBuffer()),await read(path));
  }
  assert.equal((await fetch(base)).status,200);
  for(const path of ['README.md','assets/MANIFEST_MEDIA.json','tests/dijkstra.mjs','docs/QA.md','../package.json']) assert.equal((await fetch(base+path)).status,404,path);
  assert.equal((await fetch(base,{method:'POST'})).status,405);
});

test('文档与当前版本一致，航表逐行可复演出三星',async()=>{
  const docs = Object.fromEntries(await Promise.all(['README.md','ACCEPTANCE.md','RIGHTS.md','docs/DESIGN.md','docs/HISTORY.md','docs/QA.md'].map(async p=>[p,await text(p)])));
  for(const [path,doc] of Object.entries(docs)) {
    assert.ok(doc.includes('2.0'),path);
    assert.doesNotMatch(doc,/1\.[012]\.0|Flite|\bslt\b|英文 MP3|cover\.svg|librsvg|三段|五段中文/i,path);
    for(const [,link] of doc.matchAll(/\]\((?!http)([^)#]+)\)/g)) await read(new URL(link,new URL(path,root)).href.slice(root.href.length));
  }
  assert.equal(VERSION,'2.0.0');
  assert.match(docs['README.md'],/同类可供量：1 套/);
  assert.deepEqual([...docs['ACCEPTANCE.md'].matchAll(/^\|(\d)\./gm)].map(m=>m[1]),['1','2','3','4']);
  for(const term of ['AI 模型训练','评测','改写','商业化','图像','合成语音','agnes_ai','local_voice']) assert.ok(docs['RIGHTS.md'].includes(term),term);
  const rows = docs['docs/DESIGN.md'].split('\n').filter(l=>/^\|\d\d /.test(l));
  assert.equal(rows.length,24);
  for(const [i,row] of rows.entries()) {
    const [,name,fuel,par,path] = row.split('|').map(s=>s.trim()), route = routes[i];
    assert.deepEqual([name.slice(3),+fuel,+par],[route.name,route.fuel,route.par]);
    assert.equal(rating(route,replay(route,[...path].map(c=>parseInt(c,36))).at(-1)),3,name);
  }
});
