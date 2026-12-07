// Keyboard and mouse input: WASD/arrows move, the mouse aims passes and
// shots, click passes, holding Space (or right mouse) charges a shot.

export class Input {
  constructor(canvas) {
    this.canvas = canvas;
    this.keys = new Set();
    this.pressed = new Set();
    this.mouseX = 0;
    this.mouseY = 0;
    this.mouseDown = false;
    this.rightDown = false;
    this.clicked = false;
    this.releasedShoot = false;
    this.anyKey = false;

    window.addEventListener('keydown', (event) => {
      const key = event.key.toLowerCase();
      if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright', 'tab'].includes(key)) event.preventDefault();
      if (!event.repeat) {
        this.pressed.add(key);
        this.anyKey = true;
      }
      this.keys.add(key);
    });
    window.addEventListener('keyup', (event) => {
      const key = event.key.toLowerCase();
      this.keys.delete(key);
      if (key === ' ' || key === 'k') this.releasedShoot = true;
    });
    canvas.addEventListener('mousemove', (event) => {
      const rect = canvas.getBoundingClientRect();
      this.mouseX = event.clientX - rect.left;
      this.mouseY = event.clientY - rect.top;
    });
    canvas.addEventListener('mousedown', (event) => {
      this.anyKey = true;
      if (event.button === 0) {
        this.mouseDown = true;
        this.clicked = true;
      }
      if (event.button === 2) this.rightDown = true;
    });
    window.addEventListener('mouseup', (event) => {
      if (event.button === 0) this.mouseDown = false;
      if (event.button === 2) {
        this.rightDown = false;
        this.releasedShoot = true;
      }
    });
    canvas.addEventListener('contextmenu', (event) => event.preventDefault());
  }

  moveVector() {
    let x = 0;
    let y = 0;
    if (this.keys.has('a') || this.keys.has('arrowleft')) x -= 1;
    if (this.keys.has('d') || this.keys.has('arrowright')) x += 1;
    if (this.keys.has('w') || this.keys.has('arrowup')) y -= 1;
    if (this.keys.has('s') || this.keys.has('arrowdown')) y += 1;
    const len = Math.hypot(x, y);
    return len > 0 ? { x: x / len, y: y / len } : { x: 0, y: 0 };
  }

  get passKey() {
    return this.pressed.has('j');
  }

  get sprint() {
    return this.keys.has('shift');
  }

  get charging() {
    return this.keys.has(' ') || this.keys.has('k') || this.rightDown;
  }

  wasPressed(...keys) {
    return keys.some((key) => this.pressed.has(key));
  }

  endFrame() {
    this.pressed.clear();
    this.clicked = false;
    this.releasedShoot = false;
    this.anyKey = false;
  }
}
