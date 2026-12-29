import { random } from './charter.mjs';

const tau = 2*Math.PI;
const hash = n => { const s=Math.sin(n*127.1)*43758.5453; return s-Math.floor(s); };

export const palette = {
  emerald:{cloud:'255,252,240', shade:'172,214,222', ray:'255,244,196', glow:'#fff3b8', shadow:'rgba(8,58,74,.34)', lane:'#fffdf2'},
  sunset:{cloud:'255,206,150', shade:'150,92,84', ray:'255,208,132', glow:'#ffdc93', shadow:'rgba(54,22,26,.42)', lane:'#fff0d2'},
  storm:{cloud:'150,170,192', shade:'44,58,78', ray:'178,206,232', glow:'#cfe4ff', shadow:'rgba(0,4,12,.5)', lane:'#dceaf6'},
  aurora:{cloud:'132,156,214', shade:'34,40,92', ray:'140,255,214', glow:'#b7fff0', shadow:'rgba(2,4,30,.5)', lane:'#dffaf4'}
};

function sheet(w,h) {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1,Math.round(w));
  canvas.height = Math.max(1,Math.round(h));
  return canvas;
}
// 用固定种子的柔边圆叠出积云：先铺底部阴影，再堆受光面。
function bakeCloud(biome,seed) {
  const canvas = sheet(520,240), c = canvas.getContext('2d'), rnd = random(seed);
  const {cloud,shade} = palette[biome];
  const puff = (x,y,r,color,alpha) => {
    const g = c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,`rgba(${color},${alpha})`);
    g.addColorStop(.55,`rgba(${color},${alpha*.55})`);
    g.addColorStop(1,`rgba(${color},0)`);
    c.fillStyle = g;
    c.fillRect(x-r,y-r,r*2,r*2);
  };
  const body = Array.from({length:34},()=>{
    const u = rnd()*2-1, crown = 1-u*u;
    return {x:260+u*185, y:168-rnd()*crown*88, r:26+crown*36*(.5+rnd()*.6)};
  });
  for(const {x,y,r} of body) puff(x+4,y+16,r*1.1,shade,.26);
  for(const {x,y,r} of body) puff(x-5,y-7,r,cloud,.42);
  return canvas;
}
const cover = (img,w,h,zoom=1) => {
  const scale = Math.max(w/img.width,h/img.height)*zoom;
  return [img.width*scale,img.height*scale];
};
function streaks(c,list,color,width) {
  c.beginPath();
  for(const [x,y,x2,y2] of list) { c.moveTo(x,y); c.lineTo(x2,y2); }
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
export function twinkle(c,x,y,size,color) {
  c.beginPath();
  c.moveTo(x,y-size);
  c.quadraticCurveTo(x,y,x+size*.8,y); c.quadraticCurveTo(x,y,x,y+size);
  c.quadraticCurveTo(x,y,x-size*.8,y); c.quadraticCurveTo(x,y,x,y-size);
  c.fillStyle = color;
  c.fill();
}

const weather = {
  // 阳光微尘
  emerald(c,w,h,t) {
    for(let i=0;i<34;i++) {
      const x = (hash(i)*w+t*.012*(1+i%3))%w, y = h*hash(i+50)+Math.sin(t/1700+i)*16;
      const glow = .5+.5*Math.sin(t/900+i*2.1);
      c.globalAlpha = .2+glow*.6;
      if(i%4) { c.beginPath(); c.arc(x,y,1.1+glow*1.3,0,tau); c.fillStyle='#fffbe0'; c.fill(); }
      else twinkle(c,x,y,3+glow*4,'#fff8cc');
    }
  },
  // 归巢的鸟群与花瓣
  sunset(c,w,h,t) {
    c.fillStyle = '#3c2027';
    for(let i=0;i<7;i++) {
      const span = w+260, x = (span*.46+t*.022-Math.abs(i-3)*22+span*4)%span-130, y = h*.17+(i-3)*15+Math.sin(t/2400+i)*8;
      const flap = Math.sin(t/170+i*1.7)*5, s = 1-Math.abs(i-3)*.07;
      c.globalAlpha = .62;
      c.save(); c.translate(x,y); c.scale(s,s);
      c.beginPath(); c.moveTo(-12,-flap); c.quadraticCurveTo(-5,-4,0,0); c.quadraticCurveTo(5,-4,12,-flap);
      c.quadraticCurveTo(5,-1,0,3); c.quadraticCurveTo(-5,-1,-12,-flap); c.fill(); c.restore();
    }
    for(let i=0;i<24;i++) {
      const fall = (hash(i+9)*h+t*.018*(1+i%3*.5))%(h+30)-15, x = (hash(i)*w+t*.016+Math.sin(t/1300+i)*26)%w;
      c.save(); c.translate(x,fall); c.rotate(t/900+i); c.scale(1,.35+.5*Math.abs(Math.sin(t/700+i)));
      c.globalAlpha = .55; c.fillStyle = i%2?'#ffc9a0':'#ffe2b4';
      c.beginPath(); c.ellipse(0,0,4.6,2.8,0,0,tau); c.fill(); c.restore();
    }
  },
  // 斜雨分两层，远处云团偶有柔光
  storm(c,w,h,t) {
    const cycle = t%7400, flash = Math.exp(-(((cycle-3100)/90)**2))+.6*Math.exp(-(((cycle-3380)/150)**2));
    if(flash>.02) {
      const x = w*(.3+.5*hash(Math.floor(t/7400))), y = h*.3, r = Math.max(w,h)*.42;
      const g = c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,`rgba(206,224,255,${flash*.34})`); g.addColorStop(1,'rgba(206,224,255,0)');
      c.globalAlpha = 1; c.fillStyle = g; c.fillRect(x-r,y-r,r*2,r*2);
    }
    c.globalAlpha = 1;
    const rain = (count,speed,length,offset) => Array.from({length:count},(_,i)=>{
      const y = (hash(i+offset)*h+t*speed)%(h+length)-length, x = (hash(i+offset+300)*(w+h*.3)-(y*.28))%(w+h*.3);
      return [x,y,x-length*.28,y+length];
    });
    streaks(c,rain(60,.62,16,0),'rgba(190,214,236,.2)',1);
    streaks(c,rain(34,.94,28,700),'rgba(214,232,248,.3)',1.4);
  },
  // 星光与极光帘幕
  aurora(c,w,h,t) {
    c.globalCompositeOperation = 'lighter';
    for(let band=0;band<2;band++) {
      const color = band?'150,110,255':'70,240,180';
      for(let i=0;i<14;i++) {
        const x = w*(i/13), wave = Math.sin(t/2600+i*.7+band*2), tall = h*(.2+.06*wave), y = h*(.1+band*.08)+wave*h*.03;
        const wide = w*.11;
        c.save(); c.translate(x,y+tall/2); c.scale(wide/tall,1);
        const g = c.createRadialGradient(0,0,0,0,0,tall);
        g.addColorStop(0,`rgba(${color},${.055+.03*wave})`); g.addColorStop(1,`rgba(${color},0)`);
        c.fillStyle = g; c.fillRect(-tall,-tall,tall*2,tall*2); c.restore();
      }
    }
    c.globalCompositeOperation = 'source-over';
    for(let i=0;i<52;i++) {
      const glow = .5+.5*Math.sin(t/760+i*2.7), x = hash(i)*w, y = (hash(i+80)*h+t*.004*(1+i%3))%h;
      c.globalAlpha = .15+glow*.75;
      if(i%5===0) twinkle(c,x,y,3+glow*5,i%2?'#d9fff4':'#dccfff');
      else { c.beginPath(); c.arc(x,y,.7+glow*.9,0,tau); c.fillStyle='#eefcff'; c.fill(); }
    }
  }
};
function rays(c,biome,w,h,t) {
  const {ray} = palette[biome], source = biome==='sunset' ? [w*.565,h*.33] : [w*.1,-h*.12];
  if(biome==='storm' || biome==='aurora') return;
  c.save();
  c.globalCompositeOperation = 'lighter';
  c.translate(...source);
  const reach = Math.hypot(w,h);
  for(let i=0;i<5;i++) {
    const angle = biome==='sunset' ? .35+i*.6 : .42+i*.2, sway = Math.sin(t/4200+i*1.9);
    const g = c.createLinearGradient(0,0,Math.cos(angle)*reach,Math.sin(angle)*reach);
    g.addColorStop(0,`rgba(${ray},${.034+.01*sway})`); g.addColorStop(.75,`rgba(${ray},0)`);
    c.save(); c.rotate(sway*.02);
    c.fillStyle = g;
    for(let feather=1;feather<=8;feather++) {
      const half = .011*feather;
      c.beginPath(); c.moveTo(0,0);
      c.lineTo(Math.cos(angle-half)*reach,Math.sin(angle-half)*reach);
      c.lineTo(Math.cos(angle+half)*reach,Math.sin(angle+half)*reach);
      c.fill();
    }
    c.restore();
  }
  c.restore();
}

