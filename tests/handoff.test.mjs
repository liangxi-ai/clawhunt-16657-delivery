import test from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile,readdir } from 'node:fs/promises';
import { VERSION, rating, replay } from '../src/flight.mjs';
import { routes } from '../src/routes.mjs';

const root=new URL('../',import.meta.url);
const text=path=>readFile(new URL(path,root),'utf8');

test('交付包：单套说明、全套授权及验收映射',async()=>{
  const readme=await text('README.md'),rights=await text('RIGHTS.md'),acceptance=await text('ACCEPTANCE.md');
  assert.equal((await readdir(root)).filter(f=>f.endsWith('.html')).length,1);
  assert.ok(readme.includes(VERSION));
  assert.match(readme,/同类可供量：1 套/);
  assert.match(readme,/node server\.mjs/);
  assert.match(readme,/node --test/);
  assert.match(readme,/node art\/render\.mjs/);
  for(const term of ['AI 模型训练','评测','改写','加工','商业化','全部交付素材','源码','文档','图像','合成语音','音效']) {
    assert.ok(rights.includes(term),term);
  }
  for(const doc of [readme,rights,acceptance,await text('docs/HISTORY.md'),await text('docs/DESIGN.md')]) {
    for(const term of ['cover.svg','assets/cover.png','1280×720','librsvg']) assert.ok(doc.includes(term),term);
    assert.doesNotMatch(doc,/来件|样张|方形封面|网关|未独立核验|排除项/);
  }
  assert.match(acceptance,/商业上线定位为待发行新作/);
  assert.deepEqual(Array.from(acceptance.matchAll(/^\|(\d)\./gm),m=>m[1]),['1','2','3','4']);
  for(const file of ['docs/HISTORY.md','docs/DESIGN.md','docs/QA.md','RIGHTS.md','README.md','tests/flight.test.mjs','tests/package.test.mjs','tests/progress.test.mjs']) {
    assert.ok(acceptance.includes(file));
    assert.ok((await text(file)).length>100);
  }
});

test('设计航表与当前关卡逐行一致，每条示例都能实际获得三星',async()=>{
  const doc=await text('docs/DESIGN.md');
  const rows=doc.split('\n').filter(s=>/^\|\d\d /.test(s));
  assert.equal(rows.length,routes.length);
  for(const [i,line] of rows.entries()) {
    const [,label,fuel,par,path]=line.split('|');
    const r=routes[i];
    assert.ok(label.endsWith(r.name));
    assert.equal(Number(fuel),r.fuel);
    assert.equal(Number(par),r.par);
    const end=replay(r,Array.from(path,Number)).at(-1);
    assert.equal(rating(r,end),3);
  }
});

// Verify each unified diff against its actual target, then reconstruct the earlier
// source tree in memory. No system patch tool or working-tree edits required.
function reverse(files,patch,expected) {
  const sections=patch.split(/^--- /m).slice(1);
  assert.equal(sections.length,expected);
  for(const section of sections) {
    const [paths,...hunks]=section.split(/^@@ /m);
    const [origin,destination]=paths.split('\n');
    const file=destination.slice(6);
    assert.match(file,/^(src\/[a-z]+\.mjs|style\.css)$/);
    assert.equal(destination,`+++ b/${file}`);
    const added=origin==='/dev/null';
    assert.equal(origin,added?'/dev/null':`a/${file}`);
    assert.ok(hunks.length>0 && files.has(file),file);
    const source=files.get(file).split('\n');
    let delta=added?1:0,previousEnd=0;
    const edits=[];
    for(const hunk of hunks) {
      const [header,...lines]=hunk.replace(/\n$/,'').split('\n');
      const [,oldStart,oldCount,start,count]=header.match(/^-(\d+),(\d+) \+(\d+),(\d+) @@$/);
      assert.equal(+oldStart+delta,+start,file);
      assert.ok(+start>previousEnd,file);
      previousEnd=+start+Number(count)-1;
      assert.ok(lines.every(line=>/^[ +\-]/.test(line)),file);
      const before=lines.filter(s=>s[0]!=='+').map(s=>s.slice(1));
      assert.equal(before.length,+oldCount,file);
      const target=lines.filter(s=>s[0]!=='-').map(s=>s.slice(1));
      assert.equal(target.length,+count,file);
      assert.deepEqual(source.slice(+start-1,+start-1+Number(count)),target,file);
      edits.push([+start-1,+count,...before]);
      delta+=count-oldCount;
    }
    for(const edit of edits.reverse()) source.splice(...edit);
    if(added) {
      assert.deepEqual(source,['']);
      files.delete(file);
    } else files.set(file,source.join('\n'));
  }
}

test('版本差异：核验两份补丁双方行数、目标行与还原后两次历史快照的完整内容',async()=>{
  assert.equal(VERSION,'1.2.0');
  const history=await text('docs/HISTORY.md');
  const paths=['index.html','style.css',...(await readdir(new URL('src/',root))).map(f=>`src/${f}`)];
  const files=new Map(await Promise.all(paths.map(async path=>[path,await text(path)])));
  for(const [old,next,count,digest] of [
    ['1.1.0',VERSION,7,'97f86d207373a58af76bff6df0da19953f9cb328b62a3dfad8904c4bfb0cfa2c'],
    ['1.0.0','1.1.0',6,'bd6c30b203fb0aae25270e74c708448e4f7ca2823b5a63761a6b84ce0224a1a7']
  ]) {
    const path=`${old}-to-${next}.patch`;
    assert.ok(history.includes(path));
    reverse(files,await text('docs/'+path),count);
    assert.ok(files.get('src/flight.mjs').includes(`VERSION = '${old}'`));
    const hash=createHash('sha256');
    for(const file of [...files.keys()].sort()) hash.update(file+'\0').update(files.get(file));
    assert.equal(hash.digest('hex'),digest,old);
  }
});

