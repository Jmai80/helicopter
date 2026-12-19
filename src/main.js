import * as THREE from 'three';
import { Helicopter } from './entities/Helicopter.js';
import { Environment } from './entities/Environment.js';
import { InputManager } from './systems/InputManager.js';
import { PhysicsSystem } from './systems/PhysicsSystem.js';
// Vite tar med ljudfilen i bygget och ger rätt adress, både lokalt och på GitHub Pages
import loopUrl from './assets/helicopter_loop.mp3?url';

// ── Uppdrag 1 ─────────────────────────────────────────────────────────────
const MISSION = {
  id:           1,
  timeLimit:    4 * 60,    // sekunder
  targetPadY:   60,        // helipads höjd
  minLandSpeed: 4,         // m/s – max vertikal fart för godkänd landning
  state:        'briefing',// briefing → active → success | failed
  elapsed:      0
};

class FlightSimulator {
  constructor() {
    this.scene    = new THREE.Scene();
    this.camera   = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 2000);
    this.renderer = new THREE.WebGLRenderer({ antialias: true });
    this.clock    = new THREE.Clock();
    this.deltaTime = 0;

    this.audioCtx     = null;
    this.audioSource  = null;
    this.gainNode     = null;
    this.audioBuffer  = null;
    this.audioStarted = false;

    this.mission = { ...MISSION };