export class Sky {
  constructor(art) { this.art=art; this.clouds={}; this.world=null; }
  cloud(biome,i) {
    this.clouds[biome] ??= [11,29,47].map(seed=>bakeCloud(biome,seed));
    return this.clouds[biome][i%3];
  }
  backdrop(c,biome,w,h,t) {
    const img = this.art[biome], [iw,ih] = cover(img,w,h,1.05);
    c.drawImage(img,(w-iw)/2+Math.sin(t/9000)*w*.012,(h-ih)*.45+Math.cos(t/11000)*h*.01,iw,ih);
    rays(c,biome,w,h,t);
    this.drift(c,biome,w,h,t,0);
  }
  drift(c,biome,w,h,t,layer) {
    const set = layer ? [[.96,1.05,.02],[.9,.86,.027]] : [[.24,.42,.006],[.4,.58,.009],[.66,.74,.013],[.8,.9,.017]];
    c.save();
    for(const [i,[altitude,scale,speed]] of set.entries()) {
      const width = Math.max(300,Math.min(w,h*1.4)*.62)*scale, span = w+width;
      const x = (span*hash(i+layer*9+3)+t*speed)%span-width;
      c.globalAlpha = (layer?.5:.36)*(biome==='storm'?.7:1);
      c.drawImage(this.cloud(biome,i),x,h*altitude-width*.24+Math.sin(t/5200+i)*5,width,width*.46);
    }
    c.restore();
  }
  weather(c,biome,w,h,t) { c.save(); weather[biome](c,w,h,t); c.restore(); }
  // 四幅航域画面沿航路羽化拼接，烘焙成一张世界海图。
  bakeWorld(w,h,portrait) {
    const canvas = sheet(w,h), c = canvas.getContext('2d'), order = ['emerald','sunset','storm','aurora'];
    const long = portrait?h:w, band = long/4, feather = band*.5;
    order.forEach((biome,i)=>{
      const layer = sheet(w,h), l = layer.getContext('2d'), img = this.art[biome];
      const a = i*band-(i?feather/2:0), b = (i+1)*band+(i<3?feather/2:0);
      const from = portrait?h-b:a, size = b-a;
      const box = portrait ? [0,from,w,size] : [from,0,size,h];
      const [iw,ih] = cover(img,box[2],box[3]);
      const focus = {emerald:.2,sunset:.58,storm:.55,aurora:.62}[biome];
      l.save(); l.beginPath(); l.rect(...box); l.clip();
      l.drawImage(img,box[0]+(box[2]-iw)*focus,box[1]+(box[3]-ih)*.4,iw,ih); l.restore();
      if(i) {
        const g = portrait ? l.createLinearGradient(0,h-a,0,h-a-feather) : l.createLinearGradient(a,0,a+feather,0);
        g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'#000');
        l.globalCompositeOperation = 'destination-in'; l.fillStyle = g; l.fillRect(0,0,w,h);
      }
      c.drawImage(layer,0,0);
    });
    this.world = {canvas,w,h};
  }
  drawWorld(c,w,h,t,portrait) {
    if(this.world?.w!==w || this.world.h!==h) this.bakeWorld(w,h,portrait);
    c.drawImage(this.world.canvas,0,0,w,h);
    for(const [i,biome] of ['emerald','sunset','storm','aurora'].entries()) {
      const box = portrait ? [0,h*(3-i)/4,w,h/4] : [w*i/4,0,w/4,h];
      c.save(); c.translate(box[0],box[1]);
      weather[biome](c,box[2],box[3],t); c.restore();
    }
    this.drift(c,'emerald',w,h,t,0);
  }
}
