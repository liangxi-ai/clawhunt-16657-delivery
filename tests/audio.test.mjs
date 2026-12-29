import test from 'node:test';
import assert from 'node:assert/strict';
import { AudioKit } from '../src/audio.mjs';

function param() {
  return {
    events: [],
    setValueAtTime(...args) { this.events.push(['set', ...args]); },
    linearRampToValueAtTime(...args) { this.events.push(['linear', ...args]); },
    exponentialRampToValueAtTime(...args) { this.events.push(['exp', ...args]); },
    setTargetAtTime(...args) { this.events.push(['target', ...args]); }
  };
}
class Context {
  constructor() {
    this.destination = this.node();
    this.state = 'suspended';
    this.sampleRate = 48000;
    this.currentTime = 0;
    this.sources = [];
  }
  async resume() { this.state = 'running'; }
  async suspend() { this.state = 'suspended'; }
  node(props) {
    return { context: this, ...props,
      connect(next) { this.out = next; return next; },
      disconnect() { this.out = null; }
    };
  }
  createGain() { return this.node({ gain: param() }); }
  createStereoPanner() { return this.node({ pan: {} }); }
  createBiquadFilter() { return this.node({ frequency: param() }); }
  createBuffer(channels, size) { return { getChannelData: () => new Float32Array(size) }; }
  createBufferSource() {
    const source = this.node({
      start(at) { this.at = at; },
      stop(until) { this.until = until; }
    });
    this.sources.push(source);
    return source;
  }
  createOscillator() { return Object.assign(this.createBufferSource(), { frequency: param() }); }
}

function setup(t, muted = false) {
  const mocks = { now: 0, live: [], rendered: [], clips: [], kit: new AudioKit(muted) };
  const replace = (name, value) => {
    const previous = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, { value, configurable: true });
    t.after(() => previous ? Object.defineProperty(globalThis, name, previous) : delete globalThis[name]);
  };
  replace('performance', { now: () => mocks.now });
  replace('AudioContext', class extends Context {
    constructor() { super(); mocks.live.push(this); }
  });
  replace('OfflineAudioContext', class extends Context {
    constructor(channels, frames, rate) {
      super();
      this.sampleRate = rate;
      this.buffer = { duration: frames / rate };
      mocks.rendered.push(this);
    }
    async startRendering() { return this.buffer; }
  });
  replace('Audio', class {
    constructor(src) { this.src = src; mocks.clips.push(this); }
    play() {
      this.playing = true;
      return new Promise((resolve, reject) => { this.reject = reject; });
    }
    pause() { this.playing = false; }
  });
  return mocks;
}

const frequency = source => source.frequency?.events[0][1];
const lastGain = bus => bus.gain.events.at(-1)[1];

test('解锁后仅渲染一次：木琴、低音和沙锤，淡入并无缝循环 20 秒', async t => {
  const { kit, live, rendered, clips } = setup(t, true);
  kit.unlock(); kit.play('fly'); kit.voice('takeoff');
  assert.equal(live.length + rendered.length + clips.length, 0);
  assert.equal(kit.toggle(), false);
  kit.unlock(); kit.unlock();
  await Promise.resolve();
  assert.equal(live.length, 1);
  assert.equal(rendered.length, 1);
  const [{ buffer, sources }] = rendered;
  const loop = live[0].sources.find(s => s.loop);
  assert.equal(loop.buffer, buffer);
  assert.equal(loop.loopEnd, buffer.duration);
  assert.equal(loop.loopEnd - loop.loopStart, 20);
  assert.deepEqual(loop.out.gain.events, [['set', 0, 0], ['linear', 1, 1.5]]);
  assert.ok(sources.some(s => frequency(s) === 440));
  assert.ok(sources.some(s => frequency(s) < 100 && s.until - s.at > 2.5));
  assert.ok(sources.some(s => s.buffer && s.out.type === 'bandpass'));
  const bar = time => sources.filter(s => s.at >= time && s.at < time + loop.loopStart)
    .map(s => [+(s.at - time).toFixed(4), frequency(s)]);
  assert.deepEqual(bar(0), bar(loop.loopEnd - loop.loopStart));
});

