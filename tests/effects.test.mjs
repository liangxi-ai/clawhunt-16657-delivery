import test from 'node:test';
import assert from 'node:assert/strict';
import { routes, daily } from '../src/routes.mjs';
import { passage, fly, start } from '../src/flight.mjs';
import { Board, layout, marker } from '../src/board.mjs';
import { flightTime, pose, sink, landing, atmosphere, weather, wake } from '../src/effects.mjs';

const screens=[[1280,720,101,621,false],[390,844,129,714,true]];
const all=[...routes,...Array.from({length:40},(_,i)=>daily(new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10)))];

test('所有主线和每日变体：箭头、岛心和收集物可点，双向飞行弧线不侵入 HUD',()=>{
  for(const route of all) for(const args of screens) {
    const [w,,top,bottom]=args;
    const points=layout(route,...args);
    for(const a of points) for(const b of points) {
      const state={at:a.id,fuel:20,visited:b.id===route.goal?1023:1|(1<<a.id)};
      const {edge}=passage(route,state,b.id);
      if(!edge) continue;
      const board={points,state,route};
      const m=marker(edge,points);
      const hit=(x,y)=>assert.equal(Board.prototype.hit.call(board,x,y),b.id,`${route.name} ${w}: ${a.id}→${b.id}`);
      hit(m.x,m.y);hit(b.px,b.py);
      if(b.mail) hit(b.px,b.py-b.size*.54);
      if(b.bonus) hit(b.px,b.py-b.size*.48);
      if(b.fuel) hit(b.px+b.size*(b.mail?.35:0),b.py-b.size*(b.mail?.32:.42));
      for(let i=0;i<=40;i++) {
        const {x,y,width,angle}=pose(a,b,i*flightTime/40,top);
        const tilt=Math.abs(angle)+.034; // Include the pilot's idle sway.
        const h=(Math.cos(tilt)*.3125+Math.sin(tilt)*.5+.023)*width;
        const half=(Math.cos(tilt)*.5+Math.sin(tilt)*.3125)*width;
        assert.ok(y-h>=top && y+h<=bottom && x>=half && x<=w-half,`${route.name} ${w}: ${a.id}→${b.id} @${i}`);
      }
    }
  }
});

test('同岛双收只反馈一次，重访、换关、撤回不残留特效；顺风与雷雨读取实际边耗油',()=>{
  function board(route) {
    const b=Object.create(Board.prototype);
    b.resize=()=>{};b.time=0;b.set(route,start(route));
    return b;
  }
  function hop(b,id,cost,rewards) {
    const old=b.state,next=fly(b.route,old,id);
    let received;
    b.move(next,r=>{received=r;});
    assert.equal(b.state,old);
    assert.equal(b.animation.cost,cost);
    b.time+=flightTime;b.touchdown();
    assert.equal(b.state,next);assert.deepEqual(received,rewards);
    assert.deepEqual(b.landed.rewards,rewards);
    assert.equal(b.animation,null);
  }
  const dual=board(routes[10]);
  hop(dual,2,2,['mail','fuel']);hop(dual,0,2,[]);hop(dual,2,2,[]);
  dual.set(routes[10],start(routes[10]));assert.equal(dual.landed,null);
  hop(dual,2,2,['mail','fuel']);
  const breeze=board(routes[2]);
  hop(breeze,1,1,['mail']);hop(breeze,2,0,['mail']);hop(breeze,3,1,['fuel']);hop(breeze,5,1,['seal']);
  assert.equal(sink(0),0);assert.ok(sink(65)>0);assert.ok(sink(185)<0);assert.equal(sink(560),0);
});

// Collect drawing commands rather than comparing platform-specific antialiasing.
function recorder() {
  const calls=[];
  const ctx=new Proxy({calls},{get(target,key) {
    if(key in target) return target[key];
    return (...args)=>{
      for(const n of args.filter(v=>typeof v==='number')) assert.ok(Number.isFinite(n));
      calls.push([key,...args]);
      if(String(key).includes('Gradient')) return {addColorStop(){}};
    };
  }});
  return ctx;
}

test('云层有远近速差；尾迹消散、风纹与闪电不同；星屑与浮字限时消退',()=>{
  const c=recorder(),cloud={width:512,height:191};
  const calls=key=>c.calls.filter(([kind])=>key===kind);
  const clouds=t=>{
    c.calls.length=0;atmosphere(c,cloud,1280,720,t);
    assert.equal(calls('drawImage').length,6);
    return calls('translate').slice(0,6).map(([,x])=>x);
  };
  const xs=clouds(0),shift=clouds(100).map((x,i)=>x-xs[i]);
  assert.ok(shift[0]>0 && shift[3]>shift[0]);
  const [a,b]=layout(routes[0],...screens[0]);
  const plane=pose(a,b,220,101);
  c.calls.length=0;wake(c,a,b,220,101,0);assert.ok(calls('fillRect').length>=6);
  c.calls.length=0;wake(c,a,b,1000,101,0);assert.equal(calls('fillRect').length,0);
  c.calls.length=0;weather(c,a,b,plane,220,0);assert.equal(calls('quadraticCurveTo').length,4);
  c.calls.length=0;weather(c,a,b,plane,220,2);assert.ok(calls('lineTo').length>0);
  c.calls.length=0;weather(c,a,b,plane,220,1);assert.deepEqual(c.calls,[]);
  c.calls.length=0;landing(c,b,300,['mail','fuel'],1280,101,'sans-serif');
  assert.deepEqual(calls('fillText').map(call=>call[1]),['+1 信件','+2 油']);
  assert.ok(calls('fill').length>=20);
  c.calls.length=0;landing(c,b,880,['seal'],1280,101,'sans-serif');
  assert.equal(calls('fillText')[0][1],'★ 星章');
  c.calls.length=0;landing(c,b,1160,['mail'],1280,101,'sans-serif');assert.deepEqual(c.calls,[]);
});
