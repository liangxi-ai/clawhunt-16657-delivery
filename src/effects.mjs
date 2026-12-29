// All distances are in CSS pixels, all animation times in board milliseconds.
// Sampling the same curve for the plane and its wake keeps them together on resize.
export const flightTime=490;
const tau=2*Math.PI;
const clamp=(x,min,max)=>Math.min(max,Math.max(min,x));
const smooth=t=>t*t*(3-2*t);

export function twinkle(c,x,y,size,color) {
  c.beginPath();c.moveTo(x,y-size);
  c.quadraticCurveTo(x,y,x+size*.8,y);c.quadraticCurveTo(x,y,x,y+size);
  c.quadraticCurveTo(x,y,x-size*.8,y);c.quadraticCurveTo(x,y,x,y-size);
  c.fillStyle=color;c.fill();
}
function halo(c,x,y,r,color) {
  const glow=c.createRadialGradient(x,y,0,x,y,r);
  glow.addColorStop(0,color);glow.addColorStop(1,'rgba(255,243,163,0)');
  c.fillStyle=glow;c.fillRect(x-r,y-r,r*2,r*2);
}

export function atmosphere(c,cloud,w,h,t) {
  c.save();
  // Stagger the two banks; a cloud wraps only once entirely outside the view.
  for(const [index,altitude] of [.22,.51,.32,.67,.79,.42].entries()) {
    const near=index>=3;
    const size=Math.min(w*.56,h*.65)*(near?.9:.5)*(1+.17*Math.sin(index*7));
    const band=w+size;
    const x=(band*(.2+index*.385)+t*(near?.014:.005))%band-size;
    const y=h*altitude+Math.sin(t/5700+index)*6;
    c.globalAlpha=near?.58:.31;
    c.save();c.translate(x+size/2,y);c.scale(index%2?1:-1,near?1:.8);
    const height=size*cloud.height/cloud.width;
    c.drawImage(cloud,-size/2,-height/2,size,height);c.restore();
  }
  c.globalAlpha=1;
  halo(c,.1*w,-.08*h,Math.min(w*.81,h*.84),'#fff6c855');
  // A gliding flock with a brief downstroke, not three synchronised flaps.
  for(let i=0;i<3;i++) {
    const x=((w+180)*.59+t*.026)%(w+180)-45-i*31;
    const y=h*.202+Math.sin(t/2300+i*.5)*12+[0,-10,14][i];
    const flap=1.2+Math.sin(t/156+i*2)*(1+Math.sin(t/1030))*.95;
    c.save();c.translate(x,y);c.rotate(.11*Math.sin(t/1100+i));c.scale(1-i*.16,1-i*.16);
    c.beginPath();c.moveTo(-11,-3*flap);c.quadraticCurveTo(-6,-4,0,0);
    c.quadraticCurveTo(5,-4,11,-3*flap);c.quadraticCurveTo(5,-1,0,3);
    c.quadraticCurveTo(-6,-1,-11,-3*flap);c.fillStyle='#28668e9c';c.fill();c.restore();
  }
  const count=Math.min(44,Math.ceil(w*h/19000));
  for(let i=0;i<count;i++) {
    const x=(w*(i*.618+.09)+t*(i%3+1)*.009)%w;
    const y=(h*(i*.379+1.12)+18*Math.sin(i+t/1600))%h;
    const glow=.5+.5*Math.sin(i*13+t/820);
    c.globalAlpha=.18+.78*glow;
    if(i%3===0) twinkle(c,x,y,2+glow*5,'#fffbd0');
    else {
      halo(c,x,y,4+glow*4,'#ffe595a8');
      c.fillStyle='#fffcd8';c.beginPath();c.arc(x,y,1+glow,0,tau);c.fill();
    }
  }
  c.restore();
}

export function beacon(c,r,t,open) {
  c.save();c.translate(-.015*r,-.483*r);c.rotate(.09+.19*Math.sin(t/1470));
  const length=r*(open?1.86:1.22);
  const ray=c.createLinearGradient(0,0,-length,0);
  ray.addColorStop(0,open?'#fff4a2d9':'#fff7b895');ray.addColorStop(1,'#fff7aa00');
  c.fillStyle=ray;c.beginPath();c.moveTo(0,-r*.036);c.lineTo(-length,-length*.21);
  c.lineTo(-length,length*.21);c.lineTo(0,r*.036);c.fill();
  halo(c,0,0,r*(open?.42:.16),'#fff5a0');c.restore();
}

export function pose(from,to,elapsed,top) {
  const p=smooth(clamp(elapsed/flightTime,0,1));
  const arc=Math.sin(p*Math.PI),flip=to.px<from.px;
  const dock=a=>a.py-a.size*(a.id===0?.23:.33);
  const scale=a=>a.size*(a.id===0?1.01:.89);
  const width=scale(from)+(scale(to)-scale(from))*p;
  const base=dock(from)+(dock(to)-dock(from))*p;
  const lift=Math.min(from.size*.48,Math.max(0,base-top-width*.47));
  return {x:from.px+(to.px-from.px)*p,y:base-arc*lift,width,flip,
    angle:(flip?-1:1)*(-.24*Math.sin(p*tau)+arc*.04)};
}

