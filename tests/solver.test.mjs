import test from 'node:test';
import assert from 'node:assert/strict';
import { shortestPerfect } from './dijkstra.mjs';
import { daily, dailyKey, multiplier, regionOf, settle, tankSize, voyage } from '../src/charter.mjs';
import { plan, rating, replay, start } from '../src/flight.mjs';
import { chapters, routes } from '../src/routes.mjs';

function prove(route,label) {
  const best = shortestPerfect(route);
  assert.ok(best,`${label} 无三星解`);
  assert.equal(best.steps,route.par,`${label} 目标航程应等于最优三星航程`);
  const history = replay(route,best.path);
  assert.ok(history,`${label} 独立解在游戏规则中不合法`);
  assert.equal(rating(route,history.at(-1)),3,label);
  assert.equal(history.at(-1).fuel,best.fuel,label);
  assert.equal(plan(route,start(route)).stars,3,label);
  return best;
}

test('独立 Dijkstra：24 条主线全部可解，目标航程恰为最优三星航程',()=>{
  assert.equal(routes.length,24);
  assert.equal(new Set(routes.map(r=>r.name)).size,24);
  routes.forEach((route,i)=>prove(route,`${i+1} ${route.name}`));
});

test('独立 Dijkstra：40 日每日特快全部可解、互不重复、隔 40 日轮回',()=>{
  const seen = new Set(), biomes = {};
  for(let i=0;i<40;i++) {
    const key = dailyKey(new Date(2026,0,1+i)), route = daily(key);
    prove(route,key);
    assert.deepEqual(route,daily(key));
    const later = daily(dailyKey(new Date(2026,0,41+i)));
    assert.deepEqual({...later,tip:''},{...route,tip:''});
    seen.add(JSON.stringify([route.nodes,route.edges,route.fuel]));
    biomes[route.biome] = (biomes[route.biome]??0)+1;
  }
  assert.equal(seen.size,40);
  assert.deepEqual(biomes,{emerald:10,sunset:10,storm:10,aurora:10});
});

test('无尽巡航：任意油量下生成的海域都有三星解，连续 40 区可以一直飞下去',()=>{
  for(let seed=1;seed<=12;seed++) for(let sector=1;sector<=16;sector++) for(const fuel of [2,5,tankSize]) {
    const route = voyage(seed*7717,sector,fuel);
    assert.equal(route.fuel,fuel);
    assert.equal(route.biome,chapters[regionOf(sector)].biome);
    prove(route,`种子 ${seed} 第 ${sector} 区 油 ${fuel}`);
  }
  let run = {seed:42,sector:1,fuel:6,streak:0,score:0,hinted:false};
  for(let i=0;i<40;i++) {
    const route = voyage(run.seed,run.sector,run.fuel);
    const end = replay(route,shortestPerfect(route).path).at(-1);
    ({run} = settle(run,route,end,{punctual:true,sealed:true}));
    assert.ok(run.fuel>=4 && run.fuel<=tankSize);
  }
  assert.equal(run.sector,41);
  assert.equal(run.streak,40);
});

test('倍率：准点递增、五倍封顶；晚点或使用提示后归一',()=>{
  assert.deepEqual([0,1,2,8,30].map(multiplier),[1,1.5,2,5,5]);
  const route = voyage(3,1,6), end = {fuel:1};
  const run = {seed:3,sector:1,fuel:6,streak:2,score:100,hinted:false};
  const good = settle(run,route,end,{punctual:true,sealed:true});
  assert.equal(good.gain,Math.round((route.mail.length*100+350)*2.5));
  assert.deepEqual([good.run.streak,good.run.fuel,good.run.score],[3,5,100+good.gain]);
  assert.equal(settle(run,route,end,{punctual:false,sealed:false}).run.streak,0);
  assert.equal(settle({...run,hinted:true},route,end,{punctual:true,sealed:false}).run.streak,0);
  assert.equal(settle(run,route,{fuel:12},{punctual:true,sealed:true}).run.fuel,tankSize);
});

test('各章机制是三星解的必需条件',()=>{
  const without = (route,kinds) => shortestPerfect({...route,edges:route.edges.filter(e=>!kinds.includes(e.kind))});
  for(const [i,route] of routes.entries()) {
    const kinds = i>=18?['portal']:i>=12?['storm','gale']:null;
    if(kinds) assert.ok((without(route,kinds)?.steps ?? Infinity)>route.par,`${i+1} ${route.name}`);
    if(i>=18) {
      assert.equal(route.edges.filter(e=>e.kind==='portal').every(e=>e.cost<=1),true);
      assert.ok(route.nodes.filter(n=>n.art==='portal').length>=2);
    }
  }
  assert.ok(routes.slice(6,12).every(r=>r.express));
  const mean = list => list.reduce((s,r)=>s+r.par,0)/list.length;
  const pars = [0,6,12,18].map(i=>mean(routes.slice(i,i+6)));
  assert.ok(pars.every((p,i)=>!i || p>pars[i-1]),pars.join());
});
