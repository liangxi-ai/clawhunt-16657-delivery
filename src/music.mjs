const pitch = midi => 440*2**((midi-69)/12);

function envelope(bus,source,at,duration,volume,attack,hold) {
  const amp = bus.context.createGain(), end = at+duration;
  amp.gain.setValueAtTime(0,at);
  amp.gain.linearRampToValueAtTime(volume,at+attack);
  if(hold) {
    amp.gain.linearRampToValueAtTime(volume*.8,at+hold);
    amp.gain.linearRampToValueAtTime(0,end);
  } else amp.gain.exponentialRampToValueAtTime(.00001,end);
  source.connect(amp).connect(bus);
}
export function tone(bus,at,hz,duration,volume,{to=hz,attack=.008,hold=0,type='sine'}={}) {
  const osc = bus.context.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(hz,at);
  if(hz!==to) osc.frequency.exponentialRampToValueAtTime(to,at+duration*.65);
  envelope(bus,osc,at,duration,volume,attack,hold);
  osc.start(at);
  osc.stop(at+duration);
}
export function mallet(bus,at,key,volume,duration) {
  const hz = pitch(key);
  tone(bus,at,hz,duration,volume);
  tone(bus,at,hz*2.01,duration*.55,volume*.16);
  tone(bus,at,hz*4.02,duration*.29,volume*.24);
}
export function bell(bus,at,key,volume,duration) {
  const hz = pitch(key);
  tone(bus,at,hz,duration,volume);
  tone(bus,at,hz*2.76,duration*.5,volume*.2);
  tone(bus,at,hz*5.4,duration*.22,volume*.1);
}
export function noiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1,Math.ceil(ctx.sampleRate*1.2),ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for(let i=0;i<data.length;i++) data[i] = 2*Math.random()-1;
  return buffer;
}
export function gust(bus,noise,at,hz,to,duration,volume,attack) {
  const source = bus.context.createBufferSource(), filter = bus.context.createBiquadFilter();
  source.buffer = noise;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(hz,at);
  filter.frequency.exponentialRampToValueAtTime(to,at+duration);
  source.connect(filter);
  envelope(bus,filter,at,duration,volume,attack);
  source.start(at);
  source.stop(at+duration);
}

// 四首原创配乐。每小节：和弦（首音为低音）与等分旋律，0 为休止。
export const scores = {
  // D 大调马林巴，轻快的晨风。
  emerald:{bpm:96, beats:4, bars:[
    [[38,54,57,64],[69,0,0,74,0,76,78,0]], [[42,52,57,61],[0,73,69,0,0,0,64,0]],
    [[43,54,59,62],[67,0,71,74,0,0,69,0]], [[45,52,59,62],[0,64,0,69,71,0,0,0]],
    [[47,54,57,62],[78,0,0,74,0,71,0,69]], [[43,50,59,64],[0,67,0,71,76,0,74,0]],
    [[40,55,59,62],[71,0,0,66,0,67,0,71]], [[45,52,57,61],[73,0,76,0,0,0,64,0]]
  ]},
  // F 大调三拍子，手风琴与拨弦的黄昏圆舞曲。
  sunset:{bpm:92, beats:3, bars:[
    [[41,57,60,64],[72,0,0,0,69,0]], [[38,57,60,65],[70,0,69,0,65,0]],
    [[46,58,62,65],[67,0,0,0,70,0]], [[48,58,60,64],[69,0,67,0,64,0]],
    [[45,55,60,64],[72,0,0,0,76,0]], [[38,57,62,65],[77,0,76,0,74,0]],
    [[43,58,62,65],[70,0,72,0,74,0]], [[48,58,60,64],[72,0,0,0,67,0]]
  ]},
  // D 小调，低音固定音型、鼓点与远处号角。
  storm:{bpm:112, beats:4, bars:[
    [[38,50,57,62],[74,0,0,0,0,0,72,0]], [[38,50,57,60],[69,0,0,0,0,0,0,0]],
    [[34,53,58,62],[70,0,0,0,0,0,74,0]], [[36,52,55,60],[72,0,0,0,67,0,0,0]],
    [[31,50,55,58],[74,0,0,0,0,0,77,0]], [[34,50,53,58],[77,0,0,0,74,0,0,0]],
    [[33,49,52,57],[76,0,0,0,0,0,73,0]], [[33,52,55,61],[69,0,0,0,0,0,0,0]]
  ]},
  // E 利底亚调式，长音铺底与星光般的钟琴。
  aurora:{bpm:72, beats:4, bars:[
    [[40,59,64,68],[83,0,80,0,0,82,0,0]], [[42,58,61,66],[0,0,78,0,85,0,0,0]],
    [[37,56,61,64],[80,0,0,76,0,0,75,0]], [[35,54,59,63],[0,78,0,0,83,0,0,0]],
    [[45,57,61,64],[88,0,0,85,0,0,81,0]], [[42,57,61,64],[0,0,80,0,78,0,0,0]],
    [[40,56,59,66],[82,0,83,0,0,87,0,0]], [[35,54,59,61],[0,0,85,0,0,0,0,0]]
  ]}
};
export const barLength = ({bpm,beats}) => 60/bpm*beats;

