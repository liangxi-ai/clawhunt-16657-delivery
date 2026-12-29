import { curve } from './geometry.mjs';
import { twinkle } from './sky.mjs';

const tau = 2*Math.PI;
export const font = '"PingFang SC","Microsoft YaHei","Noto Sans SC","Noto Sans CJK SC",sans-serif';
export const laneColor = {air:'#fff6da', tail:'#7ff3dc', storm:'#c9b3ff', gale:'#ffb066', portal:'#8fe9ff'};
const deep = {air:'#8a5a16', tail:'#0b7a6c', storm:'#5b3f9e', gale:'#b4531a'};
export const gateColor = cost => cost ? ['#c58bff','#7b3df0'] : ['#7df0ff','#1c9fe0'];

export function glow(c,x,y,r,color,alpha=1) {
  const g = c.createRadialGradient(x,y,0,x,y,r);
  g.addColorStop(0,color);
  g.addColorStop(1,color.slice(0,7)+'00');
  c.save(); c.globalAlpha *= alpha; c.fillStyle = g; c.fillRect(x-r,y-r,r*2,r*2); c.restore();
}
export function disc(c,x,y,r,color) { c.beginPath(); c.arc(x,y,r,0,tau); c.fillStyle=color; c.fill(); }

export function chip(c,text,x,y,size,fill,ink='#fffaf0') {
  c.save();
  c.font = `700 ${size}px ${font}`;
  c.textAlign = 'center'; c.textBaseline = 'middle';
  const w = c.measureText(text).width+size*1.1, h = size*1.7;
  c.beginPath(); c.roundRect(x-w/2,y-h/2,w,h,h/2);
  c.fillStyle = fill; c.fill();
  c.strokeStyle = '#fff6dcd0'; c.lineWidth = 1.2; c.stroke();
  c.fillStyle = ink; c.fillText(text,x,y+size*.06);
  c.restore();
}

