import * as THREE from 'three';

export class PhysicsSystem {
  constructor(helicopter) {
    this.helicopter = helicopter;

    this.state = {
      position: new THREE.Vector3(0, 50, 0),
      velocity: new THREE.Vector3(0, 0, 0),
      rotation: new THREE.Euler(0, 0, 0), // visuell lutning + heading till meshen
      heading: 0,                          // gir (yaw) i radianer
      speed: 0,                            // total fart (m/s)
      horizontalSpeed: 0,                  // fart i sidled (m/s)
      verticalSpeed: 0,                    // stig-/sjunkfart (m/s)
      throttle: 0.6                        // 0..1, driver rotorernas snurr
    };

    // Allt som påverkar känslan justeras här:
    this.config = {
      gravity: 9.82,        // dras alltid nedåt
      liftAccel: 18,        // uppåtkraft när Space hålls (netto stig ~8 m/s²)
      forwardAccel: 16,     // framåtkraft med pil upp
      maxSpeed: 35,         // tak för horisontell fart (m/s)
      maxClimb: 14,         // tak för stigfart (m/s)
      maxFall: 20,          // tak för fallfart (m/s)
      horizontalDrag: 0.6,  // luftmotstånd i sidled (glider till stopp)
      verticalDrag: 0.15,   // litet luftmotstånd vertikalt
      brakeHorizontal: 3.0, // hur hårt pil ner bromsar den horisontella farten
      yawRate: 1.6,         // svänghastighet (rad/s)
      bank: 0.35,           // hur mycket den lutar in i svängen
      pitchTilt: 0.25,      // hur mycket nosen dippar vid gas
      groundY: 0.5
    };
  }

  update(deltaTime, input) {
    const c = this.config;
    const s = this.state;

    // --- Sväng (pil vänster/höger) ---
    s.heading += input.yaw * c.yawRate * deltaTime;

    // Riktning helikoptern pekar i världen (nosen = lokal +Z)
    const forward = new THREE.Vector3(
      Math.sin(s.heading),
      0,
      Math.cos(s.heading)
    );

    // --- Krafter / acceleration ---
    const accel = new THREE.Vector3();

    accel.y -= c.gravity;                  // gravitation drar alltid nedåt
    if (input.lift) accel.y += c.liftAccel; // Space = mer lyftkraft

    if (input.forward) {
      accel.add(forward.clone().multiplyScalar(c.forwardAccel)); // pil upp = framåt
    }

    // Integrera hastighet
    s.velocity.add(accel.clone().multiplyScalar(deltaTime));

    // --- Luftmotstånd (gör att den glider till stopp av sig själv) ---
    const hDrag = Math.max(0, 1 - c.horizontalDrag * deltaTime);
    s.velocity.x *= hDrag;
    s.velocity.z *= hDrag;
    s.velocity.y *= Math.max(0, 1 - c.verticalDrag * deltaTime);

    // --- Broms (pil ner): bromsar bara den horisontella farten ---
    // (höjdminskning sköts av gravitationen när Space släpps)
    if (input.brake) {
      const bH = Math.max(0, 1 - c.brakeHorizontal * deltaTime);
      s.velocity.x *= bH;
      s.velocity.z *= bH;
    }

    // --- Begränsa farter ---
    const horiz = Math.hypot(s.velocity.x, s.velocity.z);
    if (horiz > c.maxSpeed) {
      const k = c.maxSpeed / horiz;
      s.velocity.x *= k;
      s.velocity.z *= k;
    }
    s.velocity.y = Math.max(-c.maxFall, Math.min(c.maxClimb, s.velocity.y));

    // --- Position ---
    s.position.add(s.velocity.clone().multiplyScalar(deltaTime));

    // --- Markkollision ---
    if (s.position.y < c.groundY) {
      s.position.y = c.groundY;
      if (s.velocity.y < 0) s.velocity.y = 0;
      // lite markfriktion så den inte glider iväg på backen
      s.velocity.x *= 0.85;
      s.velocity.z *= 0.85;
    }

    // --- Fartvärden för HUD ---
    s.horizontalSpeed = Math.hypot(s.velocity.x, s.velocity.z);
    s.verticalSpeed = s.velocity.y;
    s.speed = s.velocity.length();

    // --- Visuell lutning (snyggt, påverkar inte styrningen) ---
    let targetPitch = 0;
    if (input.forward) targetPitch = c.pitchTilt;        // nos ner vid gas
    if (input.brake) targetPitch = -c.pitchTilt * 0.8;   // nos upp vid broms
    const targetRoll = -input.yaw * c.bank;              // bankar in i svängen

    const lerp = Math.min(1, deltaTime * 5);
    s.rotation.x += (targetPitch - s.rotation.x) * lerp;
    s.rotation.z += (targetRoll - s.rotation.z) * lerp;
    s.rotation.y = s.heading;

    // Rotorvarv: alltid igång, snurrar fortare när vi lyfter
    const targetThrottle = input.lift ? 1 : 0.6;
    s.throttle += (targetThrottle - s.throttle) * deltaTime * 3;
  }
}