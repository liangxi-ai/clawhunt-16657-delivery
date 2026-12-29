import { AudioKit } from './audio.mjs';
import { Board, artwork } from './board.mjs';
import { dailyKey, regionOf } from './charter.mjs';
import { blocked, fly, letters, passage, plan, ready, replay, start, visited, won } from './flight.mjs';
import { icon } from './icons.mjs';
import { paint } from './postcard.mjs';
import { DAILY, VOYAGE, chart, deliver, disembark, embark, load, purchase, record, resume, store, toggleGear, unlocked, voyageOpen } from './progress.mjs';
import { chapterOf, chapters, routes } from './routes.mjs';
import { postcards } from './stories.mjs';
import * as views from './views.mjs';

const $ = id => document.getElementById(id);
const game = $('game'), modal = $('modal'), canvas = $('skyway');
const save = load(), sound = new AudioKit(save.muted);
let board, art, route, history = [], sheet = '';
const current = () => history.at(-1);
const voyaging = () => save.route===VOYAGE;
const keep = () => { $('storage').hidden = store(save); };

for(const el of document.querySelectorAll('[data-icon]')) el.innerHTML = icon(el.dataset.icon);
function showSound() {
  for(const b of document.querySelectorAll('.sound')) {
    b.innerHTML = icon(save.muted?'mute':'sound');
    b.title = save.muted?'开启声音':'关闭声音';
    b.setAttribute('aria-label',b.title);
  }
}

function view(name) {
  game.dataset.view = name;
  for(const id of ['title','map','play']) $(id).hidden = id!==name;
}
const places = {hub:'起点邮局', relay:'中继岛', village:'花院岛', fuel:'油罐岛', portal:'风涡岛', lighthouse:'灯塔'};
const place = n => places[n.art]+(visited(current(),n.id)?'':(n.express?'，特急信':n.mail?'，信件':'')+(n.bonus?'，星章':''));

function say(text) { $('tip').textContent = text; }
function counter(id,value,total) {
  const el = $(id), changed = el.dataset.value && el.dataset.value!==String(value);
  el.dataset.value = value;
  el.innerHTML = total===undefined?value:`${value}<i>/ ${total}</i>`;
  if(changed && !board.reduced) el.animate([{transform:'none'},{transform:'translateY(-3px) scale(1.16)',offset:.35},{transform:'none'}],{duration:340,easing:'ease-out'});
}
function gauges() {
  const s = current();
  counter('fuel',s.fuel);
  counter('mail',letters(route,s),route.mail.length);
  counter('moves',s.moves,route.par);
  $('fuel').classList.toggle('low',s.fuel<=1);
  $('moves').classList.toggle('low',s.moves>route.par || s.late);
  $('undo').disabled = history.length<2;
}
function destinations() {
  $('targets').replaceChildren(...route.nodes.flatMap(n=>{
    const {edge} = passage(route,current(),n.id);
    if(!edge) return [];
    const b = document.createElement('button');
    b.type = 'button';
    b.textContent = `飞往${place(n)}，耗油 ${edge.cost} 格`;
    b.onclick = () => travel(n.id);
    b.onfocus = () => { board.focus = n.id; };
    b.onblur = () => { board.focus = -1; };
    return [b];
  }));
}
function begin(id,restart=false) {
  const path = restart ? [] : resume(save,id);
  close();
  sound.silence();
  save.route = id;
  route = chart(save);
  history = replay(route,path) ?? [start(route)];
  record(save,history.slice(1).map(s=>s.at));
  view('play');
  $('stage').textContent = views.stageLabel(id,save,route);
  $('name').textContent = views.stageName(id,save,route);
  $('undo').hidden = $('reset').hidden = voyaging();
  for(const el of ['fuel','mail','moves']) delete $(el).dataset.value;
  gauges();
  say(ready(route,current())?'信件收齐了，飞往灯塔。':route.tip);
  board.set(route,current());
  destinations();
  sound.setBiome(route.biome);
  if(history.length===1 && route.edges.some(e=>e.kind==='storm')) sound.voice('storm');
  keep();
  if(voyaging() && !plan(route,current())) return endVoyage(true);
  if(blocked(route,current())) open('stranded',views.stranded(),false);
}
function tally() {
  $('purse').innerHTML = views.purse(save);
  $('dock').innerHTML = views.dock(save,dailyKey());
}
function openMap() {
  close();
  sound.silence();
  view('map');
  const limit = chapters.map((_,i)=>unlocked(save,i*6));
  board.open = limit;
  $('regions').innerHTML = chapters.map((_,i)=>`<button type="button" class="region r${i}" data-action="chapter:${i}" ${limit[i]?'':'disabled'}>${views.regionPlate(save,i)}</button>`).join('');
  tally();
  board.show('world');
  sound.setBiome(save.route>=0?chapters[chapterOf(save.route)].biome:'emerald');
}

