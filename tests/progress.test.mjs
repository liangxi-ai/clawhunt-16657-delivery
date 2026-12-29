import { test } from 'node:test';
import assert from 'node:assert/strict';
import { progress, award, unlocked, load, store } from '../src/progress.mjs';
import { VERSION, replay } from '../src/flight.mjs';
import { routes, daily } from '../src/routes.mjs';
import { layout, Board } from '../src/board.mjs';

const day='2026-12-29';
const restore=(data,date=day)=>progress(JSON.stringify({...data,version:VERSION}),date);

test('逐关解锁，重玩不降星，特快与主线独立',()=>{
  const p=progress(null,day);
  assert.equal(unlocked(p,0),true);
  assert.equal(unlocked(p,1),false);
  assert.equal(unlocked(p,12),false);
  award(p,3);award(p,1);
  assert.equal(p.stars[0],3);
  assert.equal(unlocked(p,1),true);
  assert.equal(unlocked(p,2),false);
  p.route=-1;award(p,2);award(p,1);
  assert.equal(p.daily.stars,2);
  assert.deepEqual(p.stars,[3,...Array(11).fill(0)]);
  const next=restore(p,'2026-12-30');
  assert.equal(next.route,0);
  assert.equal(next.daily.stars,0);
  assert.equal(next.stars[0],3);
});

test('从落点重算中途进度，跨小版本续飞，异常与已完成路径不导入',()=>{
  const p=progress(null,day);
  p.muted=true;
  p.path=[1,3,4];
  const data=restore(p);
  assert.deepEqual(data,p);
  for(const version of ['1.0.0','1.1.0']) assert.deepEqual(progress(JSON.stringify({...p,version}),day),p);
  assert.equal(replay(routes[0],data.path).at(-1).fuel,3);
  for(const bad of ['wrong','{}','null','{"version":"0"}']) assert.deepEqual(progress(bad,day),progress(null,day));
  for(const path of [[9],[1,3,6],[1,3,4,5,6],['1'],[1,null],Array(100).fill(1)]) assert.deepEqual(restore({...p,path}).path,[]);
  assert.equal(restore({...p,route:3}).route,0);
  assert.equal(restore({...p,stars:[5,-1,null,3.5]}).stars.every(s=>s===0),true);
  assert.equal(restore({...p,route:-1,path:[1]}).route,-1);
  assert.equal(replay(daily(day),[1]).length,2);
});

test('没有浏览器存储时仍可开始游戏',()=>{
  assert.equal(load().route,0);
  assert.equal(store(progress()),false);
});

test('桌面、横屏与竖屏：所有路线目标不挡 HUD，岛中心点击与图一致',()=>{
  const sizes=[[1280,720,101,621,false],[1366,768,106,662,false],[844,390,54,329,false],[390,844,129,714,true],[320,568,123,438,true],[800,900,168,760,true]];
  for(const route of [...routes,...Array.from({length:8},(_,i)=>daily(`2026-01-0${i+1}`))]) {
    for(const args of sizes) {
      const [w,,top,bottom]=args;
      const points=layout(route,...args);
      for(const p of points) {
        assert.ok(p.px>=p.size*.50 && p.px+p.size*.50<=w);
        assert.ok(p.py-p.size*.72>=top);
        assert.ok(p.py+p.size*.55<=bottom);
        assert.ok(points.every(q=>q===p||Math.hypot(q.px-p.px,q.py-p.py)>=48));
        assert.equal(Board.prototype.hit.call({points},p.px,p.py),p.id);
        if(p.mail) assert.equal(Board.prototype.hit.call({points},p.px,p.py-p.size*.54),p.id);
      }
    }
  }
});
