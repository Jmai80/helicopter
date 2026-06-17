import * as THREE from 'three';

export class Environment {
  constructor(scene) {
    this.scene = scene;
    this.landingPads  = [];   // { y, minX, maxX, minZ, maxZ, isHelipad? }
    this.waterBodies  = [];   // no-land-zoner

    // Höghuset exponeras så main.js kan läsa positionen till uppdraget
    this.skyscraperX  = 80;
    this.skyscraperZ  = -60;
    this.skyscraperPadY = 60; // helipads höjd

    this.buildEnvironment();
  }

  buildEnvironment() {
    this.createGround();
    this.createWater();
    this.createTrees();
    this.createLowBuildings();   // visuell stadsmiljö – INGEN landning
    this.createSkyscraper(this.skyscraperX, 0, this.skyscraperZ);
    this.createMountains();
  }

  // ── Mark ────────────────────────────────────────────────────────────────
  createGround() {
    const geo = new THREE.PlaneGeometry(1000, 1000, 50, 50);
    const mat = new THREE.MeshPhongMaterial({ color: 0x3a7c3a, side: THREE.DoubleSide });
    const ground = new THREE.Mesh(geo, mat);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    this.scene.add(ground);
    this.landingPads.push({ y: 0, minX: -500, maxX: 500, minZ: -500, maxZ: 500, isGround: true });
  }

  // ── Sjö ─────────────────────────────────────────────────────────────────
  createWater() {
    const W = 120, D = 80, cx = -60, cz = 80;
    const geo = new THREE.PlaneGeometry(W, D);
    const mat = new THREE.MeshPhongMaterial({
      color: 0x1a6fa8, transparent: true, opacity: 0.82,
      shininess: 120, specular: new THREE.Color(0x88ccff)
    });
    const water = new THREE.Mesh(geo, mat);
    water.rotation.x = -Math.PI / 2;
    water.position.set(cx, -0.3, cz);
    this.scene.add(water);
    this.waterBodies.push({ y: 0, minX: cx - W/2, maxX: cx + W/2, minZ: cz - D/2, maxZ: cz + D/2 });
  }

