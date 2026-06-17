export class InputManager {
  constructor() {
    this.keys = {};
    this.input = {
      lift: 0,     // Space  -> mer lyftkraft (stig)
      forward: 0,  // Pil upp -> fart framåt
      brake: 0,    // Pil ner -> bromsa farten (särskilt vertikalt)
      yaw: 0       // Pil vänster/höger -> sväng
    };

    this.setupEventListeners();
  }

  setupEventListeners() {
    // Tangenter vi vill äga (så sidan inte scrollar när man flyger)
    const handled = ['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '];

    window.addEventListener('keydown', (e) => {
      const key = e.key.toLowerCase();
      if (handled.includes(key)) e.preventDefault();
      this.keys[key] = true;
    });

    window.addEventListener('keyup', (e) => {
      const key = e.key.toLowerCase();
      if (handled.includes(key)) e.preventDefault();
      this.keys[key] = false;
    });
  }

  update() {
    // Lyftkraft: Space (hålls in för att stiga, släpps för att sjunka)
    this.input.lift = this.keys[' '] ? 1 : 0;

    // Fart framåt: Pil upp
    this.input.forward = this.keys['arrowup'] ? 1 : 0;

    // Broms: Pil ner
    this.input.brake = this.keys['arrowdown'] ? 1 : 0;

    // Sväng: Pil vänster (+1) / Pil höger (-1)
    this.input.yaw =
      (this.keys['arrowleft'] ? 1 : 0) - (this.keys['arrowright'] ? 1 : 0);
  }
}