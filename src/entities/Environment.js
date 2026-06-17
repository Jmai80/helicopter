import * as THREE from 'three';

export class Environment {
  constructor(scene) {
    this.scene = scene;
    this.buildEnvironment();
  }
  
  buildEnvironment() {
    // Ground
    const groundGeometry = new THREE.PlaneGeometry(1000, 1000, 50, 50);
    const groundMaterial = new THREE.MeshPhongMaterial({ 
      color: 0x3a7c3a,
      side: THREE.DoubleSide
    });
    const ground = new THREE.Mesh(groundGeometry, groundMaterial);
    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.5;
    ground.receiveShadow = true;
    this.scene.add(ground);
    
    // Create grid of trees and buildings
    this.createScatteredObjects();
    
    // Create some mountains/hills in the distance
    this.createMountains();
  }
  
  createScatteredObjects() {
    // Trees
    for (let i = 0; i < 200; i++) {
      const x = (Math.random() - 0.5) * 500;
      const z = (Math.random() - 0.5) * 500;
      
      // Skip if too close to origin (helicopter spawn)
      if (Math.abs(x) < 20 && Math.abs(z) < 20) continue;
      
      this.createTree(x, z);
    }
    
    // Buildings
    for (let i = 0; i < 30; i++) {
      const x = (Math.random() - 0.5) * 400;
      const z = (Math.random() - 0.5) * 400;
      
      if (Math.abs(x) < 30 && Math.abs(z) < 30) continue;
      
      this.createBuilding(x, z);
    }
  }
  
  createTree(x, z) {
    const group = new THREE.Group();
    
    // Trunk
    const trunkGeometry = new THREE.CylinderGeometry(0.2, 0.3, 3);
    const trunkMaterial = new THREE.MeshPhongMaterial({ color: 0x8B4513 });
    const trunk = new THREE.Mesh(trunkGeometry, trunkMaterial);
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    trunk.receiveShadow = true;
    group.add(trunk);
    
    // Foliage
    const foliageGeometry = new THREE.ConeGeometry(1, 3, 8);
    const foliageMaterial = new THREE.MeshPhongMaterial({ color: 0x228B22 });
    const foliage = new THREE.Mesh(foliageGeometry, foliageMaterial);
    foliage.position.y = 3.5;
    foliage.castShadow = true;
    foliage.receiveShadow = true;
    group.add(foliage);
    
    group.position.set(x, 0, z);
    this.scene.add(group);
  }
  
  createBuilding(x, z) {
    const height = Math.random() * 20 + 5;
    const width = Math.random() * 5 + 3;
    const depth = Math.random() * 5 + 3;
    
    const buildingGeometry = new THREE.BoxGeometry(width, height, depth);
    const buildingMaterial = new THREE.MeshPhongMaterial({ 
      color: new THREE.Color().setHSL(Math.random(), 0.1, 0.6)
    });
    const building = new THREE.Mesh(buildingGeometry, buildingMaterial);
    building.position.set(x, height / 2, z);
    building.castShadow = true;
    building.receiveShadow = true;
    this.scene.add(building);
  }
  
  createMountains() {
    for (let i = 0; i < 30; i++) {
      const x = (Math.random() - 0.5) * 800;
      const z = (Math.random() - 0.5) * 800;
      const height = Math.random() * 50 + 20;
      const radius = Math.random() * 30 + 20;
      
      const mountainGeometry = new THREE.ConeGeometry(radius, height, 8);
      const mountainMaterial = new THREE.MeshPhongMaterial({ 
        color: new THREE.Color().setHSL(0.3, 0.2, 0.5)
      });
      const mountain = new THREE.Mesh(mountainGeometry, mountainMaterial);
      mountain.position.set(x, height / 2, z);
      mountain.castShadow = true;
      mountain.receiveShadow = true;
      this.scene.add(mountain);
    }
  }
}