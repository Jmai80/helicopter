import * as THREE from 'three';
/* Små klumpar för rök, eld, vatten och explosioner. En enda ritning för alla. */
export class Partiklar {
  constructor(scene, antal = 420) {
    this.m = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 0), new THREE.MeshBasicMaterial(), antal); this.m.frustumCulled = false; this.p = []; this.antal = antal; this.mx = new THREE.Matrix4(); this.c = new THREE.Color();
    this.m.setColorAt(0, this.c); this.m.count = 0; scene.add(this.m);
  }
  ny(x, y, z, vx, vy, vz, liv, storlek, farg, { tyngd = 0, vaxer = 0 } = {}) { if (this.p.length < this.antal) this.p.push({ x, y, z, vx, vy, vz, liv, tot: liv, s: storlek, farg, tyngd, vaxer }); }
  moln(x, y, z, n, farger, kraft, storlek, liv, extra) { for (let i = 0; i < n; i++) { const r = () => (Math.random() - .5) * 2 * kraft; this.ny(x, y, z, r(), Math.abs(r()), r(), liv * (.5 + Math.random()), storlek * (.5 + Math.random()), farger[Math.floor(Math.random() * farger.length)], extra); } }
  update(dt) {
    this.p = this.p.filter(p => (p.liv -= dt) > 0);
    this.p.forEach((p, i) => { p.vy -= p.tyngd * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; const a = p.liv / p.tot, s = p.s * Math.min(1, a * 2.2) * (1 + (1 - a) * p.vaxer); this.m.setMatrixAt(i, this.mx.makeScale(s, s, s).setPosition(p.x, p.y, p.z)); this.m.setColorAt(i, this.c.setHex(p.farg)); });
    this.m.count = this.p.length; this.m.instanceMatrix.needsUpdate = true; this.m.instanceColor.needsUpdate = true;
  }
}
