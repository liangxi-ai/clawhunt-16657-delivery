import test from 'node:test';
import assert from 'node:assert/strict';
import { routes,daily,dailyKey } from '../src/routes.mjs';
import { fly,start,visited,letters,passage,ready,blocked,won,replay,plan,rating } from '../src/flight.mjs';

const first=routes[0];
const run=(r,ids)=>replay(r,ids).at(-1);

test('邮局规则：相邻移动、终点门槛、重复收信与投递终态',()=>{
  const s=start(first), frozen=Object.freeze(s);
  assert.equal(fly(first,frozen,5),null);
  assert.equal(fly(first,frozen,0),null);
  const h=replay(first,[1,0,1,3,4]);
  assert.equal(letters(first,h[3]),1);
  assert.deepEqual(s,h[0]);
  assert.equal(h[3].fuel,3);
  assert.equal(ready(first,h.at(-1)),false);
  assert.match(passage(first,h.at(-1),6).error,/1 封/);
  assert.equal(fly(first,h.at(-1),6),null);
  const final=run(first,[1,3,4,5,6]);
  assert.equal(won(first,final),true);
  assert.equal(ready(first,final),true);
  assert.equal(letters(first,final),3);
  assert.equal(fly(first,final,4),null);
  assert.equal(blocked(first,final),false);
  assert.equal(final.fuel,1);
});

test('油泵只补给一次，撤回恢复领取状态，零油不可透支',()=>{
  const h=replay(first,[2,0,2]);
  assert.deepEqual(h.map(s=>s.fuel),[6,7,6,5]);
  assert.equal(visited(h[0],2),false);
  assert.equal(visited(h[1],2),true);
  assert.deepEqual(fly(first,h[0],2),h[1]);
  assert.equal(fly(first,{...h[0],fuel:0},2),null);
  assert.equal(letters(first,h.pop()),0);
  assert.equal(h.at(-1).fuel,6);
});

test('顺风航线不可反向，零油可滑翔；雷雨扣双倍',()=>{
  const windy=routes[2],storm=routes[3];
  const s={...run(windy,[1]),fuel:0};
  assert.equal(blocked(windy,s),false);
  const glide=fly(windy,s,2);
  assert.equal(glide.fuel,0);
  assert.equal(glide.moves,2);
  assert.match(passage(windy,{...glide,fuel:5},1).error,/逆风/);
  const thunder=run(storm,[1]);
  assert.equal(fly(storm,thunder,2).fuel,thunder.fuel-2);
  assert.equal(fly(storm,{...thunder,fuel:1},2),null);
});

test('一到三星评分互相独立，失败与仍可撤回的死路',()=>{
  assert.equal(rating(first,run(first,[1,3,4,5,6])),3);
  assert.equal(rating(first,run(first,[1,3,5,6])),2);
  assert.equal(rating(first,run(first,[2,0,1,3,4,5,6])),2);
  assert.equal(rating(first,run(first,[2,0,1,3,5,6])),1);
  const dead=run(first,[1,0,1,0,1,0]);
  assert.equal(rating(first,dead),0);
  assert.equal(blocked(first,dead),true);
  assert.equal(plan(first,dead),null);
  assert.deepEqual(plan(first,run(first,[1,0,1,0])),{path:[2,3,5,6],stars:1});
  const trapped=run(first,[1,0,1,0,1]);
  assert.equal(blocked(first,trapped),false);
  assert.equal(plan(first,trapped),null);
  assert.equal(plan(first,run(first,[1,3,5])).stars,3);
  assert.equal(plan(first,run(first,[2,0,1,3,5])).stars,2);
});

test('手工回放：12 关全三星，起点到终点每段合法',()=>{
  const paths=['13456','1234356','123546','123546','14653578','12324578','123575468','1423568','2314689','253147689','1323586479','13258679'];
  assert.equal(routes.length,12);
  for(const [i,r] of routes.entries()) {
    const edges=new Set(r.edges.map(e=>[e.from,e.to].sort().join('-')));
    assert.equal(edges.size,r.edges.length);
    assert.equal(new Set(r.mail).size,r.mail.length);
    assert.ok(r.edges.every(e=>r.nodes[e.from]&&r.nodes[e.to]&&e.from!==e.to));
    const states=replay(r,Array.from(paths[i],Number));
    assert.ok(states,r.name);
    assert.ok(states.every(s=>s.fuel>=0));
    assert.equal(rating(r,states.at(-1)),3,r.name);
    assert.equal(letters(r,states.at(-1)),r.mail.length);
    for(const s of states.slice(0,-1)) {
      const option=plan(r,s);
      assert.equal(option.stars,3);
      const end=option.path.reduce((t,id)=>fly(r,t,id),s);
      assert.equal(rating(r,end),option.stars);
    }
  }
});

test('每日特快：本地日期及 40 日完整轮转稳定、可解且不改主线',()=>{
  const copy=JSON.stringify(routes);
  assert.equal(dailyKey(new Date(2026,0,3,23,59)),'2026-01-03');
  const seen=new Set();
  for(let i=0;i<40;i++) {
    const day=dailyKey(new Date(2026,0,1+i));
    const r=daily(day);
    assert.deepEqual(r,daily(day));
    const solution=plan(r,start(r));
    assert.equal(solution?.stars,3,day);
    assert.equal(rating(r,run(r,solution.path)),3,day);
    seen.add(JSON.stringify([r.edges,r.mail]));
  }
  assert.equal(seen.size,40);
  assert.equal(JSON.stringify(routes),copy);
});