  // ── Träd ────────────────────────────────────────────────────────────────
  createTrees() {
    for (let i = 0; i < 200; i++) {
      const x = (Math.random() - 0.5) * 500;
      const z = (Math.random() - 0.5) * 500;
      if (Math.abs(x) < 20 && Math.abs(z) < 20) continue;
      const group = new THREE.Group();
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.2, 0.3, 3),
        new THREE.MeshPhongMaterial({ color: 0x8B4513 })
      );
      trunk.position.y = 1.5;
      group.add(trunk);
      const foliage = new THREE.Mesh(
        new THREE.ConeGeometry(1, 3, 8),
        new THREE.MeshPhongMaterial({ color: 0x228B22 })
      );
      foliage.position.y = 3.5;
      group.add(foliage);
      group.position.set(x, 0, z);
      this.scene.add(group);
    }
  }

  // ── Låga byggnader (visuell fyllnad, INGEN landning på taken) ───────────
  createLowBuildings() {
    for (let i = 0; i < 28; i++) {
      const x = (Math.random() - 0.5) * 400;
      const z = (Math.random() - 0.5) * 400;
      if (Math.abs(x) < 30 && Math.abs(z) < 30) continue;
      const height = Math.random() * 20 + 5;
      const width  = Math.random() * 5 + 3;
      const depth  = Math.random() * 5 + 3;
      const building = new THREE.Mesh(
        new THREE.BoxGeometry(width, height, depth),
        new THREE.MeshPhongMaterial({ color: new THREE.Color().setHSL(Math.random(), 0.1, 0.6) })
      );
      building.position.set(x, height / 2, z);
      building.castShadow = true;
      building.receiveShadow = true;
      this.scene.add(building);
      // Inga landningspads registreras här – bara visuell volym
    }
  }

  // ── Modernt höghus ───────────────────────────────────────────────────────
  createSkyscraper(x, _y, z) {
    const group = new THREE.Group();
    group.position.set(x, 0, z);

    const W = 18, D = 14;
    const floors = [
      { h: 60, w: W,        d: D,        col: 0x8899aa },
      { h: 20, w: W * 0.6,  d: D * 0.6,  col: 0x99aabb },
    ];

    let base = 0;
    floors.forEach(({ h, w, d, col }) => {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(w, h, d),
        new THREE.MeshPhongMaterial({ color: col, shininess: 60 })
      );
      body.position.y = base + h / 2;
      body.castShadow = true;
      body.receiveShadow = true;
      group.add(body);
      this.addWindowGrid(group, w, h, d, base);
      base += h;
    });

    // Antenn
    const antenna = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 12),
      new THREE.MeshPhongMaterial({ color: 0x555566 })
    );
    antenna.position.y = base + 6;
    group.add(antenna);

    // Helipad på 60 m-taket (största ytan = hela tornets W×D)
    const padH = 60;
    const pad = new THREE.Mesh(
      new THREE.PlaneGeometry(W, D),
      new THREE.MeshPhongMaterial({ color: 0x555555 })
    );
    pad.rotation.x = -Math.PI / 2;
    pad.position.y = padH + 0.05;
    group.add(pad);

    // Gul helipad-cirkel
    const circle = new THREE.Mesh(
      new THREE.CircleGeometry(5, 32),
      new THREE.MeshPhongMaterial({ color: 0xddcc44 })
    );
    circle.rotation.x = -Math.PI / 2;
    circle.position.y = padH + 0.1;
    group.add(circle);

    // Vit ring
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(4.5, 5, 32),
      new THREE.MeshPhongMaterial({ color: 0xffffff, side: THREE.DoubleSide })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = padH + 0.15;
    group.add(ring);

    this.scene.add(group);

    // Registrera taket (hela W×D) som helipad – detta är målet för uppdrag 1
    this.landingPads.push({
      y: padH,
      minX: x - W / 2,
      maxX: x + W / 2,
      minZ: z - D / 2,
      maxZ: z + D / 2,
      isHelipad: true,
      missionTarget: true   // flagga som uppdragsmål
    });
  }

  addWindowGrid(group, bw, bh, bd, baseY) {
    const cols = Math.floor(bw / 2.5);
    const rows = Math.floor(bh / 3.5);
    const mat = new THREE.MeshPhongMaterial({
      color: 0x88bbff, emissive: 0x223344,
      transparent: true, opacity: 0.85, shininess: 200
    });
    [1, -1].forEach(side => {
      for (let c = 0; c < cols; c++) {
        for (let r = 0; r < rows; r++) {
          const win = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 2.0), mat);
          win.position.set(
            -bw / 2 + (c + 0.5) * (bw / cols),
            baseY + (r + 0.5) * (bh / rows),
            side * (bd / 2 + 0.02)
          );
          if (side === -1) win.rotation.y = Math.PI;
          group.add(win);
        }
      }
    });
  }

  // ── Berg ─────────────────────────────────────────────────────────────────
  createMountains() {
    for (let i = 0; i < 30; i++) {
      const x = (Math.random() - 0.5) * 800;
      const z = (Math.random() - 0.5) * 800;
      const height = Math.random() * 50 + 20;
      const radius = Math.random() * 30 + 20;
      const mountain = new THREE.Mesh(
        new THREE.ConeGeometry(radius, height, 8),
        new THREE.MeshPhongMaterial({ color: new THREE.Color().setHSL(0.3, 0.2, 0.5) })
      );
      mountain.position.set(x, height / 2, z);
      mountain.castShadow = true;
      mountain.receiveShadow = true;
      this.scene.add(mountain);
    }
  }

  // ── Kollisionshjälp ───────────────────────────────────────────────────────
  getLandingSurface(hx, hz) {
    for (const w of this.waterBodies) {
      if (hx > w.minX && hx < w.maxX && hz > w.minZ && hz < w.maxZ)
        return { canLand: false, surfaceY: w.y, pad: null };
    }
    let best = null;
    for (const p of this.landingPads) {
      if (hx > p.minX && hx < p.maxX && hz > p.minZ && hz < p.maxZ) {
        if (!best || p.y > best.y) best = p;
      }
    }
    if (best) return { canLand: true, surfaceY: best.y, pad: best };
    return { canLand: true, surfaceY: 0, pad: null };
  }
}