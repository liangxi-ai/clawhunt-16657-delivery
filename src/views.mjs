import { icon, stars, wax } from './icons.mjs';
import { onTime, visited } from './flight.mjs';
import { multiplier } from './charter.mjs';
import { chapters, routes } from './routes.mjs';
import { achievements, earned, postcards } from './stories.mjs';
import { DAILY, VOYAGE, chapterStars, starTotal, unlocked, voyageOpen, workshop } from './progress.mjs';

const numerals = ['一','二','三','四'];
const number = n => n.toLocaleString('zh-CN');
export const button = (action,text,cls='') => `<button type="button" data-action="${action}" class="${cls}">${text}</button>`;
const marks = n => `<span class="marks">${icon('mark')}${number(n)}</span>`;

export const regionPlate = (save,i) => {
  const open = unlocked(save,i*6);
  return `<span class="plate-text"><small>第${numerals[i]}章</small><strong>${chapters[i].name}</strong>
    <span class="plate-foot">${open?`${icon('star')}${chapterStars(save,i)} / 18`:`${icon('lock')}通关第${numerals[i-1]}章解锁`}</span></span>`;
};
export function dock(save,today) {
  const run = save.run, dailyStars = save.daily.day===today ? save.daily.stars : 0;
  const cards = postcards.filter((_,i)=>earned(save,i)).length;
  const entry = (action,glyph,title,note,locked=false) =>
    `<button type="button" data-action="${action}" ${locked?'disabled':''}>${icon(locked?'lock':glyph)}<span><strong>${title}</strong><small>${note}</small></span></button>`;
  return entry('daily','daily','每日特快',dailyStars?`今日 ${dailyStars} / 3 星`:'今日航线待送达')
    +entry('voyage','endless','无尽云海巡航',voyageOpen(save)?run?`继续第 ${run.sector} 区`:save.best.score?`最高 ${number(save.best.score)} 分`:'连闯海域，挑战高分':'通关第 3 条航线解锁',!voyageOpen(save))
    +entry('hangar','hangar','机库工坊',`${workshop.filter(w=>save.owned.includes(w.id)).length} / ${workshop.length} 件改装`)
    +entry('album','album','明信片图鉴',`${cards} / ${postcards.length} 张明信片`);
}
export const purse = save => `<span title="主线星数">${icon('star')}${starTotal(save)}<i>/ ${routes.length*3}</i></span><span title="邮戳">${icon('mark')}${number(save.marks)}</span>`;

