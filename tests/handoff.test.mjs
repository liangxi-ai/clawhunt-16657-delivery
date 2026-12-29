import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile,readdir } from 'node:fs/promises';
import { VERSION, rating, replay } from '../src/flight.mjs';
import { routes } from '../src/routes.mjs';

const root=new URL('../',import.meta.url);
const text=path=>readFile(new URL(path,root),'utf8');

test('交付包：单套说明、授权范围、排除项及验收映射',async()=>{
  const readme=await text('README.md'),rights=await text('RIGHTS.md'),acceptance=await text('ACCEPTANCE.md');
  assert.equal((await readdir(root)).filter(f=>f.endsWith('.html')).length,1);
  assert.ok(readme.includes(VERSION));
  assert.match(readme,/同类可供量：1 套/);
  assert.match(readme,/node server\.mjs/);
  assert.match(readme,/node --test/);
  for(const term of ['AI 模型训练','评测','改写','加工','商业化','不含','assets/cover.png']) assert.ok(rights.includes(term));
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

test('版本差异：全部补丁目标行都存在于交付源码',async()=>{
  const patch=await text(`docs/1.0.0-to-${VERSION}.patch`);
  const history=await text('docs/HISTORY.md');
  assert.ok(history.includes(VERSION) && history.includes('1.0.0'));
  const sections=patch.split(/^--- a\//m).slice(1);
  assert.ok(sections.length>=5);
  for(const section of sections) {
    const file=section.split('\n')[0];
    assert.match(file,/^(src\/[a-z]+\.mjs|style\.css)$/);
    const source=(await text(file)).split('\n');
    for(const hunk of section.split(/^@@ /m).slice(1)) {
      const [header,...lines]=hunk.trimEnd().split('\n');
      const [,start,count]=header.match(/\+(\d+),(\d+)/);
      const target=lines.filter(s=>s[0]!=='-').map(s=>s.slice(1));
      assert.equal(target.length,Number(count));
      assert.deepEqual(source.slice(+start-1,+start-1+Number(count)),target);
    }
  }
});
