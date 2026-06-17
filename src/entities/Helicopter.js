import * as THREE from 'three';

export class Helicopter {
  constructor(scene) {
    this.scene = scene;
    this.mesh = new THREE.Group();
    
    this.mainRotor = null;
    this.tailRotor = null;
    this.rotorSpeed = 0;
    
    this.buildHelicopter();
    this.scene.add(this.mesh);
  }
  
  buildHelicopter() {
    // Body
    const bodyGeometry = new THREE.BoxGeometry(1, 0.5, 3);
    const bodyMaterial = new THREE.MeshPhongMaterial({ color: 0x2255aa });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.castShadow = true;
    body.receiveShadow = true;
    this.mesh.add(body);
    
    // Cockpit
    const cockpitGeometry = new THREE.SphereGeometry(0.6, 32, 32);
    const cockpitMaterial = new THREE.MeshPhongMaterial({ 
      color: 0x88ccff,
      transparent: true,
      opacity: 0.6
    });
    const cockpit = new THREE.Mesh(cockpitGeometry, cockpitMaterial);
    cockpit.position.set(0, 0, 1);
    cockpit.castShadow = true;
    this.mesh.add(cockpit);
    
    // Tail
    const tailGeometry = new THREE.BoxGeometry(0.3, 0.3, 2);
    const tailMaterial = new THREE.MeshPhongMaterial({ color: 0x2255aa });
    const tail = new THREE.Mesh(tailGeometry, tailMaterial);
    tail.position.set(0, 0.1, -2.5);
    tail.castShadow = true;
    tail.receiveShadow = true;
    this.mesh.add(tail);
    
    // Tail fin
    const finGeometry = new THREE.BoxGeometry(0.1, 0.4, 0.8);
    const finMaterial = new THREE.MeshPhongMaterial({ color: 0xdd3333 });
    const fin = new THREE.Mesh(finGeometry, finMaterial);
    fin.position.set(0, 0.3, -3);
    fin.castShadow = true;
    this.mesh.add(fin);
    
    // Main rotor mast
    const mastGeometry = new THREE.CylinderGeometry(0.05, 0.05, 0.5);
    const mastMaterial = new THREE.MeshPhongMaterial({ color: 0x444444 });
    const mast = new THREE.Mesh(mastGeometry, mastMaterial);
    mast.position.set(0, 0.5, 0);
    this.mesh.add(mast);
    
    // Main rotor blades
    const mainRotorGroup = new THREE.Group();
    const bladeGeometry = new THREE.BoxGeometry(4, 0.05, 0.3);
    const bladeMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 });
    
    const blade1 = new THREE.Mesh(bladeGeometry, bladeMaterial);
    blade1.castShadow = true;
    mainRotorGroup.add(blade1);
    
    const blade2 = new THREE.Mesh(bladeGeometry, bladeMaterial);
    blade2.rotation.y = Math.PI / 2;
    blade2.castShadow = true;
    mainRotorGroup.add(blade2);
    
    mainRotorGroup.position.set(0, 0.75, 0);
    this.mainRotor = mainRotorGroup;
    this.mesh.add(mainRotorGroup);
    
    // Tail rotor
    const tailRotorGroup = new THREE.Group();
    const tailBladeGeometry = new THREE.BoxGeometry(0.6, 0.03, 0.1);
    const tailBladeMaterial = new THREE.MeshPhongMaterial({ color: 0x333333 });
    
    const tailBlade1 = new THREE.Mesh(tailBladeGeometry, tailBladeMaterial);
    tailBlade1.castShadow = true;
    tailRotorGroup.add(tailBlade1);
    
    const tailBlade2 = new THREE.Mesh(tailBladeGeometry, tailBladeMaterial);
    tailBlade2.rotation.z = Math.PI / 2;
    tailBlade2.castShadow = true;
    tailRotorGroup.add(tailBlade2);
    
    tailRotorGroup.position.set(0.2, 0.3, -3.3);
    tailRotorGroup.rotation.x = Math.PI / 2;
    this.tailRotor = tailRotorGroup;
    this.mesh.add(tailRotorGroup);
    
    // Landing skids
    const skidGeometry = new THREE.BoxGeometry(0.1, 0.2, 2);
    const skidMaterial = new THREE.MeshPhongMaterial({ color: 0x888888 });
    
    const leftSkid = new THREE.Mesh(skidGeometry, skidMaterial);
    leftSkid.position.set(-0.5, -0.4, 0);
    leftSkid.castShadow = true;
    leftSkid.receiveShadow = true;
    this.mesh.add(leftSkid);
    
    const rightSkid = new THREE.Mesh(skidGeometry, skidMaterial);
    rightSkid.position.set(0.5, -0.4, 0);
    rightSkid.castShadow = true;
    rightSkid.receiveShadow = true;
    this.mesh.add(rightSkid);
  }
  
  update(deltaTime, physicsState) {
    // Update position and rotation from physics
    this.mesh.position.copy(physicsState.position);
    this.mesh.rotation.copy(physicsState.rotation);
    
    // Spin rotors
    this.rotorSpeed += (physicsState.throttle * 20 - this.rotorSpeed) * deltaTime * 5;
    
    if (this.mainRotor) {
      this.mainRotor.rotation.y += this.rotorSpeed * deltaTime;
    }
    
    if (this.tailRotor) {
      this.tailRotor.rotation.z += this.rotorSpeed * 1.5 * deltaTime;
    }
  }
}