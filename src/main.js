import * as THREE from 'three';
import { Helicopter } from './entities/Helicopter.js';
import { Environment } from './entities/Environment.js';
import { InputManager } from './systems/InputManager.js';
import { PhysicsSystem } from './systems/PhysicsSystem.js';

class FlightSimulator {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(
      75, 
      window.innerWidth / window.innerHeight, 
      0.1, 
      2000
    );
    
    this.renderer = new THREE.WebGLRenderer({ 
      antialias: true,
      alpha: false
    });
    
    this.clock = new THREE.Clock();
    this.deltaTime = 0;
    
    this.init();
  }
  
  init() {
    // Setup renderer
    this.renderer.setSize(window.innerWidth, window.innerHeight);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    document.body.appendChild(this.renderer.domElement);
    
    // Setup scene
    this.scene.background = new THREE.Color(0x87CEEB);
    this.scene.fog = new THREE.Fog(0x87CEEB, 500, 1500);
    
    // Add lights
    const ambientLight = new THREE.AmbientLight(0x404040, 0.6);
    this.scene.add(ambientLight);
    
    const directionalLight = new THREE.DirectionalLight(0xffffff, 0.8);
    directionalLight.position.set(100, 200, 50);
    directionalLight.castShadow = true;
    directionalLight.shadow.camera.left = -200;
    directionalLight.shadow.camera.right = 200;
    directionalLight.shadow.camera.top = 200;
    directionalLight.shadow.camera.bottom = -200;
    directionalLight.shadow.mapSize.width = 2048;
    directionalLight.shadow.mapSize.height = 2048;
    this.scene.add(directionalLight);
    
    // Create environment
    this.environment = new Environment(this.scene);
    
    // Create helicopter
    this.helicopter = new Helicopter(this.scene);
    
    // Setup input manager
    this.inputManager = new InputManager();
    
    // Setup physics
    this.physics = new PhysicsSystem(this.helicopter);
    
    // Camera position
    this.camera.position.set(0, 10, 20);
    this.camera.lookAt(this.helicopter.mesh.position);
    
    // Handle window resize
    window.addEventListener('resize', () => this.onResize());
    
    // Start game loop
    this.animate();
  }
  
  animate() {
    requestAnimationFrame(() => this.animate());
    
    this.deltaTime = Math.min(this.clock.getDelta(), 0.1); // Cap delta time
    
    // Update input
    this.inputManager.update();
    
    // Update physics
    this.physics.update(this.deltaTime, this.inputManager.input);
    
    // Update helicopter visuals
    this.helicopter.update(this.deltaTime, this.physics.state);
    
    // Update camera to follow helicopter
    this.updateCamera();
    
    // Update HUD
    this.updateHUD();
    
    // Render
    this.renderer.render(this.scene, this.camera);
  }
  
  updateCamera() {
    const heliPos = this.helicopter.mesh.position;
    const heliRot = this.helicopter.mesh.rotation;
    
    // Camera follows behind and above helicopter
    const cameraOffset = new THREE.Vector3(0, 5, 15);
    cameraOffset.applyQuaternion(this.helicopter.mesh.quaternion);
    
    const targetPos = heliPos.clone().add(cameraOffset);
    this.camera.position.lerp(targetPos, 0.05);
    this.camera.lookAt(heliPos);
  }
  
  updateHUD() {
    document.getElementById('altitude').textContent = 
      Math.round(this.helicopter.mesh.position.y);
    document.getElementById('speed').textContent = 
      Math.round(this.physics.state.speed * 3.6); // m/s to km/h
    
    const heading = this.helicopter.mesh.rotation.y * (180 / Math.PI);
    document.getElementById('heading').textContent = 
      `${Math.round(heading)}°`;
  }
  
  onResize() {
    this.camera.aspect = window.innerWidth / window.innerHeight;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(window.innerWidth, window.innerHeight);
  }
}

// Start the simulator
new FlightSimulator();