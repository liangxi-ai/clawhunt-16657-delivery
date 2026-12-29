export const VERSION = '2.0.0';

// 航线记法：两位岛号（36 进制）加天气符号。
const kinds = {
  '': {kind:'air', cost:1, oneway:false},
  '>': {kind:'tail', cost:0, oneway:true},
  '!': {kind:'storm', cost:2, oneway:false},
  '~': {kind:'gale', cost:1, oneway:true},
  '*': {kind:'portal', cost:0, oneway:false},
  '+': {kind:'portal', cost:1, oneway:false}
};

export function createRoute({name, points, paths, mail, fuel, bonus, supply=[], express=null, par, tip, biome='emerald'}) {
  const goal = points.length-1;
  const edges = paths.split(' ').map(code => ({
    from:parseInt(code[0],36), to:parseInt(code[1],36), ...kinds[code.slice(2)]
  }));
  const gates = edges.filter(e=>e.kind==='portal');
  const nodes = points.map(([x,y], id) => {
    const gate = gates.findIndex(e=>e.from===id || e.to===id);
    const art = id===0 ? 'hub' : id===goal ? 'lighthouse' : gate>=0 ? 'portal' : supply.includes(id) ? 'fuel' : mail.includes(id) ? 'village' : 'relay';
    return {id, x, y, art, gate, mail:mail.includes(id), fuel:supply.includes(id), bonus:id===bonus, express:express?.id===id};
  });
  return {name, goal, nodes, edges, mail, fuel, bonus, express, par, tip, biome};
}

export const start = route => ({at:0, visited:1, fuel:route.fuel, moves:0, late:false});
export const visited = (state,id) => Boolean(state.visited & (1<<id));
export const letters = (route,state) => route.mail.filter(id=>visited(state,id)).length;
export const ready = (route,state) => letters(route,state) === route.mail.length;
export const won = (route,state) => state.at === route.goal;
export const onTime = (route,state) => state.moves <= route.par && !state.late;
// 开启副油箱的探索航程不参与准点评定，经典三星始终基于同一份标准油量。
export function rating(route,state) {
  return won(route,state) ? 1 + Number(visited(state,route.bonus)) + Number(!route.assisted && onTime(route,state)) : 0;
}
export const assist = route => ({...route, fuel:route.fuel+3, assisted:true});

export function passage(route,state,id) {
  const edge = route.edges.find(e => e.from===state.at && e.to===id || e.to===state.at && e.from===id);
  if(won(route,state) || !edge) return {error:'没有直达航线，先选一座相邻的岛。'};
  if(edge.oneway && edge.from!==state.at) return {error:'逆风无法通行，请沿箭头方向飞行。'};
  if(id===route.goal && !ready(route,state)) return {error:`还差 ${route.mail.length-letters(route,state)} 封信，收齐再去灯塔吧！`};
  if(edge.cost>state.fuel) return {error:`这段航线需要 ${edge.cost} 格燃油，剩余 ${state.fuel} 格。`};
  return {edge};
}
export function fly(route,state,id) {
  const {edge} = passage(route,state,id);
  if(!edge) return null;
  const first = !visited(state,id), moves = state.moves+1;
  return {
    at:id, moves, visited:state.visited | (1<<id),
    fuel:state.fuel-edge.cost+(first && route.nodes[id].fuel ? 2 : 0),
    late:state.late || first && route.express?.id===id && moves>route.express.by
  };
}
export function blocked(route,state) {
  return !won(route,state) && !route.nodes.some(n=>passage(route,state,n.id).edge);
}
export function replay(route,path) {
  const history = [start(route)];
  for(const id of path) {
    const next = fly(route,history.at(-1),id);
    if(!next) return null;
    history.push(next);
  }
  return history;
}

// 按航程逐层搜索：位置、到访、油量和特急状态相同时，先到者必不劣于后到者。
export function plan(route,current) {
  const neighbours = route.nodes.map(n=>route.edges.flatMap(e=>
    e.from===n.id ? [e.to] : e.to===n.id && !e.oneway ? [e.from] : []).sort((a,b)=>a-b));
  const queue = [{state:current, id:-1, parent:null}];
  const seen = new Set();
  const top = route.assisted ? 2 : 3;
  let best = null, stars = 0;
  for(let i=0; i<queue.length; i++) {
    const item = queue[i], {state} = item;
    const key = ((state.visited*64+state.fuel)*16+state.at)*2+Number(state.late);
    if(seen.has(key)) continue;
    seen.add(key);
    if(won(route,state)) {
      const n = rating(route,state);
      if(n>stars) { best=item; stars=n; }
      if(stars===top) break;
      continue;
    }
    for(const id of neighbours[state.at]) {
      const next = fly(route,state,id);
      if(next) queue.push({state:next, id, parent:item});
    }
  }
  if(!best) return null;
  const path = [];
  for(let item=best; item.parent; item=item.parent) path.unshift(item.id);
  return {path, stars};
}
