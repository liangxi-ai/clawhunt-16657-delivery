const beat = 60 / 96, bar = beat * 4;
// 原创八小节：低音、和声与略带摇摆的八分音符木琴；0 表示休止。
const score = [
  [[38,54,57,64], [69,0,0,74, 0,76,78,0]],
  [[42,52,57,61], [0,73,69,0, 0,0,64,0]],
  [[43,54,59,62], [67,0,71,74, 0,0,69,0]],
  [[45,52,59,62], [0,64,0,69, 71,0,0,0]],
  [[47,54,57,62], [78,0,0,74, 0,71,0,69]],
  [[43,50,59,64], [0,67,0,71, 76,0,74,0]],
  [[40,55,59,62], [71,0,0,66, 0,67,0,71]],
  [[45,52,57,61], [73,0,76,0, 0,0,64,0]]
];
const pitch = midi => 440 * 2 ** ((midi - 69) / 12);

function envelope(bus, source, at, duration, volume, attack, hold) {
  const amp = bus.context.createGain(), end = at + duration;
  amp.gain.setValueAtTime(0, at);
  amp.gain.linearRampToValueAtTime(volume, at + attack);
  if (hold) {
    amp.gain.linearRampToValueAtTime(volume * .8, at + hold);
    amp.gain.linearRampToValueAtTime(0, end);
  } else {
    amp.gain.exponentialRampToValueAtTime(.00001, end);
  }
  source.connect(amp).connect(bus);
}

function tone(bus, at, hz, duration, volume, to = hz, attack = .008, hold = 0) {
  const osc = bus.context.createOscillator();
  osc.frequency.setValueAtTime(hz, at);
  if (hz !== to) osc.frequency.exponentialRampToValueAtTime(to, at + duration * .65);
  envelope(bus, osc, at, duration, volume, attack, hold);
  osc.start(at);
  osc.stop(at + duration);
}

function mallet(bus, at, hz, volume, duration) {
  tone(bus, at, hz, duration, volume);
  tone(bus, at, hz * 2.01, duration * .55, volume * .16);
  tone(bus, at, hz * 4.02, duration * .29, volume * .24);
}

function noiseBuffer(ctx) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .6), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = 2 * Math.random() - 1;
  return buffer;
}

function gust(bus, noise, at, hz, to, duration, volume, attack) {
  const source = bus.context.createBufferSource(), filter = bus.context.createBiquadFilter();
  source.buffer = noise;
  filter.type = 'bandpass';
  filter.frequency.setValueAtTime(hz, at);
  filter.frequency.exponentialRampToValueAtTime(to, at + duration);
  source.connect(filter);
  envelope(bus, filter, at, duration, volume, attack);
  source.start(at);
  source.stop(at + duration);
}

// 一次离线渲染，重复首小节以保留跨小节的尾音；循环从第二小节开始，无 JS 节拍定时器。
async function islandLoop(bus) {
  const rate = 32000, length = (score.length + 1) * bar;
  const ctx = new OfflineAudioContext(2, rate * length, rate);
  const out = ctx.destination, sand = noiseBuffer(ctx);
  const echo = ctx.createStereoPanner();
  echo.pan.value = -.45;
  echo.connect(out);
  [...score, score[0]].forEach(([chord, melody], i) => {
    const start = i * bar;
    chord.forEach((key, j) => {
      tone(out, start, pitch(key), bar + .52, j ? .024 : .054, pitch(key + .025), .44, bar);
    });
    melody.forEach((key, n) => {
      if (!key) return;
      const at = start + (n / 2 + (n % 2) * .045) * beat;
      mallet(out, at, pitch(key), n % 2 ? .068 : .092, .95);
      tone(echo, at + beat * .75, pitch(key), .58, .021);
    });
    for (const pulse of [start, start + beat * 2]) {
      tone(out, pulse, 119, .34, .084, 53, .014);
      gust(out, sand, pulse + beat, 4400, 2400, .21, .035, .025);
    }
  });
  const buffer = await ctx.startRendering();
  const live = bus.context, source = live.createBufferSource(), fade = live.createGain();
  source.buffer = buffer;
  source.loop = true;
  source.loopStart = bar;
  source.loopEnd = length;
  const now = live.currentTime;
  fade.gain.setValueAtTime(0, now);
  fade.gain.linearRampToValueAtTime(1, now + 1.5);
  source.connect(fade).connect(bus);
  source.start(now);
}