function travel(id) {
  if(board.animation || modal.open) return;
  sound.unlock();
  const before = current(), next = fly(route,before,id);
  if(!next) {
    if(id===before.at) return;
    say(passage(route,before,id).error);
    sound.play('error');
    board.shake = board.time+185;
    return;
  }
  const {kind} = passage(route,before,id).edge;
  if(!before.moves) sound.voice('takeoff');
  if(kind!=='portal') sound.play('fly');
  if(kind!=='air') sound.play(kind);
  board.move(next,landed);
}
function landed(rewards) {
  const next = board.state, count = letters(route,next);
  history.push(next);
  sound.play('land');
  for(const reward of rewards) if(reward!=='late') sound.play(reward,count);
  gauges();
  if(won(route,next)) return arrive();
  record(save,history.slice(1).map(s=>s.at));
  keep();
  destinations();
  if(rewards.includes('seal')) sound.voice('seal');
  if(rewards.includes('mail')) sound.voice(ready(route,next)?'ready':'mail');
  if(rewards.includes('late')) say('特急信超过时限，本次没有准点星。');
  else if(ready(route,next)) say('信件收齐了，飞往灯塔。');
  else if(rewards.includes('mail')) say(`收到第 ${count} 封信，还差 ${route.mail.length-count} 封。`);
  else if(rewards.includes('fuel')) say('补充 2 格燃油。');
  else if(rewards.includes('seal')) say('星章入手，继续收信。');
  else say('点选亮圈中的浮岛，继续飞行。');
  if(voyaging()) { if(!plan(route,next)) endVoyage(true); }
  else if(blocked(route,next)) { sound.play('error'); open('stranded',views.stranded(),false); }
}
function arrive() {
  const id = save.route, state = current(), report = deliver(save,route,history);
  keep();
  sound.play('win',report.stars);
  sound.play('stamp');
  sound.voice(id!==VOYAGE && (report.sweep || report.stars===3 && report.marks) ? 'perfect' : 'arrive');
  if(report.chapter!==null) sound.voice('chapter');
  open('result',id===VOYAGE?views.sector(route,state,report):views.delivered(id,route,state,report),false);
  confetti();
}
function endVoyage(stuck) {
  const {run,best} = save;
  disembark(save);
  keep();
  sound.silence();
  sound.play(stuck?'error':'stamp');
  open('result',views.voyageEnd(run,best,stuck),false);
}
function confetti() {
  if(board.reduced) return;
  const layer = document.createElement('div');
  layer.className = 'confetti';
  modal.append(layer);
  for(let i=0;i<36;i++) {
    const bit = document.createElement('i'), dx = (Math.random()*2-1)*modal.clientWidth*.55, spin = 200+Math.random()*500;
    bit.style.background = ['#c4432b','#e7b04a','#2f7f7a','#f3dfb3'][i%4];
    layer.append(bit);
    bit.animate([{transform:'none',opacity:1},{transform:`translate(${dx*.7}px,${-60-Math.random()*90}px) rotate(${spin*.5}deg)`,opacity:1,offset:.35,easing:'ease-in'},
      {transform:`translate(${dx}px,260px) rotate(${spin}deg)`,opacity:0}],{duration:1100+Math.random()*600,delay:200,fill:'both',easing:'ease-out'});
  }
  setTimeout(()=>layer.remove(),2100);
}

