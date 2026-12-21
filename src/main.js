import * as THREE from 'three';
import { Helicopter } from './entities/Helicopter.js';
import { Environment, PLATS } from './entities/Environment.js';
import { InputManager } from './systems/InputManager.js';
import { PhysicsSystem } from './systems/PhysicsSystem.js';
import { Uppdragsmotor, UPPDRAG } from './systems/Missions.js';
import { Partiklar } from './systems/Particles.js';
import { Ljud } from './systems/Audio.js';

const $ = id => document.getElementById(id);
const TID = s => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
const STJ = n => '★'.repeat(n) + '☆'.repeat(3 - n);

class FlightSimulator {
  constructor() {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); document.body.prepend(this.renderer.domElement);
    this.scene = new THREE.Scene(); this.camera = new THREE.PerspectiveCamera(65, 1, .3, 2200); this.timer = new THREE.Timer(); this.timer.connect(document);
    this.scene.fog = new THREE.Fog(0xbfe0f2, 260, 1050);
    this.hemi = new THREE.HemisphereLight(0xe4f3ff, 0x8a9468, 1.7); this.sol = new THREE.DirectionalLight(0xfff3d8, 2.3); this.sol.position.set(160, 260, -120); this.scene.add(this.hemi, this.sol);
    this.himmel = new THREE.Mesh(new THREE.SphereGeometry(1500, 24, 14), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false, uniforms: { a: { value: new THREE.Color() }, b: { value: new THREE.Color() } },
      vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying float h;uniform vec3 a;uniform vec3 b;void main(){gl_FragColor=vec4(mix(b,a,smoothstep(0.,.5,h)),1.);\n#include <colorspace_fragment>\n}' })); this.scene.add(this.himmel);
    this.env = new Environment(this.scene); this.heli = new Helicopter(this.scene); this.fysik = new PhysicsSystem(this.env); this.part = new Partiklar(this.scene); this.ljud = new Ljud(); this.inp = new InputManager();
    this.motor = new Uppdragsmotor(this.scene, this.env, this.fysik, this.heli, this.part, this.ljud);
    this.motor.medd = t => this.medd(t); this.motor.onKlar = () => this.klart(); this.inp.paverka = () => { if (this.lage === 'flyg') this.motor.slappVatten(); };
    this.fysik.onHit = (p, vad, tyst) => this.skada(p, vad, tyst);
    this.t = 0; this.rest = 0; this.skak = 0; this.kam = new THREE.Vector3(); this.titta = new THREE.Vector3(); this.hel = 100;
    this.knappar(); this.storlek(); addEventListener('resize', () => this.storlek()); this.natt(false); this.meny();
    this.renderer.setAnimationLoop(() => this.bild());
  }
  storlek() { const w = innerWidth, h = innerHeight; this.renderer.setSize(w, h); this.camera.aspect = w / h; this.camera.fov = w < h ? 78 : 62; this.camera.updateProjectionMatrix(); this.menyskifte(); }
  menyskifte() { const w = innerWidth, h = innerHeight, m = this.lage === 'meny' && w > 760; if (m) this.camera.setViewOffset(w, h, -210, 0, w, h); else this.camera.clearViewOffset(); }
  natt(pa) {
    this.himmel.material.uniforms.a.value.setHex(pa ? 0x060c1e : 0x3f9bdc); this.himmel.material.uniforms.b.value.setHex(pa ? 0x1c2c4a : 0xd3ebf7);
    this.scene.fog.color.setHex(pa ? 0x16223c : 0xc3e2f3); this.scene.fog.near = pa ? 120 : 260; this.scene.fog.far = pa ? 760 : 1050;
    this.hemi.intensity = pa ? .55 : 1.7; this.hemi.color.setHex(pa ? 0x7f9fd8 : 0xe4f3ff); this.sol.intensity = pa ? .35 : 2.3; this.sol.color.setHex(pa ? 0x9db8ff : 0xfff3d8); this.heli.lampa.intensity = pa ? 210 : 0; this.env.natt(pa);
  }

  /* ---------- menyer ---------- */
  sparat() { try { return JSON.parse(localStorage.getItem('helikopter_stjarnor')) || {}; } catch (e) { return {}; } }
  meny() {
    this.lage = 'meny'; this.inp.aktiv = false; this.inp.slapp(); this.motor.rensa(); this.natt(false); this.fysik.reset(0, this.env.mark(0, 0) + 1, 0); this.heli.mesh.visible = true; this.part.p = [];
    const s = this.sparat(), tot = Object.values(s).reduce((a, b) => a + b, 0);
    $('menytext').textContent = tot ? `Du har ${tot} av ${UPPDRAG.length * 3} stjärnor.` : 'Du är ny pilot på räddningsbasen. Klara ett uppdrag för att låsa upp nästa.';
    $('lista').replaceChildren(...UPPDRAG.map((u, i) => {
      const li = document.createElement('li'), b = document.createElement('button'), last = i > 0 && !s[i - 1] && !s[i]; b.className = 'rad'; b.disabled = last;
      b.innerHTML = `<i>${i + 1}</i><div><b></b><span></span></div><em></em>`; b.querySelector('b').textContent = u.namn; b.querySelector('span').textContent = last ? `Klara uppdrag ${i} först` : u.text; b.querySelector('em').textContent = last ? '' : STJ(s[i] || 0); b.querySelector('em').setAttribute('aria-label', `${s[i] || 0} av 3 stjärnor`);
      b.onclick = () => this.starta(i); li.append(b); return li;
    }));
    $('styrning').textContent = this.inp.touch ? 'Vänster tumme styr, höger tumme stiger och sjunker. Släpper du allt stannar helikoptern i luften.' : 'Pilar eller WASD styr. Mellanslag stiger och Shift sjunker. Släpper du allt stannar helikoptern i luften.';
    $('meny').hidden = false; $('ruta').hidden = $('hud').hidden = $('touch').hidden = true; this.menyskifte();
  }
  starta(i) {
    this.ljud.vack(); this.nr = i; this.hel = 100; this.part.p = []; this.inp.slapp(); this.fysik.reset(0, this.env.mark(0, 0) + 1, 0); this.heli.mesh.visible = true; const u = UPPDRAG[i];
    this.natt(!!u?.natt); if (u) this.motor.starta(i); else this.motor.rensa();
    this.visaFlyg(); this.kam.set(0, 12, -20); this.titta.set(0, 3, 0);
    $('uppdragsrad').hidden = !u; $('tid').parentElement.hidden = !u; $('vattenruta').hidden = $('slapp').hidden = !u?.tunna;
    $('hjalp').textContent = 'Pilar styr, mellanslag stiger, Shift sjunker' + (u?.tunna ? ', E släpper vatten' : '');
    this.medd(u ? u.namn : 'Fri flygning');
  }
  visaFlyg() { this.lage = 'flyg'; this.inp.aktiv = true; $('meny').hidden = $('ruta').hidden = true; $('hud').hidden = false; $('touch').hidden = false; $('touch').style.display = this.inp.touch ? '' : 'none'; document.activeElement?.blur(); this.menyskifte(); try { navigator.wakeLock?.request('screen').then(v => { this.vaken = v; }).catch(() => {}); } catch (e) {} }
  ruta(rubrik, stj, text, forst, andra) {
    this.inp.aktiv = false; this.inp.slapp(); this.vaken?.release?.(); $('rubrik').textContent = rubrik; $('stjarnor').hidden = stj == null; if (stj != null) { $('stjarnor').textContent = STJ(stj); $('stjarnor').setAttribute('aria-label', `${stj} av 3 stjärnor`); } $('rutText').textContent = text;
    $('forst').textContent = forst[0]; $('forst').onclick = forst[1]; $('andra').hidden = !andra; if (andra) { $('andra').textContent = andra[0]; $('andra').onclick = andra[1]; }
    $('touch').hidden = $('hud').hidden = true; $('ruta').hidden = false; $('ruta').focus();
  }
  pausa() { if (this.lage !== 'flyg') return; this.lage = 'paus'; this.ruta('Pausat', null, this.motor.u ? this.motor.u.text : 'Fri flygning', ['Fortsätt', () => this.fortsatt()], ['Börja om', () => this.starta(this.nr)]); }
  fortsatt() { if (this.lage !== 'paus') return; this.ljud.vack(); this.visaFlyg(); }
  klart() {
    const u = this.motor.u, t = this.motor.tid, h = Math.round(this.hel), n = t <= u.tid3 && h >= 70 ? 3 : t <= u.tid2 ? 2 : 1, s = this.sparat(), basta = s[this.nr] || 0;
    s[this.nr] = Math.max(basta, n); try { localStorage.setItem('helikopter_stjarnor', JSON.stringify(s)); } catch (e) {}
    this.lage = 'slut'; this.inp.aktiv = false; this.inp.slapp(); this.ljud.seger();
    const tips = n === 3 ? 'Bättre än så blir det inte.' : t <= u.tid3 ? 'För tre stjärnor behöver helikoptern vara minst 70 % hel.' : `Under ${TID(n === 2 ? u.tid3 : u.tid2)} ger ${n === 2 ? 'tre' : 'två'} stjärnor.`, sista = this.nr === UPPDRAG.length - 1;
    setTimeout(() => this.ruta('Uppdrag klart', n, `Tid ${TID(t)}. Helikoptern är ${h} % hel.\n${tips}`, sista ? ['Till uppdragen', () => this.meny()] : ['Nästa uppdrag', () => this.starta(this.nr + 1)], ['Flyg igen', () => this.starta(this.nr)]), 1100);
  }
  misslyckas(rubrik, text) { if (this.lage !== 'flyg') return; this.lage = 'slut'; this.inp.aktiv = false; this.inp.slapp(); setTimeout(() => this.ruta(rubrik, null, text, ['Försök igen', () => this.starta(this.nr)]), 1500); }
  medd(t) { const m = $('medd'); m.textContent = t; m.classList.add('pa'); clearTimeout(this.mt); this.mt = setTimeout(() => m.classList.remove('pa'), 2400); }
  skada(p, vad, tyst) {
    if (this.lage !== 'flyg') return; this.hel -= p; if (!tyst || this.t - (this.sag ?? -9) > 1.5) { this.sag = this.t; if (!tyst) { this.ljud.small(p); this.skak = Math.min(1, .25 + p * .02); this.part.moln(...this.fysik.state.position, 8, [0xffc02e, 0x9aa0a8], 7, .3, .5, { tyngd: 12 }); } this.medd(vad === 'vattnet' ? 'För lågt över vattnet!' : `Du slog i ${vad}`); }
    if (this.hel <= 0) { this.hel = 0; const s = this.fysik.state; s.motor = false; this.heli.mesh.visible = false; this.heli.tunna.visible = false; this.part.moln(...s.position, 90, [0xff7a1a, 0xffc02e, 0x3a3f46, 0x5b5f66], 15, 1.5, 1.3, { vaxer: 1 }); this.ljud.explosion(); this.skak = 1; this.misslyckas('Helikoptern gick sönder', `Du slog i ${vad}. Håll koll på mätaren som visar hur hel den är.`); }
  }
  knappar() {
    const ikon = () => { $('ljud').setAttribute('aria-label', this.ljud.tyst ? 'Slå på ljudet' : 'Stäng av ljudet'); $('ljud').innerHTML = `<svg viewBox="0 0 20 20"><path d="M2 7h4l5-4v14l-5-4H2z"/><path d="${this.ljud.tyst ? 'M13 7l5 6M18 7l-5 6' : 'M13.5 7v6M16.5 5v10'}" stroke="currentColor" stroke-width="2" fill="none"/></svg>`; }; ikon();
    $('ljud').onclick = () => { this.ljud.vaxla(); ikon(); $('ljud').blur(); }; $('paus').onclick = () => this.pausa(); $('fri').onclick = () => this.starta(-1); $('tredje').onclick = () => this.meny();
    addEventListener('keydown', e => { if (e.code === 'KeyP' || e.code === 'Escape') { if (this.lage === 'flyg') this.pausa(); else if (this.lage === 'paus') this.fortsatt(); } if (e.code === 'KeyM' && !e.repeat) $('ljud').click(); });
    addEventListener('blur', () => this.pausa()); document.addEventListener('visibilitychange', () => { if (document.hidden) this.pausa(); });
  }

  /* ---------- spelslinga med fast tidssteg ---------- */
  steg(dt) {
    if (this.lage === 'flyg') { this.inp.update(); this.fysik.update(dt, this.inp.input); if (this.lage === 'flyg') this.motor.update(dt, this.t); const u = this.motor.u; if (this.lage === 'flyg' && u && this.motor.tid > u.max) this.misslyckas('Tiden tog slut', 'Prova att flyga rakare mot den gula stolpen.'); }
    else if (this.lage === 'slut' && this.heli.mesh.visible) this.fysik.update(dt, { lift: 0, forward: 0, yaw: 0 });
  }
  bild() {
    this.timer.update(); const dt = Math.min(this.timer.getDelta(), .1); if (this.lage !== 'paus') { this.t += dt; this.rest += dt; while (this.rest >= 1 / 90) { this.rest -= 1 / 90; this.steg(1 / 90); } this.heli.update(dt, this.fysik.state, this.env, this.t); this.env.update(this.t); this.part.update(dt); }
    this.kamera(dt); if (this.lage === 'flyg') this.hud(); this.ljud.update((this.lage === 'flyg' || this.lage === 'slut') && this.heli.mesh.visible, this.fysik.state); this.renderer.render(this.scene, this.camera);
  }
  kamera(dt) {
    const p = this.fysik.state.position, s = this.fysik.state;
    if (this.lage === 'meny') { const v = this.t * .1 + 2.6; this.camera.position.set(Math.sin(v) * 15, 7, Math.cos(v) * 15); this.camera.lookAt(0, 3, 0); }
    else if (this.lage !== 'paus') {
      const f = Math.min(s.horizontalSpeed / 27, 1), d = 13 + f * 8, k = 1 - Math.exp(-dt * 4.2), mal = new THREE.Vector3(p.x - Math.sin(s.heading) * d, p.y + 5.2 + f * 1.6, p.z - Math.cos(s.heading) * d);
      mal.y = Math.max(mal.y, this.env.mark(mal.x, mal.z) + 3); this.kam.lerp(mal, k); const m = this.env.mark(this.kam.x, this.kam.z) + 1.5; if (this.kam.y < m) this.kam.y = m;
      this.titta.lerp(new THREE.Vector3(p.x + Math.sin(s.heading) * 6, p.y + .8, p.z + Math.cos(s.heading) * 6), 1 - Math.exp(-dt * 9));
      this.camera.position.copy(this.kam); this.skak *= Math.exp(-dt * 5); if (this.skak > .01 && !matchMedia('(prefers-reduced-motion:reduce)').matches) this.camera.position.add(new THREE.Vector3(Math.random() - .5, Math.random() - .5, Math.random() - .5).multiplyScalar(this.skak * 1.6)); this.camera.lookAt(this.titta);
    }
    this.himmel.position.copy(this.camera.position);
  }
  hud() {
    const s = this.fysik.state, p = s.position, m = this.motor.mal(), y = this.env.yta(p.x, p.z, p.y).y;
    $('tid').textContent = TID(this.motor.u ? this.motor.tid : 0); $('hojd').textContent = Math.max(0, Math.round(p.y - 1 - y)); $('fart').textContent = Math.round(s.horizontalSpeed * 3.6); $('hel').textContent = Math.round(this.hel); $('helruta').classList.toggle('lag', this.hel < 35); $('vatten').textContent = this.motor.vatten; $('mal').textContent = this.motor.text();
    $('pil').hidden = !m; if (m) { const v = Math.atan2(m.x - p.x, m.z - p.z) - s.heading, d = Math.hypot(m.x - p.x, m.z - p.z), dy = Math.round(m.y - (p.y - 1)); $('pil').style.transform = `rotate(${-v}rad)`; $('avstand').textContent = `${Math.round(d)} m bort` + (Math.abs(dy) > 5 ? `, ${Math.abs(dy)} m ${dy > 0 ? 'högre' : 'lägre'}` : ''); } else $('avstand').textContent = '';
  }
}
try { const spel = new FlightSimulator(); if (location.hash === '#test') window.spel = Object.assign(spel, { PLATS, UPPDRAG }); } catch (e) { console.error(e); $('meny').hidden = true; $('felwebgl').hidden = false; }