// 信封徽章：平信为羊皮纸色，特急为朱红并标出时限。
export function envelope(c,x,y,s,express,late) {
  c.save(); c.translate(x,y);
  glow(c,0,0,s*1.25,express&&!late?'#ff8a66':'#ffe49a',.75);
  const w = s*1.12, h = s*.78;
  c.shadowColor = 'rgba(20,14,8,.45)'; c.shadowBlur = 5; c.shadowOffsetY = 2;
  c.beginPath(); c.roundRect(-w/2,-h/2,w,h,s*.09);
  c.fillStyle = express ? (late?'#b9a79a':'#f0593c') : '#fff0c9'; c.fill();
  c.shadowColor = 'transparent';
  c.strokeStyle = express ? '#7c1d10' : '#8a5a22'; c.lineWidth = Math.max(1.2,s*.05); c.lineJoin = 'round'; c.stroke();
  c.beginPath(); c.moveTo(-w/2+1,-h/2+s*.06); c.lineTo(0,s*.1); c.lineTo(w/2-1,-h/2+s*.06); c.stroke();
  disc(c,0,s*.08,s*.15,express?'#ffe9b8':'#c8402c');
  c.restore();
}
export function medal(c,x,y,s) {
  c.save(); c.translate(x,y);
  glow(c,0,0,s*1.2,'#ffe27a',.8);
  c.beginPath();
  for(let i=0;i<10;i++) {
    const a = -Math.PI/2+i*Math.PI/5, r = s*(i%2?.27:.6);
    c.lineTo(Math.cos(a)*r,Math.sin(a)*r);
  }
  c.closePath(); c.lineJoin = 'round';
  c.lineWidth = s*.2; c.strokeStyle = '#8f5608'; c.stroke();
  c.lineWidth = s*.1; c.strokeStyle = '#fff2b8'; c.stroke();
  c.fillStyle = '#ffc52e'; c.fill(); c.restore();
}
export function canister(c,x,y,s,phase) {
  c.save(); c.translate(x,y);
  glow(c,0,0,s*(1.15+phase*.12),'#ffc46b',.7);
  c.beginPath(); c.roundRect(-s*.4,-s*.42,s*.8,s*.9,s*.14);
  c.fillStyle = '#e8862a'; c.fill(); c.lineWidth = Math.max(1.2,s*.06); c.strokeStyle = '#6f340c'; c.stroke();
  c.beginPath(); c.roundRect(-s*.2,-s*.58,s*.4,s*.18,s*.05); c.fillStyle = '#ffd99a'; c.fill(); c.stroke();
  c.font = `800 ${s*.52}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle';
  c.fillStyle = '#fffaf0'; c.fillText('+2',0,s*.07); c.restore();
}
export function tick(c,x,y,s) {
  disc(c,x,y,s+1.6,'#fff8e2'); disc(c,x,y,s,'#2b8a6a');
  c.beginPath(); c.moveTo(x-s*.45,y); c.lineTo(x-s*.1,y+s*.34); c.lineTo(x+s*.48,y-s*.34);
  c.strokeStyle = '#fff'; c.lineWidth = s*.28; c.lineCap = c.lineJoin = 'round'; c.stroke();
}

export function ring(c,p,size,color,phase,front) {
  const [from,to] = front?[0,Math.PI]:[Math.PI,tau];
  c.save(); c.translate(p.x,p.y+size*.1);
  for(const [width,alpha] of [[size*.075,.28],[size*.026,.95]]) {
    c.beginPath(); c.ellipse(0,0,size*(.53+phase*.012),size*.19,0,from,to);
    c.globalAlpha = alpha; c.lineWidth = Math.max(1.6,width); c.strokeStyle = color; c.lineCap = 'round'; c.stroke();
  }
  c.restore();
}
export function vortex(c,x,y,size,cost,t) {
  const [light,dark] = gateColor(cost);
  c.save(); c.translate(x,y-size*.14);
  c.globalCompositeOperation = 'lighter';
  glow(c,0,0,size*.3,dark,.5+.12*Math.sin(t/420));
  c.lineCap = 'round';
  for(let i=0;i<4;i++) {
    c.beginPath(); c.ellipse(0,0,size*(.05+i*.03),size*(.09+i*.04),0,t/(520+i*160)+i*1.7,t/(520+i*160)+i*1.7+1.9);
    c.strokeStyle = i%2?light:'#ffffff'; c.globalAlpha = .85-i*.15; c.lineWidth = Math.max(1.4,size*.018); c.stroke();
  }
  c.restore();
}
export function beacon(c,x,y,size,t,open) {
  const angle = t/1500, reach = size*(open?2.5:1.5);
  c.save(); c.translate(x,y-size*.4);
  c.globalCompositeOperation = 'lighter';
  for(const turn of [0,Math.PI]) {
    const across = Math.cos(angle+turn), depth = Math.sin(angle+turn), length = reach*across;
    const g = c.createLinearGradient(0,0,length,0), strength = (open?.62:.34)*(.55+.45*depth);
    g.addColorStop(0,`rgba(255,238,170,${strength})`); g.addColorStop(1,'rgba(255,238,170,0)');
    c.fillStyle = g; c.beginPath(); c.moveTo(0,-size*.025); c.lineTo(length,-size*.2+depth*size*.1);
    c.lineTo(length,size*.2+depth*size*.1); c.lineTo(0,size*.025); c.fill();
  }
  glow(c,0,0,size*(open?.26:.17),'#ffe48a',open?.6:.42);
  c.restore();
}

function trace(c,{a,b,c:m}) { c.beginPath(); c.moveTo(a.x,a.y); c.quadraticCurveTo(m.x,m.y,b.x,b.y); }
function arrow(c,x,y,angle,r) {
  c.save(); c.translate(x,y); c.rotate(angle);
  c.beginPath(); c.moveTo(-r*.5,-r*.62); c.lineTo(r*.42,0); c.lineTo(-r*.5,r*.62); c.stroke(); c.restore();
}
export function airway(c,lane,{active,forward,time,radius}) {
  const color = laneColor[lane.kind];
  c.save(); c.lineCap = 'round'; c.lineJoin = 'round';
  if(lane.kind==='portal') {
    const [light,dark] = gateColor(lane.cost);
    trace(c,lane); c.strokeStyle = dark; c.globalAlpha = active?.5:.24; c.lineWidth = active?5:3; c.setLineDash([1,14]); c.stroke();
    c.setLineDash([]); c.globalAlpha = active?1:.5;
    for(let i=0;i<9;i++) {
      const p = curve(lane,((i/9+time/5200)%1));
      twinkle(c,p.x,p.y,active?6:4,light);
    }
    c.restore();
    return;
  }
  trace(c,lane); c.strokeStyle = 'rgba(12,24,38,.5)'; c.lineWidth = active?8:5.4; c.globalAlpha = active?.6:.42; c.stroke();
  if(active) { trace(c,lane); c.strokeStyle = '#ffd36a'; c.lineWidth = 12; c.globalAlpha = .24; c.stroke(); }
  trace(c,lane); c.strokeStyle = active && lane.kind==='air' ? '#ffe08a' : color;
  c.lineWidth = active?4:2.6; c.globalAlpha = active?1:.8;
  c.setLineDash(active?[12,10]:[7,9]); c.lineDashOffset = active?-(forward?1:-1)*time*.032:0; c.stroke();
  if(active || lane.oneway) {
    c.setLineDash([]); c.strokeStyle = active&&lane.kind==='air'?'#fff7d4':color; c.lineWidth = active?3:2.2; c.globalAlpha = active?1:.75;
    for(let i=0;i<4;i++) {
      const u = (i/4+time/3600)%1, k = forward?u:1-u;
      if(Math.abs(k-.5)<.09 || k<.16 || k>.84) continue;
      const p = curve(lane,k), s = forward?1:-1;
      arrow(c,p.x,p.y,Math.atan2(p.dy*s,p.dx*s),active?7:5.5);
    }
  }
  c.restore();
}
export function signpost(c,lane,{active,forward,radius:r}) {
  if(!lane.marker || !active && lane.kind==='air') return;
  const {x,y} = lane.marker, p = curve(lane,.5), s = forward?1:-1;
  c.save(); c.translate(x,y); if(!active) { c.scale(.82,.82); c.globalAlpha = .92; }
  c.shadowColor = 'rgba(10,16,26,.5)'; c.shadowBlur = 6; c.shadowOffsetY = 2;
  disc(c,0,0,r+2,'#fff4d6'); c.shadowColor = 'transparent';
  disc(c,0,0,r,deep[lane.kind]);
  c.strokeStyle = c.fillStyle = '#fff6da'; c.lineWidth = r*.24; c.lineCap = c.lineJoin = 'round';
  if(lane.kind==='storm') {
    c.beginPath(); c.moveTo(r*.18,-r*.72); c.lineTo(-r*.46,r*.12); c.lineTo(-r*.02,r*.12); c.lineTo(-r*.2,r*.72); c.lineTo(r*.48,-r*.16); c.lineTo(r*.04,-r*.16);
    c.closePath(); c.fillStyle = '#ffe36a'; c.fill();
  } else {
    const angle = Math.atan2(p.dy*s,p.dx*s);
    arrow(c,Math.cos(angle)*r*.08,Math.sin(angle)*r*.08,angle,r*.68);
    if(lane.kind!=='air') arrow(c,-Math.cos(angle)*r*.36,-Math.sin(angle)*r*.36,angle,r*.6);
  }
  c.restore();
}
