import * as THREE from 'three';

/* Flygkänslan. Släpper man spakarna håller helikoptern höjden och glider till stopp. */
export class PhysicsSystem {
  constructor(env) {
    this.env = env;
    this.config = {
      climb: 12, sink: 10,      // m/s med full spak uppåt och nedåt
      liftRate: 2.2,            // hur snabbt den svarar i höjdled
      forwardAccel: 17, backAccel: 9,
      drag: .6, brake: 2.6,     // luftmotstånd och broms
      yawRate: 1.6, bank: .38, pitchTilt: .3,
      softLanding: 3.4,         // m/s, hårdare än så ger skador
      foot: 1,                  // avstånd från mitten till medarna
    };
    this.state = { position: new THREE.Vector3(), velocity: new THREE.Vector3(), rotation: { x: 0, y: 0, z: 0 }, heading: 0, horizontalSpeed: 0, verticalSpeed: 0, throttle: 0, grounded: true, motor: true };
    this.wind = new THREE.Vector3();
    this.onHit = () => {};      // (skada i procent, vad man slog i)
    this.tradVila = 0;
  }
  reset(x, y, z, heading = 0) {
    const s = this.state; s.position.set(x, y, z); s.velocity.set(0, 0, 0); s.heading = heading; Object.assign(s.rotation, { x: 0, y: heading, z: 0 });
    s.grounded = true; s.motor = true; s.horizontalSpeed = s.verticalSpeed = s.throttle = 0; this.wind.set(0, 0, 0); this.yaw = 0;
  }
  update(dt, input) {
    const c = this.config, s = this.state, p = s.position, v = s.velocity;
    this.yaw = (this.yaw ?? 0) + (input.yaw - (this.yaw ?? 0)) * Math.min(1, dt * 7);
    if (!s.grounded || input.lift > 0) s.heading += this.yaw * c.yawRate * dt;
    const fx = Math.sin(s.heading), fz = Math.cos(s.heading), fram = v.x * fx + v.z * fz;
    const yta = this.env.yta(p.x, p.z, p.y), alt = p.y - c.foot - yta.y;
    // höjdled: mjukare sjunkfart nära marken
    const mal = input.lift > 0 ? input.lift * c.climb : input.lift * Math.min(c.sink, 4.6 + Math.max(0, alt) * .45);
    v.y += THREE.MathUtils.clamp((mal - v.y) * c.liftRate, -13, 14) * dt;
    // framåt och bakåt
    if (!s.grounded) {
      const bromsar = input.forward < 0 && fram > 1.5, a = bromsar ? 0 : input.forward * (input.forward > 0 ? c.forwardAccel : c.backAccel);
      v.x += fx * a * dt; v.z += fz * a * dt;
      const drag = Math.min(1, (c.drag + (bromsar ? c.brake * -input.forward : 0)) * dt);
      v.x += (this.wind.x - v.x) * drag; v.z += (this.wind.z - v.z) * drag;
      // sladda mindre: farten i sidled dör ut fortare
      const sx = v.x - fx * (v.x * fx + v.z * fz) - this.wind.x, sz = v.z - fz * (v.x * fx + v.z * fz) - this.wind.z, d2 = Math.min(1, .8 * dt); v.x -= sx * d2; v.z -= sz * d2;
    }
    p.addScaledVector(v, dt);
    this.krockar(dt);
    s.horizontalSpeed = Math.hypot(v.x, v.z); s.verticalSpeed = v.y;
    const k = Math.min(1, dt * 4), mark = s.grounded ? 0 : 1;
    s.rotation.x += (input.forward * c.pitchTilt * mark - s.rotation.x) * k; s.rotation.z += (-this.yaw * c.bank * mark * Math.min(1, .3 + s.horizontalSpeed / 14) - s.rotation.z) * k; s.rotation.y = s.heading;
    s.throttle += ((s.grounded && input.lift <= 0 ? 0 : .6 + Math.max(0, input.lift) * .4) - s.throttle) * Math.min(1, dt * 3);
  }
  krockar(dt) {
    const c = this.config, s = this.state, p = s.position, v = s.velocity, R = 1.7;
    // husväggar
    for (const l of this.env.lador) {
      if (p.y - c.foot > l.topp - .6 || p.x < l.minX - R || p.x > l.maxX + R || p.z < l.minZ - R || p.z > l.maxZ + R) continue;
      const ut = [[p.x - l.minX + R, -1, 0], [l.maxX + R - p.x, 1, 0], [p.z - l.minZ + R, 0, -1], [l.maxZ + R - p.z, 0, 1]].sort((a, b) => a[0] - b[0])[0];
      p.x += ut[1] * ut[0]; p.z += ut[2] * ut[0];
      const fart = -(v.x * ut[1] + v.z * ut[2]);
      if (fart > 0) { v.x += ut[1] * fart * 1.5; v.z += ut[2] * fart * 1.5; if (fart > 2) this.onHit(8 + fart * 3.2, 'huset'); }
    }
    // mark, tak och vatten
    const y = this.env.yta(p.x, p.z, p.y); s.grounded = false;
    if (p.y - c.foot <= y.y + .02) {
      const lut = y.typ === 'mark' ? this.env.lutning(p.x, p.z) : 0, slag = -v.y, h = Math.hypot(v.x, v.z);
      if (lut > .42) {                       // bergssida: studsa ut från den
        const e = this.env, nx = e.mark(p.x - 2, p.z) - e.mark(p.x + 2, p.z), nz = e.mark(p.x, p.z - 2) - e.mark(p.x, p.z + 2), n = new THREE.Vector3(nx, 4, nz).normalize(), in_ = -v.dot(n);
        p.y = y.y + c.foot + .1;
        if (in_ > 0) { v.addScaledVector(n, in_ * 1.45); if (in_ > 3) this.onHit(in_ * 3.4, 'berget'); }
      } else if (y.typ === 'vatten') {
        p.y = y.y + c.foot; if (slag > 2) this.onHit(slag * 4, 'vattnet'); v.y = Math.max(0, v.y); v.x *= 1 - 2 * dt; v.z *= 1 - 2 * dt; this.onHit(9 * dt, 'vattnet', true);
      } else {
        p.y = y.y + c.foot;
        if (slag > c.softLanding) this.onHit((slag - c.softLanding) * 7, 'marken');
        if (h > 9) this.onHit((h - 9) * 3, 'marken');
        if (v.y < 0) v.y = 0;
        s.grounded = true; const f = Math.max(0, 1 - 5 * dt); v.x *= f; v.z *= f;
      }
    }
    // trädtoppar
    this.tradVila -= dt;
    if (this.tradVila <= 0 && !s.grounded && this.env.itrad(p.x, p.y - c.foot, p.z)) { this.tradVila = .9; const f = Math.hypot(v.x, v.z); this.onHit(3 + f * .45, 'träden'); v.x *= .55; v.z *= .55; v.y = Math.max(v.y, 3); }
    // världens kant
    const d = Math.hypot(p.x, p.z); if (d > 560) { const k = (d - 560) * .5 * dt * 10; v.x -= p.x / d * k; v.z -= p.z / d * k; }
    if (p.y > 230) { p.y = 230; v.y = Math.min(0, v.y); }
  }
}