function features(route) {
  const has = kind => route.edges.some(e=>e.kind===kind);
  return [`<span title="信件">${icon('mail')}${route.mail.length}</span>`,
    route.express && `<span title="特急信">${icon('clock')}</span>`, has('tail') && `<span title="顺风">${icon('wind')}</span>`,
    has('storm') && `<span title="雷暴">${icon('bolt')}</span>`, has('gale') && `<span title="单向风桥">${icon('gale')}</span>`,
    has('portal') && `<span title="风涡传送门">${icon('portal')}</span>`].filter(Boolean).join('');
}
export function chapter(save,i) {
  const list = routes.slice(i*6,i*6+6).map((route,j)=>{
    const id = i*6+j, open = unlocked(save,id), going = id===save.route && save.path.length>0;
    return `<li><button type="button" class="ticket" data-action="fly:${id}" ${open?'':'disabled'}>
      <small>${String(id+1).padStart(2,'0')}${going?'<em>航行中</em>':''}</small><strong>${route.name}</strong>
      <span class="features">${features(route)}</span>${open?stars(save.stars[id]):`<span class="sealed">${icon('lock')}未开放</span>`}</button></li>`;
  }).join('');
  return {title:chapters[i].name, cls:`chapter ${chapters[i].biome}`, body:`<p class="lead">${chapters[i].lead}</p><ol class="tickets">${list}</ol>`};
}
export function hangar(save) {
  const rows = workshop.map(item=>{
    const have = save.owned.includes(item.id), on = save.gear[item.id], short = item.cost-save.marks;
    const control = have
      ? `<button type="button" class="switch" role="switch" aria-checked="${on}" aria-label="${item.name}" data-action="gear:${item.id}"><i></i></button>`
      : button(`buy:${item.id}`,`${marks(item.cost)}解锁`,`buy${short>0?' short':''}`);
    return `<li>${icon(item.id)}<div><strong>${item.name}</strong><p>${item.text}</p>${!have && short>0?`<small>还差 ${number(short)} 枚邮戳</small>`:''}</div>${control}</li>`;
  }).join('');
  const gold = save.gear.gold;
  return {title:'机库工坊', cls:'hangar', body:`<div class="bench"><figure class="${save.gear.ribbon?'ribbon':''}"><img src="assets/plane_${gold?'gold':'red'}.png" alt=""><figcaption>${gold?'鎏金信天翁':'红隼邮机'}</figcaption></figure>
    <div><p class="balance">可用邮戳 ${marks(save.marks)}</p><ul class="parts">${rows}</ul><p class="fine">每颗新星得 10 枚邮戳，每项成就得 20 枚。</p></div></div>`};
}
export function album(save,tab) {
  const cards = postcards.map((card,i)=>earned(save,i)
    ? `<li><button type="button" class="card" data-action="card:${i}"><canvas width="480" height="304" data-card="${i}"></canvas><span>${card.title}</span></button></li>`
    : `<li><div class="card blank">${icon('lock')}<span>通关第 ${i*2+2} 条航线寄达</span></div></li>`).join('');
  const badges = achievements.map(item=>{
    const [now,goal] = item.now(save), have = save.badges.includes(item.id);
    return `<li class="${have?'have':''}">${wax(item.id)}<div><strong>${item.name}</strong><p>${item.goal}</p><small>${have?'已获得':`${Math.min(now,goal)} / ${goal}`}</small></div></li>`;
  }).join('');
  const tabs = [['cards','明信片'],['badges','成就馆']].map(([id,name])=>`<button type="button" role="tab" aria-selected="${tab===id}" data-action="album:${id}">${name}</button>`).join('');
  return {title:'云端明信片图鉴', cls:'album', body:`<div class="tabs" role="tablist">${tabs}</div>${tab==='cards'?`<ul class="cards">${cards}</ul>`:`<ul class="badges">${badges}</ul>`}`};
}
export const postcard = i => ({title:postcards[i].title, cls:'letter', body:`<canvas width="960" height="608" data-card="${i}"></canvas><p class="poem">${postcards[i].text.join('<br>')}</p>${button('album:cards','返回图鉴','quiet')}`});

export function help() {
  const row = (glyph,name,text) => `<li>${icon(glyph)}<p><b>${name}</b>${text}</p></li>`;
  return {title:'飞行手册', cls:'manual', body:`<ul>
    ${row('mail','投递','点选亮圈中的浮岛起飞。收齐全部信件后飞往灯塔。')}
    ${row('fuel','补给','普通航线耗油 1 格。油罐岛首次降落补 2 格。')}
    ${row('clock','特急信','红色信封要在限定段数内取到，超时会失去准点星。')}
    ${row('wind','顺风','青色航线不耗油，只能沿箭头飞。')}
    ${row('bolt','雷暴','紫色闪电航线耗油 2 格。')}
    ${row('gale','风桥','橙色航线耗油 1 格，只能单向通过。')}
    ${row('portal','风涡','同色传送门互通。青色免费，紫色耗油 1 格。')}
    ${row('star','三颗星','送达、取得星章、准点抵达，各得一颗。')}
    </ul><p class="fine keys">方向键选岛，回车起飞。Z 撤回，H 提示，R 重飞，Esc 暂停。</p>${button('close','知道了','primary')}`};
}
export const pause = (label,name,voyage) => ({title:'航程暂停', cls:'small', body:`<p>${label}<br><b>${name}</b></p>${button('close','继续飞行','primary')}
  <div class="pair">${button('help','飞行手册')}${button('map','返回海图')}</div>${voyage?button('retire','结束本次巡航','quiet'):button('restart','重新起飞','quiet')}`});
export const confirmRetire = () => ({title:'结束本次巡航？', cls:'small', body:`<p>已得分数会保留，下次从第 1 区启航。</p>${button('close','继续巡航','primary')}${button('finish','结束巡航','quiet')}`});
export const stranded = () => ({title:'前方无路可飞', cls:'small', body:`<p>剩余燃油无法继续航行。撤回一步，换个补给顺序试试。</p>${button('undo','撤回一步','primary')}<div class="pair">${button('restart','重新起飞')}${button('map','返回海图')}</div>`});

