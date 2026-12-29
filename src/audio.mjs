const phrases = { takeoff:'邮机准备，出发！', ready:'收齐啦，飞往灯塔吧！', arrive:'投递成功！' };
export class AudioKit {
  constructor(muted) {
    this.muted=muted;
    this.radio=new Audio();
    this.radio.volume=.55;
    this.speech=window.speechSynthesis;
    this.speech?.getVoices();
  }
  unlock() {
    if (this.muted || !window.AudioContext) return;
    if(!this.ctx) {
      this.ctx=new AudioContext();
      this.master=this.ctx.createGain();
      this.master.connect(this.ctx.destination);
    }
    if(this.ctx.state==='suspended') this.ctx.resume();
  }
  silence() {
    this.radio.pause();
    this.speech?.cancel();
  }
  toggle() {
    this.muted=!this.muted;
    this.silence();
    this.unlock();
    if(this.master) this.master.gain.value=this.muted?0:1;
    this.play('tap');
    return this.muted;
  }
  voice(id) {
    if(this.muted) return;
    this.silence();
    const voice=this.speech?.getVoices().find(v=>v.localService && /^zh[-_]CN/i.test(v.lang));
    if(voice) {
      const word=new SpeechSynthesisUtterance(phrases[id]);
      word.voice=voice;
      word.lang='zh-CN';
      word.pitch=1.2;
      word.volume=.7;
      this.speech.speak(word);
    } else {
      this.radio.src=`assets/${id}.mp3`;
      this.radio.play().catch(()=>{});
    }
  }
  note(freq,delay=0,duration=.25,gain=.08,end=freq) {
    const start=this.ctx.currentTime+delay;
    for(const [k,vol] of [[1,1],[2.02,.29],[3.97,.09]]) {
      const osc=this.ctx.createOscillator(), v=this.ctx.createGain();
      osc.frequency.setValueAtTime(k*freq,start);
      osc.frequency.exponentialRampToValueAtTime(k*end,start+duration*.8);
      v.gain.setValueAtTime(0,start);
      v.gain.linearRampToValueAtTime(vol*gain,start+.009);
      v.gain.exponentialRampToValueAtTime(.0001,start+duration);
      osc.connect(v).connect(this.master);
      osc.start(start); osc.stop(start+duration+.01);
    }
  }
  play(kind,num=0) {
    if(this.muted || !this.ctx) return;
    if(kind==='fly') this.note(120,0,.47,.065,520);
    if(kind==='tap') this.note(560,0,.16,.055,670);
    if(kind==='error') this.note(270,0,.29,.065,145);
    if(kind==='undo') this.note(740,0,.28,.06,385);
    if(kind==='land') this.note(380,0,.2,.09,460);
    if(kind==='mail') {
      const base=440*1.12**num;
      this.note(base);this.note(base*1.5,.09,.45);
    }
    if(kind==='win') [523,660,784,1046].forEach((f,i)=>this.note(f,i*.075,.7));
  }
}