function effect(bus, noise, kind, num) {
  const now = bus.context.currentTime;
  const hit = (key, delay = 0, volume = .08, duration = .48) =>
    mallet(bus, now + delay, pitch(key), volume, duration);
  const bend = (from, to, duration, volume, delay = 0, attack = .01) =>
    tone(bus, now + delay, from, duration, volume, to, attack);
  switch (kind) {
    case 'fly':
      bend(118, 244, .48, .065, 0, .12);
      bend(237, 491, .45, .024, .02, .16);
      gust(bus, noise, now, 420, 1260, .43, .085, .09);
      break;
    case 'wind':
      gust(bus, noise, now, 860, 3800, .48, .14, .18);
      bend(587, 880, .38, .022, .04, .16);
      break;
    case 'storm':
      gust(bus, noise, now, 2200, 135, .52, .22, .015);
      bend(150, 46, .48, .105);
      bend(84, 39, .38, .084, .11);
      break;
    case 'land':
      bend(175, 76, .24, .095);
      hit(62, .025, .044, .21);
      break;
    case 'mail': {
      const key = [74,76,78,81][Math.max(0, Math.min(3, num - 1))];
      hit(key);
      hit(key + 7, .095, .064, .65);
      break;
    }
    case 'fuel':
      [196,294,392].forEach((hz, i) => bend(hz, hz * 1.5, .22, .064, i * .082));
      break;
    case 'seal':
      bend(220, 80, .16, .1);
      [78,81,86].forEach((key, i) => hit(key, .045 + i * .075, .068, .76));
      break;
    case 'tap': hit(76, 0, .055, .16); break;
    case 'error':
      bend(294, 222, .21, .065);
      bend(220, 147, .26, .08, .085);
      break;
    case 'undo':
      hit(81, 0, .055, .31);
      bend(660, 330, .34, .065, .03);
      break;
    case 'win':
      [62,66,69,74,78,81,86].slice(0, 4 + Math.max(1, Math.min(3, num)))
        .forEach((key, i) => hit(key, i * .105, .085, .95));
      break;
  }
}

const priority = { takeoff: 0, mail: 1, seal: 2, ready: 3, arrive: 4 };
export class AudioKit {
  constructor(muted = false) {
    this.muted = muted;
    this.paused = false;
    this.unlocked = false;
  }
  get active() { return this.unlocked && !this.muted && !this.paused; }
  unlock() {
    this.unlocked = true;
    if (!this.active || !globalThis.AudioContext) return;
    if (!this.ctx) {
      const ctx = this.ctx = new AudioContext();
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
      this.music = ctx.createGain();
      this.music.gain.value = .55;
      this.music.connect(this.master);
      this.noise = noiseBuffer(ctx);
      // 不支持离线渲染时仍保留即时音效和语音。
      islandLoop(this.music).catch(() => {});
    }
    if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {});
  }
  #sync() {
    if (!this.unlocked) return;
    if (this.active && !this.ctx) this.unlock();
    else if (this.ctx) {
      this.master.gain.value = this.active ? 1 : 0;
      const change = this.active ? this.ctx.resume() : this.ctx.suspend();
      change.catch(() => {});
    }
    if (this.line) {
      if (this.active) this.#speak();
      else this.line.audio.pause();
    }
  }
  setPaused(paused) {
    if (this.paused === paused) return;
    this.paused = paused;
    this.#sync();
  }
  toggle() {
    this.muted = !this.muted;
    if (this.muted) {
      this.silence();
      // 静音后不再重放上次结算等尚未响起的音效。
      this.effects?.disconnect();
      this.effects = null;
    } else this.unlocked = true;
    this.#sync();
    this.play('tap');
    return this.muted;
  }
  play(kind, num = 0) {
    if (!this.active || !this.ctx) return;
    if (!this.effects) {
      this.effects = this.ctx.createGain();
      this.effects.connect(this.master);
    }
    effect(this.effects, this.noise, kind, num);
  }
  #duck(talking) {
    this.music?.gain.setTargetAtTime(talking ? .16 : .55, this.ctx.currentTime, talking ? .045 : .22);
  }
  silence() {
    this.pending = null;
    if (!this.line) return;
    const { audio } = this.line;
    this.line = null;
    audio.onended = audio.onerror = null;
    audio.pause();
    this.#duck(false);
  }
  #speak() {
    const line = this.line;
    const playback = line.playback = line.audio.play();
    playback.catch(() => {
      if (this.line === line && playback === line.playback && this.active) this.silence();
    });
  }
  voice(id) {
    if (!this.active || !globalThis.Audio || !Object.hasOwn(priority, id)) return;
    const current = this.line?.id;
    // 首次收信不截断起飞；仅在起飞期间保留一个候补位。平时高优先级抢播，旧消息不补播。
    if (current && id !== 'takeoff') {
      if (priority[id] <= priority[current]) return;
      if (current === 'takeoff' && (id === 'mail' || id === 'seal')) {
        if (!this.pending || priority[id] >= priority[this.pending.id]) {
          this.pending = { id, until: performance.now() + 2750 };
        }
        return;
      }
    }
    this.silence();
    const audio = new Audio(`assets/${id}.mp3`);
    this.line = { id, audio };
    audio.volume = .78;
    audio.onended = audio.onerror = () => {
      if (this.line?.audio !== audio) return;
      const next = this.pending;
      this.silence();
      if (next && performance.now() < next.until) this.voice(next.id);
    };
    this.#duck(true);
    this.#speak();
  }
}
