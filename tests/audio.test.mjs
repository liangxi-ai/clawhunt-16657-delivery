import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioKit, lines } from '../src/audio.mjs';
import { barLength, scores } from '../src/music.mjs';

// Node 没有声卡接口，这里用最小替身记录调度；真实浏览器中的渲染见 docs/QA.md。
function param() {
  const events = [];
  const log = kind => (...args) => events.push([kind,...args]);
  return {events, value:1, setValueAtTime:log('set'), linearRampToValueAtTime:log('linear'), exponentialRampToValueAtTime:log('exp'), setTargetAtTime:log('target')};
}
class Context {
  constructor() { Object.assign(this,{state:'suspended',sampleRate:48000,currentTime:0,sources:[]}); this.destination = this.node(); }
  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
  node(props) { return {context:this,...props,connect(next) { this.out=next; return next; },disconnect() { this.out=null; }}; }
  createGain() { return this.node({gain:param()}); }
  createStereoPanner() { return this.node({pan:{}}); }
  createBiquadFilter() { return this.node({frequency:param()}); }
  createBuffer(channels,size) { return {getChannelData:()=>new Float32Array(size)}; }
  createBufferSource() {
    const source = this.node({start(at) { this.at=at; },stop(at) { this.until=at; }});
    this.sources.push(source);
    return source;
  }
  createOscillator() { return Object.assign(this.createBufferSource(),{frequency:param()}); }
}
function setup(t,muted=false) {
  const env = {now:0,live:[],rendered:[],clips:[],kit:new AudioKit(muted)};
  const replace = (name,value) => {
    const previous = Object.getOwnPropertyDescriptor(globalThis,name);
    Object.defineProperty(globalThis,name,{value,configurable:true});
    t.after(()=>previous?Object.defineProperty(globalThis,name,previous):delete globalThis[name]);
  };
  replace('performance',{now:()=>env.now});
  replace('AudioContext',class extends Context { constructor() { super(); env.live.push(this); } });
  replace('OfflineAudioContext',class extends Context {
    constructor(channels,frames,rate) { super(); this.sampleRate=rate; this.buffer={duration:frames/rate}; env.rendered.push(this); }
    async startRendering() { return this.buffer; }
  });
  replace('Audio',class {
    constructor(src) { this.src=src; env.clips.push(this); }
    play() { this.playing=true; return new Promise((_,reject)=>{ this.reject=reject; }); }
    pause() { this.playing=false; }
  });
  env.speaking = () => env.clips.filter(c=>c.playing).map(c=>c.src);
  return env;
}
const settled = () => new Promise(resolve=>setImmediate(resolve));

test('四个航域各有一首原创配乐：调性、速度、节拍与旋律互不相同',()=>{
  assert.deepEqual(Object.keys(scores),['emerald','sunset','storm','aurora']);
  const all = Object.values(scores);
  assert.equal(new Set(all.map(s=>s.bpm)).size,4);
  assert.equal(new Set(all.map(s=>JSON.stringify(s.bars.map(b=>b[1])))).size,4);
  assert.equal(new Set(all.map(s=>s.bars[0][0].map(k=>k%12).join())).size,4);
  assert.equal(scores.sunset.beats,3);
  for(const s of all) {
    assert.equal(s.bars.length,8);
    assert.ok(s.bars.every(([chord,melody])=>chord.length===4 && melody.length===s.beats*2));
    assert.ok(barLength(s)*8>=15);
  }
});

test('切换航域交叉淡化，配乐按需渲染一次并缓存，循环首尾小节一致',async t=>{
  const {kit,live,rendered} = setup(t);
  kit.setBiome('emerald');
  assert.equal(live.length,0);
  kit.unlock(); kit.unlock(); await settled();
  const [ctx] = live, loops = () => ctx.sources.filter(s=>s.loop);
  assert.equal(loops().length,1);
  for(const biome of ['sunset','storm','aurora','emerald','sunset']) { kit.setBiome(biome); await settled(); }
  assert.equal(rendered.length,4);
  assert.equal(loops().length,6);
  assert.equal(loops().filter(s=>s.until===undefined).length,1);
  assert.equal(kit.playing.biome,'sunset');
  for(const [i,biome] of Object.keys(scores).entries()) {
    const bar = barLength(scores[biome]), from = at => rendered[i].sources.filter(s=>s.frequency && s.at>=at-1e-6 && s.at<at+bar-1e-6)
      .map(s=>[(s.at-at).toFixed(3),s.frequency.events[0][1].toFixed(2)].join()).sort();
    assert.ok(from(0).length>=8,biome);
    assert.deepEqual(from(0),from(bar*8),biome);
    assert.ok(rendered[i].buffer.duration>=bar*9);
  }
});