export function wake(c,from,to,elapsed,top,cost) {
  c.save();
  for(let born=0;born<flightTime;born+=24) {
    const age=(elapsed-born)/430;
    if(age<0 || age>=1) continue;
    const {x,y,width}=pose(from,to,born,top);
    const radius=width*(.036+.085*age);
    c.globalAlpha=.88*(1-age)**1.5;
    const cy=y+width*(.09+age*.055*Math.sin(born));
    const mist=c.createRadialGradient(x,cy,0,x,cy,radius);
    mist.addColorStop(0,'#fff');mist.addColorStop(.58,cost===0?'#c1fff7':'#fffef4');mist.addColorStop(1,'#eeffff00');
    c.fillStyle=mist;c.fillRect(x-radius,cy-radius,2*radius,2*radius);
  }
  c.restore();
}

// A local flash around the aircraft, not a full-screen white frame.
export function weather(c,from,to,plane,elapsed,cost) {
  if(cost===1) return;
  const r=plane.width;
  c.save();c.translate(plane.x,plane.y);c.lineCap='round';c.lineJoin='round';
  c.globalAlpha=Math.sin(Math.PI*clamp(elapsed/flightTime,0,1));
  if(cost===0) {
    c.rotate(Math.atan2(to.py-from.py,to.px-from.px));
    for(let i=0;i<4;i++) {
      const phase=(elapsed/245+i*.31)%1;
      const y=(i%2?1:-1)*(.28+i*.038)*r;
      const end=(.52-phase*.55)*r;
      const color=c.createLinearGradient(end-r,0,end,0);
      color.addColorStop(0,'#00d9c000');color.addColorStop(.68,'#26f7e6');color.addColorStop(1,'#f6ffff');
      c.beginPath();c.moveTo(end-r,y*.73);c.quadraticCurveTo(end-r*.35,y*1.22,end,y);
      c.lineWidth=2+r*.013;c.strokeStyle=color;c.stroke();
    }
  } else {
    const flash=Math.exp(-(((elapsed-206)/48)**2))+.68*Math.exp(-(((elapsed-316)/38)**2));
    c.globalAlpha=flash;
    halo(c,0,0,r*.84,'#e7deff');
    for(const sign of [-1,1]) {
      c.beginPath();c.moveTo(sign*r*.23,-.62*r);c.lineTo(sign*r*.52,-.2*r);
      c.lineTo(sign*r*.35,-.22*r);c.lineTo(sign*r*.53,r*.29);
      c.strokeStyle='#7875da';c.lineWidth=5;c.stroke();c.strokeStyle='#fffbc5';c.lineWidth=2;c.stroke();
    }
  }
  c.restore();
}

export function sink(age) {
  return age>=0 && age<560 ? .097*Math.sin(age/40)*Math.exp(-age/160) : 0;
}
const messages={mail:'+1 信件',fuel:'+2 油',seal:'★ 星章'};
export function landing(c,p,age,rewards,w,top,font) {
  if(age<0 || age>=1160) return;
  const r=p.size,f=age/820;
  c.save();c.translate(p.px,p.py);
  if(f<1) {
    c.globalAlpha=1-f;
    c.beginPath();c.ellipse(0,0,r*(.31+f*.4),r*(.11+f*.16),0,0,tau);
    c.strokeStyle='#fff9c7';c.lineWidth=3*(1-f);c.stroke();
    if(rewards.length) for(let i=0;i<28;i++) {
      const angle=i*2.4,speed=(.35+(i*7%13)/17)*r;
      const d=speed*(1-(1-f)**2);
      twinkle(c,Math.sin(angle)*d,-r*.29+Math.cos(angle)*d+r*(f*f-.55*f),
        (5+i%7)*(1-f),['#ffbb27','#fff59c','#fff'][i%3]);
    }
  }
  const a=age/1160;
  const size=clamp(r*.119,14,20);
  const rise=(1-(1-a)**3)*r*.39;
  const y=-.54*r-rise;
  // At the upper edge float beside the pilot instead of into the status bar.
  const aside=p.py-top<r*.93+size*(rewards.length*2-.5);
  const dx=aside?(p.px>w/2?-1:1)*(r*.43+size*2.6):0;
  c.textAlign='center';c.textBaseline='middle';c.font=`900 ${size}px ${font}`;
  c.lineJoin='round';c.lineWidth=4;c.strokeStyle='#fffef2';
  c.globalAlpha=clamp((1-a)*4,0,1);
  for(const [i,key] of rewards.entries()) {
    const x=clamp(p.px+dx,size*2.5,w-size*2.5)-p.px;
    const baseline=aside?Math.max(top-p.py+size,y+r*.42)+i*size*1.6:y-i*size*1.6;
    c.fillStyle=key==='fuel'?'#00715c':'#9a4a0b';
    c.strokeText(messages[key],x,baseline);c.fillText(messages[key],x,baseline);
  }
  c.restore();
}