const arrange = {
  emerald(out,echo,noise,at,[chord,melody],bar,beat) {
    chord.forEach((k,j)=>tone(out,at,pitch(k),bar+.52,j?.024:.054,{attack:.44,hold:bar}));
    melody.forEach((k,n)=>{
      if(!k) return;
      const t = at+(n/2+(n%2)*.045)*beat;
      mallet(out,t,k,n%2?.068:.092,.95);
      tone(echo,t+beat*.75,pitch(k),.58,.021);
    });
    for(const t of [at,at+beat*2]) {
      tone(out,t,119,.34,.084,{to:53,attack:.014});
      gust(out,noise,t+beat,4400,2400,.21,.035,.025);
    }
  },
  sunset(out,echo,noise,at,[chord,melody],bar,beat) {
    tone(out,at,pitch(chord[0]),beat*1.9,.12,{attack:.02});
    for(const n of [1,2]) chord.slice(1).forEach((k,j)=>mallet(out,at+n*beat+j*.018,k,.034,.6));
    melody.forEach((k,n)=>{
      if(!k) return;
      const t = at+n/2*beat, rest = melody.slice(n+1).findIndex(Boolean);
      const length = ((rest<0?melody.length-n-1:rest)+1)/2*beat;
      for(const bend of [.997,1.003]) tone(out,t,pitch(k)*bend,length+.12,.034,{attack:.09,hold:length,type:'triangle'});
      tone(echo,t,pitch(k-12),length+.12,.02,{attack:.12,hold:length});
    });
    gust(out,noise,at+beat,3600,2600,.16,.018,.02);
  },
  storm(out,echo,noise,at,[chord,melody],bar,beat) {
    for(let n=0;n<8;n++) {
      const k = chord[0]+[0,12,7,12,0,12,7,10][n];
      tone(out,at+n*beat/2,pitch(k),.3,.075,{type:'triangle'});
    }
    chord.slice(1).forEach(k=>tone(echo,at,pitch(k),bar+.3,.024,{attack:.3,hold:bar}));
    melody.forEach((k,n)=>{
      if(!k) return;
      const t = at+n/2*beat;
      tone(out,t,pitch(k-12),beat*2.6,.05,{attack:.12,hold:beat*1.8,type:'triangle'});
      tone(out,t,pitch(k),beat*2.4,.018,{attack:.16,hold:beat*1.6});
    });
    for(const n of [0,1.5,2]) tone(out,at+n*beat,96,.42,n?.11:.17,{to:41,attack:.006});
    for(const n of [1,3]) gust(out,noise,at+n*beat,900,260,.24,.09,.008);
  },
  aurora(out,echo,noise,at,[chord,melody],bar,beat) {
    chord.forEach((k,j)=>tone(j%2?out:echo,at,pitch(k),bar+1.1,j?.026:.06,{attack:1.1,hold:bar}));
    melody.forEach((k,n)=>{
      if(!k) return;
      const t = at+n/2*beat;
      bell(out,t,k,.05,2.1);
      tone(echo,t+beat*.75,pitch(k),1.3,.017);
      tone(out,t+beat*1.5,pitch(k),1.1,.009);
    });
    gust(echo,noise,at,2200,5200,1.1,.008,.5);
  }
};