test('连续换区只播放最后停留的航域',async t=>{
  const {kit,live} = setup(t);
  kit.unlock();
  for(const biome of ['emerald','storm','aurora']) kit.setBiome(biome);
  await settled();
  assert.equal(kit.playing.biome,'aurora');
  assert.equal(live[0].sources.filter(s=>s.loop).length,1);
});

test('十六种音效都有声、有界，雷暴与顺风走向相反',t=>{
  const {kit,live} = setup(t);
  kit.unlock();
  const [ctx] = live;
  ctx.currentTime = 100;
  const play = (kind,n) => { const from=ctx.sources.length; kit.play(kind,n); return ctx.sources.slice(from); };
  for(const kind of ['fly','tail','gale','storm','portal','land','mail','express','fuel','seal','stamp','gear','tap','error','undo','win']) {
    const notes = play(kind,3);
    assert.ok(notes.length>=2,kind);
    for(const s of notes) assert.ok(s.at>=100 && s.until>s.at && s.until<102,kind);
  }
  const sweep = kind => play(kind).find(s=>s.buffer).out.frequency.events.map(e=>e[1]);
  assert.ok(sweep('tail')[0]<sweep('tail')[1] && sweep('storm')[0]>sweep('storm')[1]);
  assert.ok(play('win',3).length>play('win',1).length);
});

test('九条中文语音从不重叠：高优先级抢播，其余按序排队并会过期',t=>{
  const env = setup(t), {kit,clips,speaking} = env;
  assert.equal(Object.keys(lines).length,9);
  kit.unlock();
  kit.voice('takeoff'); kit.voice('mail'); kit.voice('seal'); kit.voice('mail');
  assert.deepEqual(speaking(),['assets/takeoff.mp3']);
  clips[0].onended();
  assert.deepEqual(speaking(),['assets/seal.mp3']);
  clips[1].onended();
  assert.deepEqual(speaking(),['assets/mail.mp3']);
  kit.voice('ready');
  assert.deepEqual(speaking(),['assets/ready.mp3']);
  kit.voice('seal'); kit.voice('perfect'); kit.voice('chapter'); kit.voice('arrive');
  assert.deepEqual(speaking(),['assets/vo_perfect.mp3']);
  env.now = 4000;
  clips.at(-1).onended();
  assert.deepEqual(speaking(),['assets/vo_chapter.mp3']);
  kit.silence();
  kit.voice('storm'); kit.voice('seal'); kit.voice('takeoff');
  assert.deepEqual(speaking(),['assets/vo_storm.mp3']);
  kit.voice('chapter');
  env.now += 20000;
  clips.at(-1).onended();
  assert.deepEqual(speaking(),[]);
});

test('暂停续播、静音清空，播放失败不影响下一句',async t=>{
  const {kit,live,clips,speaking} = setup(t);
  kit.setPaused(true); kit.setPaused(false);
  assert.equal(live.length,0);
  kit.unlock(); kit.setBiome('storm'); kit.voice('upgrade'); kit.play('win',3);
  const [ctx] = live, bus = kit.effects;
  kit.setPaused(true); await settled();
  assert.equal(ctx.state,'suspended');
  assert.deepEqual(speaking(),[]);
  const count = ctx.sources.length;
  kit.play('tap'); kit.voice('arrive');
  assert.equal(ctx.sources.length,count);
  const stale = clips[0].reject;
  kit.setPaused(false); stale(); await settled();
  assert.deepEqual(speaking(),['assets/vo_upgrade.mp3']);
  assert.equal(kit.toggle(),true);
  assert.equal(bus.out,null);
  assert.deepEqual(speaking(),[]);
  assert.equal(ctx.state,'suspended');
  for(let i=0;i<5;i++) kit.toggle();
  await settled();
  assert.equal(ctx.state,'running');
  assert.equal(ctx.sources.filter(s=>s.loop).length,1);
  kit.voice('takeoff'); kit.voice('mail');
  clips.at(-1).reject(); await settled();
  assert.deepEqual(speaking(),['assets/mail.mp3']);
});

test('静音启动时不创建音频，开启后才加载',async t=>{
  const {kit,live,clips,rendered} = setup(t,true);
  kit.setBiome('aurora'); kit.unlock(); kit.play('fly'); kit.voice('takeoff');
  assert.equal(live.length+clips.length+rendered.length,0);
  assert.equal(kit.toggle(),false);
  await settled();
  assert.equal(live.length,1);
  assert.equal(kit.playing.biome,'aurora');
});
