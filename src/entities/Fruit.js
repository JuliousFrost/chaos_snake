(() => {
  const SG = window.SnakeGame;
  const { BUFF_META, CONFIG, TAU, hsla, normalizeAngle, rand, randInt } = SG;

  class Fruit {
    constructor(x, y, kind = "basic") {
      this.x = x;
      this.y = y;
      this.kind = kind;
      this.isUpgrade = kind !== "basic";
      this.radius = this.isUpgrade ? CONFIG.powerupFruitRadius : rand(9, 12);
      this.value = this.isUpgrade ? randInt(3, 5) : randInt(CONFIG.fruitValueMin, CONFIG.fruitValueMax);
      this.phase = rand(0, TAU);
      this.spin = rand(0, TAU);
      this.hue = kind === "speed"
        ? BUFF_META.speed.hue
        : kind === "triple"
          ? BUFF_META.triple.hue
          : kind === "shield"
            ? BUFF_META.shield.hue
            : rand(38, 54);
    }

    update(dt) {
      this.phase += dt * (this.isUpgrade ? 2.4 : 1.5);
      this.spin = normalizeAngle(this.spin + dt * (this.isUpgrade ? 1.7 : 0.9));
    }

    applyTo(game, snake) {
      snake.fruits += 1;
      if (this.kind === "basic") {
        snake.heal(this.value);
        snake.score += 10;
        if (snake.isPlayer || Math.random() < 0.22) {
          game.addFeed(`${snake.name} ate fruit`, this.hue);
        }
        game.spawnCollectBurst(this.x, this.y, this.hue, `+${this.value}`);
        return;
      }

      if (this.kind === "speed") {
        snake.effects.speed = Math.max(snake.effects.speed, CONFIG.speedFruitDuration);
      } else if (this.kind === "triple") {
        snake.effects.triple = Math.max(snake.effects.triple, CONFIG.tripleFruitDuration);
      } else if (this.kind === "shield") {
        snake.effects.shield = Math.max(snake.effects.shield, CONFIG.shieldFruitDuration);
      }

      snake.heal(1);
      snake.score += 28;
      const meta = BUFF_META[this.kind];
      game.addFeed(`${snake.name} grabbed ${meta.label}`, meta.hue);
      game.spawnCollectBurst(this.x, this.y, meta.hue, meta.short);
    }

    draw(renderCtx, time) {
      const pulse = 1 + Math.sin(time * 4 + this.phase) * (this.isUpgrade ? 0.12 : 0.08);
      const radius = this.radius * pulse;
      const glow = radius * (this.isUpgrade ? 2.6 : 1.8);
      const gradient = renderCtx.createRadialGradient(this.x, this.y, 0, this.x, this.y, glow);
      gradient.addColorStop(0, hsla(this.hue, 100, 74, this.isUpgrade ? 0.95 : 0.88));
      gradient.addColorStop(0.55, hsla(this.hue, 100, 56, this.isUpgrade ? 0.42 : 0.26));
      gradient.addColorStop(1, "rgba(0,0,0,0)");
      renderCtx.fillStyle = gradient;
      renderCtx.beginPath();
      renderCtx.arc(this.x, this.y, glow, 0, TAU);
      renderCtx.fill();

      renderCtx.save();
      renderCtx.translate(this.x, this.y);
      renderCtx.rotate(this.spin);
      renderCtx.fillStyle = hsla(this.hue, 100, this.isUpgrade ? 64 : 60, 1);
      renderCtx.beginPath();
      renderCtx.arc(0, 0, radius, 0, TAU);
      renderCtx.fill();
      renderCtx.fillStyle = hsla(this.hue + 22, 100, this.isUpgrade ? 84 : 80, 0.92);
      renderCtx.beginPath();
      renderCtx.arc(-radius * 0.28, -radius * 0.26, radius * 0.4, 0, TAU);
      renderCtx.fill();
      renderCtx.strokeStyle = "rgba(255,255,255,0.38)";
      renderCtx.lineWidth = 1.2;
      renderCtx.beginPath();
      renderCtx.arc(0, 0, radius, 0, TAU);
      renderCtx.stroke();

      if (this.isUpgrade) {
        renderCtx.fillStyle = "rgba(245, 250, 255, 0.98)";
        renderCtx.font = "900 10px 'Segoe UI'";
        renderCtx.textAlign = "center";
        renderCtx.textBaseline = "middle";
        renderCtx.fillText(BUFF_META[this.kind].short, 0, 1);
      }
      renderCtx.restore();
    }
  }

  SG.Fruit = Fruit;
})();
