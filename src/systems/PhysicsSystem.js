import * as THREE from 'three';

export class PhysicsSystem {
  constructor(helicopter) {
    this.helicopter = helicopter;
    
    this.state = {
      position: new THREE.Vector3(0, 50, 0),
      rotation: new THREE.Euler(0, 0, 0),
      velocity: new THREE.Vector3(0, 0, 0),
      angularVelocity: new THREE.Vector3(0, 0, 0),
      speed: 0,
      throttle: 0
    };
    
    this.physicsConfig = {
      maxSpeed: 30,
      maxThrottle: 15,
      gravity: 9.82,
      liftForce: 20,
      dragCoefficient: 0.1,
      angularDamping: 2.0,
      pitchForce: 2,
      rollForce: 2,
      yawForce: 1.5
    };
  }
  
  update(deltaTime, input) {
    // Update throttle with smoothing
    this.state.throttle += (input.throttle - this.state.throttle) * deltaTime * 3;
    this.state.throttle = Math.max(-0.5, Math.min(1, this.state.throttle));
    
    // Calculate forces
    const lift = this.state.throttle * this.physicsConfig.liftForce;
    const gravity = this.physicsConfig.gravity;
    
    // Get helicopter's forward direction
    const forward = new THREE.Vector3(0, 0, -1);
    forward.applyQuaternion(new THREE.Quaternion().setFromEuler(this.state.rotation));
    
    // Apply main forces
    const force = new THREE.Vector3();
    
    // Lift (up relative to helicopter)
    const up = new THREE.Vector3(0, 1, 0);
    force.y += lift - gravity;
    
    // Forward thrust when tilted
    const tiltFactor = Math.sin(Math.abs(this.state.rotation.x)) + 
                      Math.sin(Math.abs(this.state.rotation.z));
    force.add(forward.clone().multiplyScalar(tiltFactor * lift * 0.5));
    
    // Apply drag
    const drag = this.state.velocity.clone().multiplyScalar(
      -this.physicsConfig.dragCoefficient
    );
    force.add(drag);
    
    // Update velocity
    this.state.velocity.add(force.clone().multiplyScalar(deltaTime));
    
    // Limit speed
    this.state.speed = this.state.velocity.length();
    if (this.state.speed > this.physicsConfig.maxSpeed) {
      this.state.velocity.normalize().multiplyScalar(this.physicsConfig.maxSpeed);
      this.state.speed = this.physicsConfig.maxSpeed;
    }
    
    // Update position
    this.state.position.add(this.state.velocity.clone().multiplyScalar(deltaTime));
    
    // Ground collision
    if (this.state.position.y < 0.5) {
      this.state.position.y = 0.5;
      this.state.velocity.y = Math.max(0, this.state.velocity.y);
    }
    
    // Angular velocity (rotation)
    const angularTarget = new THREE.Vector3(
      input.pitch * this.physicsConfig.pitchForce,
      input.yaw * this.physicsConfig.yawForce,
      input.roll * this.physicsConfig.rollForce
    );
    
    // Smooth angular velocity
    this.state.angularVelocity.lerp(angularTarget, deltaTime * 3);
    
    // Apply angular damping
    this.state.angularVelocity.multiplyScalar(
      1 - this.physicsConfig.angularDamping * deltaTime
    );
    
    // Update rotation
    this.state.rotation.x += this.state.angularVelocity.x * deltaTime;
    this.state.rotation.y += this.state.angularVelocity.y * deltaTime;
    this.state.rotation.z += this.state.angularVelocity.z * deltaTime;
    
    // Clamp pitch and roll
    this.state.rotation.x = Math.max(-0.5, Math.min(0.5, this.state.rotation.x));
    this.state.rotation.z = Math.max(-0.5, Math.min(0.5, this.state.rotation.z));
    
    // Auto-leveling when no input
    if (Math.abs(input.roll) < 0.1) {
      this.state.rotation.z *= (1 - deltaTime * 2);
    }
    if (Math.abs(input.pitch) < 0.1) {
      this.state.rotation.x *= (1 - deltaTime * 2);
    }
  }
}