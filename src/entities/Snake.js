(() => {
  const SG = window.SnakeGame;
  const {
    CONFIG,
    TAU,
    input,
    Rocket,
    angleDiff,
    angleTo,
    circleIntersectsBounds,
    clamp,
    distanceSq,
    hsla,
    lerp,
    normalizeAngle,
    rand,
    randInt
  } = SG;

  class Snake {
  constructor(profile, spawn) {
    this.name = profile.name;
    this.hue = profile.hue;
    this.isPlayer = Boolean(profile.player);
    this.alive = true;

    this.head = { x: spawn.x, y: spawn.y };
    this.angle = spawn.angle ?? rand(0, TAU);
    this.turnIntent = 0;
    this.boosting = false;
    this.boostDrain = 0;

    this.hp = this.isPlayer ? CONFIG.startHp : randInt(CONFIG.minAiHp, CONFIG.startHp + 3);
    this.headRadius = 15;
    this.body = [];
    this.effects = { speed: 0, triple: 0, shield: 0 };

    this.kills = 0;
    this.fruits = 0;
    this.survival = 0;
    this.score = 0;

    this.rocketCooldown = rand(0, CONFIG.rocketCooldown * 0.7);
    this.chargeHold = 0;
    this.chargeCooldown = 0;
    this.isChargingDash = false;
    this.chargeDashTimer = 0;
    this.bodyHitCooldown = 0;
    this.wallHitCooldown = 0;
    this.headCrashCooldown = 0;
    this.landmineHitCooldown = 0;

    this.aiTimer = rand(CONFIG.aiThinkIntervalMin, CONFIG.aiThinkIntervalMax);
    this.aiState = {
      turn: 0,
      boost: false,
      fire: false,
      charge: false
    };

    this.syncBodyLength(true);
    this.updateScore();
  }

  get hasTripleBuff() {
    return this.effects.triple > 0;
  }

  get hasShieldBuff() {
    return this.effects.shield > 0;
  }

  getDesiredSegments() {
    return clamp(Math.round(10 + this.hp * 0.42), 11, 38);
  }

  syncBodyLength(force = false) {
    this.headRadius = 14 + (this.hp / CONFIG.maxHp) * 3.2;
    const target = this.getDesiredSegments();
    if (force && this.body.length === 0) {
      const backX = this.head.x - Math.cos(this.angle) * this.headRadius;
      const backY = this.head.y - Math.sin(this.angle) * this.headRadius;
      for (let i = 0; i < target; i += 1) {
        const t = 1 - i / Math.max(1, target - 1);
        this.body.push({
          x: backX - Math.cos(this.angle) * (i + 1) * CONFIG.segmentSpacing,
          y: backY - Math.sin(this.angle) * (i + 1) * CONFIG.segmentSpacing,
          radius: Math.max(4.6, lerp(5.2, this.headRadius * 0.82, t))
        });
      }
      return;
    }

    while (this.body.length < target) {
      const tail = this.body[this.body.length - 1] || { x: this.head.x, y: this.head.y, radius: this.headRadius * 0.78 };
      this.body.push({ x: tail.x, y: tail.y, radius: tail.radius });
    }
    while (this.body.length > target) this.body.pop();
  }

  updateScore() {
    this.score = Math.round(this.kills * 120 + this.fruits * 18 + this.hp * 10 + this.survival * 3);
  }

  heal(amount) {
    if (!this.alive) return;
    this.hp = clamp(this.hp + amount, 0, CONFIG.maxHp);
    this.syncBodyLength();
    this.updateScore();
  }

  applyDamage(game, amount, attacker = null, hitX = this.head.x, hitY = this.head.y) {
    if (!this.alive || amount <= 0) return false;
    const mitigation = this.effects.shield > 0 ? 1 - CONFIG.shieldDamageReduction : 1;
    const damage = Math.max(0.2, amount * mitigation);
    this.hp = Math.max(0, this.hp - damage);
    this.syncBodyLength();
    this.updateScore();
    game.flash = Math.min(1, game.flash + damage * 0.025);
    game.bumpShake(damage * 0.65);
    game.spawnDamageBurst(hitX, hitY, this.hue, damage);
    if (this.hp <= 0.01) {
      this.die(game, attacker);
    }
    return true;
  }

  die(game, killer = null) {
    if (!this.alive) return;
    this.alive = false;
    this.hp = 0;
    if (killer && killer !== this && killer.alive) {
      killer.kills += 1;
      killer.updateScore();
    }
    game.onSnakeEliminated(this, killer);
  }

  updateEffects(dt) {
    this.rocketCooldown = Math.max(0, this.rocketCooldown - dt);
    this.chargeCooldown = Math.max(0, this.chargeCooldown - dt);
    this.bodyHitCooldown = Math.max(0, this.bodyHitCooldown - dt);
    this.wallHitCooldown = Math.max(0, this.wallHitCooldown - dt);
    this.headCrashCooldown = Math.max(0, this.headCrashCooldown - dt);
    this.landmineHitCooldown = Math.max(0, this.landmineHitCooldown - dt);
    this.effects.speed = Math.max(0, this.effects.speed - dt);
    this.effects.triple = Math.max(0, this.effects.triple - dt);
    this.effects.shield = Math.max(0, this.effects.shield - dt);
    if (this.isChargingDash) {
      this.chargeDashTimer = Math.max(0, this.chargeDashTimer - dt);
      if (this.chargeDashTimer <= 0) this.isChargingDash = false;
    }
  }

  chooseAiState(game) {
    const arena = game.arena;
    const margin = 120;
    let targetX = arena.x + arena.width * 0.5;
    let targetY = arena.y + arena.height * 0.5;
    let closestFruit = null;
    let closestFruitDist = Infinity;
    let upgradeFruit = null;
    let upgradeFruitDist = Infinity;
    let closestEnemy = null;
    let closestEnemyDist = Infinity;
    let weakestEnemy = null;
    let weakestScore = Infinity;

    for (const fruit of game.fruits) {
      const distSqValue = distanceSq(this.head.x, this.head.y, fruit.x, fruit.y);
      if (fruit.isUpgrade && distSqValue < upgradeFruitDist) {
        upgradeFruit = fruit;
        upgradeFruitDist = distSqValue;
      }
      if (distSqValue < closestFruitDist) {
        closestFruit = fruit;
        closestFruitDist = distSqValue;
      }
    }

    for (const snake of game.liveSnakes) {
      if (snake === this) continue;
      const distSqValue = distanceSq(this.head.x, this.head.y, snake.head.x, snake.head.y);
      if (distSqValue < closestEnemyDist) {
        closestEnemy = snake;
        closestEnemyDist = distSqValue;
      }
      const score = distSqValue + snake.hp * 240;
      if (score < weakestScore) {
        weakestScore = score;
        weakestEnemy = snake;
      }
    }

    const nearWall = (
      this.head.x < arena.x + margin ||
      this.head.x > arena.x + arena.width - margin ||
      this.head.y < arena.y + margin ||
      this.head.y > arena.y + arena.height - margin
    );

    if (nearWall) {
      targetX = arena.x + arena.width * 0.5;
      targetY = arena.y + arena.height * 0.5;
    } else if (this.hp < CONFIG.startHp * 0.7 && closestFruit) {
      targetX = closestFruit.x;
      targetY = closestFruit.y;
    } else if ((!this.hasShieldBuff || !this.hasTripleBuff) && upgradeFruit) {
      targetX = upgradeFruit.x;
      targetY = upgradeFruit.y;
    } else if (closestEnemy && Math.sqrt(closestEnemyDist) < 260 && this.hp >= closestEnemy.hp - 3) {
      targetX = closestEnemy.head.x;
      targetY = closestEnemy.head.y;
    } else if (weakestEnemy) {
      targetX = weakestEnemy.head.x;
      targetY = weakestEnemy.head.y;
    } else if (closestFruit) {
      targetX = closestFruit.x;
      targetY = closestFruit.y;
    }

    let avoidX = 0;
    let avoidY = 0;
    for (const mine of game.landmines) {
      if (mine.triggered) continue;
      const dx = this.head.x - mine.x;
      const dy = this.head.y - mine.y;
      const distSqValue = dx * dx + dy * dy;
      if (distSqValue < 180 * 180) {
        const distValue = Math.sqrt(distSqValue) || 1;
        const force = 1 - distValue / 180;
        avoidX += (dx / distValue) * force * 220;
        avoidY += (dy / distValue) * force * 220;
      }
    }

    targetX += avoidX;
    targetY += avoidY;

    const desiredAngle = angleTo(this.head.x, this.head.y, targetX, targetY);
    const diff = angleDiff(this.angle, desiredAngle);
    this.aiState.turn = clamp(diff * 2.2, -1, 1);

    const enemyDistance = closestEnemy ? Math.sqrt(closestEnemyDist) : Infinity;
    this.aiState.boost = enemyDistance > 190 && enemyDistance < 520 && this.hp > CONFIG.minBoostHp + 2;
    this.aiState.fire = Boolean(
      closestEnemy &&
      enemyDistance < 340 &&
      Math.abs(angleDiff(this.angle, angleTo(this.head.x, this.head.y, closestEnemy.head.x, closestEnemy.head.y))) < 0.24
    );
    this.aiState.charge = Boolean(
      closestEnemy &&
      enemyDistance < 135 &&
      this.hp > closestEnemy.hp - 1 &&
      Math.abs(angleDiff(this.angle, angleTo(this.head.x, this.head.y, closestEnemy.head.x, closestEnemy.head.y))) < 0.44
    );
  }

  processCharge(game, chargeWanted, dt) {
    if (this.isChargingDash) return;
    if (this.chargeCooldown > 0 || this.hp <= CONFIG.minChargeHp) {
      this.chargeHold = 0;
      return;
    }

    if (!chargeWanted) {
      this.chargeHold = Math.max(0, this.chargeHold - dt * 6);
      return;
    }

    this.chargeHold = Math.min(CONFIG.chargeHoldDuration, this.chargeHold + dt);
    if (this.chargeHold >= CONFIG.chargeHoldDuration) {
      this.chargeHold = 0;
      this.chargeCooldown = CONFIG.chargeCooldown;
      this.isChargingDash = true;
      this.chargeDashTimer = CONFIG.chargeDashDuration;
      game.addFeed(`${this.name} launched a spear dash`, this.hue);
      game.spawnBurst(this.head.x, this.head.y, hsla(this.hue, 100, 76, 0.94), 10, 70, 220, { size: 4.2, glow: 14 });
    }
  }

  tryShoot(game) {
    if (!this.alive || this.rocketCooldown > 0 || game.rockets.length >= CONFIG.maxRockets) return;
    const spreadAngles = this.hasTripleBuff ? [-CONFIG.tripleRocketSpread, 0, CONFIG.tripleRocketSpread] : [0];
    const noseOffset = this.headRadius + 12;
    for (const spread of spreadAngles) {
      const angle = this.angle + spread;
      game.rockets.push(new Rocket(
        this.head.x + Math.cos(angle) * noseOffset,
        this.head.y + Math.sin(angle) * noseOffset,
        angle,
        this
      ));
    }
    this.rocketCooldown = CONFIG.rocketCooldown;
    game.spawnBurst(
      this.head.x + Math.cos(this.angle) * (this.headRadius + 8),
      this.head.y + Math.sin(this.angle) * (this.headRadius + 8),
      hsla(this.hue, 100, 74, 0.95),
      this.hasTripleBuff ? 8 : 5,
      60,
      160,
      { size: 3.5, sizeEnd: 0.2, glow: 10 }
    );
  }

  getMoveSpeed() {
    if (this.isChargingDash) return CONFIG.chargeDashSpeed;
    const speedBonus = this.effects.speed > 0 ? CONFIG.speedFruitSpeedBonus : 0;
    const boostBonus = this.effects.speed > 0 ? CONFIG.speedFruitBoostBonus : 0;
    if (this.boosting && this.hp > CONFIG.minBoostHp) return CONFIG.boostSpeed + boostBonus;
    return CONFIG.snakeSpeed + speedBonus;
  }

  updateBody() {
    this.syncBodyLength();
    const headBackX = this.head.x - Math.cos(this.angle) * this.headRadius * 0.55;
    const headBackY = this.head.y - Math.sin(this.angle) * this.headRadius * 0.55;
    let targetX = headBackX;
    let targetY = headBackY;
    for (let i = 0; i < this.body.length; i += 1) {
      const seg = this.body[i];
      const desired = i === 0 ? this.headRadius * 0.94 : CONFIG.segmentSpacing;
      const dx = targetX - seg.x;
      const dy = targetY - seg.y;
      const distValue = Math.hypot(dx, dy) || 0.0001;
      const nx = dx / distValue;
      const ny = dy / distValue;
      seg.x = targetX - nx * desired;
      seg.y = targetY - ny * desired;
      const taper = 1 - i / Math.max(1, this.body.length - 1);
      seg.radius = Math.max(4.4, lerp(5.1, this.headRadius * 0.82, taper));
      targetX = seg.x;
      targetY = seg.y;
    }
  }

  update(game, dt) {
    if (!this.alive) return;

    this.survival += dt;
    this.updateEffects(dt);

    let fireWanted = false;
    let chargeWanted = false;
    if (this.isPlayer) {
      this.turnIntent = (input.right ? 1 : 0) - (input.left ? 1 : 0);
      this.boosting = input.boost && this.hp > CONFIG.minBoostHp && !this.isChargingDash;
      fireWanted = input.fire;
      chargeWanted = input.charge;
    } else {
      this.aiTimer -= dt;
      if (this.aiTimer <= 0) {
        this.aiTimer = rand(CONFIG.aiThinkIntervalMin, CONFIG.aiThinkIntervalMax);
        this.chooseAiState(game);
      }
      this.turnIntent = this.aiState.turn;
      this.boosting = this.aiState.boost && this.hp > CONFIG.minBoostHp && !this.isChargingDash;
      fireWanted = this.aiState.fire;
      chargeWanted = this.aiState.charge;
    }

    this.processCharge(game, chargeWanted, dt);
    if (this.chargeHold > 0 && !this.isChargingDash) this.boosting = false;
    if (!this.isChargingDash && this.chargeHold <= 0 && fireWanted) this.tryShoot(game);

    const turnRate = CONFIG.turnRate * (this.isChargingDash ? 0.58 : 1);
    this.angle = normalizeAngle(this.angle + this.turnIntent * turnRate * dt);

    if (this.boosting) {
      this.boostDrain += dt;
      while (this.boostDrain >= CONFIG.boostHpInterval) {
        this.boostDrain -= CONFIG.boostHpInterval;
        if (this.hp > CONFIG.minBoostHp) this.hp = Math.max(CONFIG.minBoostHp, this.hp - 0.35);
      }
    } else {
      this.boostDrain = 0;
    }

    const speed = this.getMoveSpeed();
    this.head.x += Math.cos(this.angle) * speed * dt;
    this.head.y += Math.sin(this.angle) * speed * dt;
    this.updateBody();
    this.updateScore();
  }

  draw(renderCtx, time, bounds) {
    if (!circleIntersectsBounds(this.head.x, this.head.y, this.headRadius + this.body.length * CONFIG.segmentSpacing, bounds)) return;

    renderCtx.save();
    for (let i = this.body.length - 1; i >= 0; i -= 1) {
      const seg = this.body[i];
      if (!circleIntersectsBounds(seg.x, seg.y, seg.radius * 2.1, bounds)) continue;
      const t = 1 - i / Math.max(1, this.body.length - 1);
      const light = this.alive ? lerp(33, 68, t) : lerp(18, 36, t);
      renderCtx.fillStyle = hsla(this.hue, 92, light, this.alive ? 0.96 : 0.34);
      renderCtx.shadowBlur = this.alive ? 10 : 0;
      renderCtx.shadowColor = hsla(this.hue, 100, 66, 0.32);
      renderCtx.beginPath();
      renderCtx.arc(seg.x, seg.y, seg.radius, 0, TAU);
      renderCtx.fill();
    }
    renderCtx.restore();

    const chargePreview = clamp(this.isChargingDash ? 1 : this.chargeHold / CONFIG.chargeHoldDuration, 0, 1);
    if (this.effects.shield > 0) {
      const shieldPulse = 1 + Math.sin(time * 7 + this.hue) * 0.08;
      renderCtx.strokeStyle = `rgba(132, 230, 255, ${0.35 + this.effects.shield / CONFIG.shieldFruitDuration * 0.25})`;
      renderCtx.lineWidth = 3;
      renderCtx.beginPath();
      renderCtx.arc(this.head.x, this.head.y, (this.headRadius + 7) * shieldPulse, 0, TAU);
      renderCtx.stroke();
    }

    renderCtx.save();
    renderCtx.translate(this.head.x, this.head.y);
    renderCtx.rotate(this.angle);

    if (chargePreview > 0.01) {
      const fangLen = this.headRadius * (0.9 + chargePreview * 2.35);
      const fangWidth = this.headRadius * (0.15 + chargePreview * 0.14);
      renderCtx.shadowBlur = 26 * chargePreview + 6;
      renderCtx.shadowColor = `rgba(255, 173, 118, ${0.4 + chargePreview * 0.4})`;
      renderCtx.fillStyle = `rgba(255, 163, 118, ${0.18 + chargePreview * 0.24})`;
      renderCtx.beginPath();
      renderCtx.moveTo(this.headRadius * 0.76, -fangWidth * 1.45);
      renderCtx.lineTo(this.headRadius + fangLen, 0);
      renderCtx.lineTo(this.headRadius * 0.76, fangWidth * 1.45);
      renderCtx.closePath();
      renderCtx.fill();
      renderCtx.fillStyle = `rgba(255, 240, 220, ${0.42 + chargePreview * 0.42})`;
      renderCtx.beginPath();
      renderCtx.moveTo(this.headRadius * 0.88, -fangWidth * 0.7);
      renderCtx.lineTo(this.headRadius + fangLen * 0.98, 0);
      renderCtx.lineTo(this.headRadius * 0.88, fangWidth * 0.7);
      renderCtx.closePath();
      renderCtx.fill();
    }

    const headGradient = renderCtx.createLinearGradient(-this.headRadius, 0, this.headRadius * 1.2, 0);
    headGradient.addColorStop(0, hsla(this.hue + 20, 100, this.alive ? 78 : 38, this.alive ? 0.96 : 0.52));
    headGradient.addColorStop(1, hsla(this.hue - 10, 96, this.alive ? 55 : 30, this.alive ? 0.98 : 0.5));
    renderCtx.fillStyle = headGradient;
    renderCtx.shadowBlur = this.alive ? 18 : 0;
    renderCtx.shadowColor = hsla(this.hue, 100, 68, 0.45);
    renderCtx.beginPath();
    renderCtx.moveTo(-this.headRadius * 0.94, -this.headRadius * 0.68);
    renderCtx.quadraticCurveTo(this.headRadius * 0.02, -this.headRadius * 1.02, this.headRadius * 1.16, 0);
    renderCtx.quadraticCurveTo(this.headRadius * 0.02, this.headRadius * 1.02, -this.headRadius * 0.94, this.headRadius * 0.68);
    renderCtx.quadraticCurveTo(-this.headRadius * 1.12, 0, -this.headRadius * 0.94, -this.headRadius * 0.68);
    renderCtx.closePath();
    renderCtx.fill();

    renderCtx.fillStyle = "rgba(255, 255, 255, 0.18)";
    renderCtx.beginPath();
    renderCtx.ellipse(-this.headRadius * 0.16, -this.headRadius * 0.28, this.headRadius * 0.42, this.headRadius * 0.22, -0.28, 0, TAU);
    renderCtx.fill();

    renderCtx.strokeStyle = "rgba(255, 255, 255, 0.18)";
    renderCtx.lineWidth = 1.4;
    renderCtx.beginPath();
    renderCtx.moveTo(-this.headRadius * 0.28, 0);
    renderCtx.quadraticCurveTo(this.headRadius * 0.26, this.headRadius * 0.18, this.headRadius * 0.86, 0);
    renderCtx.stroke();

    renderCtx.fillStyle = "rgba(246, 250, 255, 0.96)";
    renderCtx.beginPath();
    renderCtx.ellipse(this.headRadius * 0.2, -this.headRadius * 0.24, 2.8, 2.1, 0.2, 0, TAU);
    renderCtx.ellipse(this.headRadius * 0.2, this.headRadius * 0.24, 2.8, 2.1, -0.2, 0, TAU);
    renderCtx.fill();
    renderCtx.fillStyle = "rgba(26, 36, 54, 0.96)";
    renderCtx.beginPath();
    renderCtx.arc(this.headRadius * 0.38, -this.headRadius * 0.24, 1.1, 0, TAU);
    renderCtx.arc(this.headRadius * 0.38, this.headRadius * 0.24, 1.1, 0, TAU);
    renderCtx.fill();
    renderCtx.restore();

    renderCtx.save();
    renderCtx.textAlign = "center";
    const barY = this.head.y - this.headRadius - 22;
    const barW = 52;
    renderCtx.fillStyle = "rgba(5, 10, 20, 0.76)";
    renderCtx.fillRect(this.head.x - barW * 0.5, barY, barW, 6);
    renderCtx.fillStyle = hsla(this.hue, 100, 74, this.alive ? 0.95 : 0.3);
    renderCtx.fillRect(this.head.x - barW * 0.5, barY, barW * clamp(this.hp / CONFIG.maxHp, 0, 1), 6);
    renderCtx.strokeStyle = "rgba(255, 255, 255, 0.16)";
    renderCtx.strokeRect(this.head.x - barW * 0.5, barY, barW, 6);
    renderCtx.font = this.isPlayer ? "900 12px 'Segoe UI'" : "800 11px 'Segoe UI'";
    renderCtx.fillStyle = this.isPlayer ? "rgba(255, 255, 255, 0.98)" : "rgba(230, 244, 255, 0.88)";
    renderCtx.fillText(this.name, this.head.x, barY - 6);
    renderCtx.restore();
  }
  }
  SG.Snake = Snake;
})();
