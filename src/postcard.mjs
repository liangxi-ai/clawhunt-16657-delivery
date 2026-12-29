const tau = 2*Math.PI;

function cover(c,img,x,y,w,h,focus=.5) {
  const k = Math.max(w/img.width,h/img.height), iw = img.width*k, ih = img.height*k;
  c.drawImage(img,x+(w-iw)*focus,y+(h-ih)*.45,iw,ih);
}
function postage(c,art,x,y,w) {
  const h = w*1.24, n = 7;
  c.save(); c.translate(x,y); c.rotate(.045);
  c.shadowColor = 'rgba(20,10,4,.35)'; c.shadowBlur = 5; c.shadowOffsetY = 2;
  c.fillStyle = '#fbf1da'; c.fillRect(0,0,w,h);
  c.shadowColor = 'transparent';
  c.globalCompositeOperation = 'source-over';
  c.fillStyle = '#8fc4c2'; c.fillRect(w*.1,w*.1,w*.8,h-w*.2);
  const tower = art.lighthouse, th = h*.72;
  c.drawImage(tower,w/2-th*tower.width/tower.height/2,h*.12,th*tower.width/tower.height,th);
  c.fillStyle = 'rgba(60,40,24,.28)';
  for(let i=0;i<=n;i++) for(const [px,py] of [[i*w/n,0],[i*w/n,h],[0,i*h/n],[w,i*h/n]]) {
    c.beginPath(); c.arc(px,py,w*.028,0,tau); c.fill();
  }
  c.restore();
  c.save(); c.translate(x-w*.12,y+h*.72); c.rotate(-.24);
  c.strokeStyle = 'rgba(92,30,20,.78)'; c.lineWidth = w*.035;
  for(const r of [.44,.32]) { c.beginPath(); c.arc(0,0,w*r,0,tau); c.stroke(); }
  for(let i=0;i<3;i++) {
    c.beginPath(); c.moveTo(-w*1.3,(i-1)*w*.17);
    c.bezierCurveTo(-w,(i-1)*w*.17-w*.12,-w*.8,(i-1)*w*.17+w*.12,-w*.48,(i-1)*w*.17); c.stroke();
  }
  c.restore();
}
// 用游戏内的航域与浮岛即时作画，不额外携带位图。
export function paint(canvas,card,art) {
  const c = canvas.getContext('2d'), {width:w,height:h} = canvas, m = w*.035;
  const [island,x,size,plane] = card.scene, img = art[island.replace('island_','')];
  c.imageSmoothingQuality = 'high';
  c.fillStyle = '#fbf3df'; c.fillRect(0,0,w,h);
  c.save(); c.beginPath(); c.rect(m,m,w-m*2,h-m*2); c.clip();
  cover(c,art[card.biome],m,m,w-m*2,h-m*2,x/100);
  const ih = h*size/100, iw = ih*img.width/img.height, cx = w*x/100, cy = h*.56;
  const g = c.createRadialGradient(cx,cy,0,cx,cy,ih*.75);
  g.addColorStop(0,'rgba(255,240,200,.42)'); g.addColorStop(1,'rgba(255,240,200,0)');
  c.fillStyle = g; c.fillRect(0,0,w,h);
  c.drawImage(img,cx-iw/2,cy-ih/2,iw,ih);
  if(plane) {
    const p = art.red, pw = w*.24, right = x<50;
    c.save(); c.translate(w*(right?.66:.22),h*.34); if(right) c.scale(-1,1); c.rotate(-.08);
    c.drawImage(p,-pw/2,-pw*.39,pw,pw*p.height/p.width); c.restore();
  }
  const v = c.createLinearGradient(0,h*.6,0,h);
  v.addColorStop(0,'rgba(20,14,20,0)'); v.addColorStop(1,'rgba(20,14,20,.3)');
  c.fillStyle = v; c.fillRect(0,0,w,h);
  c.restore();
  postage(c,art,w*.835,h*.085,w*.105);
}
