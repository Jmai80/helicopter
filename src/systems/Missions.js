import * as THREE from 'three';
import { PLATS, VATTEN } from '../entities/Environment.js';

const P = PLATS;
/* Uppdragen. Lägg till ett nytt genom att skriva en rad till i listan.
   tid3 och tid2 är gränserna i sekunder för tre och två stjärnor, max är när tiden tar slut.
   Steg:  lyft (hojd) · landa (mal) · ringar (lista) · vinscha (lista) · slack (lista) */
const mal = {
  bas: { x: 0, z: 0, r: 9 }, hoghus: { x: P.hoghus.x + 4, z: P.hoghus.z, r: 9 }, sjukhus: { x: P.sjukhus.x, z: P.sjukhus.z, r: 9 },
  topp: { x: P.topp.x, z: P.topp.z, r: 11 }, fyr: { x: P.fyr.x - 3, z: P.fyr.z - 3, r: 9 }, by: { x: P.by.x, z: P.by.z, r: 9 },
};
export const UPPDRAG = [
  { namn: 'Första flygningen', text: 'Lyft från basen och landa mjukt på höghusets tak.', max: 240, tid3: 40, tid2: 75,
    steg: [{ typ: 'lyft', hojd: 20, text: 'Lyft till 20 meter' }, { typ: 'landa', mal: mal.hoghus, text: 'Landa på höghusets tak' }] },
  { namn: 'Flygprovet', text: 'Flyg genom tio ringar över staden, sjön och bergen.', max: 300, tid3: 85, tid2: 125,
    steg: [{ typ: 'ringar', text: 'Flyg genom ringarna', lista: [[0, 22, 60], [-60, 34, 95], [-115, 48, 128], [-125, 52, 225], [-40, 48, 290], [45, 84, 300], [150, 60, 260], [225, 30, 165], [215, 14, 60], [110, 24, 10]] }, { typ: 'landa', mal: mal.bas, text: 'Landa på basen' }] },
  { namn: 'Fjällräddningen', text: 'En vandrare har skadat foten uppe på berget. Hämta henne och flyg till sjukhuset.', max: 360, tid3: 75, tid2: 120,
    steg: [{ typ: 'landa', mal: mal.topp, text: 'Landa vid stugan på berget', folk: [5, 7], klart: 'Vandraren är ombord' }, { typ: 'landa', mal: mal.sjukhus, text: 'Flyg henne till sjukhusets tak' }] },
  { namn: 'Skogsbranden', text: 'Fyll tunnan i sjön och släck fem bränder i skogen.', max: 480, tid3: 165, tid2: 250, tunna: true,
    steg: [{ typ: 'slack', text: 'Släck bränderna', lista: [[10, -205], [62, -228], [-18, -252], [40, -275], [88, -285]] }, { typ: 'landa', mal: mal.bas, text: 'Bra jobbat! Landa på basen' }] },
  { namn: 'Sjöräddningen', text: 'En båt har sjunkit och det blåser hårt. Vinscha upp tre personer ur sjön.', max: 330, tid3: 105, tid2: 160, vind: [4.5, -3],
    steg: [{ typ: 'vinscha', text: 'Sväva stilla över personen', lista: [[190, 20], [255, 5], [205, 130]] }, { typ: 'landa', mal: mal.sjukhus, text: 'Flyg alla till sjukhuset' }] },
  { namn: 'Nattflygningen', text: 'Hämta medicin i byn och flyg den till fyrvaktaren, mitt i natten och i byig vind.', max: 420, tid3: 125, tid2: 185, vind: [-5, 3], natt: true,
    steg: [{ typ: 'landa', mal: mal.by, text: 'Hämta medicinen i byn', klart: 'Medicinen är lastad' }, { typ: 'landa', mal: mal.fyr, text: 'Landa på ön vid fyren', klart: 'Fyrvaktaren har fått sin medicin' }, { typ: 'landa', mal: mal.bas, text: 'Flyg hem till basen' }] },
];

const VINSCH_TID = 3, FYLL_TID = 2.2, LADDNINGAR = 3;