function open(name,{title,cls,body},dismissible=true) {
  sheet = name;
  modal.className = cls;
  modal.dataset.dismissible = dismissible;
  modal.innerHTML = `<h2 id="dialog-title" tabindex="-1">${title}</h2>${dismissible?`<button type="button" class="round close" data-action="close" aria-label="关闭">${icon('close')}</button>`:''}<div class="sheet">${body}</div>`;
  for(const el of modal.querySelectorAll('[data-card]')) if(el.width) paint(el,postcards[el.dataset.card],art);
  if(!modal.open) modal.showModal();
  modal.scrollTop = 0;
  (modal.querySelector('.primary') ?? $('dialog-title')).focus({preventScroll:true});
  board.paused = name==='pause';
  sound.setPaused(document.hidden || name==='pause');
}
function close() {
  sheet = '';
  if(modal.open) modal.close();
  board.paused = false;
  sound.setPaused(document.hidden);
}
const pause = () => open('pause',views.pause(views.stageLabel(save.route,save,route),route.name,voyaging()));
const repaint = (name,content) => { const top = modal.scrollTop; open(name,content); modal.scrollTop = top; };

const actions = {
  close, map:openMap, pause,
  help:() => open('help',views.help()),
  chapter:i => open('chapter',views.chapter(save,Number(i))),
  fly:id => { if(unlocked(save,Number(id))) begin(Number(id)); },
  next:() => begin(save.route+1),
  restart:() => { if(!voyaging()) { sound.play('undo'); begin(save.route,true); } },
  daily:() => {
    if(save.daily.day!==dailyKey()) {
      save.daily = {day:dailyKey(),stars:0};
      if(save.route===DAILY) save.path = [];
    }
    begin(DAILY);
  },
  voyage:() => { if(voyageOpen(save)) save.run ? begin(VOYAGE) : actions.embark(); },
  embark:() => { embark(save,Math.floor(Math.random()*2**32)); begin(VOYAGE); },
  sail:() => {
    const crossed = save.run.sector>1 && regionOf(save.run.sector)!==regionOf(save.run.sector-1);
    begin(VOYAGE);
    if(crossed) sound.voice('chapter');
  },
  retire:() => open('retire',views.confirmRetire()),
  finish:() => endVoyage(false),
  hangar:() => open('hangar',views.hangar(save)),
  buy:id => {
    if(!purchase(save,id)) return sound.play('error');
    keep(); sound.play('gear'); sound.voice('upgrade'); repaint('hangar',views.hangar(save)); tally();
  },
  gear:id => {
    if(!toggleGear(save,id)) return;
    keep(); sound.play('gear');
    if(save.gear[id]) sound.voice('upgrade');
    repaint('hangar',views.hangar(save));
    modal.querySelector(`[data-action="gear:${id}"]`).focus();
    tally();
  },
  album:tab => open('album',views.album(save,tab||'cards')),
  card:i => open('card',views.postcard(Number(i))),
  undo:() => {
    if(board.animation || history.length<2 || voyaging()) return;
    close();
    history.pop();
    record(save,history.slice(1).map(s=>s.at));
    board.set(route,current());
    sound.silence(); sound.play('undo');
    gauges(); destinations(); keep();
    say('已撤回一步。');
  },
  hint:() => {
    if(board.animation) return;
    const best = plan(route,current());
    if(!best) { sound.play('error'); return say('剩余燃油到不了灯塔，撤回几步再试。'); }
    if(voyaging()) { save.run.hinted = true; keep(); }
    board.hint = best.path[0];
    say(`下一站：${place(route.nodes[board.hint])}。${voyaging()?'使用提示会清空连击。':`可得 ${best.stars} 星。`}`);
  }
};
function run(command) {
  const [name,value] = command.split(':');
  sound.unlock();
  if(!['buy','gear','undo','restart'].includes(name)) sound.play('tap');
  actions[name](value);
  // 从暂停或海图打开的面板关闭后，海图数据需要跟上改装和成就。
  if(name==='close' && game.dataset.view==='map') openMap();
}
game.addEventListener('click',e=>{
  const b = e.target.closest('button');
  if(!b || b.disabled) return;
  if(b.classList.contains('sound')) { save.muted = sound.toggle(); showSound(); keep(); }
  else if(b.dataset.command) run(b.dataset.command);
  else if(b.dataset.action) run(b.dataset.action);
});
modal.addEventListener('cancel',e=>{
  e.preventDefault();
  run(modal.dataset.dismissible==='true'?'close':'map');
});
modal.addEventListener('click',e=>{
  if(e.target!==modal || modal.dataset.dismissible!=='true') return;
  const r = modal.getBoundingClientRect();
  if(e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom) run('close');
});
canvas.addEventListener('pointermove',e=>{
  if(e.pointerType==='touch') return;
  const id = board.hit(e.clientX,e.clientY), legal = id>=0 && Boolean(passage(route,current(),id).edge);
  board.hover = legal?id:-1;
  canvas.style.cursor = legal?'pointer':'default';
});
canvas.addEventListener('pointerleave',()=>{ board.hover = -1; });
canvas.addEventListener('click',e=>{ const id = board.hit(e.clientX,e.clientY); if(id>=0) travel(id); });

