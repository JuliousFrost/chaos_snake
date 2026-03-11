(() => {
  const SG = window.SnakeGame;
  const { CONFIG, TAU, clamp, rand } = SG;

  class Landmine {
    constructor(x, y) {
      this.x = x;
      this.y = y;
      this.radius = CONFIG.landmineRadius;
      this.phase = rand(0, TAU);
      this.triggered = false;
      this.explosionLife = 0;
      this.dead = false;
    }

    update(dt) {
      this.phase += dt * 8;
      if (!this.triggered) return;
      this.explosionLife -= dt;
      if (this.explosionLife <= 0) this.dead = true;
    }

    trigger(game, snake, hitX, hitY, hitBody) {
      if (this.triggered || !snake.alive) return;
      this.triggered = true;
      this.explosionLife = 0.24;
      const damage = hitBody ? CONFIG.landmineBodyDamage : CONFIG.landmineDamage;
      snake.applyDamage(game, damage, null, hitX, hitY);
      game.addFeed(`${snake.name} hit a land mine`, 2);
      game.spawnExplosion(hitX, hitY, 2, 1.15);
    }

    draw(renderCtx, time) {
      if (this.triggered) {
        const blast = 1 - this.explosionLife / 0.24;
        renderCtx.save();
        renderCtx.globalAlpha *= clamp(1 - blast, 0, 1);
        renderCtx.strokeStyle = "rgba(255, 92, 92, 0.92)";
        renderCtx.lineWidth = 6;
        renderCtx.beginPath();
        renderCtx.arc(this.x, this.y, this.radius + blast * 34, 0, TAU);
        renderCtx.stroke();
        renderCtx.restore();
        return;
      }

      const blink = 0.55 + Math.sin(time * 10 + this.phase) * 0.45;
      const glow = this.radius * (2.2 + blink * 0.6);
      const gradient = renderCtx.createRadialGradient(this.x, this.y, 0, this.x, this.y, glow);
      gradient.addColorStop(0, `rgba(255, 96, 96, ${0.32 + blink * 0.28})`);
      gradient.addColorStop(0.6, `rgba(255, 40, 40, ${0.16 + blink * 0.12})`);
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      renderCtx.fillStyle = gradient;
      renderCtx.beginPath();
      renderCtx.arc(this.x, this.y, glow, 0, TAU);
      renderCtx.fill();

      renderCtx.fillStyle = `rgba(214, 14, 20, ${0.84 + blink * 0.12})`;
      renderCtx.beginPath();
      renderCtx.arc(this.x, this.y, this.radius, 0, TAU);
      renderCtx.fill();
      renderCtx.strokeStyle = "rgba(255, 190, 190, 0.7)";
      renderCtx.lineWidth = 2;
      renderCtx.beginPath();
      renderCtx.arc(this.x, this.y, this.radius - 3, 0, TAU);
      renderCtx.stroke();

      renderCtx.strokeStyle = `rgba(255, 236, 236, ${0.52 + blink * 0.32})`;
      renderCtx.lineWidth = 2.4;
      renderCtx.beginPath();
      renderCtx.moveTo(this.x - 6, this.y);
      renderCtx.lineTo(this.x + 6, this.y);
      renderCtx.moveTo(this.x, this.y - 6);
      renderCtx.lineTo(this.x, this.y + 6);
      renderCtx.stroke();
    }
  }

  SG.Landmine = Landmine;
})();
