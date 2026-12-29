import { effect, noiseBuffer, render } from './music.mjs';

// rank 越大越优先；cut 会打断低优先级台词，其余排队等候，超过 wait 毫秒作废。
export const lines = {
  takeoff:{src:'assets/takeoff.mp3', rank:0, wait:1200},
  mail:{src:'assets/mail.mp3', rank:1, wait:2750},
  seal:{src:'assets/seal.mp3', rank:2, wait:2750},
  storm:{src:'assets/vo_storm.mp3', rank:3, wait:2750},
  ready:{src:'assets/ready.mp3', rank:4, cut:true},
  upgrade:{src:'assets/vo_upgrade.mp3', rank:5, cut:true},
  chapter:{src:'assets/vo_chapter.mp3', rank:6, wait:9000},
  arrive:{src:'assets/arrive.mp3', rank:7, cut:true},
  perfect:{src:'assets/vo_perfect.mp3', rank:8, cut:true}
};
const musicLevel = .55, duckLevel = .16;

export class AudioKit {
  constructor(muted=false) {
    this.muted = muted;
    this.paused = false;
    this.unlocked = false;
    this.biome = null;
    this.tracks = new Map();
    this.queue = [];
  }
  get active() { return this.unlocked && !this.muted && !this.paused; }
  unlock() {
    this.unlocked = true;
    if(!this.active || !globalThis.AudioContext) return;
    if(!this.ctx) {
      const ctx = this.ctx = new AudioContext();
      this.master = ctx.createGain();
      this.master.connect(ctx.destination);
      this.music = ctx.createGain();
      this.music.gain.value = musicLevel;
      this.music.connect(this.master);
      this.noise = noiseBuffer(ctx);
      this.#score();
    }
    if(this.ctx.state!=='running') this.ctx.resume().catch(()=>{});
  }
  // 每个航域一首配乐，首次用到时渲染并缓存，切换时交叉淡化。
  setBiome(biome) {
    if(this.biome===biome) return;
    this.biome = biome;
    if(this.ctx) this.#score();
  }
  #score() {
    const {biome} = this;
    if(!biome) return;
    if(!this.tracks.has(biome)) this.tracks.set(biome,render(biome));
    this.tracks.get(biome).then(track=>{
      if(this.biome===biome && this.playing?.biome!==biome) this.#crossfade(biome,track);
    }).catch(()=>this.tracks.delete(biome));
  }
  #crossfade(biome,{buffer,loopStart,loopEnd}) {
    const now = this.ctx.currentTime, source = this.ctx.createBufferSource(), fade = this.ctx.createGain();
    if(this.playing) {
      this.playing.fade.gain.setTargetAtTime(0,now,.35);
      this.playing.source.stop(now+2.5);
    }
    Object.assign(source,{buffer,loop:true,loopStart,loopEnd});
    fade.gain.setValueAtTime(0,now);
    fade.gain.linearRampToValueAtTime(1,now+1.5);
    source.connect(fade).connect(this.music);
    source.start(now);
    this.playing = {biome,source,fade};
  }
  #sync() {
    if(!this.unlocked) return;
    if(this.active && !this.ctx) this.unlock();
    else if(this.ctx) {
      this.master.gain.value = this.active ? 1 : 0;
      (this.active ? this.ctx.resume() : this.ctx.suspend()).catch(()=>{});
    }
    if(this.line) {
      if(this.active) this.#speak();
      else this.line.audio.pause();
    }
  }
  setPaused(paused) {
    if(this.paused===paused) return;
    this.paused = paused;
    this.#sync();
  }
  toggle() {
    this.muted = !this.muted;
    if(this.muted) {
      this.silence();
      // 断开旧音效总线，取消静音后不会补播。
      this.effects?.disconnect();
      this.effects = null;
    } else this.unlocked = true;
    this.#sync();
    this.play('tap');
    return this.muted;
  }
  play(kind,num=0) {
    if(!this.active || !this.ctx) return;
    if(!this.effects) {
      this.effects = this.ctx.createGain();
      this.effects.connect(this.master);
    }
    effect(this.effects,this.noise,kind,num);
  }
  #duck(talking) {
    this.music?.gain.setTargetAtTime(talking?duckLevel:musicLevel,this.ctx.currentTime,talking?.045:.22);
  }
  #stop() {
    if(!this.line) return;
    const {audio} = this.line;
    this.line = null;
    audio.onended = audio.onerror = null;
    audio.pause();
    this.#duck(false);
  }
  silence() {
    this.queue = [];
    this.#stop();
  }
  #speak() {
    const line = this.line, playback = line.playback = line.audio.play();
    playback.catch(()=>{
      if(this.line===line && playback===line.playback && this.active) this.#advance();
    });
  }
  #advance() {
    this.#stop();
    const now = performance.now();
    this.queue = this.queue.filter(item=>now<item.until);
    const next = this.queue.shift();
    if(next) this.#begin(next.id);
  }
  #begin(id) {
    const audio = new Audio(lines[id].src);
    this.line = {id,audio};
    audio.volume = .8;
    audio.onended = audio.onerror = () => { if(this.line?.audio===audio) this.#advance(); };
    this.#duck(true);
    this.#speak();
  }
  voice(id) {
    if(!this.active || !globalThis.Audio) return;
    const {rank,cut,wait} = lines[id];
    if(!this.line) return this.#begin(id);
    if(this.line.id===id || this.queue.some(item=>item.id===id)) return;
    if(cut) {
      if(rank<=lines[this.line.id].rank) return;
      this.queue = this.queue.filter(item=>lines[item.id].rank>rank);
      this.#stop();
      return this.#begin(id);
    }
    if(rank<lines[this.line.id].rank && id!=='chapter') return;
    this.queue.push({id,until:performance.now()+wait});
    this.queue.sort((a,b)=>lines[b.id].rank-lines[a.id].rank);
    this.queue.length = Math.min(this.queue.length,2);
  }
}