export class Uppdragsmotor {
  constructor(scene, env, fysik, heli, part, ljud) {
    Object.assign(this, { env, fysik, heli, part, ljud }); this.grupp = new THREE.Group(); scene.add(this.grupp);
    this.stolpe = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 1, 32, 1, true).translate(0, .5, 0), new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, opacity: .3, side: THREE.DoubleSide, depthWrite: false, fog: false })); scene.add(this.stolpe); this.stolpe.visible = false;
    this.medd = () => {}; this.onKlar = () => {};
  }
  rensa() { this.grupp.clear(); this.stolpe.visible = false; this.heli.tunna.visible = false; this.heli.linlangd = 0; this.u = null; }
  starta(i) {
    this.rensa(); this.u = UPPDRAG[i]; this.i = 0; this.tid = 0; this.vatten = 0; this.fyll = 0; this.ombord = 0; this.heli.tunna.visible = !!this.u.tunna; this.heli.vattenyta.visible = false; this.borjaSteg();
  }
  get steg() { return this.u?.steg[this.i]; }
  figur(x, y, z, farg = 0xff6a1a) {
    const g = new THREE.Group(), m = f => new THREE.MeshLambertMaterial({ color: f });
    const kropp = new THREE.Mesh(new THREE.CapsuleGeometry(.35, .8, 3, 8), m(farg)); kropp.position.y = .9; const huvud = new THREE.Mesh(new THREE.SphereGeometry(.3, 10, 8), m(0xf0c39a)); huvud.position.y = 1.85;
    const arm = new THREE.Mesh(new THREE.CapsuleGeometry(.11, .7, 2, 6).translate(0, .4, 0), m(farg)); arm.position.set(.4, 1.3, 0); g.add(kropp, huvud, arm); g.arm = arm; g.position.set(x, y, z); g.scale.setScalar(1.35); this.grupp.add(g); return g;
  }
  borjaSteg() {
    const s = this.steg; this.kvar = []; this.halla = 0; this.folk = null; this.stolpe.visible = false;
    if (s.folk) this.folk = this.figur(s.mal.x + s.folk[0], this.env.mark(s.mal.x + s.folk[0], s.mal.z + s.folk[1]), s.mal.z + s.folk[1]);
    if (s.typ === 'ringar') this.kvar = s.lista.map(([x, y, z], i, a) => {
      const m = new THREE.Mesh(new THREE.TorusGeometry(8, .7, 8, 28), new THREE.MeshBasicMaterial({ color: 0xffd400, transparent: true, fog: false })); m.position.set(x, y, z);
      const n = a[i + 1] ?? [0, y, 0], f = a[i - 1] ?? [0, y, 0]; m.lookAt(x + n[0] - f[0], y, z + n[2] - f[2]); this.grupp.add(m); return { x, y, z, m };
    });
    if (s.typ === 'vinscha') this.kvar = s.lista.map(([x, z]) => { const m = this.figur(x, VATTEN - .9, z), ring = new THREE.Mesh(new THREE.TorusGeometry(.8, .24, 8, 16).rotateX(Math.PI / 2), new THREE.MeshLambertMaterial({ color: 0xffffff })); ring.position.y = 1; m.add(ring); return { x, z, y: VATTEN, m }; });
    if (s.typ === 'slack') this.kvar = s.lista.map(([x, z]) => {
      const m = new THREE.Group(), y = this.env.mark(x, z); m.position.set(x, y, z);
      for (let i = 0; i < 7; i++) { const l = new THREE.Mesh(new THREE.ConeGeometry(1.7, 6 + (i % 3) * 2.5, 5).translate(0, 3, 0), new THREE.MeshBasicMaterial({ color: i % 2 ? 0xff7a1a : 0xffc02e })); l.position.set(Math.cos(i * 2.4) * (i ? 3 : 0), 0, Math.sin(i * 2.4) * (i ? 3 : 0)); m.add(l); }
      this.grupp.add(m); return { x, y, z, m, rok: 0 };
    });
  }
  nasta(text) { this.ljud.klart(); if (text) this.medd(text); this.i++; if (this.i >= this.u.steg.length) { this.stolpe.visible = false; const t = this.tid; this.onKlar(t); } else this.borjaSteg(); }

  /** Dit pilen pekar just nu */
  mal() {
    const s = this.steg; if (!s) return null; const p = this.fysik.state.position;
    if (s.typ === 'lyft') return null;
    if (s.typ === 'landa') return { x: s.mal.x, z: s.mal.z, y: this.env.yta(s.mal.x, s.mal.z).y };
    if (s.typ === 'ringar') return this.kvar[0];
    if (s.typ === 'slack' && !this.vatten) return { x: P.sjo.x - 65, z: P.sjo.z - 45, y: VATTEN + 7, sjo: true };
    return [...this.kvar].sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
  }
  text() {
    const s = this.steg; if (!s) return '';
    if (s.typ === 'ringar') return `${s.text}, ${this.kvar.length} kvar`;
    if (s.typ === 'vinscha') return this.halla > 0 ? 'Håll still, vinschen går' : `${s.text}, ${this.kvar.length} kvar`;
    if (s.typ === 'slack') return this.fyll > 0 ? 'Tunnan fylls' : !this.vatten ? 'Sväva lågt över sjön och fyll tunnan' : `Släpp vatten över elden, ${this.kvar.length} kvar`;
    return s.text;
  }
  slappVatten() {
    if (!this.u?.tunna || !this.vatten || this.steg?.typ !== 'slack') return; this.vatten--; this.heli.vattenyta.visible = this.vatten > 0; this.ljud.plask();
    const s = this.fysik.state, p = this.heli.tunna.position, h = Math.max(1, p.y - this.env.yta(p.x, p.z, p.y).y), t = Math.sqrt(2 * h / 22), x = p.x + s.velocity.x * t * .8, z = p.z + s.velocity.z * t * .8;
    for (let i = 0; i < 46; i++) this.part.ny(p.x + (Math.random() - .5) * 2, p.y, p.z + (Math.random() - .5) * 2, s.velocity.x * .8 + (Math.random() - .5) * 9 / t, -Math.random() * 3, s.velocity.z * .8 + (Math.random() - .5) * 9 / t, t + .1, .35 + Math.random() * .4, Math.random() < .5 ? 0x4bb7e8 : 0xc9ecfb, { tyngd: 22 });
    this.vantar = { x, z, t };
  }
  update(dt, tid) {
    const s = this.steg; if (!s) return; this.tid += dt;
    const st = this.fysik.state, p = st.position, m = this.mal();
    if (this.u.vind) { const by = .7 + .5 * Math.sin(tid * .5) + .25 * Math.sin(tid * 1.7); this.fysik.wind.set(this.u.vind[0] * by, 0, this.u.vind[1] * by); }
    // lysande stolpe över målet
    this.stolpe.visible = !!m && s.typ !== 'ringar'; if (this.stolpe.visible) { const r = s.typ === 'landa' ? s.mal.r : m.sjo ? 16 : 6; this.stolpe.position.set(m.x, m.y, m.z); this.stolpe.scale.set(r, m.sjo ? 30 : 70, r); this.stolpe.material.opacity = (.2 + .08 * Math.sin(tid * 3.5)) * Math.min(1, .3 + Math.max(0, Math.hypot(m.x - p.x, m.z - p.z) - r) / 45);   // blek på nära håll, så att den inte skymmer this.stolpe.material.color.setHex(m.sjo ? 0x52c7ff : 0xffd400); }
    if (this.folk) this.folk.arm.rotation.z = Math.sin(tid * 9) * .5 - .3;

    if (s.typ === 'lyft') { if (p.y - this.fysik.config.foot - this.env.yta(p.x, p.z, p.y).y > s.hojd) this.nasta('Snyggt! Följ den gula pilen'); }
    else if (s.typ === 'landa') {
      const inne = Math.hypot(p.x - s.mal.x, p.z - s.mal.z) < s.mal.r && st.grounded && Math.abs(p.y - 1 - m.y) < 1.5;
      this.halla = inne ? this.halla + dt : 0; if (this.halla > .9) { this.folk?.removeFromParent(); this.nasta(s.klart); }
    }
    else if (s.typ === 'ringar') {
      this.kvar.forEach((r, i) => { r.m.material.opacity = i ? .32 : 1; r.m.material.color.setHex(i ? 0xffffff : 0xffd400); r.m.scale.setScalar(i ? 1 : 1 + .05 * Math.sin(tid * 6)); });
      const r = this.kvar[0]; if (Math.hypot(p.x - r.x, p.y - r.y, p.z - r.z) < 8.5) { r.m.removeFromParent(); this.kvar.shift(); if (!this.kvar.length) this.nasta('Alla ringar tagna'); else this.ljud.ton(700, 1200, .15); }
    }
    else if (s.typ === 'vinscha') {
      for (const k of this.kvar) { k.m.position.y = VATTEN - .9 + Math.sin(tid * 1.8 + k.x) * .25; k.m.arm.rotation.z = Math.sin(tid * 8 + k.x) * .6 - .3; }
      const h = p.y - VATTEN, inne = Math.hypot(p.x - m.x, p.z - m.z) < 6 && h > 3 && h < 17;
      this.halla = inne ? this.halla + dt : Math.max(0, this.halla - dt * 2); this.heli.linlangd = this.halla > 0 ? (h - 1.5) * Math.min(1, this.halla * 1.4) : 0;
      if (this.halla > VINSCH_TID * .5) m.m.position.y = VATTEN - .9 + (h - 1) * (this.halla - VINSCH_TID * .5) / (VINSCH_TID * .5);
      if (this.halla >= VINSCH_TID) { m.m.removeFromParent(); this.kvar = this.kvar.filter(k => k !== m); this.halla = 0; this.heli.linlangd = 0; this.ombord++; if (!this.kvar.length) this.nasta('Alla är ombord'); else { this.ljud.klart(); this.medd(`${this.ombord} av ${s.lista.length} räddade`); } }
    }
    else if (s.typ === 'slack') {
      for (const k of this.kvar) { k.m.children.forEach((l, i) => l.scale.setScalar(.8 + .3 * Math.sin(tid * 11 + i * 2 + k.x))); if ((k.rok -= dt) < 0) { k.rok = .28; this.part.ny(k.x + (Math.random() - .5) * 4, k.y + 9, k.z + (Math.random() - .5) * 4, 1.5, 7, .6, 5, 1.6, Math.random() < .5 ? 0x5b5f66 : 0x787c84, { vaxer: 1.6 }); } }
      const y = this.env.yta(p.x, p.z, p.y);
      if (!this.vatten && y.typ === 'vatten' && p.y - VATTEN < 10 && st.horizontalSpeed < 9) { this.fyll += dt; if (Math.random() < .4) this.part.moln(this.heli.tunna.position.x, VATTEN, this.heli.tunna.position.z, 1, [0xc9ecfb], 4, .4, .5, { tyngd: 9 }); if (this.fyll > FYLL_TID) { this.vatten = LADDNINGAR; this.fyll = 0; this.heli.vattenyta.visible = true; this.ljud.klart(); this.medd('Tunnan räcker till tre släpp'); } } else this.fyll = 0;
      if (this.vantar && (this.vantar.t -= dt) <= 0) {
        const v = this.vantar; this.vantar = null; const traff = this.kvar.filter(k => Math.hypot(k.x - v.x, k.z - v.z) < 15);
        for (const k of traff) { k.m.removeFromParent(); this.part.moln(k.x, k.y + 3, k.z, 22, [0xffffff, 0xdfe7ee], 7, 1.8, 1.6, { vaxer: 1 }); }
        this.kvar = this.kvar.filter(k => !traff.includes(k));
        if (!this.kvar.length) this.nasta('Alla bränder är släckta'); else if (traff.length) { this.ljud.klart(); this.medd('Släckt!'); } else this.medd('Miss! Släpp när du är rakt ovanför');
      }
    }
  }
}
