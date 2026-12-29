import { createRoute, plan, replay, start } from './flight.mjs';
import { chapters, chart } from './routes.mjs';

export function random(seed) {
  let a = seed>>>0;
  return () => {
    a = a+0x6d2b79f5>>>0;
    let t = Math.imul(a^a>>>15,1|a);
    t = t+Math.imul(t^t>>>7,61|t)^t;
    return ((t^t>>>14)>>>0)/2**32;
  };
}
function draw(rnd,pool,count) {
  const rest = [...pool], out = [];
  while(out.length<count && rest.length) out.push(rest.splice(Math.floor(rnd()*rest.length),1)[0]);
  return out.sort((a,b)=>a-b);
}
function scatter(rnd,id,mirrored,mailCount,supplyCount) {
  const {points,paths} = chart(id);
  const inner = points.slice(1,-1).map((_,i)=>i+1);
  const gates = new Set(paths.split(' ').filter(p=>/[*+]/.test(p)).flatMap(p=>[parseInt(p[0],36),parseInt(p[1],36)]));
  const supply = draw(rnd,inner.filter(i=>!gates.has(i)),supplyCount);
  const mail = draw(rnd,inner.filter(i=>!supply.includes(i)),mailCount);
  const [bonus] = draw(rnd,inner.filter(i=>!mail.includes(i) && !gates.has(i)),1);
  if(bonus===undefined || mail.length<mailCount) return null;
  return {points:mirrored?points.map(([x,y])=>[x,100-y]):points, paths, mail, supply, bonus};
}
// 只有求解器找到三星路线的海图才会交给玩家；目标航程取该路线的长度。
function certify(spec,fuel,rnd) {
  const loose = createRoute({...spec,fuel,par:64});
  const first = plan(loose,start(loose));
  if(first?.stars!==3) return null;
  const par = first.path.length;
  let express = null;
  if(rnd) {
    const [id] = draw(rnd,spec.mail.filter(m=>first.path.indexOf(m)>0 && first.path.indexOf(m)<par-2),1);
    if(id!==undefined) express = {id, by:first.path.indexOf(id)+1};
  }
  const route = createRoute({...spec,fuel,par,express});
  return {route, spare:replay(route,first.path).at(-1).fuel};
}

export function dailyKey(date=new Date()) {
  return [date.getFullYear(),date.getMonth()+1,date.getDate()].map(n=>String(n).padStart(2,'0')).join('-');
}
export const dailyIndex = key => Math.floor(Date.parse(key)/86400000)%40;
export function daily(key) {
  const index = dailyIndex(key), region = index%4, cycle = Math.floor(index/4);
  const id = region*6+1+cycle%5, rnd = random(9107+index*7919);
  const size = chart(id).points.length;
  for(;;) {
    const spec = scatter(rnd,id,cycle>=5,Math.min(size-4,3+region),2);
    if(!spec) continue;
    Object.assign(spec,{name:'每日特快',biome:chapters[region].biome,tip:`${key.slice(5).replace('-',' 月 ')} 日特快专线，收齐信件飞往灯塔。`});
    for(let fuel=3; fuel<=8; fuel++) {
      const found = certify(spec,fuel,region?rnd:null);
      if(found) return found.route;
    }
  }
}

const seas = [[0,1,2,3,4,5],[6,7,8,9,10],[12,13,14],[18,20]];
export const tankSize = 12;
export const regionOf = sector => Math.floor((sector-1)/2)%4;
export function voyage(seed,sector,fuel) {
  const region = regionOf(sector), rnd = random(seed+Math.imul(sector,2654435761)+fuel*97);
  const letters = Math.min(5,2+Math.floor(sector/3));
  for(let attempt=0;; attempt++) {
    const id = seas[region][Math.floor(rnd()*seas[region].length)];
    const size = chart(id).points.length;
    const supplies = Math.min(size-4,1+Math.floor(attempt/24));
    const mail = Math.max(2,Math.min(size-3-supplies,letters-Math.floor(attempt/60)));
    const spec = scatter(rnd,id,rnd()<.5,mail,supplies);
    if(!spec) continue;
    Object.assign(spec,{name:`云海第 ${sector} 区`,biome:chapters[region].biome,tip:'余油会带到下一片海域，准点抵达补给更多。'});
    const found = certify(spec,fuel,sector>4 && region ? rnd : null);
    const slack = Math.max(1,5-Math.floor(sector/3))+Math.floor(attempt/12);
    if(found && found.spare<=slack) return found.route;
  }
}
// 准点与星章各带来额外补给；连续准点提高倍率，晚点清零。
export const multiplier = streak => Math.min(5,1+streak*.5);
export function settle(run,route,state,{punctual,sealed}) {
  const streak = punctual && !run.hinted ? run.streak+1 : 0;
  const base = route.mail.length*100+(sealed?150:0)+(punctual?200:0);
  const gain = Math.round(base*multiplier(streak));
  const fuel = Math.min(tankSize,state.fuel+2+Number(punctual)+Number(sealed));
  return {gain, run:{...run,sector:run.sector+1,fuel,streak,score:run.score+gain,hinted:false}};
}