test('音效分层、短音有界；顺风、雷雨、信件计数和星数有不同反馈', t => {
  const { kit, live } = setup(t);
  kit.unlock();
  const [ctx] = live;
  ctx.currentTime = 100;
  function play(kind, count) {
    const index = ctx.sources.length;
    kit.play(kind, count);
    const notes = ctx.sources.slice(index);
    assert.ok(notes.length >= 2, kind);
    for (const note of notes) {
      assert.ok(note.at >= 100 && note.until > note.at && note.until < 102, kind);
      if (note.frequency) assert.ok(frequency(note) > 0, kind);
    }
    return notes;
  }
  for (const kind of ['fly','land','fuel','seal','tap','error','undo']) play(kind);
  const sweep = kind => play(kind).find(s => s.buffer).out.frequency.events.map(e => e[1]);
  const [a,b] = sweep('wind'), [c,d] = sweep('storm');
  assert.ok(a < b && c > d);
  assert.ok(frequency(play('mail', 4)[0]) > frequency(play('mail', 1)[0]));
  assert.ok(play('win', 3).length > play('win', 1).length);
});

test('暂停冻结、恢复原语音；静音丢弃旧音效和播报，重复切换不叠加循环', async t => {
  const { kit, live, rendered, clips } = setup(t);
  kit.setPaused(true); kit.setPaused(false);
  assert.equal(live.length, 0);
  kit.unlock(); kit.play('win', 3); kit.voice('seal');
  const [ctx] = live, [seal] = clips;
  const oldEffects = ctx.sources[0].out.out;
  kit.setPaused(true);
  await Promise.resolve(); // 离线渲染在暂停期间完成
  assert.equal(ctx.state, 'suspended');
  assert.equal(seal.playing, false);
  const count = ctx.sources.length;
  kit.unlock(); kit.voice('mail'); kit.play('tap');
  assert.equal(ctx.sources.length, count);
  const rejectBeforePause = seal.reject;
  kit.setPaused(false);
  rejectBeforePause();
  await Promise.resolve();
  assert.equal(ctx.state, 'running');
  assert.equal(clips.length, 1);
  assert.ok(seal.playing);
  assert.equal(kit.toggle(), true);
  assert.equal(oldEffects.out, null);
  assert.equal(seal.playing, false);
  kit.play('mail'); kit.voice('arrive');
  assert.equal(ctx.sources.length, count);
  kit.setPaused(true); kit.toggle();
  assert.equal(ctx.state, 'suspended');
  kit.setPaused(false);
  for (let n = 0; n < 10; n++) { kit.toggle(); kit.toggle(); }
  await Promise.resolve();
  assert.equal(ctx.state, 'running');
  assert.equal(seal.playing, false);
  assert.equal(live.length, 1);
  assert.equal(rendered.length, 1);
  assert.equal(ctx.sources.filter(s => s.loop).length, 1);
});

test('490ms 收信不截断起飞，语音压低配乐；切断播报不暂停其他声音', async t => {
  const env = setup(t), { kit, live, clips } = env;
  kit.unlock();
  await Promise.resolve();
  const [ctx] = live, music = ctx.sources[0].out.out;
  kit.voice('takeoff');
  const normal = music.gain.value;
  assert.ok(lastGain(music) < normal);
  env.now = 490;
  kit.voice('mail');
  assert.equal(clips.length, 1);
  assert.equal(clips[0].src, 'assets/takeoff.mp3');
  assert.ok(clips[0].playing);
  env.now = 2496;
  clips[0].onended();
  assert.equal(clips[1].src, 'assets/mail.mp3');
  assert.ok(!clips[0].playing && clips[1].playing);
  assert.ok(lastGain(music) < normal);
  kit.silence();
  assert.equal(lastGain(music), normal);
  assert.equal(clips[1].playing, false);
  assert.equal(ctx.state, 'running');
  assert.equal(ctx.sources[0].until, undefined);
});

test('星章覆盖候补信件，收齐和送达可抢播，过期候补、旧回调与播放失败不会干扰当前语音', async t => {
  const env = setup(t), { kit, clips } = env;
  kit.unlock(); kit.voice('takeoff');
  kit.voice('mail'); kit.voice('seal'); kit.voice('mail');
  clips[0].onended();
  assert.equal(clips[1].src, 'assets/seal.mp3');
  const oldEnd = clips[1].onended;
  kit.voice('mail'); kit.voice('ready');
  oldEnd(); clips[1].reject();
  await Promise.resolve();
  assert.equal(clips[2].src, 'assets/ready.mp3');
  assert.ok(clips[2].playing);
  kit.voice('arrive'); kit.voice('ready'); kit.voice('seal');
  assert.deepEqual(clips.filter(c => c.playing).map(c => c.src), ['assets/arrive.mp3']);
  clips[3].onerror();
  assert.equal(clips.length, 4);
  kit.voice('takeoff'); kit.voice('mail');
  env.now += 3000;
  clips[4].onended();
  assert.equal(clips.length, 5);
  kit.voice('mail');
  clips[5].reject();
  await Promise.resolve();
  assert.ok(clips.every(c => !c.playing));
});
