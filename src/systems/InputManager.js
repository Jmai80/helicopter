export class InputManager {
  constructor() {
    this.keys = {};
    this.input = {
      throttle: 0,
      yaw: 0,
      pitch: 0,
      roll: 0
    };
    
    this.setupEventListeners();
  }
  
  setupEventListeners() {
    window.addEventListener('keydown', (e) => {
      this.keys[e.key.toLowerCase()] = true;
    });
    
    window.addEventListener('keyup', (e) => {
      this.keys[e.key.toLowerCase()] = false;
    });
  }
  
  update() {
    // Throttle: W/S
    if (this.keys['w']) this.input.throttle = 1;
    else if (this.keys['s']) this.input.throttle = -0.5;
    else this.input.throttle = 0;
    
    // Yaw (turn): A/D
    if (this.keys['a']) this.input.yaw = 1;
    else if (this.keys['d']) this.input.yaw = -1;
    else this.input.yaw = 0;
    
    // Pitch: Arrow Up/Down
    if (this.keys['arrowup']) this.input.pitch = -1;
    else if (this.keys['arrowdown']) this.input.pitch = 1;
    else this.input.pitch = 0;
    
    // Roll: Arrow Left/Right
    if (this.keys['arrowleft']) this.input.roll = -1;
    else if (this.keys['arrowright']) this.input.roll = 1;
    else this.input.roll = 0;
  }
}