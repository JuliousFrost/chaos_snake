(() => {
  const SG = window.SnakeGame;
  const { TAU, lerp, rand } = SG;

  class Particle {
    constructor(options) {
      this.x = options.x;
      this.y = options.y;
      this.vx = options.vx || 0;
      this.vy = options.vy || 0;
      this.life = options.life || 1;
      this.maxLife = this.life;
      this.size = options.size || 6;
      this.sizeEnd = options.sizeEnd ?? 0;
      this.alpha = options.alpha ?? 1;
      this.drag = options.drag ?? 0.94;
      this.gravity = options.gravity ?? 0;
      this.spin = options.spin || 0;
      this.rotation = options.rotation || rand(0, TAU);
      this.shape = options.shape || "circle";
      this.color = options.color || "white";
      this.glow = options.glow || 0;
      this.layer = options.layer || "front";
      this.lineWidth = options.lineWidth || 2;
      this.text = options.text || "";
      this.font = options.font || "700 18px 'Segoe UI'";
      this.rise = options.rise || 0;
    }

    update(dt) {
      this.life -= dt;
      if (this.life <= 0) return false;
      this.x += this.vx * dt;
      this.y += this.vy * dt;
      this.vy += this.gravity * dt;
      const dragFactor = Math.pow(this.drag, dt * 60);
      this.vx *= dragFactor;
      this.vy *= dragFactor;
      this.rotation += this.spin * dt;
      return true;
    }

    draw(renderCtx) {
      const progress = 1 - this.life / this.maxLife;
      const alpha = this.alpha * (1 - progress);
      if (alpha <= 0.01) return;

      renderCtx.save();
      renderCtx.globalAlpha *= alpha;
      renderCtx.translate(this.x, this.y - this.rise * progress);
      renderCtx.rotate(this.rotation);
      renderCtx.shadowBlur = this.glow;
      renderCtx.shadowColor = this.color;
      renderCtx.fillStyle = this.color;
      renderCtx.strokeStyle = this.color;

      if (this.shape === "spark") {
        const len = lerp(this.size, this.sizeEnd, progress);
        renderCtx.lineWidth = this.lineWidth;
        renderCtx.beginPath();
        renderCtx.moveTo(-len, 0);
        renderCtx.lineTo(len, 0);
        renderCtx.stroke();
      } else if (this.shape === "text") {
        renderCtx.font = this.font;
        renderCtx.textAlign = "center";
        renderCtx.fillText(this.text, 0, 0);
      } else {
        const radius = Math.max(0.5, lerp(this.size, this.sizeEnd, progress));
        renderCtx.beginPath();
        renderCtx.arc(0, 0, radius, 0, TAU);
        renderCtx.fill();
      }

      renderCtx.restore();
    }
  }

  SG.Particle = Particle;
})();
