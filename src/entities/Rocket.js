(() => {
  const SG = window.SnakeGame;
  const { CONFIG, TAU, WORLD, hsla } = SG;

  class Rocket {
    constructor(x, y, angle, owner) {
      this.x = x;
      this.y = y;
      this.angle = angle;
      this.owner = owner;
      this.life = CONFIG.rocketLife;
      this.radius = CONFIG.rocketRadius;
      this.speed = CONFIG.rocketSpeed;
      this.vx = Math.cos(angle) * this.speed;
      this.vy = Math.sin(angle) * this.speed;
      this.dead = false;
      this.hue = owner.hue;
    }

    update(dt) {
      this.life -= dt;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      if (this.life <= 0) this.dead = true;
      if (this.x < -60 || this.x > WORLD.width + 60 || this.y < -60 || this.y > WORLD.height + 60) {
        this.dead = true;
      }
    }

    draw(renderCtx) {
      renderCtx.save();
      renderCtx.translate(this.x, this.y);
      renderCtx.rotate(this.angle);
      renderCtx.shadowBlur = 14;
      renderCtx.shadowColor = hsla(this.hue, 100, 72, 0.9);
      renderCtx.fillStyle = hsla(this.hue, 100, 72, 0.98);
      renderCtx.beginPath();
      renderCtx.moveTo(10, 0);
      renderCtx.lineTo(-7, -4.5);
      renderCtx.lineTo(-3, 0);
      renderCtx.lineTo(-7, 4.5);
      renderCtx.closePath();
      renderCtx.fill();
      renderCtx.fillStyle = "rgba(255, 248, 220, 0.92)";
      renderCtx.beginPath();
      renderCtx.arc(10, 0, 2.2, 0, TAU);
      renderCtx.fill();
      renderCtx.restore();
    }
  }

  SG.Rocket = Rocket;
})();
