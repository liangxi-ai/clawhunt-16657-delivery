import { fly, passage, ready, visited } from './flight.mjs';
import { clamp, curve, flightTime, layout, pick, pose } from './geometry.mjs';
import { airway, beacon, canister, chip, envelope, font, gateColor, glow, medal, ring, signpost, tick, vortex } from './marks.mjs';
import { Sky, palette, twinkle } from './sky.mjs';

const files = {
  emerald:'assets/bg_emerald.webp', sunset:'assets/bg_sunset.webp', storm:'assets/bg_storm.webp', aurora:'assets/bg_aurora.webp',
  hub:'assets/island_hub.png', village:'assets/island_village.png', fuel:'assets/island_fuel.png',
  portal:'assets/island_portal.png', lighthouse:'assets/island_lighthouse.png',
  red:'assets/plane_red.png', gold:'assets/plane_gold.png'
};
export async function artwork(report=()=>{}) {
  let done = 0;
  const all = Object.entries(files);
  return Object.fromEntries(await Promise.all(all.map(async ([name,src])=>{
    const image = new Image();
    image.src = src;
    await image.decode();
    report(++done/all.length);
    return [name,image];
  })));
}

const tau = 2*Math.PI;
const landingTime = 1300;
const rewardText = {mail:'收信 +1', express:'特急准时', fuel:'燃油 +2', seal:'星章入手', late:'特急超时'};
export const sink = age => age>=0 && age<640 ? .07*Math.sin(age/44)*Math.exp(-age/180) : 0;

export const worldPoints = portrait => portrait
  ? [[.26,.7],[.74,.54],[.26,.38],[.74,.22]]
  : [[.135,.46],[.38,.6],[.625,.42],[.87,.57]];

