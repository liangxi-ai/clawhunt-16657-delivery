import { replay, won, VERSION } from './flight.mjs';
import { daily, dailyKey, routes } from './routes.mjs';

const key = 'windmail.v1';
const validStars = n => Number.isInteger(n) && n>=0 && n<=3;
export function progress(raw, day=dailyKey()) {
  const empty = {stars:routes.map(()=>0), daily:{day,stars:0}, muted:false, route:0, path:[]};
  if(!raw) return empty;
  let data;
  try { data=JSON.parse(raw); } catch {return empty;}
  if(!['1.0.0', '1.1.0', VERSION].includes(data?.version)) return empty;
  if(Array.isArray(data.stars)) empty.stars=routes.map((_,i)=>validStars(data.stars[i])?data.stars[i]:0);
  empty.muted = data.muted===true;
  if(data.daily?.day===day && validStars(data.daily.stars)) empty.daily.stars=data.daily.stars;
  const id=data.route;
  if(id===-1 ? data.daily?.day!==day : !Number.isInteger(id) || !unlocked(empty,id)) return empty;
  empty.route=id;
  const route = id===-1 ? daily(day) : routes[id];
  if(Array.isArray(data.path) && data.path.length<=64) {
    const h = replay(route,data.path);
    if(h && !won(route,h.at(-1))) empty.path=data.path;
  }
  return empty;
}
export function unlocked(save,id) {
  return id>=0 && id<routes.length && (id===0 || save.stars[id-1]>0);
}
export function award(save,stars) {
  if(save.route===-1) save.daily.stars=Math.max(save.daily.stars,stars);
  else save.stars[save.route]=Math.max(save.stars[save.route],stars);
}
export function load() {
  try { return progress(localStorage.getItem(key)); }
  catch { return progress(); }
}
export function store(save) {
  try { localStorage.setItem(key,JSON.stringify({...save,version:VERSION}));return true; }
  catch {return false;}
}