    this.init();
  }

  async init() {
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(this.renderer.domElement);

    this.scene.background = new THREE.Color(0x87CEEB);
    this.scene.fog = new THREE.Fog(0x87CEEB, 500, 1500);
    this.scene.add(new THREE.AmbientLight(0x404040, 0.6));
    const dir = new THREE.DirectionalLight(0xffffff, 0.8);
    dir.position.set(100, 200, 50);
    this.scene.add(dir);

    this.environment = new Environment(this.scene);
    this.helicopter  = new Helicopter(this.scene);
    this.inputManager = new InputManager();
    this.physics     = new PhysicsSystem(this.helicopter);

    this.camera.position.set(0, 55, -20);
    this.camera.lookAt(this.helicopter.mesh.position);

    this.loadAudio(loopUrl);

    this.showBriefing();

    // EN stabil lyssnare som kollar tillstånd varje gång (ingen { once: true })
    window.addEventListener('keydown', (e) => this.handleMissionKeys(e));
    window.addEventListener('resize', () => this.onResize());

    this.animate();
  }

  handleMissionKeys(e) {
    if (this.mission.state === 'briefing' && e.code === 'Space') {
      this.startMission();
    } else if (
      (this.mission.state === 'success' || this.mission.state === 'failed') &&
      (e.key === 'r' || e.key === 'R')
    ) {
      location.reload();
    }
  }

  // ── Uppdrag ──────────────────────────────────────────────────────────────
  showBriefing() {
    const el = document.getElementById('mission-overlay');
    if (!el) return;
    el.innerHTML = `
      <h2>Uppdrag 1</h2>
      <p>Landa på höghusets helipad inom <strong>4 minuter</strong>.</p>
      <p>Höghuset ligger mot nordost. Landa mjukt på taket.</p>
      <p class="hint">Tryck <kbd>Space</kbd> för att starta</p>
    `;
    el.style.display = 'flex';
  }

  startMission() {
    this.mission.state   = 'active';
    this.mission.elapsed = 0;
    const overlay = document.getElementById('mission-overlay');
    if (overlay) overlay.style.display = 'none';
    const timerEl = document.getElementById('mission-timer');
    if (timerEl) timerEl.style.display = 'block';
  }

  updateMission(dt, pad) {
    if (this.mission.state !== 'active') return;

    this.mission.elapsed += dt;
    const remaining = Math.max(0, this.mission.timeLimit - this.mission.elapsed);

    const mins = Math.floor(remaining / 60);
    const secs = Math.floor(remaining % 60).toString().padStart(2, '0');
    const timerEl = document.getElementById('mission-timer');
    if (timerEl) {
      timerEl.textContent = `⏱ ${mins}:${secs}`;
      timerEl.style.color = remaining < 30 ? '#ff4444' : '#ffffff';
    }

    const s = this.physics.state;
    const onHelipad = pad && pad.missionTarget;
    const grounded  = pad ? s.position.y <= pad.y + 1.0 : false;
    const softLand  = Math.abs(s.verticalSpeed) < this.mission.minLandSpeed;

    if (onHelipad && grounded && softLand) {
      this.endMission('success');
      return;
    }
    if (remaining <= 0) {
      this.endMission('failed');
    }
  }

  endMission(result) {
    this.mission.state = result;
    const timerEl = document.getElementById('mission-timer');
    if (timerEl) timerEl.style.display = 'none';

    const el = document.getElementById('mission-overlay');
    if (!el) return;
    el.innerHTML = result === 'success'
      ? `<h2>✅ Uppdrag klart!</h2>
         <p>Du landade på helipaden i tid.</p>
         <p class="hint">Tryck <kbd>R</kbd> för att spela igen</p>`
      : `<h2>❌ Misslyckades</h2>
         <p>Tiden tog slut innan du hann landa mjukt på taket.</p>
         <p class="hint">Tryck <kbd>R</kbd> för att försöka igen</p>`;
    el.style.display = 'flex';
  }

  // ── Ljud ─────────────────────────────────────────────────────────────────
  async loadAudio(url) {
    try {
      const res = await fetch(url);
      const buf = await res.arrayBuffer();
      this.audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      this.audioBuffer = await this.audioCtx.decodeAudioData(buf);
      this.gainNode = this.audioCtx.createGain();
      this.gainNode.gain.value = 0;
      this.gainNode.connect(this.audioCtx.destination);
    } catch (e) {
      console.warn('Helikopterljud kunde inte laddas:', e);
    }
  }

  startAudio() {
    if (!this.audioBuffer || !this.audioCtx) return;
    if (this.audioCtx.state === 'suspended') this.audioCtx.resume();
    const src = this.audioCtx.createBufferSource();
    src.buffer = this.audioBuffer;
    src.loop   = true;
    src.playbackRate.value = 0.8;
    src.connect(this.gainNode);
    src.start(0);
    this.audioSource  = src;
    this.audioStarted = true;
  }

  updateAudio(input) {
    if (!this.audioCtx || !this.gainNode) return;
    const s = this.physics.state;
    if (!this.audioStarted && input.lift) this.startAudio();
    if (!this.audioStarted) return;
    const airborne = s.position.y > 1.0;
    this.gainNode.gain.linearRampToValueAtTime(
      airborne ? 1.0 : 0.3,
      this.audioCtx.currentTime + 0.3
    );
    const climb  = THREE.MathUtils.clamp(s.verticalSpeed / 14, -1, 1);
    const target = THREE.MathUtils.clamp(
      1.0 + climb * 0.25 + (input.forward ? 0.1 : 0) + (input.brake ? -0.1 : 0),
      0.7, 1.45
    );
    const cur = this.audioSource.playbackRate.value;
    this.audioSource.playbackRate.value += (target - cur) * 0.08;
  }

  // ── Spelloop ─────────────────────────────────────────────────────────────
  animate() {
    requestAnimationFrame(() => this.animate());
    this.deltaTime = Math.min(this.clock.getDelta(), 0.1);

    this.inputManager.update();

    // Simulera bara när uppdraget är aktivt – frys annars (briefing / resultat)
    if (this.mission.state !== 'active') {
      this.updateCamera();
      this.renderer.render(this.scene, this.camera);
      return;
    }

    this.physics.update(this.deltaTime, this.inputManager.input);

    const pos = this.physics.state.position;
    const { canLand, surfaceY, pad } = this.environment.getLandingSurface(pos.x, pos.z);

    this.physics.config.groundY = surfaceY + 0.5;
    this.physics.config.canLand = canLand;

    if (!canLand && pos.y < surfaceY + 1.5) {
      this.physics.state.velocity.y = Math.max(0, this.physics.state.velocity.y);
      this.physics.state.position.y = Math.max(pos.y, surfaceY + 1.5);
    }

    this.helicopter.update(this.deltaTime, this.physics.state);
    this.updateCamera();
    this.updateHUD();
    this.updateAudio(this.inputManager.input);
    this.updateMission(this.deltaTime, pad);

    this.renderer.render(this.scene, this.camera);
  }

  // ── Kamera ───────────────────────────────────────────────────────────────
  updateCamera() {
    const heliPos = this.helicopter.mesh.position;
    const speed   = this.physics.state.horizontalSpeed;
    const t       = Math.min(speed / 35, 1);
    const dist    = THREE.MathUtils.lerp(12, 28, t);
    const upOff   = THREE.MathUtils.lerp(4, 8, t);
    const lerpSpd = THREE.MathUtils.lerp(0.04, 0.09, t);

    const offset = new THREE.Vector3(0, upOff, -dist);
    offset.applyQuaternion(this.helicopter.mesh.quaternion);
    this.camera.position.lerp(heliPos.clone().add(offset), lerpSpd);
    this.camera.lookAt(heliPos);
  }

  // ── HUD ──────────────────────────────────────────────────────────────────
  updateHUD() {
    const s = this.physics.state;
    const set = (id, val) => { const el = document.getElementById(id); if (el) el.textContent = val; };
    set('altitude', Math.round(this.helicopter.mesh.position.y));
    set('speed',    Math.round(s.horizontalSpeed * 3.6));
    const v = s.verticalSpeed;
    set('vspeed',   `${v >= 0 ? '+' : ''}${v.toFixed(1)}`);
    const heading = (s.heading * (180 / Math.PI)) % 360;
    set('heading',  `${Math.round((heading + 360) % 360)}°`);
  }

  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}

new FlightSimulator();