const spoils = report => [
  report.marks && `<li>${icon('mark')}<span>邮戳 +${report.marks}</span></li>`,
  ...report.cards.map(card=>`<li>${icon('album')}<span>收到明信片「${card.title}」</span></li>`),
  ...report.badges.map(item=>`<li>${wax(item.id)}<span>成就「${item.name}」，邮戳 +20</span></li>`),
  report.chapter!==null && `<li>${icon('route')}<span>新航域「${chapters[report.chapter].name}」已解锁</span></li>`
].filter(Boolean).join('');
const verdict = (ok,yes,no) => `<li class="${ok?'ok':''}">${icon(ok?'check':'close')}${ok?yes:no}</li>`;
function criteria(route,state) {
  const punctual = route.assisted ? '副油箱航程不计准点星' : state.late ? '特急信超时' : `超出目标 ${state.moves-route.par} 段`;
  return `<ul class="criteria">${verdict(true,'信件送达')}${verdict(visited(state,route.bonus),'取得星章','错过星章')}
    ${verdict(!route.assisted && onTime(route,state),`准点抵达，${state.moves} 段`,punctual)}</ul>`;
}
const postmark = '<div class="postmark" aria-hidden="true"><small>风屿邮局</small><b>已送达</b><small>WINDMAIL</small></div>';
export function delivered(id,route,state,report) {
  const last = id===routes.length-1, onward = id>=0 && !last;
  const title = report.sweep ? '本章全星满贯' : last ? '群岛全部亮灯' : id===DAILY ? '今日特快送达' : '投递成功';
  return {title, cls:'result', body:`${postmark}${stars(report.stars)}<p class="where">${route.name}</p>${criteria(route,state)}
    <ul class="spoils">${spoils(report)}</ul>${onward?button('next',report.chapter!==null?'飞往新航域':'下一条航线','primary'):button('map','返回海图','primary')}
    <div class="pair">${button('restart','再飞一次')}${onward?button('map','返回海图'):button('album:cards','看明信片')}</div>`};
}
export function sector(route,state,report) {
  return {title:`第 ${report.sector} 区通过`, cls:'result', body:`${postmark}<p class="gain">+${number(report.gain)}</p>
    <dl class="ledger"><div><dt>总分</dt><dd>${number(report.run.score)}</dd></div><div><dt>倍率</dt><dd>×${multiplier(report.run.streak)}</dd></div><div><dt>油箱</dt><dd>${report.run.fuel} 格</dd></div></dl>
    ${criteria(route,state)}<ul class="spoils">${spoils(report)}</ul>${button('sail',report.region===undefined?'飞往下一区':`驶入${chapters[report.region].name}`,'primary')}${button('map','返回海图','quiet')}`};
}
export function voyageEnd(run,best,stuck) {
  const record = run.score>0 && run.score>=best.score;
  return {title:record?'新的最高分':'巡航结束', cls:'result', body:`<p>${stuck?'剩余燃油已无法抵达灯塔。':'邮机平安返航。'}</p><p class="gain">${number(run.score)}</p>
    <dl class="ledger"><div><dt>通过海域</dt><dd>${run.sector-1}</dd></div><div><dt>最高分</dt><dd>${number(best.score)}</dd></div><div><dt>最长准点</dt><dd>${best.streak}</dd></div></dl>
    ${button('embark','再次启航','primary')}${button('map','返回海图','quiet')}`};
}
export const stageLabel = (id,save,route) => id===VOYAGE ? `无尽巡航 第 ${save.run.sector} 区` : id===DAILY ? `${Number(save.daily.day.slice(5,7))} 月 ${Number(save.daily.day.slice(8))} 日` : `第${numerals[Math.floor(id/6)]}章 ${String(id+1).padStart(2,'0')}${route.assisted?' 副油箱':''}`;
export const stageName = (id,save,route) => id===VOYAGE ? `${number(save.run.score)} 分　×${multiplier(save.run.streak)}` : route.name;
