import test from 'node:test';
import assert from 'node:assert/strict';
import { daily, voyage } from '../src/charter.mjs';
import { passage } from '../src/flight.mjs';
import { curve, flightTime, layout, pick, pose } from '../src/geometry.mjs';
import { routes } from '../src/routes.mjs';

const frames = [
  {w:1280,top:79,bottom:646,portrait:false}, {w:1920,top:79,bottom:1006,portrait:false}, {w:844,top:60,bottom:332,portrait:false},
  {w:390,top:138,bottom:718,portrait:true}, {w:360,top:138,bottom:514,portrait:true}, {w:768,top:138,bottom:898,portrait:true}
];
const all = [...routes, ...Array.from({length:40},(_,i)=>daily(new Date(Date.UTC(2026,0,i+1)).toISOString().slice(0,10))),
  ...Array.from({length:16},(_,i)=>voyage(77,i+1,6))];
const each = run => { for(const route of all) for(const frame of frames) run(route,frame,layout(route,frame),`${route.name} ${frame.w}×${frame.bottom}`); };

test('浮岛留在可视区内、互不遮挡，触控间距不小于 44 像素',()=>each((route,frame,{points,size},label)=>{
  for(const p of points) {
    assert.ok(p.x-size*.5>=0 && p.x+size*.5<=frame.w,label);
    assert.ok(p.y-size*.6>=frame.top && p.y+size*.55<=frame.bottom,label);
    for(const q of points) if(p!==q) assert.ok(Math.hypot(p.x-q.x,p.y-q.y)>=44,label);
  }
}));

test('岛心与航线路标的点击落在正确目的地，空白海面不触发',()=>each((route,frame,scene,label)=>{
  for(const at of route.nodes) {
    if(at.id===route.goal) continue;
    const state = {at:at.id,fuel:20,visited:2**route.nodes.length-1,moves:0};
    const legal = lane => {
      const to = lane.from===at.id?lane.to:lane.to===at.id?lane.from:-1;
      return to>=0 && passage(route,state,to).edge ? to : -1;
    };
    for(const lane of scene.lanes) {
      const to = legal(lane);
      if(to<0) continue;
      assert.equal(pick(scene,()=>-1,scene.points[to].x,scene.points[to].y),to,label);
      if(lane.marker) {
        const hit = pick(scene,legal,lane.marker.x,lane.marker.y);
        assert.ok(hit>=0 && passage(route,state,hit).edge,label);
      }
    }
  }
  assert.equal(pick(scene,()=>-1,-200,-200),-1);
}));

test('航线避开无关浮岛的中心',()=>each((route,frame,{points,lanes,size},label)=>{
  for(const lane of lanes) for(let i=2;i<=22;i++) {
    const at = curve(lane,i/24);
    for(const n of points) if(n!==lane.a && n!==lane.b && lane.kind!=='portal') {
      assert.ok(Math.hypot(at.x-n.x,at.y-n.y)>size*.16,`${label} ${lane.from}-${lane.to} 过近 ${n.id}`);
    }
  }
}));

test('邮机沿同一条曲线往返，首尾停靠准确；风涡在中点收缩并换岸',()=>{
  const frame = frames[0];
  for(const route of all.slice(0,24)) {
    const {lanes,points,size} = layout(route,frame);
    for(const lane of lanes) for(const from of [lane.from,lane.to]) {
      const to = from===lane.from?lane.to:lane.from, first = pose(lane,from,0,size), last = pose(lane,from,1,size);
      assert.ok(Math.hypot(first.x-points[from].x,first.y-points[from].y+size*.4)<1e-6);
      assert.ok(Math.hypot(last.x-points[to].x,last.y-points[to].y+size*.4)<1e-6);
      for(let i=0;i<=30;i++) {
        const p = pose(lane,from,i/30,size);
        assert.ok(Object.values(p).filter(v=>typeof v==='number').every(Number.isFinite));
        assert.ok(p.x>0 && p.x<frame.w && p.y>frame.top-size*.2 && p.y<frame.bottom,route.name);
        if(lane.kind!=='portal') assert.ok(Math.abs(p.angle)<.6);
      }
      if(lane.kind==='portal') assert.ok(pose(lane,from,.5,size).width<1);
      else assert.equal(last.flip,points[to].x<points[from].x-1);
    }
  }
  assert.ok(flightTime>=600 && flightTime<=1200);
});