// 离线渲染一遍并重复首小节，循环点落在第二小节，尾音可以自然跨过接缝。
export async function render(biome) {
  const track = scores[biome], bar = barLength(track), beat = 60/track.bpm;
  const rate = 32000, tail = 2;
  const ctx = new OfflineAudioContext(2,Math.ceil(rate*((track.bars.length+1)*bar+tail)),rate);
  const noise = noiseBuffer(ctx), echo = ctx.createStereoPanner();
  echo.pan.value = -.45;
  echo.connect(ctx.destination);
  [...track.bars,track.bars[0]].forEach((notes,i)=>arrange[biome](ctx.destination,echo,noise,i*bar,notes,bar,beat));
  return {buffer:await ctx.startRendering(), loopStart:bar, loopEnd:(track.bars.length+1)*bar};
}

export function effect(bus,noise,kind,num) {
  const now = bus.context.currentTime;
  const hit = (key,delay=0,volume=.08,duration=.48) => mallet(bus,now+delay,key,volume,duration);
  const ring = (key,delay=0,volume=.06,duration=.9) => bell(bus,now+delay,key,volume,duration);
  const bend = (from,to,duration,volume,delay=0,attack=.01) => tone(bus,now+delay,from,duration,volume,{to,attack});
  const air = (from,to,duration,volume,attack,delay=0) => gust(bus,noise,now+delay,from,to,duration,volume,attack);
  switch(kind) {
    case 'fly': bend(112,236,.7,.06,0,.14); bend(226,470,.62,.022,.02,.18); air(420,1260,.66,.085,.12); break;
    case 'tail': air(860,3800,.68,.13,.22); bend(587,880,.5,.022,.04,.18); break;
    case 'gale': air(500,2100,.62,.17,.08); bend(196,330,.5,.03,.03,.12); break;
    case 'storm': air(2200,135,.95,.24,.015); bend(150,42,.8,.12); bend(84,36,1,.09,.16); air(300,90,.9,.16,.05,.24); break;
    case 'portal': [64,71,76,83,88].forEach((k,i)=>ring(k,i*.075,.045,.8)); bend(220,880,.6,.03,0,.2); bend(880,440,.5,.03,.45,.05); air(1200,5200,.8,.05,.4); break;
    case 'land': bend(175,76,.24,.09); hit(62,.025,.04,.21); break;
    case 'mail': { const k=[74,76,78,81,83,86,88][Math.max(0,Math.min(6,num-1))]; hit(k); hit(k+7,.095,.06,.65); break; }
    case 'express': [81,86,81,88].forEach((k,i)=>hit(k,i*.07,.06,.36)); break;
    case 'fuel': [196,294,392].forEach((hz,i)=>bend(hz,hz*1.5,.22,.06,i*.082)); break;
    case 'seal': bend(220,80,.16,.1); [78,81,86].forEach((k,i)=>hit(k,.045+i*.075,.065,.76)); break;
    case 'stamp': bend(168,52,.2,.2,0,.004); air(1700,320,.13,.18,.004); hit(57,.01,.05,.2); break;
    case 'gear': [55,62,67].forEach((k,i)=>hit(k,i*.09,.08,.3)); air(3000,1200,.2,.06,.01,.16); ring(86,.3,.05,1); break;
    case 'tap': hit(76,0,.05,.16); break;
    case 'error': bend(294,222,.21,.06); bend(220,147,.26,.075,.085); break;
    case 'undo': hit(81,0,.05,.31); bend(660,330,.34,.05,.03); break;
    case 'win': [62,66,69,74,78,81,86].slice(0,4+Math.max(1,Math.min(3,num))).forEach((k,i)=>hit(k,i*.105,.08,.95)); break;
  }
}
