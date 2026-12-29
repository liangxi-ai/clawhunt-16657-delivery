import { passage, ready, visited } from './flight.mjs';
import { atmosphere, beacon, flightTime, landing, pose, sink, twinkle, wake, weather } from './effects.mjs';

const imagePaths={
  port:'assets/port.png', home:'assets/home.png', mill:'assets/mill.png', grove:'assets/grove.png',
  inn:'assets/inn.png', garden:'assets/garden.png', station:'assets/station.png', tower:'assets/tower.png',
  pilot:'assets/pilot.png', sails:'assets/sails.png', plane:'assets/plane.png', letter:'assets/letter.png',
  seal:'assets/seal.png', stamp:'assets/stamp.png', cloud:'assets/cloud.png'
};
export async function artwork() {
  return Object.fromEntries(await Promise.all(Object.entries(imagePaths).map(async ([name,path])=>{
    const image=new Image();
    image.src=path;
    await image.decode();
    return [name,image];
  })));
}

export function layout(route,w,h,top,bottom,portrait) {
  const span=bottom-top;
  const width=portrait ? Math.min(w,span*.89) : Math.min(w,span*3.05);
  const height=portrait ? Math.min(span,width*2.15) : Math.min(span,width*.69);
  const size=portrait ? Math.min(width*.256,height*.186) : Math.min(width*.155,height*.384);
  return route.nodes.map(n=>{
    const u=portrait ? n.y/100 : n.x/100;
    const v=portrait ? 1-n.x/100 : n.y/100;
    const scale=route.nodes.length>7?.76:1;
    const large=n.id===0 || n.id===route.goal;
    const radius=large?(portrait?1.04:1.11):1;
    const extent=size*radius*scale;
    const margin=Math.max(extent*.79,extent*.56+21);
    const py=Math.max(top+margin,Math.min(bottom-extent*.56,top+span/2+(v-.5)*height));
    const px=Math.max(extent*.51,Math.min(w-extent*.51,w/2+(u-.5)*width));
    return {...n,px,py,size:extent};
  });
}
const tau=2*Math.PI;
const font='"PingFang SC", "Microsoft YaHei", "Noto Sans CJK SC", sans-serif';
function label(ctx,text,x,y,sz,fill,ink='white') {
  ctx.save();
  ctx.font=`bold ${sz}px ${font}`;
  ctx.textAlign='center'; ctx.textBaseline='middle';
  const w=ctx.measureText(text).width+sz*1.45,h=sz*1.8;
  ctx.beginPath();ctx.roundRect(x-w/2,y-h/2,w,h,h/2);
  ctx.fillStyle=fill;ctx.fill();ctx.strokeStyle='#fffefa';ctx.lineWidth=2;ctx.stroke();
  ctx.fillStyle=ink;ctx.fillText(text,x,y+1);
  ctx.restore();
}
function sprite(ctx,img,x,y,width,angle=0,flip=false) {
  const h=width*img.height/img.width;
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  if(flip) ctx.scale(-1,1);
  ctx.drawImage(img,-width/2,-h/2,width,h);ctx.restore();
}
function disc(ctx,x,y,r,color) {
  ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fillStyle=color;ctx.fill();
}
function chevron(ctx,x,y,angle,r,color) {
  ctx.save();ctx.translate(x,y);ctx.rotate(angle);
  disc(ctx,0,1,r+2,'#3a6d9866');disc(ctx,0,0,r+2,'#fffefa');disc(ctx,0,0,r,color);
  ctx.beginPath();ctx.moveTo(-r*.22,-r*.45);ctx.lineTo(r*.26,0);ctx.lineTo(-r*.22,r*.45);
  ctx.strokeStyle='#fff';ctx.lineWidth=r*.31;ctx.stroke();ctx.restore();
}
// Vertical routes in the first archipelago run right through the lower island's mail.
// Bow the line outward; its halfway point is shared by rendering and pointer input.
export function marker(e,points) {
  const a=points[e.from],b=points[e.to];
  const dx=a.px===b.px?Math.sign(a.px-points[3].px)*a.size*.43:0;
  return {x:(a.px+b.px)/2+dx,y:(a.py+b.py)/2,dx,r:Math.max(8,Math.min(15,a.size*.072))};
}
function airway(c,e,points,state,active,time,reduced) {
  const src=points[e.from],dst=points[e.to];
  const direction=state.at===e.to?-1:1;
  const {x,y,r,dx}=marker(e,points);
  c.save(); c.lineCap='round';c.lineJoin='round';
  c.beginPath();c.moveTo(src.px,src.py);c.quadraticCurveTo(x+dx,y,dst.px,dst.py);
  c.setLineDash([r*.66,r*.82]);
  if(active && !reduced) c.lineDashOffset=-direction*time*.024;
  c.lineWidth=r*.55;c.strokeStyle=active?'#bb6e20':e.cost===0?'#158576':e.cost===2?'#6c6696':'#397db0c2';c.stroke();
  c.lineWidth=r*.32;c.strokeStyle=active?'#fff57f':e.cost===0?'#98ffdc':'#f6fdff';c.stroke();
  c.restore();
}
function signs(c,e,points,state,active) {
  const src=points[e.from],dst=points[e.to];
  const {x,y,r,dx}=marker(e,points);
  const direction=state.at===e.to?-1:1;
  c.save();c.lineCap='round';c.lineJoin='round';
  if(active || e.cost===0) {
    const angle=Math.atan2(dst.py-src.py,dst.px-src.px);
    chevron(c,x,y,angle+(direction<0 && e.cost!==0?Math.PI:0),r,e.cost===0?'#038976':'#f6890e');
  }
  if(e.cost===2) {
    if(active && dx) c.translate(Math.sign(dx)*(r*2+2),0);
    const cy=active && !dx?y-r*2-2:y;
    disc(c,x,cy,r+2,'#fffdf0');disc(c,x,cy,r,'#6a5c96');
    c.translate(x,cy);c.scale(r/10,r/10);
    c.fillStyle='#ffe351';c.fill(new Path2D('M2 -9L-6 1H-1L-3 9L6 -2H1Z'));
  }
  c.restore();
}
export class Board {
  constructor(canvas,art) {
    this.canvas=canvas;
    this.c=canvas.getContext('2d');this.art=art;
    this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
    this.landed=null;
    this.animation=null;
    this.hover=-1;
    this.hint=-1;
    this.focus=-1;
    this.time=0;
    this.paused=false;
    this.last=performance.now();
    window.addEventListener('resize',()=>this.resize());
    requestAnimationFrame(t=>this.frame(t));
  }
  set(route,state) {
    this.route=route;this.state=state;
    this.animation=null;this.hint=-1;this.focus=-1;this.hover=-1;
    this.landed=null;this.shake=0;
    this.resize();
  }
  resize() {
    const {clientWidth:w,clientHeight:h}=this.canvas;
    const pixel=Math.min(2,devicePixelRatio||1);
    if(this.canvas.width!==Math.round(w*pixel)) this.canvas.width=Math.round(w*pixel);
    if(this.canvas.height!==Math.round(h*pixel)) this.canvas.height=Math.round(h*pixel);
    this.c.setTransform(pixel,0,0,pixel,0,0);
    this.w=w;this.h=h;
    this.portrait=window.matchMedia('(max-aspect-ratio:9/10), (max-width:660px) and (min-height:500px)').matches;
    const top=Math.max(...['header','.hud'].map(s=>document.querySelector(s).getBoundingClientRect().bottom));
    const bottom=Math.min(...['footer','#advice'].map(s=>document.querySelector(s).getBoundingClientRect().top));
    this.top=top+6;
    this.points=layout(this.route,w,h,this.top,bottom-8,this.portrait);
    this.draw();
  }
  hit(x,y) {
    if(this.state) {
      for(const p of this.points) {
        const {edge}=passage(this.route,this.state,p.id);
        if(!edge) continue;
        const m=marker(edge,this.points);
        if(Math.hypot(x-m.x,y-m.y)<22) return p.id;
      }
    }
    let chosen=-1,distance=Infinity;
    for(const p of this.points) {
      const d=Math.hypot(x-p.px,y-p.py);
      const pickup=(p.mail || p.fuel || p.bonus) && (!this.state || !visited(this.state,p.id));
      const above=pickup && (Math.hypot(x-p.px,y-p.py+p.size*.55)<Math.max(22,p.size*.23) ||
        p.mail && p.fuel && Math.hypot(x-p.px-p.size*.35,y-p.py+p.size*.32)<23);
      if((above || d<Math.max(26,p.size*.53)) && d<distance) {distance=d;chosen=p.id;}
    }
    return chosen;
  }
  move(next,done) {
    this.hover=-1;this.focus=-1;this.hint=-1;
    const {edge}=passage(this.route,this.state,next.at);
    this.animation={begin:this.time,from:this.state.at,next,done,cost:edge.cost};
  }
  touchdown() {
    const {next,done,from,cost,begin}=this.animation;
    const node=this.route.nodes[next.at];
    const rewards=visited(this.state,next.at)?[]:[
      ...(node.mail?['mail']:[]),...(node.fuel?['fuel']:[]),...(node.bonus?['seal']:[])
    ];
    this.landed={time:this.time,from,cost,begin,at:next.at,rewards};
    this.state=next;this.animation=null;
    done(rewards);
  }
  frame(now) {
    const delta=Math.min(now-this.last,70);this.last=now;
    if(!this.paused) {
      this.time+=delta;
      if(this.animation && this.time-this.animation.begin>=(this.reduced?1:flightTime)) this.touchdown();
      if(this.landed && this.time-this.landed.time>=1160) this.landed=null;
      this.draw();
    }
    requestAnimationFrame(t=>this.frame(t));
  }
  draw() {
    const c=this.c,t=this.reduced?0:this.time;
    c.clearRect(0,0,this.w,this.h);
    c.save();
    if(!this.reduced) {
      if(this.shake>t) c.translate(Math.sin(t*.09)*3,0);
      if(this.animation?.cost===2) {
        const strength=2.5*Math.sin(Math.PI*(t-this.animation.begin)/flightTime);
        c.translate(Math.sin(t*.091)*strength,Math.cos(t*.074)*strength*.7);
      }
    }
    atmosphere(c,this.art.cloud,this.w,this.h,t);
    const legal=new Set(this.route.nodes.filter(n=>passage(this.route,this.state,n.id).edge).map(n=>n.id));
    for(const e of this.route.edges) {
      const id=e.from===this.state.at?e.to:e.to===this.state.at?e.from:-1;
      airway(c,e,this.points,this.state,legal.has(id),t,this.reduced);
    }
    for(const p of this.points) this.drawIsland(p,t,legal.has(p.id));
    if(!this.animation) this.drawPlane(t);
    for(const e of this.route.edges) {
      const id=e.from===this.state.at?e.to:e.to===this.state.at?e.from:-1;
      if(e.cost!==1 || legal.has(id)) signs(c,e,this.points,this.state,legal.has(id));
    }
    if(this.animation) this.drawPlane(t);
    if(this.landed && !this.reduced) {
      const {time,at,rewards}=this.landed;
      landing(c,this.points[at],t-time,rewards,this.w,this.top,font);
    }
    c.restore();
  }
  drawIsland(p,t,legal) {
    const {px:x,py:y,id,art}=p,c=this.c;
    const here=this.state.at===id;
    const chosen=this.hint===id || this.focus===id || this.hover===id;
    const pulse=Math.sin(t/390+id*.5);
    const bounce=this.landed?.at===id && !this.reduced?sink(t-this.landed.time):0;
    const lift=(bounce-(chosen?.035:0))*p.size;
    const r=p.size*(chosen?1.055:1);
    c.save();c.translate(x,y+lift+Math.sin(t/720+id)*r*.012);
    if(chosen || legal) {
      c.beginPath();c.ellipse(0,0,r*(.52+pulse*.017),r*.22,0,0,tau);
      c.strokeStyle=chosen?'#fffbd2':'#fff8ad';c.lineWidth=chosen?5:3;c.stroke();
      if(chosen) {
        c.strokeStyle='#e2972c';c.lineWidth=1.5;c.stroke();
        for(let i=0;i<6;i++) twinkle(c,Math.cos(i*tau/6+t/900)*r*.55,Math.sin(i*tau/6+t/900)*r*.39,9,'#fffde0');
      }
    }
    c.save();
    c.shadowColor='rgba(19,76,123,.24)';c.shadowBlur=r*.06;c.shadowOffsetY=r*.07;
    sprite(c,this.art[art],0,-.035*r,r);
    c.restore();
    if(art==='mill') sprite(c,this.art.sails,r*.025,-r*.265,.55*r,t/1570+.12*Math.sin(t/2050));
    if(art==='tower') beacon(c,r,t,ready(this.route,this.state));
    const has=visited(this.state,id);
    const badge=Math.max(32,r*.326);
    if(!has && p.mail) {
      const dy=-r*.54+pulse*3;
      c.save();c.shadowColor='#97532677';c.shadowBlur=5;c.shadowOffsetY=3;
      sprite(c,this.art.letter,0,dy,badge,.09*pulse);c.restore();
      twinkle(c,badge*.55,dy-badge*.22,7+3*pulse,'#fffcef');
      twinkle(c,-badge*.56,dy+badge*.12,5-2*pulse,'#fffcef');
    }
    if(!has && p.bonus) sprite(c,this.art.seal,0,-r*.48+pulse*3,badge,.09*pulse);
    if(!has && p.fuel) label(c,'+2 油',p.mail?r*.35:0,-r*(p.mail?.32:.42),Math.max(12,Math.min(18,r*.09)),'#0a816b');
    if(has && (p.mail || p.bonus || p.fuel) && !here) {
      const s=Math.max(10,r*.075);
      c.translate(0,-r*.46);disc(c,0,0,s+2,'#fffdf4');disc(c,0,0,s,'#189674');
      c.beginPath();c.moveTo(-s*.48,0);c.lineTo(-s*.14,s*.35);c.lineTo(s*.48,-s*.36);
      c.strokeStyle='white';c.lineCap='round';c.lineWidth=3;c.stroke();
    }
    if(art==='tower' && !here) {
      const open=ready(this.route,this.state);
      label(c,open?'投递':'终点',0,r*.42,Math.max(12,Math.min(18,r*.079)),open?'#c76318':'#235d88');
    }
    c.restore();
  }
  drawPlane(t) {
    const from=this.points[this.state.at];
    const anim=this.reduced?null:this.animation;
    const dest=anim?this.points[anim.next.at]:from;
    const elapsed=anim?t-anim.begin:0;
    const plane=pose(from,dest,elapsed,this.top);
    if(this.landed && !this.reduced) {
      const {time,from:origin,at,begin,cost}=this.landed;
      if(t-begin<flightTime+430) wake(this.c,this.points[origin],this.points[at],t-begin,this.top,cost);
      if(!anim) {
        plane.y+=from.size*sink(t-time);
        plane.width*=1+.06*Math.sin(Math.PI*Math.min(1,(t-time)/220));
      }
    }
    if(anim) {
      wake(this.c,from,dest,elapsed,this.top,anim.cost);
      weather(this.c,from,dest,plane,elapsed,anim.cost);
    }
    const sway=Math.sin(t/309);
    this.c.save();this.c.shadowColor='#63362448';this.c.shadowBlur=4;this.c.shadowOffsetY=5;
    sprite(this.c,this.art.plane,plane.x,plane.y+sway*plane.width*.023,plane.width,plane.angle+sway*.034,plane.flip);
    this.c.restore();
  }
}