const compass = {ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
function steer([dx,dy]) {
  canvas.focus();
  const {points} = board.scene, from = points[current().at];
  const heading = p => ((p.x-from.x)*dx+(p.y-from.y)*dy)/Math.hypot(p.x-from.x,p.y-from.y);
  const options = points.filter(p=>passage(route,current(),p.id).edge).sort((a,b)=>heading(b)-heading(a));
  const ahead = options.filter(p=>heading(p)>.3), choices = ahead.length?ahead:options;
  if(!choices.length) return;
  const p = choices[(choices.findIndex(q=>q.id===board.focus)+1)%choices.length];
  board.focus = p.id;
  say(`${place(p)}，回车起飞。`);
}
document.addEventListener('keydown',e=>{
  if(game.dataset.view!=='play' || modal.open || board.animation || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return;
  const key = e.key.toLowerCase(), command = {z:'undo',h:'hint',r:'restart',escape:'pause'}[key];
  if(compass[e.key]) { e.preventDefault(); sound.unlock(); steer(compass[e.key]); }
  else if((key==='enter' || key===' ') && board.focus>=0 && document.activeElement===canvas) { e.preventDefault(); travel(board.focus); }
  // 不拦截的话，同一次 Esc 会立刻关掉刚打开的暂停面板。
  else if(command) { e.preventDefault(); run(command); }
});
document.addEventListener('visibilitychange',()=>{
  if(document.hidden && game.dataset.view==='play' && !modal.open) pause();
  sound.setPaused(document.hidden || sheet==='pause');
});

showSound();
art = await artwork(done=>{ $('start').textContent = `正在展开海图 ${Math.round(done*100)}%`; });
board = new Board(canvas,art,()=>save.gear);
board.show('title');
const returning = save.stars[0]>0 || save.path.length>0;
$('start').textContent = returning ? '继续航程' : '启航';
$('start').disabled = false;
$('atlas').hidden = false;
$('start').onclick = () => { sound.unlock(); sound.play('tap'); save.route===DAILY ? actions.daily() : begin(save.route); };
$('atlas').onclick = () => { sound.unlock(); sound.play('tap'); openMap(); };
$('start').focus({preventScroll:true});
