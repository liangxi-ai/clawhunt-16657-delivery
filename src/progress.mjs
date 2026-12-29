import { VERSION, assist, onTime, passage, rating, replay, visited, won } from './flight.mjs';
import { daily, dailyKey, regionOf, settle, tankSize, voyage } from './charter.mjs';
import { chapterOf, routes } from './routes.mjs';
import { achievements, earned, postcards, reached } from './stories.mjs';

export const DAILY = -1, VOYAGE = -2;
const key = 'windmail.v2', legacyKey = 'windmail.v1';
const count = (n,max=1e9) => Number.isInteger(n) && n>=0 && n<=max;
const statNames = ['deliveries','tail','storm','portal','express','thrifty'];

export const workshop = [
  {id:'lens', name:'航线预览镜', cost:60, text:'在可飞的岛上显示落地后的余油。'},
  {id:'ribbon', name:'鎏金尾迹', cost:120, text:'飞行时拖出一道金色缎带。'},
  {id:'tank', name:'探索副油箱', cost:150, text:'主线和每日航线多带 3 格燃油。开启后最高二星，准点星只授予标准油箱。'},
  {id:'gold', name:'鎏金信天翁', cost:300, text:'旗舰涂装，黄铜机身与蓝玻璃座舱。性能与红隼邮机相同。'}
];

export function fresh(day=dailyKey()) {
  return {
    stars:routes.map(()=>0), daily:{day,stars:0}, muted:false, route:0, path:[],
    run:null, best:{score:0,sector:0,streak:0}, marks:0, owned:[],
    gear:{lens:false,ribbon:false,tank:false,gold:false},
    stats:Object.fromEntries(statNames.map(n=>[n,0])), badges:[]
  };
}
export const starTotal = save => save.stars.reduce((a,b)=>a+b,0);
export const chapterStars = (save,ch) => save.stars.slice(ch*6,ch*6+6).reduce((a,b)=>a+b,0);
export const unlocked = (save,id) => id>=0 && id<routes.length && (id===0 || save.stars[id-1]>0);
export const voyageOpen = save => save.stars[2]>0;

export function chart(save,id=save.route) {
  if(id===VOYAGE) return voyage(save.run.seed,save.run.sector,save.run.fuel);
  const route = id===DAILY ? daily(save.daily.day) : routes[id];
  return save.gear.tank ? assist(route) : route;
}

function validRun(run) {
  return run && count(run.seed,2**32) && count(run.sector,9999) && run.sector>0 && count(run.fuel,tankSize) && run.fuel>=2 &&
    count(run.streak,9999) && count(run.score);
}
function validPath(route,path) {
  if(!Array.isArray(path) || path.length>64) return [];
  const history = replay(route,path);
  return history && !won(route,history.at(-1)) ? path : [];
}
// 巡航的航程记在 run 里：离开海图再回来不能借机重置本区。
export const resume = (save,id) => id===VOYAGE ? save.run.path : id===save.route ? save.path : [];
export function record(save,path) {
  if(save.route===VOYAGE) save.run.path = path;
  else save.path = path;
}
export function progress(raw,day=dailyKey(),legacy=null) {
  const save = fresh(day);
  let data = null;
  try { data=JSON.parse(raw ?? 'null'); } catch { return save; }
  if(!data) {
    // 旧版航线已经重绘，不能逐关对应；旧星数折算为邮戳。
    try {
      const old = JSON.parse(legacy ?? 'null');
      save.muted = old?.muted===true;
      if(Array.isArray(old?.stars)) save.marks = old.stars.slice(0,12).filter(n=>count(n,3)).reduce((a,b)=>a+b,0)*5;
    } catch {}
    return save;
  }
  if(data.version!==VERSION) return save;
  if(Array.isArray(data.stars)) save.stars = routes.map((_,i)=>count(data.stars[i],3)?data.stars[i]:0);
  save.muted = data.muted===true;
  if(count(data.marks)) save.marks = data.marks;
  if(Array.isArray(data.owned)) save.owned = workshop.map(w=>w.id).filter(id=>data.owned.includes(id));
  for(const id of save.owned) save.gear[id] = data.gear?.[id]===true;
  for(const name of statNames) if(count(data.stats?.[name])) save.stats[name] = data.stats[name];
  for(const name of Object.keys(save.best)) if(count(data.best?.[name])) save.best[name] = data.best[name];
  if(Array.isArray(data.badges)) save.badges = achievements.map(a=>a.id).filter(id=>data.badges.includes(id));
  if(data.daily?.day===day && count(data.daily.stars,3)) save.daily.stars = data.daily.stars;
  if(validRun(data.run)) {
    const {seed,sector,fuel,streak,score} = data.run;
    save.run = {seed,sector,fuel,streak,score,hinted:data.run.hinted===true,path:[]};
    save.run.path = validPath(chart(save,VOYAGE),data.run.path);
  }
  const id = data.route;
  const playable = id===DAILY ? data.daily?.day===day : id===VOYAGE ? save.run!==null : unlocked(save,id);
  if(!playable) return save;
  save.route = id;
  if(id!==VOYAGE) save.path = validPath(chart(save),data.path);
  return save;
}

