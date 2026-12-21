/* Tangentbord och pekskärm. Allt landar i tre spakar mellan -1 och 1. */
export class InputManager {
  constructor() {
    this.keys = {}; this.input = { lift: 0, forward: 0, yaw: 0 }; this.spak = { x: 0, y: 0 }; this.finger = 0; this.paverka = () => {}; this.aktiv = false;
    this.touch = matchMedia('(pointer:coarse)').matches;
    addEventListener('touchstart', () => { if (!this.touch) { this.touch = true; document.body.classList.add('touch'); } }, { passive: true });
    document.body.classList.toggle('touch', this.touch);
    const egna = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'];
    addEventListener('keydown', e => { if (!this.aktiv) return; if (egna.includes(e.code)) e.preventDefault(); this.keys[e.code] = true; if ((e.code === 'KeyE' || e.code === 'Enter') && !e.repeat) this.paverka(); });
    addEventListener('keyup', e => { this.keys[e.code] = false; });
    addEventListener('blur', () => this.slapp());
    // vänster tumme: spak
    const s = document.getElementById('spak'), k = s.firstElementChild; let id = null;
    const las = e => { const r = s.getBoundingClientRect(), m = r.width / 2; let x = (e.clientX - r.left - m) / (m * .8), y = (e.clientY - r.top - m) / (m * .8); const l = Math.hypot(x, y); if (l > 1) { x /= l; y /= l; } this.spak.x = x; this.spak.y = y; k.style.transform = `translate(${x * m * .6}px,${y * m * .6}px)`; };
    this.nolla = () => { id = null; this.spak.x = this.spak.y = 0; k.style.transform = ''; };
    s.addEventListener('pointerdown', e => { e.preventDefault(); id = e.pointerId; s.setPointerCapture(id); las(e); });
    s.addEventListener('pointermove', e => { if (e.pointerId === id) las(e); });
    for (const n of ['pointerup', 'pointercancel']) s.addEventListener(n, e => { if (e.pointerId === id) this.nolla(); });
    // höger tumme: upp och ner
    for (const [namn, v] of [['upp', 1], ['ner', -1]]) {
      const b = document.getElementById(namn);
      b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); this.finger = v; b.classList.add('pa'); });
      for (const n of ['pointerup', 'pointercancel']) b.addEventListener(n, () => { if (this.finger === v) this.finger = 0; b.classList.remove('pa'); });
    }
    document.getElementById('slapp').addEventListener('pointerdown', e => { e.preventDefault(); this.paverka(); });
    document.getElementById('touch').addEventListener('contextmenu', e => e.preventDefault());
  }
  slapp() { this.keys = {}; this.finger = 0; this.nolla(); document.querySelectorAll('#touch .pa').forEach(e => e.classList.remove('pa')); }
  update() {
    const k = this.keys, d = v => Math.abs(v) < .14 ? 0 : Math.sign(v) * (Math.abs(v) - .14) / .86;
    const klamp = v => Math.max(-1, Math.min(1, v));
    this.input.lift = klamp((k.Space || k.KeyR ? 1 : 0) - (k.ShiftLeft || k.ShiftRight || k.KeyF ? 1 : 0) + this.finger);
    this.input.forward = klamp((k.ArrowUp || k.KeyW ? 1 : 0) - (k.ArrowDown || k.KeyS ? 1 : 0) - d(this.spak.y));
    this.input.yaw = klamp((k.ArrowLeft || k.KeyA ? 1 : 0) - (k.ArrowRight || k.KeyD ? 1 : 0) - d(this.spak.x));
  }
}
