import test from 'node:test';
import assert from 'node:assert/strict';
import { daily } from '../src/charter.mjs';
import { VERSION, plan, replay, start } from '../src/flight.mjs';
import { DAILY, VOYAGE, chart, deliver, disembark, embark, fresh, load, progress, purchase, record, resume, starTotal, store, toggleGear, unlocked, voyageOpen, workshop } from '../src/progress.mjs';
import { routes } from '../src/routes.mjs';
import { achievements, postcards } from '../src/stories.mjs';

const day = '2026-12-29';
const reload = (save,when=day) => progress(JSON.stringify({...save,version:VERSION}),when);
function finish(save,id) {
  save.route = id;
  const route = chart(save), history = replay(route,plan(route,start(route)).path);
  return deliver(save,route,history);
}

test('全战役：24 关逐关解锁，72 星、12 张明信片、新航域依次到手',()=>{
  const save = fresh(day), opened = [];
  let cards = 0;
  for(let id=0;id<24;id++) {
    assert.ok(unlocked(save,id));
    assert.equal(unlocked(save,id+1),false);
    const report = finish(save,id);
    assert.equal(report.stars,3);
    assert.equal(report.marks,30);
    assert.equal(report.sweep,id%6===5);
    if(report.chapter!==null) opened.push(report.chapter);
    cards += report.cards.length;
  }
  assert.deepEqual(opened,[1,2,3]);
  assert.equal(starTotal(save),72);
  assert.equal(cards,12);
  assert.equal(postcards.length,12);
  for(const id of ['first','express','chapter','light']) assert.ok(save.badges.includes(id),id);
  assert.deepEqual(reload(save),save);
});

test('重玩不降星、不重复发放邮戳；每日特快独立计星并按日清零',()=>{
  const save = fresh(day);
  finish(save,0);
  const marks = save.marks;
  assert.equal(finish(save,0).marks,0);
  assert.equal(save.marks,marks);
  assert.equal(finish(save,DAILY).marks,30);
  assert.equal(finish(save,DAILY).marks,0);
  assert.equal(save.daily.stars,3);
  assert.equal(starTotal(save),3);
  const tomorrow = reload(save,'2026-12-30');
  assert.equal(tomorrow.daily.stars,0);
  assert.equal(tomorrow.route,0);
  assert.equal(tomorrow.stars[0],3);
});

test('工坊：邮戳购买、开关、余额不足与重复购买',()=>{
  const save = fresh(day);
  assert.equal(purchase(save,'gold'),false);
  save.marks = 1000;
  for(const {id} of workshop) assert.equal(purchase(save,id),true);
  assert.equal(save.marks,1000-workshop.reduce((s,w)=>s+w.cost,0));
  assert.equal(purchase(save,'gold'),false);
  assert.deepEqual(save.gear,{lens:true,ribbon:true,tank:false,gold:true});
  assert.ok(workshop.reduce((s,w)=>s+w.cost,0)<=72*10+achievements.length*20);
  assert.equal(chart(save,0).fuel,routes[0].fuel);
  save.path = [1];
  toggleGear(save,'tank');
  assert.deepEqual(save.path,[]);
  assert.equal(chart(save,0).fuel,routes[0].fuel+3);
  assert.equal(finish(save,0).stars,2);
  assert.equal(toggleGear(fresh(day),'lens'),false);
  assert.deepEqual(reload(save).gear,save.gear);
});

test('无尽巡航：第三关后开放，续航、计分与纪录都能存取，离开海图不能重置本区',()=>{
  const save = fresh(day);
  assert.equal(voyageOpen(save),false);
  for(let id=0;id<3;id++) finish(save,id);
  assert.equal(voyageOpen(save),true);
  embark(save,12345);
  const [step] = plan(chart(save),start(chart(save))).path;
  record(save,[step]);
  save.route = 1;
  assert.deepEqual(resume(save,VOYAGE),[step]);
  assert.deepEqual(resume(save,1),[]);
  assert.deepEqual(reload(save).run,save.run);
  let score = 0;
  for(let i=1;i<=10;i++) {
    const report = finish(save,VOYAGE);
    assert.equal(report.sector,i);
    assert.ok(report.gain>0);
    score += report.gain;
  }
  assert.equal(save.run.score,score);
  assert.deepEqual(save.best,{score,sector:10,streak:10});
  assert.ok(save.badges.includes('voyage') && save.badges.includes('streak'));
  disembark(save);
  assert.equal(save.run,null);
  assert.equal(save.route,3);
  assert.equal(save.best.score,score);
});

test('读档校验：损坏、越权、伪造的数据回落到安全值',()=>{
  for(const bad of ['wrong','{}','null','{"version":"0"}']) assert.deepEqual(progress(bad,day),fresh(day));
  const save = fresh(day);
  save.path = [1,3];
  assert.deepEqual(reload(save),save);
  for(const path of [[9],[1,3,5],['1'],[null],Array(100).fill(1)]) assert.deepEqual(reload({...save,path}).path,[]);
  assert.equal(reload({...save,route:7}).route,0);
  assert.equal(reload({...save,route:VOYAGE}).route,0);
  assert.equal(starTotal(reload({...save,stars:[5,-1,null,3.5,'3']})),0);
  assert.equal(reload({...save,marks:-4}).marks,0);
  assert.equal(reload({...save,owned:['jet'],gear:{gold:true}}).gear.gold,false);
  assert.equal(reload({...save,run:{seed:1,sector:0,fuel:99,streak:0,score:0}}).run,null);
  const today = {...save,route:DAILY,path:[plan(daily(day),start(daily(day))).path[0]]};
  assert.deepEqual(reload(today).path,today.path);
});

test('旧版存档的星数折算为邮戳，静音偏好保留',()=>{
  const old = JSON.stringify({version:'legacy',stars:[3,3,2,0],muted:true});
  const save = progress(null,day,old);
  assert.equal(save.marks,40);
  assert.equal(save.muted,true);
  assert.equal(starTotal(save),0);
  assert.deepEqual(progress(null,day,'broken'),fresh(day));
});

test('没有浏览器存储时仍可开局',()=>{
  assert.equal(load().route,0);
  assert.equal(store(fresh()),false);
});
