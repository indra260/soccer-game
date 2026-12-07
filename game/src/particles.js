// Confetti, grass spray and lantern sparks for goals, tackles and shots.

export class Particles {
  constructor(random) {
    this.random = random;
    this.items = [];
  }

  burst(x, y, count, colors, speed = 9, life = 1.4, gravity = 7) {
    for (let i = 0; i < count; i++) {
      const angle = this.random.range(0, Math.PI * 2);
      const velocity = this.random.range(speed * 0.25, speed);
      this.items.push({
        x, y,
        vx: Math.cos(angle) * velocity,
        vy: Math.sin(angle) * velocity - speed * 0.35,
        z: this.random.range(0, 2.4),
        vz: this.random.range(2, 7),
        life: this.random.range(life * 0.55, life),
        age: 0,
        size: this.random.range(0.16, 0.42),
        color: this.random.pick(colors),
        spin: this.random.range(-9, 9),
        rotation: this.random.range(0, Math.PI),
        gravity,
      });
    }
    if (this.items.length > 520) this.items.splice(0, this.items.length - 520);
  }

  goalConfetti(x, y, colors) {
    this.burst(x, y, 130, colors, 13, 2.3, 6.5);
    this.burst(x, y - 6, 60, colors, 10, 2.0, 6.5);
    this.burst(x, y + 6, 60, colors, 10, 2.0, 6.5);
  }

  grassSpray(x, y, dirX, dirY) {
    for (let i = 0; i < 16; i++) {
      this.items.push({
        x, y,
        vx: dirX * this.random.range(2, 7) + this.random.range(-2, 2),
        vy: dirY * this.random.range(2, 7) + this.random.range(-2, 2),
        z: 0.1,
        vz: this.random.range(1.5, 4.5),
        life: this.random.range(0.35, 0.7),
        age: 0,
        size: this.random.range(0.1, 0.24),
        color: this.random.pick(['#7fbf5a', '#5d9c46', '#a8d97c', '#e8e3c8']),
        spin: this.random.range(-6, 6),
        rotation: 0,
        gravity: 11,
      });
    }
  }

  update(dt) {
    for (const p of this.items) {
      p.age += dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      p.vz -= p.gravity * dt;
      if (p.z < 0) {
        p.z = 0;
        p.vz = 0;
        p.vx *= 0.82;
        p.vy *= 0.82;
      }
      p.rotation += p.spin * dt;
    }
    this.items = this.items.filter((p) => p.age < p.life);
  }

  clear() {
    this.items = [];
  }

  draw(ctx, toScreen) {
    for (const p of this.items) {
      const pos = toScreen(p.x, p.y);
      ctx.save();
      ctx.globalAlpha = Math.max(0, 1 - p.age / p.life);
      ctx.translate(pos.x, pos.y - p.z * 7.5);
      ctx.rotate(p.rotation);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size * 5, -p.size * 2.6, p.size * 10, p.size * 5.2);
      ctx.restore();
    }
  }
}