function survey(route,history) {
  const kinds = history.slice(1).map((s,i)=>passage(route,history[i],s.at).edge.kind);
  return kind => kinds.filter(k=>k===kind).length;
}
function decorate(save) {
  const gained = achievements.filter(a=>!save.badges.includes(a.id) && reached(save,a));
  save.badges = achievements.filter(a=>save.badges.includes(a.id) || gained.includes(a)).map(a=>a.id);
  save.marks += gained.length*20;
  return gained;
}
// 一次送达的全部入账：星级、邮戳、明信片、成就和新航域。
export function deliver(save,route,history) {
  const state = history.at(-1), stars = rating(route,state), tally = survey(route,history);
  const cards = postcards.map((_,i)=>earned(save,i));
  const report = {stars, marks:0, chapter:null, sweep:false};
  save.stats.deliveries++;
  for(const kind of ['tail','storm','portal']) save.stats[kind] += tally(kind);
  if(route.express && !state.late) save.stats.express++;
  if(stars===3 && state.fuel===0) save.stats.thrifty++;
  if(save.route===VOYAGE) {
    const punctual = onTime(route,state), sealed = visited(state,route.bonus);
    const {run,gain} = settle(save.run,route,state,{punctual,sealed});
    Object.assign(report,{gain, sector:save.run.sector, run});
    save.best.score = Math.max(save.best.score,run.score);
    save.best.sector = Math.max(save.best.sector,save.run.sector);
    save.best.streak = Math.max(save.best.streak,run.streak);
    report.marks = Math.ceil(gain/100);
    save.run = {...run,path:[]};
    if(regionOf(run.sector)!==regionOf(report.sector)) report.region = regionOf(run.sector);
  } else if(save.route===DAILY) {
    report.marks = Math.max(0,stars-save.daily.stars)*10;
    save.daily.stars = Math.max(save.daily.stars,stars);
  } else {
    const id = save.route, before = save.stars[id], chapter = chapterOf(id);
    report.marks = Math.max(0,stars-before)*10;
    save.stars[id] = Math.max(before,stars);
    if(!before && id%6===5 && id<routes.length-1) report.chapter = chapter+1;
    report.sweep = stars>before && chapterStars(save,chapter)===18;
  }
  record(save,[]);
  save.marks += report.marks;
  report.cards = postcards.filter((_,i)=>!cards[i] && earned(save,i));
  report.badges = decorate(save);
  return report;
}

export function purchase(save,id) {
  const item = workshop.find(w=>w.id===id);
  if(!item || save.owned.includes(id) || save.marks<item.cost) return false;
  save.marks -= item.cost;
  save.owned.push(id);
  save.gear[id] = id!=='tank';
  return true;
}
export function toggleGear(save,id) {
  if(!save.owned.includes(id)) return false;
  save.gear[id] = !save.gear[id];
  if(id==='tank') save.path = [];
  return true;
}
// 巡航结束后回到最靠前的未完成主线。
export function disembark(save) {
  save.run = null;
  const next = save.stars.findIndex(n=>n===0);
  save.route = next<0 ? routes.length-1 : next;
  save.path = [];
}
export function embark(save,seed) {
  save.run = {seed:seed>>>0, sector:1, fuel:6, streak:0, score:0, hinted:false, path:[]};
  save.route = VOYAGE;
  save.path = [];
}

export function load() {
  try { return progress(localStorage.getItem(key),dailyKey(),localStorage.getItem(legacyKey)); }
  catch { return fresh(); }
}
export function store(save) {
  try { localStorage.setItem(key,JSON.stringify({...save,version:VERSION}));return true; }
  catch { return false; }
}