export class Board {
  constructor(canvas,art,gear) {
    Object.assign(this,{canvas,art,gear,mode:'world',time:0,paused:false,hover:-1,focus:-1,hint:-1,shake:0});
    this.c = canvas.getContext('2d');
    this.sky = new Sky(art);
    this.sprites = new Map();
    this.open = [true,false,false,false];
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    this.reduced = motion.matches;
    motion.addEventListener('change',()=>{ this.reduced=motion.matches; });
    this.last = performance.now();
    new ResizeObserver(()=>this.resize()).observe(canvas);
    requestAnimationFrame(t=>this.frame(t));
  }
  show(mode) { this.mode=mode; this.animation=this.landed=null; this.resize(); }
  set(route,state) {
    Object.assign(this,{route,state,mode:'route',animation:null,landed:null,hover:-1,focus:-1,hint:-1,shake:0});
    this.resize();
  }
  resize() {
    const {clientWidth:w,clientHeight:h} = this.canvas, ratio = Math.min(2,devicePixelRatio||1);
    if(!w || !h) return;
    if(this.canvas.width!==Math.round(w*ratio) || this.canvas.height!==Math.round(h*ratio)) {
      this.canvas.width = Math.round(w*ratio); this.canvas.height = Math.round(h*ratio); this.sprites.clear();
    }
    this.c.setTransform(ratio,0,0,ratio,0,0);
    Object.assign(this,{w,h,ratio,portrait:w<h*.95});
    if(this.mode==='route') {
      const box = id => document.getElementById(id).getBoundingClientRect();
      this.top = box('hud').bottom+8;
      this.scene = layout(this.route,{w,top:this.top,bottom:box('console').top-10,portrait:this.portrait});
    }
    this.draw();
  }
  // 按实际显示尺寸预缩放，避免每帧重采样大图。
  sprite(name,height,tint) {
    const key = `${name}:${Math.round(height)}:${tint||''}`;
    if(!this.sprites.has(key)) {
      const img = this.art[name], canvas = document.createElement('canvas'), k = height*this.ratio/img.height;
      canvas.width = Math.max(1,Math.round(img.width*k)); canvas.height = Math.max(1,Math.round(img.height*k));
      const c = canvas.getContext('2d');
      c.imageSmoothingQuality = 'high';
      c.drawImage(img,0,0,canvas.width,canvas.height);
      if(tint) { c.globalCompositeOperation='source-atop'; c.fillStyle=tint; c.fillRect(0,0,canvas.width,canvas.height); }
      this.sprites.set(key,canvas);
    }
    return this.sprites.get(key);
  }
  stamp(name,x,y,height,{flip=false,tint}={}) {
    const img = this.sprite(name,height,tint), w = height*img.width/img.height;
    this.c.save(); this.c.translate(x,y); if(flip) this.c.scale(-1,1);
    this.c.drawImage(img,-w/2,-height/2,w,height); this.c.restore();
  }
  target(lane) {
    const id = lane.from===this.state.at?lane.to:lane.to===this.state.at?lane.from:-1;
    return id>=0 && passage(this.route,this.state,id).edge ? id : -1;
  }
  hit(x,y) { return this.mode==='route' && this.scene ? pick(this.scene,l=>this.target(l),x,y) : -1; }
  move(next,done) {
    const from = this.state.at;
    const lane = this.scene.lanes.find(l=>l.from===from&&l.to===next.at || l.to===from&&l.from===next.at);
    this.hover = this.focus = this.hint = -1;
    this.animation = {begin:this.time,from,lane,next,done};
  }
  touchdown() {
    const {next,done,from,lane,begin} = this.animation, node = this.route.nodes[next.at];
    const rewards = visited(this.state,next.at) ? [] : [
      ...(node.express?[next.late?'late':'express']:[]), ...(node.mail?['mail']:[]), ...(node.fuel?['fuel']:[]), ...(node.bonus?['seal']:[])
    ];
    this.landed = {time:this.time,at:next.at,rewards,trail:{from,lane,begin}};
    this.state = next;
    this.animation = null;
    done(rewards);
  }
  frame(now) {
    const delta = Math.min(now-this.last,60);
    this.last = now;
    if(!this.paused) {
      this.time += delta;
      if(this.animation && this.time-this.animation.begin>=(this.reduced?1:flightTime)) this.touchdown();
      if(this.landed && this.time-this.landed.time>landingTime) this.landed = null;
      this.draw();
    }
    requestAnimationFrame(t=>this.frame(t));
  }
  draw() {
    if(!this.w) return;
    const {c,w,h} = this, t = this.reduced?4000:this.time;
    c.clearRect(0,0,w,h);
    if(this.mode==='world') return this.drawWorld(t);
    if(this.mode!=='route' || !this.scene) return;
    const {biome} = this.route, {points,lanes,size,radius} = this.scene;
    c.save();
    if(!this.reduced && this.shake>this.time) c.translate(Math.sin(this.time*.09)*3,0);
    this.sky.backdrop(c,biome,w,h,t);
    const legal = new Set(this.animation?[]:lanes.map(l=>this.target(l)).filter(i=>i>=0));
    const options = lane => ({active:legal.has(this.target(lane)), forward:lane.oneway||lane.from===this.state.at||lane.to!==this.state.at, time:t, radius});
    for(const p of points) this.shadow(p.x,p.y+size*.62+Math.sin(t/900+p.id)*2,p.size*.46,p.size*.1,biome);
    for(const lane of lanes) airway(c,lane,options(lane));
    for(const p of [...points].sort((a,b)=>a.y-b.y)) this.drawIsland(p,t,legal.has(p.id));
    for(const lane of lanes) signpost(c,lane,options(lane));
    this.drawPlane(t);
    if(this.landed && !this.reduced) this.drawLanding();
    this.sky.drift(c,biome,w,h,t,1);
    this.sky.weather(c,biome,w,h,t);
    c.restore();
  }
  shadow(x,y,rx,ry,biome) {
    const {c} = this;
    c.save(); c.translate(x,y); c.scale(1,ry/rx);
    const g = c.createRadialGradient(0,0,0,0,0,rx);
    g.addColorStop(0,palette[biome].shadow); g.addColorStop(1,'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(-rx,-rx,rx*2,rx*2); c.restore();
  }
  drawIsland(p,t,legal) {
    const {c,state,route} = this, here = state.at===p.id && !this.animation, seen = visited(state,p.id);
    const chosen = !this.animation && [this.hint,this.focus,this.hover].includes(p.id);
    const bump = this.landed?.at===p.id && !this.reduced ? sink(this.time-this.landed.time) : 0;
    const bob = Math.sin(t/900+p.id*1.3)*p.size*.014, phase = Math.sin(t/420+p.id);
    const q = {...p, y:p.y+bob+(bump-(chosen?.03:0))*p.size}, s = p.size*(chosen?1.05:1);
    const gate = p.gate>=0 ? route.edges.filter(e=>e.kind==='portal')[p.gate].cost : -1;
    const color = this.hint===p.id?'#ffffff':legal?'#ffdf7e':gate>=0?gateColor(gate)[0]:null;
    if(color) ring(c,q,s,color,phase,false);
    const sprite = p.art==='relay'?'hub':p.art;
    this.stamp(sprite,q.x,q.y,s*1.1,{flip:p.art==='relay' || p.art==='village'&&p.id%2===1});
    if(gate>=0) vortex(c,q.x,q.y,s,gate,t);
    if(p.art==='lighthouse') beacon(c,q.x,q.y,s,t,ready(route,state));
    if(color) ring(c,q,s,color,phase,true);
    if(chosen) for(let i=0;i<6;i++) twinkle(c,q.x+Math.cos(i*tau/6+t/900)*s*.55,q.y+s*.1+Math.sin(i*tau/6+t/900)*s*.2,6,'#fffbe0');

    const badges = [], size = clamp(s*.27,20,38);
    if(!seen) {
      if(p.mail) badges.push(x=>envelope(c,x,q.y-s*.52+phase*2,size,p.express,p.express&&state.moves>=route.express.by));
      if(p.fuel) badges.push(x=>canister(c,x,q.y-s*.52+phase*2,size*.92,phase));
      if(p.bonus) badges.push(x=>medal(c,x,q.y-s*.52+phase*2,size*.95));
    } else if(!here && (p.mail||p.fuel||p.bonus)) badges.push(x=>tick(c,x,q.y-s*.48,size*.32));
    badges.forEach((draw,i)=>draw(q.x+(i-(badges.length-1)/2)*size*1.25));

    const text = clamp(s*.092,11,14);
    if(!seen && p.express) {
      const left = route.express.by-state.moves;
      chip(c,left>0?`限 ${left} 段`:'已超时',q.x,q.y-s*.52+size*.78,text,left>1?'#b23a24':left>0?'#d4472b':'#6d6259');
    }
    if(p.id===0) chip(c,'邮局',q.x,q.y+s*.4,text,'#2f5d56e6');
    if(p.id===route.goal) chip(c,ready(route,state)?'投递':'灯塔',q.x,q.y+s*.4,text,ready(route,state)?'#b8651a':'#33475ee6');
    if(legal && this.gear().lens) {
      const after = fly(route,state,p.id).fuel;
      chip(c,`余油 ${after}`,q.x,q.y+s*(p.id===0||p.id===route.goal?.4:.36)+(p.id===0||p.id===route.goal?text*1.9:0),text,after?'#1f4f66ec':'#9c3524ec');
    }
  }
  drawPlane(t) {
    const {c,scene:{size,points},state} = this, anim = this.reduced?null:this.animation, skin = this.gear().gold?'gold':'red';
    let at;
    if(anim) at = pose(anim.lane,anim.from,(this.time-anim.begin)/flightTime,size);
    else {
      const p = points[state.at];
      const incoming = this.landed?.trail;
      const flip = incoming ? pose(incoming.lane,incoming.from,1,size).flip : p.x>this.w*.72;
      at = {x:p.x,y:p.y-size*.4,width:size*.66,flip,angle:0,arc:0,scale:1};
      if(this.landed) at.y += size*sink(this.time-this.landed.time);
    }
    const trail = anim ?? this.landed?.trail;
    if(trail && !this.reduced) this.drawTrail(trail);
    const hover = Math.sin(t/480)*size*.012*(1-at.arc);
    if(at.scale>.3) this.shadow(at.x+size*.06,at.y+size*(.44+at.arc*.1),at.width*.42,at.width*.09,this.route.biome);
    if(anim?.lane.kind==='portal') glow(c,at.x,at.y,size*.5,gateColor(anim.lane.cost)[0],1-at.scale);
    if(anim?.lane.kind==='storm') {
      const e = this.time-anim.begin, flash = Math.exp(-(((e-330)/60)**2))+.7*Math.exp(-(((e-560)/50)**2));
      glow(c,at.x,at.y,size*.8,'#dcd2ff',flash*.8);
    }
    const img = this.art[skin], wide = Math.max(1,at.width), high = wide*img.height/img.width;
    c.save(); c.translate(at.x,at.y+hover); c.rotate(at.angle); if(at.flip) c.scale(-1,1);
    c.shadowColor = 'rgba(12,18,30,.35)'; c.shadowBlur = 6; c.shadowOffsetY = 4;
    const cached = this.sprite(skin,size*.66*1.1*img.height/img.width);
    c.drawImage(cached,-wide/2,-high/2,wide,high); c.restore();
  }
  drawTrail({lane,from,begin}) {
    if(lane.kind==='portal') return;
    const {c,scene:{size}} = this, elapsed = this.time-begin, gold = this.gear().ribbon;
    const tail = [];
    for(let born=0;born<=Math.min(elapsed,flightTime);born+=22) {
      const age = (elapsed-born)/(gold?900:620);
      if(age>=0 && age<1) tail.push({...pose(lane,from,born/flightTime,size),life:1-age,born});
    }
    c.save(); c.lineCap = 'round';
    if(gold) c.globalCompositeOperation = 'lighter';
    for(const side of [-1,1]) for(let i=1;i<tail.length;i++) {
      const a = tail[i-1], b = tail[i], wave = p => side*size*.05*(1+(gold?Math.sin(p.born/70)*.7:0));
      c.beginPath(); c.moveTo(a.x,a.y+size*.05+wave(a)); c.lineTo(b.x,b.y+size*.05+wave(b));
      c.globalAlpha = b.life*(gold?.85:.55); c.lineWidth = (gold?5:3)*b.life+1;
      c.strokeStyle = gold ? (side<0?'#ffd65c':'#ff9f3a') : lane.kind==='tail'?'#c4fff2':'#ffffff'; c.stroke();
    }
    if(gold) for(const [i,p] of tail.entries()) if(i%5===0) { c.globalAlpha=p.life; twinkle(c,p.x,p.y+size*.05,7*p.life,'#fff4c0'); }
    c.restore();
  }
  drawLanding() {
    const {c,landed,scene:{points,size}} = this, p = points[landed.at], age = this.time-landed.time, f = age/900;
    c.save(); c.translate(p.x,p.y);
    if(f<1) {
      c.globalAlpha = 1-f; c.strokeStyle = '#fff3c4'; c.lineWidth = 3*(1-f)+.5;
      c.beginPath(); c.ellipse(0,size*.1,size*(.3+f*.42),size*(.1+f*.15),0,0,tau); c.stroke();
      if(landed.rewards.length) for(let i=0;i<22;i++) {
        const a = i*2.4, d = (.3+(i*7%13)/18)*size*(1-(1-f)**2);
        twinkle(c,Math.sin(a)*d,-size*.3+Math.cos(a)*d+size*.3*f*f,(4+i%6)*(1-f),['#ffc944','#fff3b0','#ffffff'][i%3]);
      }
    }
    const rise = 1-(1-Math.min(1,age/700))**3, text = clamp(size*.12,14,19);
    c.globalAlpha = clamp((landingTime-age)/300,0,1);
    c.font = `800 ${text}px ${font}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    const highest = this.top-p.y+text;
    landed.rewards.forEach((key,i)=>{
      const x = clamp(p.x,text*3,this.w-text*3)-p.x, y = Math.max(highest,-size*(.62+rise*.3))+i*text*1.5;
      c.lineWidth = 5; c.strokeStyle = 'rgba(38,22,10,.72)'; c.strokeText(rewardText[key],x,y);
      c.fillStyle = {fuel:'#ffd9a0',late:'#e8ded4',express:'#ffb59e'}[key]??'#fff1bd'; c.fillText(rewardText[key],x,y);
    });
    c.restore();
  }
  drawWorld(t) {
    const {c,w,h,portrait} = this;
    this.sky.drawWorld(c,w,h,t,portrait);
    const stops = worldPoints(portrait).map(([x,y])=>({x:x*w,y:y*h}));
    const size = portrait ? Math.min(w*.34,h*.165) : Math.min(w*.17,h*.34);
    for(let i=0;i<3;i++) {
      const a = stops[i], b = stops[i+1], sag = portrait?0:(i%2?-1:1)*h*.09;
      const lane = {a,b,c:{x:(a.x+b.x)/2,y:(a.y+b.y)/2+sag},kind:'air',oneway:false};
      airway(c,lane,{active:this.open[i+1],forward:true,time:t,radius:12});
    }
    const art = ['hub','village','lighthouse','portal'];
    stops.forEach((p,i)=>{
      const y = p.y+Math.sin(t/1100+i*1.4)*4;
      this.shadow(p.x,p.y+size*.6,size*.44,size*.09,'storm');
      if(this.open[i]) glow(c,p.x,y,size*.8,palette.emerald.glow,.3);
      this.stamp(art[i],p.x,y,size*1.1,{tint:this.open[i]?undefined:'rgba(18,26,48,.62)'});
      if(!this.open[i]) return;
      if(i===2) beacon(c,p.x,y,size,t,true);
      if(i===3) vortex(c,p.x,y,size,0,t);
    });
    const [a,b] = stops, last = this.open.lastIndexOf(true), k = last?1:0;
    const spot = k ? stops[last] : a, plane = this.art[this.gear().gold?'gold':'red'], wide = size*.56;
    c.save(); c.translate(spot.x+size*.02,spot.y-size*.52+Math.sin(t/640)*4); c.rotate(-.05+Math.sin(t/900)*.03);
    if(spot.x>b.x && !portrait || portrait && spot.x>w/2) c.scale(-1,1);
    c.drawImage(plane,-wide/2,-wide*.39,wide,wide*plane.height/plane.width); c.restore();
  }
}
