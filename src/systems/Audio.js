import loopUrl from '../assets/helicopter_loop.mp3?url';   // Vite ger rätt adress både lokalt och på GitHub Pages

export class Ljud {
  constructor() { try { this.tyst = localStorage.getItem('helikopter_tyst') === '1'; } catch (e) { this.tyst = false; } this.motor = 0; }
  vack() {   // måste starta från ett tryck
    if (this.ac) { if (!this.tyst) this.ac.resume(); return; }
    try {
      this.ac = new (window.AudioContext || window.webkitAudioContext)(); this.ut = this.ac.createGain(); this.ut.gain.value = this.tyst ? 0 : 1; this.ut.connect(this.ac.destination);
      this.g = this.ac.createGain(); this.g.gain.value = 0; this.g.connect(this.ut);
      fetch(loopUrl).then(r => r.arrayBuffer()).then(b => this.ac.decodeAudioData(b)).then(b => { this.src = this.ac.createBufferSource(); this.src.buffer = b; this.src.loop = true; this.src.connect(this.g); this.src.start(); }).catch(() => {});
    } catch (e) {}
  }
  vaxla() { this.tyst = !this.tyst; try { localStorage.setItem('helikopter_tyst', this.tyst ? '1' : '0'); } catch (e) {} if (this.ut) this.ut.gain.value = this.tyst ? 0 : 1; }
  update(pa, s) {
    if (!this.ac) return; const t = this.ac.currentTime;
    this.g.gain.setTargetAtTime(pa ? (s.grounded ? .22 : .55) : 0, t, .15);
    if (this.src) this.src.playbackRate.setTargetAtTime(.72 + s.throttle * .28 + THREEklamp(s.verticalSpeed / 14) * .2, t, .15);
  }
  ton(f, f2, tid, typ = 'triangle', vol = .2, nar = 0) {
    if (!this.ac || this.tyst) return; const t = this.ac.currentTime + nar, o = this.ac.createOscillator(), g = this.ac.createGain();
    o.type = typ; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(f2, t + tid); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + tid); o.connect(g).connect(this.ut); o.start(t); o.stop(t + tid + .02);
  }
  brus(tid, fran, till, vol) {
    if (!this.ac || this.tyst) return; const a = this.ac, t = a.currentTime, b = a.createBuffer(1, a.sampleRate * tid, a.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    const s = a.createBufferSource(), f = a.createBiquadFilter(), g = a.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.setValueAtTime(fran, t); f.frequency.exponentialRampToValueAtTime(till, t + tid); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + tid); s.connect(f).connect(g).connect(this.ut); s.start(t);
  }
  klart() { this.ton(660, 660, .12); this.ton(990, 990, .22, 'triangle', .2, .1); }
  seger() { [523, 659, 784, 1047].forEach((f, i) => this.ton(f, f, .28, 'triangle', .22, i * .13)); }
  small(st) { this.brus(.35, 900, 90, Math.min(.7, .2 + st * .01)); }
  explosion() { this.brus(1.6, 1400, 50, .9); }
  plask() { this.brus(.9, 3200, 500, .35); }
}
const THREEklamp = v => Math.max(-1, Math.min(1, v));
