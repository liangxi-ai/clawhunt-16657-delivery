// 独立求解器：只读取航线数据，规则在这里另写一遍，不导入 src/ 的任何函数。
// 以段数为距离做 Dijkstra，返回「收齐信件、取得星章、特急准时」的最短航程。
export function shortestPerfect(route) {
  const last = route.nodes.length-1;
  const links = route.nodes.map(()=>[]);
  for(const {from,to,cost,oneway} of route.edges) {
    links[from].push({to,cost});
    if(!oneway) links[to].push({to:from,cost});
  }
  const pumps = new Set(route.nodes.filter(n=>n.fuel).map(n=>n.id));
  const wanted = new Set([...route.mail,route.bonus]);
  const id = s => [s.at,s.fuel,[...s.seen].sort((a,b)=>a-b).join('.')].join('|');
  const origin = {at:0,fuel:route.fuel,seen:new Set([0]),path:[]};
  const distance = new Map([[id(origin),0]]), buckets = [[origin]];
  for(let steps=0; steps<buckets.length; steps++) {
    for(const state of buckets[steps] ?? []) {
      if(distance.get(id(state))<steps) continue;
      if(state.at===last) {
        if([...wanted].every(n=>state.seen.has(n))) return {steps,path:state.path,fuel:state.fuel};
        continue;
      }
      for(const {to,cost} of links[state.at]) {
        if(cost>state.fuel) continue;
        if(to===last && !route.mail.every(n=>state.seen.has(n))) continue;
        const first = !state.seen.has(to);
        if(first && route.express?.id===to && steps+1>route.express.by) continue;
        const next = {at:to,fuel:state.fuel-cost+(first&&pumps.has(to)?2:0),seen:new Set(state.seen).add(to),path:[...state.path,to]};
        const name = id(next);
        if((distance.get(name) ?? Infinity)<=steps+1) continue;
        distance.set(name,steps+1);
        (buckets[steps+1] ??= []).push(next);
      }
    }
  }
  return null;
}
