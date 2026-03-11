(() => {
  const SG = window.SnakeGame;
  const {
    CONFIG,
    SETTINGS,
    TAU,
    WORLD,
    getSnakeProfile,
    view,
    Fruit,
    Landmine,
    Particle,
    Snake,
    drawHud,
    drawOverlay,
    drawWorld,
    drawWorldObjects,
    angleDiff,
    angleTo,
    clamp,
    distanceSq,
    hsla,
    lerp,
    normalizeAngle,
    pickUpgradeKind,
    rand,
    shuffle
  } = SG;

  class Game {
  constructor() {
    this.settings = { ...SETTINGS };
    this.time = 0;
    this.paused = false;
    this.finished = false;
    this.winner = null;
    this.flash = 0;
    this.shake = 0;
    this.playerEliminatedPulse = 0;
    this.feed = [];
    this.particles = [];
    this.rockets = [];
    this.fruits = [];
    this.landmines = [];
    this.snakes = [];
    this.liveSnakes = [];
    this.minePhaseStarted = false;
    this.nextLandmineAt = Infinity;
    this.victorySparkTimer = 0;

    this.camera = {
      x: WORLD.width * 0.5,
      y: WORLD.height * 0.5,
      zoom: 0.82
    };
    this.arenaScale = 1;
    this.arena = {
      x: 0,
      y: 0,
      width: WORLD.width,
      height: WORLD.height
    };

    this.staticWorldCanvas = this.buildWorldCanvas();
    this.nebulae = this.buildNebulae();
    this.initSnakes();
    this.refreshLivingSnakes();
    this.updateArena(0);
    this.seedFruits();
    this.snapCamera();
  }

  buildWorldCanvas() {
    const layer = document.createElement("canvas");
    layer.width = WORLD.width;
    layer.height = WORLD.height;
    const renderCtx = layer.getContext("2d");
    if (!renderCtx) return null;

    const gradient = renderCtx.createLinearGradient(0, 0, 0, WORLD.height);
    gradient.addColorStop(0, "#071427");
    gradient.addColorStop(0.48, "#031127");
    gradient.addColorStop(1, "#020913");
    renderCtx.fillStyle = gradient;
    renderCtx.fillRect(0, 0, WORLD.width, WORLD.height);

    renderCtx.strokeStyle = "rgba(74, 150, 255, 0.09)";
    renderCtx.lineWidth = 1;
    for (let x = 0; x <= WORLD.width; x += 120) {
      renderCtx.beginPath();
      renderCtx.moveTo(x + 0.5, 0);
      renderCtx.lineTo(x + 0.5, WORLD.height);
      renderCtx.stroke();
    }
    for (let y = 0; y <= WORLD.height; y += 120) {
      renderCtx.beginPath();
      renderCtx.moveTo(0, y + 0.5);
      renderCtx.lineTo(WORLD.width, y + 0.5);
      renderCtx.stroke();
    }

    for (let i = 0; i < 180; i += 1) {
      const x = rand(0, WORLD.width);
      const y = rand(0, WORLD.height);
      const size = rand(0.5, 1.8);
      renderCtx.fillStyle = `rgba(255,255,255,${rand(0.06, 0.3)})`;
      renderCtx.beginPath();
      renderCtx.arc(x, y, size, 0, TAU);
      renderCtx.fill();
    }

    return layer;
  }

  buildNebulae() {
    const hues = [188, 208, 326, 144, 34, 278];
    const nebulae = [];
    for (let i = 0; i < 6; i += 1) {
      nebulae.push({
        x: rand(220, WORLD.width - 220),
        y: rand(200, WORLD.height - 200),
        radius: rand(180, 320),
        hue: hues[i % hues.length],
        drift: rand(0, TAU)
      });
    }
    return nebulae;
  }

  initSnakes() {
    const spawns = this.generateSpawnPoints(CONFIG.snakeCount);
    for (let i = 0; i < CONFIG.snakeCount; i += 1) {
      const profile = getSnakeProfile(i);
      const snake = new Snake(profile, spawns[i]);
      if (snake.isPlayer) this.player = snake;
      this.snakes.push(snake);
    }
  }

  generateSpawnPoints(count) {
    const points = [];
    let attempts = 0;
    while (points.length < count && attempts < 1200) {
      attempts += 1;
      const x = rand(CONFIG.spawnMargin, WORLD.width - CONFIG.spawnMargin);
      const y = rand(CONFIG.spawnMargin, WORLD.height - CONFIG.spawnMargin);
      let safe = true;
      for (const point of points) {
        if (distanceSq(x, y, point.x, point.y) < CONFIG.spawnSafeRadius * CONFIG.spawnSafeRadius) {
          safe = false;
          break;
        }
      }
      if (safe) points.push({ x, y, angle: rand(0, TAU) });
    }

    if (points.length < count) {
      const cols = Math.ceil(Math.sqrt(count));
      const rows = Math.ceil(count / cols);
      const usableW = WORLD.width - CONFIG.spawnMargin * 2;
      const usableH = WORLD.height - CONFIG.spawnMargin * 2;
      for (let row = 0; row < rows && points.length < count; row += 1) {
        for (let col = 0; col < cols && points.length < count; col += 1) {
          const x = CONFIG.spawnMargin + usableW * ((col + 0.5) / cols);
          const y = CONFIG.spawnMargin + usableH * ((row + 0.5) / rows);
          points.push({ x, y, angle: rand(0, TAU) });
        }
      }
    }

    return shuffle(points).slice(0, count);
  }

  refreshLivingSnakes() {
    this.liveSnakes = this.snakes.filter((snake) => snake.alive);
  }

  countFruits() {
    let base = 0;
    let upgrade = 0;
    for (const fruit of this.fruits) {
      if (fruit.isUpgrade) upgrade += 1;
      else base += 1;
    }
    return { base, upgrade };
  }

  getFruitTargets() {
    const aliveCount = Math.max(1, this.liveSnakes.length || this.snakes.length);
    return {
      base: CONFIG.baseFruitTarget + Math.max(0, aliveCount - 6),
      upgrade: CONFIG.upgradeFruitTarget + Math.floor(Math.max(0, aliveCount - 2) / 4)
    };
  }

  seedFruits() {
    const targets = this.getFruitTargets();
    const counts = this.countFruits();
    while (counts.base < targets.base) {
      this.fruits.push(new Fruit(...Object.values(this.findOpenPoint(80, 40, false)), "basic"));
      counts.base += 1;
    }
    while (counts.upgrade < targets.upgrade) {
      this.fruits.push(new Fruit(...Object.values(this.findOpenPoint(90, 40, false)), pickUpgradeKind()));
      counts.upgrade += 1;
    }
  }

  ensureFruitTargets(maxSpawns = 4) {
    const counts = this.countFruits();
    const targets = this.getFruitTargets();
    let spawned = 0;
    while (counts.base < targets.base && spawned < maxSpawns) {
      const point = this.findOpenPoint(80, 32, false);
      this.fruits.push(new Fruit(point.x, point.y, "basic"));
      counts.base += 1;
      spawned += 1;
    }
    while (counts.upgrade < targets.upgrade && spawned < maxSpawns) {
      const point = this.findOpenPoint(92, 32, false);
      this.fruits.push(new Fruit(point.x, point.y, pickUpgradeKind()));
      counts.upgrade += 1;
      spawned += 1;
    }
  }

  findOpenPoint(padding = 80, attempts = 40, arenaOnly = true) {
    const area = arenaOnly ? this.arena : { x: 0, y: 0, width: WORLD.width, height: WORLD.height };
    for (let i = 0; i < attempts; i += 1) {
      const x = rand(area.x + padding, area.x + area.width - padding);
      const y = rand(area.y + padding, area.y + area.height - padding);
      let safe = true;
      for (const snake of this.liveSnakes) {
        if (distanceSq(x, y, snake.head.x, snake.head.y) < (padding + 80) * (padding + 80)) {
          safe = false;
          break;
        }
      }
      if (!safe) continue;
      for (const mine of this.landmines) {
        if (!mine.triggered && distanceSq(x, y, mine.x, mine.y) < (padding + 40) * (padding + 40)) {
          safe = false;
          break;
        }
      }
      if (!safe) continue;
      return { x, y };
    }
    return {
      x: clamp(area.x + area.width * 0.5 + rand(-area.width * 0.18, area.width * 0.18), padding, WORLD.width - padding),
      y: clamp(area.y + area.height * 0.5 + rand(-area.height * 0.18, area.height * 0.18), padding, WORLD.height - padding)
    };
  }

  updateArena(dt) {
    const aliveCount = Math.max(1, this.liveSnakes.length || this.snakes.length);
    const span = Math.max(1, this.snakes.length - 1);
    const ratio = clamp((aliveCount - 1) / span, 0, 1);
    const targetScale = CONFIG.arenaMinScale + (1 - CONFIG.arenaMinScale) * ratio;
    const alpha = dt > 0 ? 1 - Math.exp(-dt * 2.2) : 1;
    this.arenaScale = lerp(this.arenaScale, targetScale, alpha);
    const width = WORLD.width * this.arenaScale;
    const height = WORLD.height * this.arenaScale;
    this.arena = {
      x: (WORLD.width - width) * 0.5,
      y: (WORLD.height - height) * 0.5,
      width,
      height
    };
  }

  updateFeed(dt) {
    for (let i = this.feed.length - 1; i >= 0; i -= 1) {
      this.feed[i].life -= dt;
      if (this.feed[i].life <= 0) this.feed.splice(i, 1);
    }
  }

  addFeed(text, hue = 196) {
    this.feed.unshift({ text, hue, life: CONFIG.feedLife });
    if (this.feed.length > 4) this.feed.length = 4;
  }

  emitParticle(options) {
    if (this.particles.length >= CONFIG.maxParticles) return;
    this.particles.push(new Particle(options));
  }

  spawnBurst(x, y, color, count, minSpeed, maxSpeed, options = {}) {
    for (let i = 0; i < count; i += 1) {
      const angle = rand(0, TAU);
      const speed = rand(minSpeed, maxSpeed);
      this.emitParticle({
        x,
        y,
        vx: Math.cos(angle) * speed,
        vy: Math.sin(angle) * speed,
        life: options.life || rand(0.24, 0.48),
        size: options.size || rand(2.2, 4.4),
        sizeEnd: options.sizeEnd ?? 0,
        alpha: options.alpha ?? 1,
        drag: options.drag ?? 0.9,
        glow: options.glow || 0,
        color,
        layer: options.layer || "front"
      });
    }
  }

  spawnCollectBurst(x, y, hue, text) {
    this.spawnBurst(x, y, hsla(hue, 100, 74, 0.96), 7, 40, 140, { size: 3.2, glow: 12, life: 0.34 });
    this.emitParticle({
      x,
      y: y - 6,
      vx: rand(-16, 16),
      vy: -34,
      life: 0.72,
      alpha: 0.92,
      color: hsla(hue, 100, 82, 0.98),
      glow: 10,
      shape: "text",
      text,
      font: "900 14px 'Segoe UI'",
      rise: 26
    });
  }

  spawnDamageBurst(x, y, hue, amount) {
    const count = clamp(Math.round(amount * 1.8), 3, 11);
    this.spawnBurst(x, y, hsla(hue, 100, 70, 0.94), count, 40, 220, { size: 3.2, glow: 10, life: 0.3 });
    this.emitParticle({
      x,
      y: y - 4,
      vx: rand(-20, 20),
      vy: -30,
      life: 0.66,
      alpha: 0.92,
      color: "rgba(255, 236, 236, 0.98)",
      glow: 12,
      shape: "text",
      text: `-${Math.max(1, Math.round(amount))}`,
      font: "900 14px 'Segoe UI'",
      rise: 22
    });
  }

  spawnExplosion(x, y, hue, strength = 1) {
    this.spawnBurst(x, y, hsla(hue, 100, 68, 0.98), Math.round(12 * strength), 60, 260, { size: 4.2, glow: 16, life: 0.44 });
    this.spawnBurst(x, y, "rgba(255, 240, 220, 0.95)", Math.round(6 * strength), 40, 180, { size: 3.1, glow: 8, life: 0.28 });
  }

  bumpShake(amount) {
    this.shake = Math.min(14, this.shake + amount);
  }

  onSnakeEliminated(snake, killer) {
    this.refreshLivingSnakes();
    const killerText = killer && killer !== snake ? `${killer.name} vaporized ${snake.name}` : `${snake.name} was eliminated`;
    this.addFeed(killerText, killer ? killer.hue : snake.hue);
    this.spawnExplosion(snake.head.x, snake.head.y, snake.hue, 1.15);
    if (snake === this.player) this.playerEliminatedPulse = 1;

    const dropCount = this.fruits.length < 34 ? 4 : 2;
    for (let i = 0; i < dropCount; i += 1) {
      const angle = rand(0, TAU);
      const distanceValue = rand(26, 70);
      const kind = Math.random() < 0.16 ? pickUpgradeKind() : "basic";
      const fx = clamp(snake.head.x + Math.cos(angle) * distanceValue, CONFIG.fruitSpawnMargin, WORLD.width - CONFIG.fruitSpawnMargin);
      const fy = clamp(snake.head.y + Math.sin(angle) * distanceValue, CONFIG.fruitSpawnMargin, WORLD.height - CONFIG.fruitSpawnMargin);
      this.fruits.push(new Fruit(fx, fy, kind));
    }
  }

  updateLandmineSpawner(dt) {
    if (this.finished) return;
    const active = this.liveSnakes.length <= CONFIG.landmineActivationAliveCount;
    if (!active) return;
    if (!this.minePhaseStarted) {
      this.minePhaseStarted = true;
      this.nextLandmineAt = 1.2;
      this.addFeed("Land mines are now live", 2);
    }
    this.nextLandmineAt -= dt;
    if (this.nextLandmineAt > 0 || this.landmines.length >= CONFIG.landmineMax) return;
    const point = this.findOpenPoint(110, 48, true);
    this.landmines.push(new Landmine(point.x, point.y));
    this.nextLandmineAt = rand(CONFIG.landmineSpawnIntervalMin, CONFIG.landmineSpawnIntervalMax);
  }

  updateLandmines(dt) {
    for (let i = this.landmines.length - 1; i >= 0; i -= 1) {
      const mine = this.landmines[i];
      mine.update(dt);
      if (mine.dead) this.landmines.splice(i, 1);
    }
  }

  handleWallCollisions() {
    const arena = this.arena;
    for (const snake of this.liveSnakes) {
      if (!snake.alive) continue;
      let hit = false;
      snake.head.x = clamp(snake.head.x, arena.x + snake.headRadius, arena.x + arena.width - snake.headRadius);
      snake.head.y = clamp(snake.head.y, arena.y + snake.headRadius, arena.y + arena.height - snake.headRadius);
      if (snake.head.x === arena.x + snake.headRadius || snake.head.x === arena.x + arena.width - snake.headRadius) hit = true;
      if (snake.head.y === arena.y + snake.headRadius || snake.head.y === arena.y + arena.height - snake.headRadius) hit = true;
      if (hit) {
        snake.updateBody();
        if (snake.wallHitCooldown <= 0) {
          snake.wallHitCooldown = CONFIG.wallCrashCooldown;
          snake.applyDamage(this, CONFIG.wallDamage, null, snake.head.x, snake.head.y);
        }
      }
    }
  }

  handleFruitCollection() {
    for (const snake of this.liveSnakes) {
      if (!snake.alive) continue;
      for (let i = this.fruits.length - 1; i >= 0; i -= 1) {
        const fruit = this.fruits[i];
        const reach = snake.headRadius + fruit.radius * 0.9;
        if (distanceSq(snake.head.x, snake.head.y, fruit.x, fruit.y) <= reach * reach) {
          fruit.applyTo(this, snake);
          this.fruits.splice(i, 1);
          break;
        }
      }
    }
  }

  updateRockets(dt) {
    for (let i = this.rockets.length - 1; i >= 0; i -= 1) {
      const rocket = this.rockets[i];
      rocket.update(dt);
      if (rocket.dead) {
        this.rockets.splice(i, 1);
        continue;
      }

      let hit = false;
      for (const snake of this.liveSnakes) {
        if (!snake.alive || snake === rocket.owner) continue;
        const headReach = snake.headRadius + rocket.radius + 3;
        if (distanceSq(rocket.x, rocket.y, snake.head.x, snake.head.y) <= headReach * headReach) {
          snake.applyDamage(this, CONFIG.rocketDamage * 1.15, rocket.owner, rocket.x, rocket.y);
          this.spawnExplosion(rocket.x, rocket.y, rocket.owner.hue, 0.65);
          hit = true;
          break;
        }
        const stride = snake.body.length > 24 ? 2 : 1;
        for (let s = 2; s < snake.body.length; s += stride) {
          const segment = snake.body[s];
          const reach = segment.radius + rocket.radius + 2;
          if (distanceSq(rocket.x, rocket.y, segment.x, segment.y) <= reach * reach) {
            snake.applyDamage(this, CONFIG.rocketDamage, rocket.owner, rocket.x, rocket.y);
            this.spawnExplosion(rocket.x, rocket.y, rocket.owner.hue, 0.55);
            hit = true;
            break;
          }
        }
        if (hit) break;
      }

      if (hit) this.rockets.splice(i, 1);
    }
  }

  handleSnakeCollisions() {
    for (let i = 0; i < this.liveSnakes.length; i += 1) {
      const a = this.liveSnakes[i];
      if (!a.alive) continue;
      for (let j = i + 1; j < this.liveSnakes.length; j += 1) {
        const b = this.liveSnakes[j];
        if (!b.alive) continue;

        const minDist = a.headRadius + b.headRadius - 2;
        const dx = b.head.x - a.head.x;
        const dy = b.head.y - a.head.y;
        const distValue = Math.hypot(dx, dy) || 0.0001;
        if (distValue < minDist) {
          const push = (minDist - distValue) * 0.5;
          const nx = dx / distValue;
          const ny = dy / distValue;
          a.head.x -= nx * push;
          a.head.y -= ny * push;
          b.head.x += nx * push;
          b.head.y += ny * push;
          a.updateBody();
          b.updateBody();
          if (a.headCrashCooldown <= 0 && b.headCrashCooldown <= 0) {
            a.headCrashCooldown = CONFIG.headCrashCooldown;
            b.headCrashCooldown = CONFIG.headCrashCooldown;
            a.applyDamage(this, CONFIG.headCrashDamage, b, a.head.x, a.head.y);
            b.applyDamage(this, CONFIG.headCrashDamage, a, b.head.x, b.head.y);
          }
        }

        this.checkHeadIntoBody(a, b);
        this.checkHeadIntoBody(b, a);
      }
    }
  }

  checkHeadIntoBody(headSnake, bodySnake) {
    if (!headSnake.alive || !bodySnake.alive || headSnake.bodyHitCooldown > 0) return;
    const stride = bodySnake.body.length > 26 ? 2 : 1;
    for (let i = 3; i < bodySnake.body.length; i += stride) {
      const segment = bodySnake.body[i];
      const reach = headSnake.headRadius * 0.8 + segment.radius;
      if (distanceSq(headSnake.head.x, headSnake.head.y, segment.x, segment.y) <= reach * reach) {
        const baseDamage = headSnake.isChargingDash ? CONFIG.chargeDamage : CONFIG.bodyCrashDamage;
        headSnake.bodyHitCooldown = headSnake.isChargingDash ? CONFIG.chargeHitCooldown : CONFIG.bodyCrashCooldown;
        headSnake.applyDamage(this, baseDamage, bodySnake, segment.x, segment.y);
        if (headSnake.isChargingDash) {
          bodySnake.applyDamage(this, CONFIG.chargeDamage * 0.45, headSnake, segment.x, segment.y);
        }
        break;
      }
    }
  }

  handleLandmineContacts() {
    for (const mine of this.landmines) {
      if (mine.triggered) continue;
      for (const snake of this.liveSnakes) {
        if (!snake.alive || snake.landmineHitCooldown > 0) continue;
        const headReach = snake.headRadius + mine.radius;
        if (distanceSq(snake.head.x, snake.head.y, mine.x, mine.y) <= headReach * headReach) {
          snake.landmineHitCooldown = CONFIG.landmineTriggerCooldown;
          mine.trigger(this, snake, mine.x, mine.y, false);
          break;
        }
        const stride = snake.body.length > 26 ? 2 : 1;
        let bodyHit = false;
        for (let i = 2; i < snake.body.length; i += stride) {
          const segment = snake.body[i];
          const reach = segment.radius + mine.radius;
          if (distanceSq(segment.x, segment.y, mine.x, mine.y) <= reach * reach) {
            snake.landmineHitCooldown = CONFIG.landmineTriggerCooldown;
            mine.trigger(this, snake, segment.x, segment.y, true);
            bodyHit = true;
            break;
          }
        }
        if (bodyHit) break;
      }
    }
  }

  updateParticles(dt) {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      if (!this.particles[i].update(dt)) this.particles.splice(i, 1);
    }
    this.flash = Math.max(0, this.flash - dt * 1.8);
    this.shake = Math.max(0, this.shake - dt * 18);
    this.playerEliminatedPulse = Math.max(0, this.playerEliminatedPulse - dt * 0.95);
  }

  getLeader() {
    let leader = null;
    for (const snake of this.snakes) {
      if (!snake.alive) continue;
      if (!leader || snake.kills > leader.kills || (snake.kills === leader.kills && snake.hp > leader.hp)) leader = snake;
    }
    return leader;
  }

  updateCamera(dt) {
    const focus = this.player && this.player.alive ? this.player : this.getLeader();
    const targetX = focus ? focus.head.x : WORLD.width * 0.5;
    const targetY = focus ? focus.head.y : WORLD.height * 0.5;
    const arenaFactor = this.arena.width / WORLD.width;
    const speedZoom = focus && focus.boosting ? -0.05 : 0;
    const chargeZoom = focus && focus.isChargingDash ? -0.08 : 0;
    const targetZoom = clamp(lerp(0.7, 1.02, arenaFactor) + speedZoom + chargeZoom, 0.58, 1.08);
    const alpha = dt > 0 ? 1 - Math.exp(-dt * 4.2) : 1;
    this.camera.x = lerp(this.camera.x, targetX, alpha);
    this.camera.y = lerp(this.camera.y, targetY, alpha);
    this.camera.zoom = lerp(this.camera.zoom, targetZoom, alpha);
  }

  updateVictoryShowcase(dt) {
    if (!this.winner || !this.winner.alive) return;
    const winner = this.winner;
    const centerX = this.arena.x + this.arena.width * 0.5;
    const centerY = this.arena.y + this.arena.height * 0.5;
    const targetX = centerX + Math.cos(this.time * 0.82) * this.arena.width * 0.16;
    const targetY = centerY + Math.sin(this.time * 1.06) * this.arena.height * 0.12;
    const desiredAngle = angleTo(winner.head.x, winner.head.y, targetX, targetY);
    const diff = angleDiff(winner.angle, desiredAngle);
    winner.turnIntent = clamp(diff * 2.2, -1, 1);
    winner.boosting = false;
    winner.angle = normalizeAngle(winner.angle + winner.turnIntent * CONFIG.turnRate * dt * 0.92);
    const cruiseSpeed = CONFIG.snakeSpeed + 28 + Math.sin(this.time * 2.4) * 16;
    winner.head.x += Math.cos(winner.angle) * cruiseSpeed * dt;
    winner.head.y += Math.sin(winner.angle) * cruiseSpeed * dt;
    winner.head.x = clamp(winner.head.x, this.arena.x + winner.headRadius, this.arena.x + this.arena.width - winner.headRadius);
    winner.head.y = clamp(winner.head.y, this.arena.y + winner.headRadius, this.arena.y + this.arena.height - winner.headRadius);
    winner.updateBody();

    this.victorySparkTimer -= dt;
    if (this.victorySparkTimer <= 0) {
      this.victorySparkTimer = 0.12;
      this.spawnBurst(
        winner.head.x - Math.cos(winner.angle) * winner.headRadius * 1.2,
        winner.head.y - Math.sin(winner.angle) * winner.headRadius * 1.2,
        hsla(winner.hue, 100, 74, 0.92),
        3,
        18,
        86,
        { size: 2.6, sizeEnd: 0, glow: 8, life: 0.22, layer: "back" }
      );
    }
  }

  snapCamera() {
    const focus = this.player || this.snakes[0];
    if (!focus) return;
    this.camera.x = focus.head.x;
    this.camera.y = focus.head.y;
    this.camera.zoom = 0.84;
  }

  checkVictory() {
    if (this.finished) return;
    if (this.liveSnakes.length <= 1) {
      this.finished = true;
      this.winner = this.liveSnakes[0] || null;
    }
  }

  getRenderBounds(padding = 120) {
    const zoom = Math.max(0.001, this.camera.zoom);
    return {
      left: this.camera.x - view.width / (2 * zoom) - padding,
      right: this.camera.x + view.width / (2 * zoom) + padding,
      top: this.camera.y - view.height / (2 * zoom) - padding,
      bottom: this.camera.y + view.height / (2 * zoom) + padding
    };
  }

  toggleImpactShake() {
    this.settings.impactShake = !this.settings.impactShake;
  }

  update(dt) {
    this.time += this.finished ? dt * 0.22 : dt;
    this.updateFeed(dt);
    this.updateParticles(dt);
    if (this.paused) {
      this.updateCamera(dt);
      return;
    }
    if (this.finished) {
      this.updateVictoryShowcase(dt);
      this.updateCamera(dt);
      return;
    }

    this.refreshLivingSnakes();
    this.updateArena(dt);
    this.ensureFruitTargets(4);
    this.updateLandmineSpawner(dt);

    for (const fruit of this.fruits) fruit.update(dt);
    for (const snake of this.liveSnakes) snake.update(this, dt);

    this.handleWallCollisions();
    this.handleFruitCollection();
    this.updateRockets(dt);
    this.handleSnakeCollisions();
    this.updateLandmines(dt);
    this.handleLandmineContacts();
    this.refreshLivingSnakes();
    this.checkVictory();
    this.updateCamera(dt);
  }

  render(renderCtx) {
    renderCtx.setTransform(view.dpr, 0, 0, view.dpr, 0, 0);
    renderCtx.clearRect(0, 0, view.width, view.height);
    renderCtx.fillStyle = "#030611";
    renderCtx.fillRect(0, 0, view.width, view.height);

    const shakeAmount = this.settings.impactShake ? this.shake : 0;
    const shakeX = rand(-shakeAmount, shakeAmount);
    const shakeY = rand(-shakeAmount, shakeAmount);

    renderCtx.save();
    renderCtx.translate(view.width / 2 + shakeX, view.height / 2 + shakeY);
    renderCtx.scale(this.camera.zoom, this.camera.zoom);
    renderCtx.translate(-this.camera.x, -this.camera.y);
    drawWorld(this, renderCtx);
    drawWorldObjects(this, renderCtx);
    renderCtx.restore();

    drawHud(this, renderCtx);
    drawOverlay(this, renderCtx);
  }
  }
  SG.Game = Game;
})();
