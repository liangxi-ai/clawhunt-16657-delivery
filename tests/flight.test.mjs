import test from 'node:test';
import assert from 'node:assert/strict';
import { assist, blocked, createRoute, fly, letters, passage, plan, rating, ready, replay, start, visited, won } from '../src/flight.mjs';
import { routes } from '../src/routes.mjs';

const line = (paths,extra={}) => createRoute({name:'测试',points:[[0,50],[25,20],[50,50],[75,20],[100,50]],paths,mail:[1],fuel:3,bonus:2,par:9,tip:'',...extra});
const end = (route,path) => replay(route,path).at(-1);

test('相邻移动、收信门槛与终态',()=>{
  const first = routes[0], s = Object.freeze(start(first));
  assert.equal(fly(first,s,5),null);
  assert.equal(fly(first,s,0),null);
  assert.equal(letters(first,end(first,[1,0,1])),1);
  assert.match(passage(first,end(first,[1,3]),5).error,/1 封/);
  const done = end(first,[1,0,2,3,5]);
  assert.ok(won(first,done) && ready(first,done));
  assert.equal(rating(first,done),3);
  assert.equal(fly(first,done,3),null);
  assert.equal(blocked(first,done),false);
});

test('油罐岛仅首次补给，油量不透支',()=>{
  const r = line('01 12 23 34',{supply:[1],mail:[2]});
  assert.deepEqual(replay(r,[1,0,1,2]).map(s=>s.fuel),[3,4,3,2,1]);
  assert.equal(fly(r,{...start(r),fuel:0},1),null);
  assert.match(passage(r,{...start(r),fuel:0},1).error,/需要 1 格/);
});

test('顺风免费单向，风桥付费单向，雷暴双倍双向',()=>{
  const r = line('01> 12~ 23! 34');
  assert.deepEqual(replay(r,[1,2,3]).map(s=>s.fuel),[3,3,2,0]);
  assert.match(passage(r,end(r,[1]),0).error,/逆风/);
  assert.match(passage(r,end(r,[1,2]),1).error,/逆风/);
  const back = line('01 12! 23 34',{fuel:9});
  assert.equal(end(back,[1,2,1]).fuel,4);
});

test('风涡成对互通，免费与 1 格两种，零油也能穿过免费风涡',()=>{
  const r = line('01* 12+ 23 34',{fuel:1});
  assert.deepEqual(r.nodes.map(n=>n.gate),[0,0,1,-1,-1]);
  assert.equal(r.nodes[1].art,'portal');
  assert.deepEqual(replay(r,[1,0,1,2]).map(s=>s.fuel),[1,1,1,1,0]);
  assert.equal(end(r,[1,2]).moves,2);
});

test('特急信只看首次取信的段数，超时失去准点星',()=>{
  const r = line('01 12 23 34 02',{mail:[1,3],fuel:9,express:{id:1,by:1}});
  assert.equal(end(r,[1]).late,false);
  assert.equal(end(r,[2,1]).late,true);
  assert.equal(end(r,[1,2,1]).late,false);
  assert.equal(rating(r,end(r,[1,2,3,4])),3);
  assert.equal(rating(r,end(r,[2,1,2,3,4])),2);
});

test('副油箱增加 3 格，但最高二星；关闭后评分不变',()=>{
  const r = routes[4], aux = assist(r), best = plan(r,start(r)).path;
  assert.equal(aux.fuel,r.fuel+3);
  assert.equal(rating(r,end(r,best)),3);
  assert.equal(rating(aux,end(aux,best)),2);
  assert.equal(plan(aux,start(aux)).stars,2);
  assert.equal(r.assisted,undefined);
});

test('提示从任意中途状态给出可达的最高星，死局返回空',()=>{
  for(const r of routes) {
    const states = replay(r,plan(r,start(r)).path);
    for(const s of states.slice(0,-1)) {
      const next = plan(r,s);
      assert.equal(next.stars,3,r.name);
      assert.equal(rating(r,next.path.reduce((t,id)=>fly(r,t,id),s)),3,r.name);
    }
  }
  const first = routes[0], dead = end(first,[1,0,1,0,1,0]);
  assert.equal(blocked(first,dead),true);
  assert.equal(plan(first,dead),null);
  assert.equal(rating(first,dead),0);
});

test('航线数据完整：编号有效、无重复航线、信件与星章都在岛上',()=>{
  for(const r of routes) {
    assert.equal(new Set(r.edges.map(e=>[e.from,e.to].sort((a,b)=>a-b).join())).size,r.edges.length,r.name);
    assert.ok(r.edges.every(e=>r.nodes[e.from] && r.nodes[e.to] && e.from!==e.to && Number.isInteger(e.cost)),r.name);
    assert.equal(new Set(r.mail).size,r.mail.length);
    assert.ok([...r.mail,r.bonus].every(id=>id>0 && id<r.goal),r.name);
    if(r.express) assert.ok(r.mail.includes(r.express.id));
    assert.ok(visited(start(r),0));
  }
});
