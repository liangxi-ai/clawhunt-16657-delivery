export const flightTime = 880;
const tau = 2*Math.PI;
export const clamp = (x,min,max) => Math.min(max,Math.max(min,x));
export const smooth = t => t*t*(3-2*t);
const scales = {hub:1.04, lighthouse:1.14, relay:.86, village:.96, fuel:.98, portal:1};

export function curve({a,b,c},t) {
  const u = 1-t;
  return {
    x:u*u*a.x+2*u*t*c.x+t*t*b.x, y:u*u*a.y+2*u*t*c.y+t*t*b.y,
    dx:2*u*(c.x-a.x)+2*t*(b.x-c.x), dy:2*u*(c.y-a.y)+2*t*(b.y-c.y)
  };
}

function place(route,frame,size) {
  const {w,top,bottom,portrait} = frame;
  const raw = route.nodes.map(n=>portrait ? [n.y,100-n.x] : [n.x,n.y]);
  const xs = raw.map(p=>p[0]), ys = raw.map(p=>p[1]);
  const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const height = bottom-top-size*1.3, width = Math.min(w-size*1.16-6,(bottom-top)*2.7);
  return route.nodes.map((n,i)=>({
    ...n, size:size*scales[n.art],
    x:w/2+((raw[i][0]-x0)/(x1-x0)-.5)*width,
    y:top+size*.72+(raw[i][1]-y0)/(y1-y0)*height
  }));
}
const roomy = (points,size) => points.every((p,i)=>points.every((q,j)=>
  j<=i || ((p.x-q.x)/(size*.84))**2+((p.y-q.y)/(size*1.17))**2>=1));

const bends = [.1,-.1,.18,-.18,.28,-.28,.4,-.4,.54,-.54];
function bow(edge,points,size,frame,markers) {
  const a = points[edge.from], b = points[edge.to];
  const length = Math.hypot(b.x-a.x,b.y-a.y);
  let nx = (b.y-a.y)/length, ny = -(b.x-a.x)/length;
  if(ny>0) { nx=-nx; ny=-ny; }
  let best = null, least = Infinity;
  for(const k of bends) {
    const lane = {...edge, a, b, c:{x:(a.x+b.x)/2+nx*length*k*2, y:(a.y+b.y)/2+ny*length*k*2}};
    let cost = Math.abs(k)*1.4;
    for(let i=2;i<=22;i++) {
      const p = curve(lane,i/24);
      for(const n of points) if(n!==a && n!==b) {
        cost += Math.max(0,1-Math.hypot((p.x-n.x)/(size*.5),(p.y-n.y)/(size*.6)))*6;
      }
      cost += Math.max(0,size*.36-p.x,p.x-frame.w+size*.36,frame.top+size*.7-p.y,p.y-frame.bottom+size*.1)*.2;
    }
    const mid = curve(lane,.5);
    for(const m of markers) cost += Math.max(0,1-Math.hypot(m.x-mid.x,m.y-mid.y)/(size*.3))*8;
    // 路标避开徽章、停靠的邮机和岛名。
    if(edge.kind!=='portal') for(const n of points) for(const dy of [-.5,.4]) {
      cost += Math.max(0,1-Math.hypot((mid.x-n.x)/(size*.36),(mid.y-n.y-dy*size)/(size*.26)))*1.6;
    }
    if(cost<least) { least=cost; best={...lane,marker:edge.kind==='portal'?null:{x:mid.x,y:mid.y}}; }
  }
  if(best.marker) markers.push(best.marker);
  return best;
}
export function layout(route,frame) {
  const span = frame.bottom-frame.top;
  let size = Math.min(196,span*.42,frame.w*.36), points = place(route,frame,size);
  while(size>40 && !roomy(points,size)) points = place(route,frame,size-=2);
  const markers = [];
  const lanes = route.edges.map(e=>bow(e,points,size,frame,markers));
  return {points, lanes, size, radius:clamp(size*.085,9,15)};
}

// 邮机始终悬停在岛屿上方，航迹整体抬高同样的距离。
export const dockHeight = .4;
export function pose(lane,from,progress,size) {
  const forward = lane.from===from, p = smooth(clamp(progress,0,1));
  const at = curve(lane,forward?p:1-p), sign = forward?1:-1;
  const start = forward?lane.a:lane.b, end = forward?lane.b:lane.a;
  const flip = end.x<start.x-1, arc = Math.sin(Math.PI*p);
  const pitch = clamp(Math.atan2(at.dy*sign,Math.abs(at.dx)+size*.5),-.36,.36)*arc;
  const width = size*.66*(1+.1*arc);
  let x = at.x, scale = 1, spin = 0, y = at.y-size*dockHeight-arc*size*.05;
  if(lane.kind==='portal') {
    const near = progress<.5;
    x = (near?start:end).x;
    y = (near?start:end).y-size*dockHeight+size*.16*arc;
    scale = Math.abs(1-2*clamp(progress,0,1))**.8;
    spin = (near?1:-1)*(1-scale)*Math.PI*1.4;
  }
  return {x, y, width:width*scale, flip, angle:(flip?-1:1)*(pitch-.14*Math.sin(tau*p)*arc)+spin, arc, scale};
}

export function pick(scene,legal,x,y) {
  const {points,lanes,size} = scene;
  for(const lane of lanes) {
    const target = lane.marker ? legal(lane) : -1;
    if(target>=0 && Math.hypot(x-lane.marker.x,y-lane.marker.y)<22) return target;
  }
  let chosen = -1, least = 1;
  for(const p of points) {
    const d = Math.min(Math.hypot((x-p.x)/Math.max(24,size*.44),(y-p.y)/Math.max(26,size*.54)),
      Math.hypot(x-p.x,y-p.y+p.size*.52)/Math.max(20,size*.2));
    if(d<least) { least=d; chosen=p.id; }
  }
  return chosen;
}
