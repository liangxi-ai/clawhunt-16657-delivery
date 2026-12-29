export const VERSION = '1.1.0';

export function createRoute({name, points, paths, mail, fuel, bonus, supply, par, tip}) {
  const goal = points.length-1;
  const nodes = points.map(([x,y], id) => {
    const post = mail.indexOf(id);
    const art = id === 0 ? 'port' : id === goal ? 'tower' : supply.includes(id) ? (post < 0 ? 'garden' : 'station') : post >= 0 ? ['home','mill','inn','home'][post] : 'grove';
    return {id,x,y,art, mail:post>=0, fuel:supply.includes(id), bonus:id===bonus};
  });
  const edges = paths.split(' ').map(code => ({
    from:Number(code[0]), to:Number(code[1]), cost:code[2] === '>' ? 0 : code[2] === '!' ? 2 : 1
  }));
  return {name,goal,nodes,edges,mail,fuel,bonus,par,tip};
}

export const start = route => ({at:0, visited:1, fuel:route.fuel, moves:0});
export const visited = (state,id) => Boolean(state.visited & (1<<id));
export const letters = (route,state) => route.mail.filter(id=>visited(state,id)).length;
export const ready = (route,state) => letters(route,state) === route.mail.length;
export const won = (route,state) => state.at === route.goal;
export function rating(route,state) {
  return won(route,state) ? 1 + Number(visited(state,route.bonus)) + Number(state.moves <= route.par) : 0;
}
export function passage(route,state,id) {
  const edge = route.edges.find(e => e.from===state.at && e.to===id || e.to===state.at && e.from===id);
  if(won(route,state) || !edge) return {error:'沿虚线飞行，先选一座相邻的岛。'};
  if(edge.cost === 0 && edge.from!==state.at) return {error:'逆风无法通行，请沿青色箭头飞行。'};
  if(id===route.goal && !ready(route,state)) return {error:`还差 ${route.mail.length-letters(route,state)} 封信，收齐再去灯塔吧！`};
  if(edge.cost>state.fuel) return {error:`这段航线需要 ${edge.cost} 格燃油。`};
  return {edge};
}
export function fly(route,state,id) {
  const {edge} = passage(route,state,id);
  if (!edge) return null;
  const refill = route.nodes[id].fuel && !visited(state,id) ? 2 : 0;
  return {at:id, moves:state.moves+1, fuel:state.fuel-edge.cost+refill, visited: state.visited | (1<<id)};
}
export function blocked(route,state) {
  return !won(route,state) && !route.nodes.some(n=>passage(route,state,n.id).edge);
}
export function replay(route,path) {
  const history = [start(route)];
  for (const id of path) {
    const next = fly(route,history.at(-1),id);
    if(!next) return null;
    history.push(next);
  }
  return history;
}

// The earliest visit to the same island, fuel and pickups dominates all later ones.
export function plan(route,current) {
  const queue = [{state:current,path:[]}];
  const seen = new Set();
  let best = null;
  for(let i=0; i<queue.length; i++) {
    const {state,path} = queue[i];
    const key = `${state.at}:${state.visited}:${state.fuel}`;
    if(seen.has(key)) continue;
    seen.add(key);
    if(won(route,state)) {
      const stars = rating(route,state);
      if(!best || stars>best.stars) best = {path,stars};
      if(stars===3) break;
      continue;
    }
    for (const {id} of route.nodes) {
      const next = fly(route,state,id);
      if(next) queue.push({state:next,path:[...path,id]});
    }
  }
  return best;
}
