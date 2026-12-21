import * as THREE from 'three';

/* Världen: 1200 x 1200 meter med fasta platser, så att uppdragen kan planeras.
   Startriktningen är +z. Från förarplatsen ligger då +x till vänster. */
export const PLATS = {
  bas:      { x: 0,    z: 0 },
  hoghus:   { x: -150, z: 170, y: 60 },
  sjukhus:  { x: -80,  z: 120, y: 22 },
  sjo:      { x: 235,  z: 60,  r: 130 },
  fyr:      { x: 262,  z: 92 },
  topp:     { x: 60,   z: 345 },
  skog:     { x: 30,   z: -245 },
  by:       { x: -290, z: -30 },
};
export const VATTEN = -1;
const STORLEK = 1200, N = 150, CELL = STORLEK / N, HALV = STORLEK / 2;

/* Samma slumptal varje gång, så att världen alltid ser likadan ut */
function slumpFran(fro) {
  return () => { fro = (fro + 0x6D2B79F5) | 0; let t = Math.imul(fro ^ (fro >>> 15), 1 | fro); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const mjuk = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const blanda = (a, b, t) => a + (b - a) * t;

const BERG = [[95, 440, 125, 72], [-45, 480, 105, 62], [215, 430, 88, 58], [-300, 390, 80, 70], [400, 330, 95, 75], [-430, 120, 70, 70], [380, -260, 75, 80], [-260, -390, 70, 80]];
// Plana ytor: x, z, radie, höjd
const PLANA = [[0, 0, 46, 1.5], [PLATS.topp.x, PLATS.topp.z, 17, 58], [-125, 165, 105, 1.5], [PLATS.by.x, PLATS.by.z, 60, 2.5]];

function hojdFunktion(x, z) {
  const brus = Math.sin(x * .021 + 1) * Math.cos(z * .017) * 2.4 + Math.sin(x * .05 + z * .043) * 1.1;
  let h = 4 + brus;
  for (const [bx, bz, a, s] of BERG) {
    const d = Math.hypot(x - bx, z - bz), v = Math.atan2(z - bz, x - bx);
    h += a * Math.exp(-(d * d) / (2 * s * s * (1 + .16 * Math.sin(v * 5 + bx)))) * (1 + .07 * Math.sin(x * .11) * Math.cos(z * .13));
  }
  h += 75 * mjuk(480, 610, Math.hypot(x, z) + Math.sin(Math.atan2(z, x) * 9) * 25);
  for (const [px, pz, r, y] of PLANA) h = blanda(y, h, mjuk(r, r * 1.75 + 8, Math.hypot(x - px, z - pz)));
  const s = PLATS.sjo;
  h = blanda(-9, h, mjuk(s.r * .82, s.r * 1.12, Math.hypot(x - s.x, z - s.z) + Math.sin(Math.atan2(z - s.z, x - s.x) * 4) * 10));
  h = blanda(2, h, mjuk(20, 34, Math.hypot(x - PLATS.fyr.x, z - PLATS.fyr.z)));
  return h;
}

export class Environment {
  constructor(scene) {
    this.scene = scene;
    this.lador = [];                 // hus: { minX, maxX, minZ, maxZ, topp }
    this.trad = new Map();           // träd i rutor om 16 m, för snabba krockar
    this.fonster = [];               // material som lyser på natten
    this.slump = slumpFran(7);
    this.byggMark(); this.byggVatten(); this.byggStad(); this.byggBy(); this.byggFyr(); this.byggBas(); this.byggTopp(); this.byggTrad();
  }

  /* ---------- mark ---------- */
  byggMark() {
    const h = this.hojder = new Float32Array((N + 1) * (N + 1));
    for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) h[j * (N + 1) + i] = hojdFunktion(i * CELL - HALV, j * CELL - HALV);
    const pos = new Float32Array(N * N * 18), farg = new Float32Array(N * N * 18), c = new THREE.Color();
    let k = 0;
    const P = (i, j) => [i * CELL - HALV, h[j * (N + 1) + i], j * CELL - HALV];
    const tri = (a, b, d) => {
      const my = (a[1] + b[1] + d[1]) / 3, lut = Math.max(a[1], b[1], d[1]) - Math.min(a[1], b[1], d[1]), v = this.slump() * .05;
      if (my < .4) c.setHex(0xd9c58c); else if (my > 92 - lut) c.setHex(0xf4f8fc); else if (lut > 6.2 || my > 62) c.setHex(0x8b8f98); else if (my > 34) c.setHex(0x7d9a5c); else c.setHex(0x6fae4e);
      c.offsetHSL(0, 0, v - .025);
      for (const p of [a, b, d]) { pos.set(p, k); farg[k] = c.r; farg[k + 1] = c.g; farg[k + 2] = c.b; k += 3; }
    };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = P(i, j), b = P(i + 1, j), d = P(i, j + 1), e = P(i + 1, j + 1); tri(a, d, b); tri(b, d, e); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(farg, 3)); geo.computeVertexNormals();
    this.scene.add(new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ vertexColors: true })));
  }

  /** Markens höjd, exakt samma trianglar som syns */
  mark(x, z) {
    const u = Math.min(N - .001, Math.max(0, (x + HALV) / CELL)), v = Math.min(N - .001, Math.max(0, (z + HALV) / CELL));
    const i = Math.floor(u), j = Math.floor(v), fx = u - i, fz = v - j, r = N + 1, h = this.hojder;
    const a = h[j * r + i], b = h[j * r + i + 1], d = h[(j + 1) * r + i], e = h[(j + 1) * r + i + 1];
    return fx + fz <= 1 ? a + (b - a) * fx + (d - a) * fz : e + (d - e) * (1 - fx) + (b - e) * (1 - fz);
  }

  /** Det man står på (eller svävar över) i punkten: mark, vatten eller hustak */
  yta(x, z, y = 1e9) {
    const m = this.mark(x, z);
    let ut = m < VATTEN ? { y: VATTEN, typ: 'vatten' } : { y: m, typ: 'mark' };
    for (const l of this.lador) if (x > l.minX && x < l.maxX && z > l.minZ && z < l.maxZ && l.topp > ut.y && y > l.topp - 1.5) ut = { y: l.topp, typ: 'tak' };
    return ut;
  }
  lutning(x, z) { return Math.hypot(this.mark(x + 2, z) - this.mark(x - 2, z), this.mark(x, z + 2) - this.mark(x, z - 2)) / 4; }

  byggVatten() {
    const s = PLATS.sjo;
    const m = new THREE.Mesh(new THREE.CircleGeometry(s.r * 1.25, 48), new THREE.MeshPhongMaterial({ color: 0x2b8fc4, specular: 0x99ddff, shininess: 90, transparent: true, opacity: .86 }));
    m.rotation.x = -Math.PI / 2; m.position.set(s.x, VATTEN, s.z); this.scene.add(m);
  }

  /* ---------- hus ---------- */
  fonsterMaterial(farg) {
    const rita = natt => {
      const c = document.createElement('canvas'); c.width = c.height = 64; const g = c.getContext('2d');
      g.fillStyle = natt ? '#000' : '#fff'; g.fillRect(0, 0, 64, 64);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { g.fillStyle = natt ? ((i * 3 + j * 5) % 4 < 2 ? '#ffd98a' : '#000') : '#5d7f9c'; g.fillRect(i * 16 + 4, j * 16 + 3, 8, 10); }
      const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
    };
    this.tex ??= [rita(false), rita(true)];
    const m = new THREE.MeshLambertMaterial({ color: farg, map: this.tex[0], emissive: 0xffffff, emissiveMap: this.tex[1], emissiveIntensity: 0 });
    this.fonster.push(m); return m;
  }
  hus(x, z, b, d, h, farg, { fonster = true, botten = null } = {}) {
    const y0 = botten ?? this.mark(x, z), geo = new THREE.BoxGeometry(b, h + 4, d), uv = geo.attributes.uv;
    for (let i = 0; i < 16; i++) uv.setXY(i, uv.getX(i) * Math.max(1, Math.round((i < 8 ? d : b) / 10)), uv.getY(i) * Math.max(1, Math.round(h / 13)));
    const tak = new THREE.MeshLambertMaterial({ color: new THREE.Color(farg).multiplyScalar(.72) }), v = fonster ? this.fonsterMaterial(farg) : new THREE.MeshLambertMaterial({ color: farg });
    const m = new THREE.Mesh(geo, [v, v, tak, tak, v, v]); m.position.set(x, y0 + h / 2 - 2, z); this.scene.add(m);
    this.lador.push({ minX: x - b / 2, maxX: x + b / 2, minZ: z - d / 2, maxZ: z + d / 2, topp: y0 + h });
    return m;
  }
  platta(x, z, y, r = 6.5) {
    const g = new THREE.Group(), mat = f => new THREE.MeshLambertMaterial({ color: f });
    const skiva = (geo, f, dy) => { const m = new THREE.Mesh(geo, mat(f)); m.rotation.x = -Math.PI / 2; m.position.y = dy; g.add(m); return m; };
    skiva(new THREE.CircleGeometry(r, 36), 0x3f4650, .06); skiva(new THREE.RingGeometry(r * .8, r * .9, 36), 0xffffff, .1);
    for (const s of [-1, 1]) skiva(new THREE.PlaneGeometry(r * .16, r * .9), 0xffd400, .1).position.x = s * r * .3;
    skiva(new THREE.PlaneGeometry(r * .6, r * .16), 0xffd400, .11);
    g.position.set(x, y, z); this.scene.add(g);
  }
  byggStad() {
    const H = PLATS.hoghus, S = PLATS.sjukhus, farger = [0xd8dde3, 0xe5c9a8, 0xb9c7d6, 0xcf9c86, 0xeadfc8, 0x9fb3bf];
    // Höghuset: toppvåningen står i ena änden, så att taket går att landa på
    const y0 = this.mark(H.x, H.z);
    this.hus(H.x, H.z, 26, 22, H.y - y0, 0xa9bccd);
    this.hus(H.x - 9, H.z, 7, 20, H.y + 16 - y0, 0x8ba3b8);
    const antenn = new THREE.Mesh(new THREE.CylinderGeometry(.2, .3, 14, 6), new THREE.MeshLambertMaterial({ color: 0xd8443c })); antenn.position.set(H.x - 9, H.y + 23, H.z); this.scene.add(antenn);
    H.px = H.x + 4; this.platta(H.px, H.z, H.y);
    // Sjukhuset
    this.hus(S.x, S.z, 34, 22, S.y - this.mark(S.x, S.z), 0xf3f5f7); this.platta(S.x, S.z, S.y);
    const kors = new THREE.MeshBasicMaterial({ color: 0xe03c31 });
    for (const sida of [-1, 1]) for (const [b, h] of [[7, 2.2], [2.2, 7]]) { const k = new THREE.Mesh(new THREE.BoxGeometry(b, h, .4), kors); k.position.set(S.x, S.y - 7, S.z + sida * 11.2); this.scene.add(k); }
    for (let i = -3; i <= 3; i++) for (let j = -2; j <= 2; j++) {
      const x = -140 + i * 29 + (this.slump() - .5) * 6, z = 168 + j * 32 + (this.slump() - .5) * 6;
      if (Math.hypot(x - H.x, z - H.z) < 36 || Math.hypot(x - S.x, z - S.z) < 36) continue;
      this.hus(x, z, 13 + this.slump() * 7, 13 + this.slump() * 7, 9 + this.slump() * 27, farger[Math.floor(this.slump() * 6)]);
    }
  }
  stuga(x, z, farg, rot = 0) {
    const y = this.mark(x, z); this.hus(x, z, 8, 7, 5, farg, { fonster: false });
    const tak = new THREE.Mesh(new THREE.ConeGeometry(6.6, 3.4, 4), new THREE.MeshLambertMaterial({ color: 0x4a4e57, flatShading: true })); tak.rotation.y = Math.PI / 4 + rot; tak.position.set(x, y + 6.6, z); this.scene.add(tak);
    this.lador.at(-1).topp = y + 8;
  }
  byggBy() {
    const b = PLATS.by; this.platta(b.x, b.z, this.mark(b.x, b.z));
    for (const [dx, dz] of [[-34, 20], [-20, 40], [6, 44], [32, 34], [44, 8], [36, -24], [8, -42], [-24, -36]]) this.stuga(b.x + dx, b.z + dz, dx > 20 ? 0xe9c46a : 0xb5382f);
  }
  byggFyr() {
    const f = PLATS.fyr, x = f.x + 13, z = f.z + 8, y = this.mark(x, z);
    for (let i = 0; i < 5; i++) { const m = new THREE.Mesh(new THREE.CylinderGeometry(2.7 - i * .28, 2.95 - i * .28, 5, 12), new THREE.MeshLambertMaterial({ color: i % 2 ? 0xffffff : 0xd8362c })); m.position.set(x, y + 2.5 + i * 5, z); this.scene.add(m); }
    this.lykta = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.3, 2.4, 10), new THREE.MeshBasicMaterial({ color: 0xfff2b0 })); this.lykta.position.set(x, y + 26.2, z); this.scene.add(this.lykta);
    this.kagla = new THREE.Mesh(new THREE.ConeGeometry(9, 110, 16, 1, true).translate(0, -55, 0).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: 0xfff2b0, transparent: true, opacity: .13, depthWrite: false, side: THREE.DoubleSide })); this.kagla.position.copy(this.lykta.position); this.kagla.visible = false; this.scene.add(this.kagla);
    this.lador.push({ minX: x - 2.5, maxX: x + 2.5, minZ: z - 2.5, maxZ: z + 2.5, topp: y + 28 });
    this.platta(f.x - 3, f.z - 3, this.mark(f.x - 3, f.z - 3)); f.px = f.x - 3; f.pz = f.z - 3;
  }
  byggBas() {
    this.platta(0, 0, this.mark(0, 0), 8);
    this.hus(26, -14, 20, 16, 9, 0xdfe5ea, { fonster: false }); this.hus(-24, -18, 8, 8, 14, 0xd9b48f);
    const m = new THREE.Mesh(new THREE.BoxGeometry(12, 6.5, .3), new THREE.MeshLambertMaterial({ color: 0x55606e })); m.position.set(26, this.mark(26, -14) + 3.2, -5.9); this.scene.add(m);
  }
  byggTopp() { const t = PLATS.topp; this.stuga(t.x - 10, t.z + 9, 0x7a5233); }

  byggTrad() {
    const lista = [], prov = (x, z) => {
      const h = this.mark(x, z);
      if (h < 1.2 || h > 66 || this.lutning(x, z) > .95) return;
      for (const [px, pz, r] of PLANA) if (Math.hypot(x - px, z - pz) < r + 3) return;
      if (Math.hypot(x - PLATS.fyr.x, z - PLATS.fyr.z) < 26) return;
      lista.push([x, h, z, .8 + this.slump() * .8]);
    };
    for (let i = 0; i < 1500; i++) prov((this.slump() - .5) * 1100, (this.slump() - .5) * 1100);
    for (let i = 0; i < 520; i++) { const v = this.slump() * 7, r = Math.sqrt(this.slump()) * 115; prov(PLATS.skog.x + Math.cos(v) * r, PLATS.skog.z + Math.sin(v) * r); }
    const krona = new THREE.InstancedMesh(new THREE.ConeGeometry(2.3, 7, 6).translate(0, 5, 0), new THREE.MeshLambertMaterial({ flatShading: true }), lista.length);
    const stam = new THREE.InstancedMesh(new THREE.CylinderGeometry(.35, .45, 2, 5).translate(0, .8, 0), new THREE.MeshLambertMaterial({ color: 0x74512f }), lista.length);
    const m = new THREE.Matrix4(), c = new THREE.Color();
    lista.forEach(([x, y, z, s], i) => {
      m.makeScale(s, s, s).setPosition(x, y, z); krona.setMatrixAt(i, m); stam.setMatrixAt(i, m);
      krona.setColorAt(i, c.setHSL(.33 + this.slump() * .06, .42, .25 + this.slump() * .1));
      const k = Math.floor(x / 16) + ',' + Math.floor(z / 16); if (!this.trad.has(k)) this.trad.set(k, []); this.trad.get(k).push([x, y + 8.5 * s, z, 1.5 * s]);
    });
    this.scene.add(krona, stam);
  }
  /** Nuddar punkten en trädkrona? */
  itrad(x, y, z) {
    const a = Math.floor(x / 16), b = Math.floor(z / 16);
    for (let i = a - 1; i <= a + 1; i++) for (let j = b - 1; j <= b + 1; j++) for (const t of this.trad.get(i + ',' + j) ?? []) if (y < t[1] && Math.hypot(x - t[0], z - t[2]) < t[3] + 1) return true;
    return false;
  }
  natt(pa) { for (const m of this.fonster) m.emissiveIntensity = pa ? .95 : 0; this.kagla.visible = pa; }
  update(t) { this.kagla.rotation.y = t * .7; }
}
