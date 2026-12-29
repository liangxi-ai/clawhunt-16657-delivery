import { routes, daily, dailyKey } from './routes.mjs';
import { start, letters, ready, visited, fly, passage, replay, won, blocked, rating, plan } from './flight.mjs';
import { load, store, unlocked, award } from './progress.mjs';
import { AudioKit } from './audio.mjs';
import { icon, stars } from './icons.mjs';
import { artwork, Board } from './board.mjs';

const $=id=>document.getElementById(id);
const modal=$('modal'),canvas=$('skyway');
for(const el of document.querySelectorAll('[data-icon]')) el.innerHTML=icon(el.dataset.icon);
const save=load(), sound=new AudioKit(save.muted);
const board=new Board(canvas,await artwork());
let route,history,mode='';
const current=()=>history.at(-1);
const stageLabel=id=>id<0?'每日航线':`航线 ${String(id+1).padStart(2,'0')}`;
const places={port:'机场',home:'红瓦岛',inn:'旅店岛',mill:'风车岛',tower:'灯塔',grove:'青杉岛',garden:'加油岛',station:'加油站'};
const place=n=>places[n.art]+(n.mail&&!visited(current(),n.id)?' · 信件':'')+(n.bonus&&!visited(current(),n.id)?' · 星章':'');
const headline=()=> ready(route,current()) ? '信件收齐啦，飞到灯塔完成投递！' : route.tip;
function say(message) {
  $('tip').textContent=message;
  $('advice').classList.remove('pop');
  requestAnimationFrame(()=>$('advice').classList.add('pop'));
}
function counter(id,value,total) {
  const el=$(id), changed=el.dataset.value!==undefined && el.dataset.value!==String(value);
  el.dataset.value=value;
  el.innerHTML=total===undefined?String(value):`${value}<b>/ ${total}</b>`;
  if(changed && !board.reduced) {
    el.animate([{transform:'scale(.91)'},{transform:'translateY(-2px) scale(1.2)',offset:.36},
      {transform:'scale(.97)',offset:.75},{transform:'none'}],{duration:360,easing:'ease-out'});
  }
}
function refresh() {
  const s=current();
  $('stage').textContent=stageLabel(save.route);
  $('name').textContent=route.name;
  counter('fuel',s.fuel);
  $('fuel').classList.toggle('low',s.fuel<=1);
  counter('mail',letters(route,s),route.mail.length);
  counter('moves',s.moves,route.par);
  $('undo').disabled=history.length<2;
  save.path=won(route,s)?[]:history.slice(1).map(m=>m.at);
  $('storage').hidden=store(save);
  $('targets').replaceChildren();
  for(const n of route.nodes) {
    const {edge}=passage(route,s,n.id);
    if(!edge) continue;
    const b=document.createElement('button');
    b.textContent=`飞往${place(n)}，消耗${edge.cost}格燃油`;
    b.onclick=()=>travel(n.id);
    b.onfocus=()=>board.focus=n.id;
    b.onblur=()=>board.focus=-1;
    $('targets').append(b);
  }
  board.resize();
}
function begin(id,path=[]) {
  sound.silence();
  save.route=id;
  if(id<0 && dailyKey()!==save.daily.day) save.daily={day:dailyKey(),stars:0};
  route=id<0?daily(save.daily.day):routes[id];
  history=replay(route,path) || [start(route)];
  board.set(route,current());
  say(headline());
  refresh();
  if(blocked(route,current())) results(false);
}
function travel(id) {
  if(board.animation || modal.open) return;
  sound.unlock();
  const before=current();
  const next=fly(route,before,id);
  if(!next) {
    say(passage(route,before,id).error);
    sound.play('error');board.shake=board.time+185;
    return;
  }
  if(!before.moves) sound.voice('takeoff');
  sound.play('fly');
  const {cost}=passage(route,before,id).edge;
  if(cost!==1) sound.play(cost===0?'wind':'storm');
  board.move(next,rewards=>{
    history.push(next);
    sound.play('land');
    const count=letters(route,next);
    for(const reward of rewards) sound.play(reward,count);
    const finished=won(route,next);
    if(finished) award(save,rating(route,next));
    if(!finished && !blocked(route,next)) {
      if(rewards.includes('seal')) sound.voice('seal');
      if(rewards.includes('mail')) sound.voice(ready(route,next)?'ready':'mail');
      if(ready(route,next)) say(headline());
      else if(rewards.includes('mail')) say(`收到第 ${count} 封信！还差 ${route.mail.length-count} 封。`);
      else if(rewards.includes('fuel')) say('补充 2 格燃油，继续飞吧！');
      else if(rewards.includes('seal')) say('星章到手！记得收齐信件。');
      else say('点亮的航线可以飞，注意剩余燃油。');
    }
    refresh();
    if(finished || blocked(route,next)) results(finished);
  });
}
function undo() {
  if(board.animation || history.length<=1) return;
  history.pop();board.set(route,current());sound.silence();sound.play('undo');say(headline());refresh();
}
function hint() {
  if(board.animation) return;
  const result=plan(route,current());
  if(!result) {
    say('剩余燃油无法送达，试试撤回一步。');
    board.hint=-1;
    sound.play('error');return;
  }
  board.hint=result.path[0];
  say(`下一站：${place(route.nodes[board.hint])}，可获 ${result.stars} 星。`);
  sound.play('tap');
}
function updateSound() {
  const b=$('sound');
  b.innerHTML=icon(save.muted?'mute':'sound');
  b.title=save.muted?'开启声音':'关闭声音';
  b.setAttribute('aria-label',b.title);
  b.setAttribute('aria-pressed',String(!save.muted));
}
function closeDialog() {
  mode='';modal.close();board.paused=false;
  sound.setPaused(document.hidden);
}
const btn=(key,text,cls='sun')=>`<button data-action="${key}" class="${cls}">${text}</button>`;
function dialog(type,title,body,dismiss=true) {
  mode=type;
  board.paused=type!=='win';
  sound.setPaused(document.hidden || type==='pause');
  modal.classList.toggle('wide',type==='select');
  const close=dismiss?`<button class="round close" data-action="close" aria-label="关闭">${icon('close')}</button>`:'';
  modal.innerHTML=`${close}<h2 id="dialog-title">${title}</h2>${body}`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
  modal.querySelector('.sun:not(:disabled)')?.focus({preventScroll:true});
}
function celebrate() {
  if(board.reduced) return;
  const burst=modal.querySelector('.confetti');
  const colors=['#e65235','#ffc243','#229c9b','#53aeda','#ff9e27'];
  const range=modal.clientWidth*.48;
  for(let i=0;i<42;i++) {
    const bit=document.createElement('i');
    bit.style.color=colors[i%colors.length];
    burst.append(bit);
    const dx=(i%2?1:-1)*range*(.25+Math.random()*.75);
    const dy=-40-Math.random()*96;
    const spin=(i%2?1:-1)*(200+Math.random()*450);
    bit.animate([
      {transform:'translate(0,0) scale(.3)',opacity:0},
      {opacity:1,offset:.09},
      {transform:`translate(${dx*.78}px,${dy}px) rotate(${spin*.55}deg)`,offset:.36,easing:'ease-in'},
      {transform:`translate(${dx}px,180px) rotate(${spin}deg)`,opacity:0}
    ],{duration:930+Math.random()*510,delay:340+Math.random()*140,easing:'ease-out'}).onfinish=()=>bit.remove();
  }
}
function results(success) {
  const s=current();
  if(!success) {
    sound.silence();sound.play('error');
    dialog('loss','暂时无法起飞',`<img class="badge" src="assets/pilot.png" alt=""><p>这里没有可飞的航线了。撤回一步，或重新安排加油顺序。</p>${btn('undo','撤回一步')}${btn('restart','重新飞行','secondary')}${btn('select','选择航线','secondary')}`,false);
    return;
  }
  const n=rating(route,s);
  sound.play('win',n);sound.voice('arrive');
  const last=save.route===routes.length-1;
  const details=[visited(s,route.bonus)?'已带回星章':'错过星章',s.moves<=route.par?'准时抵达':'超出目标航程'];
  dialog('win',last?'十二站全部送达！':save.route===-1?'今日特快送达！':'投递成功！',`
    <div class="souvenir"><img src="assets/stamp.png" alt="灯塔邮票">
      <span class="postmark" aria-hidden="true"><small>风屿邮局</small><b>已送达</b>${icon('star')}</span>
    </div>${stars(n)}<div class="confetti" aria-hidden="true"></div>
    <p>${route.name} · ${s.moves} 段航程 · ${route.mail.length} 封信<br>${details.join('，')}。</p>
    ${last || save.route===-1?btn('select','返回航线册'):btn('next','下一条航线')}
    <div class="row">${btn('restart','再飞一次','secondary')}${last || save.route===-1?'':btn('select','选择航线','secondary')}</div>`,false);
  celebrate();
}
function select() {
  if(save.daily.day!==dailyKey() && save.route!==-1) save.daily={day:dailyKey(),stars:0};
  const count=save.stars.reduce((a,b)=>a+b,0);
  const cards=routes.map((r,i)=>{
    const available=unlocked(save,i);
    const picture=r.nodes[r.mail[i%r.mail.length]].art;
    return `<button data-action="${i}" ${i===save.route?'aria-current="true"':''} ${available?'':'disabled'}>
      <img src="assets/${picture}.png" alt=""><small>${stageLabel(i)}</small><strong>${r.name}</strong>
      ${available?stars(save.stars[i]):icon('lock')}</button>`;
  }).join('');
  dialog('select','航线册',`<p>已获 ${count} / ${routes.length*3} 星 · 投递成功后解锁下一站</p><div class="routes">${cards}</div>${btn('-1',`${icon('map')}每日特快 ${stars(save.daily.day===dailyKey()?save.daily.stars:0)}`,'daily secondary')}${won(route,current()) || blocked(route,current())?btn('results','返回结算','secondary'):''}`,!won(route,current()) && !blocked(route,current()));
}
function showHelp() {
  const rows=[['letter','点击相邻岛屿，沿虚线收齐信件，最后飞到灯塔。每飞一段，航程加 1。'],['fuel','普通航线耗 1 格燃油。加油岛首次降落补 2 格，不能透支。'],['wind','青色箭头只能顺风飞行，耗油为 0。'],['bolt','雷雨航线耗 2 格油。燃油不足可撤回。'],['seal','送达、带回星章、航程不超过目标各得一星。超出航程仍可通关。']];
  dialog('help','飞行手册',rows.map(([img,text])=>`<div class="goal-row">${['letter','seal'].includes(img)?`<img src="assets/${img}.png" alt="">`:icon(img)}<span>${text}</span></div>`).join('')+`<span class="keys">方向键选岛 · 回车飞行 · Z 撤回 · H 提示<br>R 重飞 · Esc 暂停或返回</span>${btn('close','明白了')}`);
}
function pause() {
  dialog('pause','飞行暂停',`<img class="badge" src="assets/plane.png" alt=""><p>${stageLabel(save.route)} · ${route.name}</p>${btn('close','继续飞行')}${btn('reset','重新飞行','secondary')}${btn('select','选择航线','secondary')}`);
}
function reset() {
  if(!current().moves) {closeDialog();begin(save.route);sound.play('undo');return;}
  dialog('reset','重新飞行？',`<p>本次航程将归零，已获星数保留。</p>${btn('restart','重新飞行')}${btn('close','继续当前航程','secondary')}`);
}
function command(action) {
  sound.unlock();sound.play('tap');
  if(mode==='pause' && board.animation && action!=='close') board.set(route,current());
  if(action==='select') return select();
  if(action==='results') return results(won(route,current()));
  if(action==='reset') return reset();
  closeDialog();
  if(action==='close') return;
  if(action==='undo') return undo();
  if(action==='restart') return begin(save.route);
  if(action==='next') return begin(save.route+1);
  const id=Number(action);
  if(id===-1 || unlocked(save,id)) {
    if(id===save.route && !won(route,current()) && !blocked(route,current()) && (id>=0 || dailyKey()===save.daily.day)) return;
    if(current().moves && !won(route,current()) && !blocked(route,current())) {
      dialog('switch','切换航线？',`<p>会放弃当前未完成的航程，已获星数不变。</p>${btn('go','切换航线')}${btn('close','继续飞行','secondary')}`);
      modal.querySelector('[data-action=go]').dataset.go=String(id);
    } else begin(id);
  }
}
modal.addEventListener('click',e=>{
  const b=e.target.closest('button');
  if(!b || b.disabled) return;
  if(b.dataset.go!==undefined) {closeDialog();begin(Number(b.dataset.go));}
  else command(b.dataset.action);
});
modal.addEventListener('cancel',e=>{
  e.preventDefault();
  if(modal.querySelector('.close')) closeDialog();
  else if(mode==='select') results(won(route,current()));
});
for(const [id,action] of Object.entries({select,help:showHelp,pause,reset,hint,undo})) {
  $(id).onclick=()=>{
    if(!board.animation && !modal.open) {sound.unlock();action();}
  };
}
// Unlock on a gesture even when the first action is keyboard navigation or a tap on sky.
document.addEventListener('pointerdown',e=>{
  if(!e.target.closest('#sound')) sound.unlock();
},{once:true,capture:true});
$('sound').onclick=()=>{save.muted=sound.toggle();updateSound();$('storage').hidden=store(save);};
canvas.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch') return;
  const id=board.hit(e.clientX,e.clientY);
  board.hover=id;
  canvas.style.cursor=id<0?'default':'pointer';
});
canvas.addEventListener('pointerleave',()=>board.hover=-1);
canvas.addEventListener('click',e=>{const id=board.hit(e.clientX,e.clientY);if(id!==-1) travel(id);});
document.addEventListener('keydown',e=>{
  if(modal.open || board.animation || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  sound.unlock();
  const keys={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowRight:[1,0],ArrowLeft:[-1,0]};
  const k=e.key;
  if(Object.hasOwn(keys,k)) {
    e.preventDefault();canvas.focus();
    const [dx,dy]=keys[k],from=board.points[current().at];
    const options=board.points.filter(n=>passage(route,current(),n.id).edge);
    const angle=p=>((p.px-from.px)*dx+(p.py-from.py)*dy)/Math.hypot(p.px-from.px,p.py-from.py);
    options.sort((a,b)=>angle(b)-angle(a));
    if(options.length) {
      const preferred=options.filter(p=>angle(p)>.3);
      const choices=preferred.length?preferred:options;
      const i=choices.findIndex(p=>p.id===board.focus);
      const dest=choices[(i+1)%choices.length];
      board.focus=dest.id;
      say(`${place(dest)}，按回车飞行。`);
    }
  } else if((k==='Enter' || k===' ') && board.focus>=0 && e.target===canvas) {
    e.preventDefault();travel(board.focus);
  } else if(k==='Escape') pause();
  else if(k.toLowerCase()==='z') undo();
  else if(k.toLowerCase()==='h') hint();
  else if(k.toLowerCase()==='r') reset();
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && !modal.open) pause();
  else sound.setPaused(document.hidden || mode==='pause');
});
updateSound();
begin(save.route,save.path);
