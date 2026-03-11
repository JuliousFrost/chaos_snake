(() => {
  const SG = window.SnakeGame;
  const {
    CONFIG,
    TAU,
    WORLD,
    view,
    clamp,
    ellipsizeText,
    formatTime,
    hsla,
    pathRoundRect,
    drawPanel
  } = SG;

  function drawHud(game, renderCtx) {
  const player = game.player;
  const alive = game.liveSnakes.length ? game.liveSnakes : game.snakes.filter((snake) => snake.alive);
  const leaderboard = [...game.snakes].sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    if (b.kills !== a.kills) return b.kills - a.kills;
    if (b.hp !== a.hp) return b.hp - a.hp;
    return b.score - a.score;
  });

  const hudPadding = 18;
  const panelGap = 18;
  const topPanelX = hudPadding;
  const topPanelY = hudPadding;
  const rightPanelY = hudPadding;
  const rightPanelWidth = clamp(view.width * 0.22, 286, 320);
  const rightPanelX = view.width - rightPanelWidth - hudPadding;
  const leftPanelMaxWidth = Math.max(340, rightPanelX - topPanelX - panelGap);
  const topPanelWidth = Math.min(372, leftPanelMaxWidth);
  const topPanelHeight = 116;
  const bottomPanelWidth = Math.min(690, leftPanelMaxWidth);
  const bottomPanelHeight = 176;
  const bottomPanelX = hudPadding;
  const bottomPanelY = view.height - bottomPanelHeight - hudPadding;

  const compactLeaderboard = leaderboard.length > 9 || view.height < 820;
  const rowHeight = compactLeaderboard ? 22 : 24;
  const miniW = rightPanelWidth - 32;
  const miniH = compactLeaderboard ? 50 : 56;
  const rowsHeight = leaderboard.length * rowHeight;
  const feedRows = Math.min(3, game.feed.length);
  const rightPanelHeight = 120 + rowsHeight + miniH + 24 + feedRows * 18;

  drawPanel(renderCtx, topPanelX, topPanelY, topPanelWidth, topPanelHeight);
  drawPanel(renderCtx, rightPanelX, rightPanelY, rightPanelWidth, rightPanelHeight);
  drawPanel(renderCtx, bottomPanelX, bottomPanelY, bottomPanelWidth, bottomPanelHeight);

  const drawChip = (x, y, text, accent, fill = "rgba(8, 15, 28, 0.82)") => {
    const width = renderCtx.measureText(text).width + 22;
    renderCtx.fillStyle = fill;
    renderCtx.strokeStyle = accent;
    renderCtx.lineWidth = 1;
    pathRoundRect(renderCtx, x, y, width, 24, 12);
    renderCtx.fill();
    renderCtx.stroke();
    renderCtx.fillStyle = "rgba(238, 247, 255, 0.92)";
    renderCtx.fillText(text, x + 11, y + 16);
    return width;
  };

  const topTextX = topPanelX + 16;
  renderCtx.textAlign = "left";
  renderCtx.fillStyle = "rgba(240, 252, 255, 0.96)";
  renderCtx.font = "900 22px 'Segoe UI'";
  renderCtx.fillText("CHAOS SNAKE", topTextX, topPanelY + 30);
  renderCtx.fillStyle = "rgba(190, 232, 255, 0.62)";
  renderCtx.font = "700 11px 'Segoe UI'";
  renderCtx.fillText("fast arena combat", topTextX, topPanelY + 48);

  renderCtx.font = "800 11px 'Segoe UI'";
  renderCtx.fillStyle = "rgba(238, 247, 255, 0.92)";
  let chipX = topTextX;
  chipX += drawChip(chipX, topPanelY + 60, `TIME ${formatTime(game.time)}`, "rgba(120, 218, 255, 0.3)") + 8;
  chipX += drawChip(chipX, topPanelY + 60, `ALIVE ${alive.length}/${game.snakes.length}`, "rgba(140, 255, 200, 0.26)") + 8;
  drawChip(chipX, topPanelY + 60, game.minePhaseStarted ? "MINES HOT" : "MINES COLD", game.minePhaseStarted ? "rgba(255, 128, 128, 0.34)" : "rgba(255, 214, 120, 0.24)");

  renderCtx.fillStyle = "rgba(214, 239, 255, 0.9)";
  renderCtx.font = "700 13px 'Segoe UI'";
  renderCtx.fillText("A/D turn   W boost   Space rocket   Hold F fang   Esc pause", topTextX, topPanelY + 94);
  renderCtx.fillStyle = "rgba(190, 232, 255, 0.62)";
  renderCtx.font = "700 12px 'Segoe UI'";
  renderCtx.fillText("Eat fruit, trap rivals, survive the shrink.", topTextX, topPanelY + 110);

  const innerX = bottomPanelX + 16;
  const hpBarWidth = Math.min(320, bottomPanelWidth * 0.46);
  const meterWidth = Math.min(132, bottomPanelWidth * 0.19);
  const meterGap = 14;
  const metersX = bottomPanelX + bottomPanelWidth - 16 - meterWidth * 2 - meterGap;
  const hpRatio = clamp(player.hp / CONFIG.maxHp, 0, 1);
  const chargeFill = player.isChargingDash
    ? 1
    : player.chargeHold > 0
      ? player.chargeHold / CONFIG.chargeHoldDuration
      : player.chargeCooldown > 0
        ? 1 - player.chargeCooldown / CONFIG.chargeCooldown
        : 0;

  renderCtx.fillStyle = "rgba(240, 252, 255, 0.95)";
  renderCtx.font = "900 20px 'Segoe UI'";
  renderCtx.fillText("PLAYER HUD", innerX, bottomPanelY + 28);
  renderCtx.fillStyle = hsla(player.hue, 100, 78, 0.9);
  renderCtx.font = "800 12px 'Segoe UI'";
  renderCtx.fillText(player.name, innerX, bottomPanelY + 46);
  renderCtx.fillStyle = "rgba(228, 247, 255, 0.9)";
  renderCtx.fillText(`MASS ${Math.ceil(player.hp)} / ${CONFIG.maxHp}`, innerX, bottomPanelY + 66);
  renderCtx.fillStyle = "rgba(11, 20, 38, 0.85)";
  renderCtx.fillRect(innerX, bottomPanelY + 74, hpBarWidth, 20);
  const hpGradient = renderCtx.createLinearGradient(innerX, 0, innerX + hpBarWidth, 0);
  hpGradient.addColorStop(0, hsla(player.hue, 100, 64, 1));
  hpGradient.addColorStop(1, hsla(player.hue + 32, 100, 74, 1));
  renderCtx.fillStyle = hpGradient;
  renderCtx.fillRect(innerX, bottomPanelY + 74, hpBarWidth * hpRatio, 20);
  renderCtx.strokeStyle = "rgba(215, 248, 255, 0.28)";
  renderCtx.lineWidth = 1.5;
  renderCtx.strokeRect(innerX, bottomPanelY + 74, hpBarWidth, 20);

  const drawMeterCard = (x, y, title, fill, accent, label) => {
    renderCtx.save();
    renderCtx.fillStyle = "rgba(10, 18, 34, 0.92)";
    renderCtx.strokeStyle = accent;
    renderCtx.lineWidth = 1;
    pathRoundRect(renderCtx, x, y, meterWidth, 58, 14);
    renderCtx.fill();
    renderCtx.stroke();
    renderCtx.fillStyle = "rgba(188, 228, 255, 0.68)";
    renderCtx.font = "800 11px 'Segoe UI'";
    renderCtx.textAlign = "left";
    renderCtx.fillText(title, x + 10, y + 16);
    renderCtx.fillStyle = "rgba(239, 248, 255, 0.96)";
    renderCtx.font = "900 12px 'Segoe UI'";
    renderCtx.fillText(label, x + 10, y + 34);
    renderCtx.fillStyle = "rgba(11, 20, 38, 0.88)";
    renderCtx.fillRect(x + 10, y + 40, meterWidth - 20, 10);
    renderCtx.fillStyle = accent;
    renderCtx.fillRect(x + 10, y + 40, (meterWidth - 20) * fill, 10);
    renderCtx.strokeStyle = "rgba(215, 248, 255, 0.18)";
    renderCtx.strokeRect(x + 10, y + 40, meterWidth - 20, 10);
    renderCtx.restore();
  };

  const rocketFill = player.rocketCooldown <= 0 ? 1 : 1 - player.rocketCooldown / CONFIG.rocketCooldown;
  const rocketLabel = player.rocketCooldown <= 0 ? (player.hasTripleBuff ? "TRIPLE" : "READY") : `${player.rocketCooldown.toFixed(1)}s`;
  const chargeLabel = player.isChargingDash
    ? "DASH"
    : player.chargeHold > 0
      ? `${player.chargeHold.toFixed(1)}s`
      : player.chargeCooldown > 0
        ? `${player.chargeCooldown.toFixed(1)}s`
        : "READY";
  drawMeterCard(metersX, bottomPanelY + 20, "ROCKET", rocketFill, player.rocketCooldown <= 0 ? "rgba(255, 209, 105, 0.94)" : "rgba(120, 195, 255, 0.92)", rocketLabel);
  drawMeterCard(metersX + meterWidth + meterGap, bottomPanelY + 20, "FANG", chargeFill, player.isChargingDash ? "rgba(255, 122, 89, 0.98)" : player.chargeHold > 0 ? "rgba(255, 166, 96, 0.96)" : player.chargeCooldown > 0 ? "rgba(138, 218, 255, 0.88)" : "rgba(96, 248, 184, 0.82)", chargeLabel);

  const statY = bottomPanelY + 110;
  const statGap = 10;
  const statWidth = Math.min(98, (bottomPanelWidth - 32 - statGap * 5) / 5);
  const drawStatCard = (x, label, value, accent) => {
    renderCtx.fillStyle = "rgba(10, 18, 34, 0.92)";
    renderCtx.strokeStyle = accent;
    renderCtx.lineWidth = 1;
    pathRoundRect(renderCtx, x, statY, statWidth, 42, 12);
    renderCtx.fill();
    renderCtx.stroke();
    renderCtx.fillStyle = "rgba(188, 228, 255, 0.64)";
    renderCtx.font = "800 10px 'Segoe UI'";
    renderCtx.textAlign = "left";
    renderCtx.fillText(label, x + 8, statY + 14);
    renderCtx.fillStyle = "rgba(242, 250, 255, 0.96)";
    renderCtx.font = "900 13px 'Segoe UI'";
    renderCtx.fillText(String(value), x + 8, statY + 31);
  };
  drawStatCard(innerX, "KILLS", player.kills, hsla(player.hue + 26, 100, 72, 0.38));
  drawStatCard(innerX + statWidth + statGap, "FRUIT", player.fruits, "rgba(255, 196, 92, 0.4)");
  drawStatCard(innerX + (statWidth + statGap) * 2, "SURV", formatTime(player.survival), "rgba(124, 214, 255, 0.38)");

  const buffChips = [];
  if (player.effects.speed > 0) buffChips.push({ text: `SPD ${player.effects.speed.toFixed(1)}s`, accent: "rgba(120, 255, 164, 0.32)" });
  if (player.effects.triple > 0) buffChips.push({ text: `TRI ${player.effects.triple.toFixed(1)}s`, accent: "rgba(212, 132, 255, 0.32)" });
  if (player.effects.shield > 0) buffChips.push({ text: `SHD ${player.effects.shield.toFixed(1)}s`, accent: "rgba(132, 230, 255, 0.34)" });
  if (!buffChips.length) buffChips.push({ text: player.boosting ? "BOOST ACTIVE" : "NO BUFFS", accent: player.boosting ? "rgba(255, 166, 96, 0.32)" : "rgba(255,255,255,0.12)" });

  let buffX = innerX + (statWidth + statGap) * 3 + 6;
  renderCtx.font = "800 11px 'Segoe UI'";
  renderCtx.textAlign = "left";
  for (const buff of buffChips) {
    if (buffX > bottomPanelX + bottomPanelWidth - 120) break;
    buffX += drawChip(buffX, statY + 8, buff.text, buff.accent, "rgba(8, 15, 28, 0.86)") + 8;
  }

  renderCtx.fillStyle = "rgba(240, 252, 255, 0.95)";
  renderCtx.font = "900 17px 'Segoe UI'";
  renderCtx.textAlign = "left";
  renderCtx.fillText("RANKING", rightPanelX + 16, rightPanelY + 30);
  renderCtx.fillStyle = "rgba(192, 232, 255, 0.68)";
  renderCtx.font = "700 12px 'Segoe UI'";
  renderCtx.fillText(`${alive.length} alive`, rightPanelX + 16, rightPanelY + 48);

  const rowX = rightPanelX + 12;
  const rowW = rightPanelWidth - 24;
  for (let i = 0; i < leaderboard.length; i += 1) {
    const snake = leaderboard[i];
    const rowY = rightPanelY + 62 + i * rowHeight;
    const rowH = rowHeight - 4;
    const accent = hsla(snake.hue, 96, snake.alive ? 70 : 46, snake.alive ? 0.85 : 0.38);
    renderCtx.fillStyle = snake === player
      ? "rgba(36, 74, 110, 0.88)"
      : snake.alive
        ? "rgba(10, 20, 38, 0.76)"
        : "rgba(16, 20, 30, 0.56)";
    renderCtx.strokeStyle = snake === player ? "rgba(163, 229, 255, 0.46)" : "rgba(130, 208, 255, 0.16)";
    renderCtx.lineWidth = 1;
    pathRoundRect(renderCtx, rowX, rowY, rowW, rowH, 12);
    renderCtx.fill();
    renderCtx.stroke();

    renderCtx.fillStyle = accent;
    pathRoundRect(renderCtx, rowX + 1, rowY + 1, 5, rowH - 2, 6);
    renderCtx.fill();

    renderCtx.fillStyle = snake === player ? "rgba(255, 255, 255, 0.98)" : "rgba(230, 246, 255, 0.86)";
    renderCtx.font = "900 11px 'Segoe UI'";
    renderCtx.textAlign = "center";
    renderCtx.fillText(String(i + 1), rowX + 17, rowY + rowH / 2 + 4);

    renderCtx.textAlign = "left";
    renderCtx.font = snake === player ? "800 12px 'Segoe UI'" : "700 12px 'Segoe UI'";
    renderCtx.fillStyle = snake === player ? "rgba(255, 255, 255, 0.98)" : snake.alive ? "rgba(213, 242, 255, 0.84)" : "rgba(157, 182, 198, 0.56)";
    renderCtx.fillText(ellipsizeText(renderCtx, snake.name, rowW - 118), rowX + 30, rowY + rowH / 2 + 4);
    renderCtx.textAlign = "right";
    renderCtx.fillStyle = accent;
    renderCtx.font = "800 11px 'Segoe UI'";
    renderCtx.fillText(snake.alive ? `${Math.ceil(snake.hp)} HP` : `K ${snake.kills}`, rowX + rowW - 10, rowY + rowH / 2 + 4);
  }

  const miniX = rightPanelX + 16;
  const miniY = rightPanelY + 80 + rowsHeight;
  renderCtx.textAlign = "left";
  renderCtx.fillStyle = "rgba(190, 232, 255, 0.62)";
  renderCtx.font = "700 11px 'Segoe UI'";
  renderCtx.fillText("RADAR", miniX, miniY - 8);
  renderCtx.fillStyle = "rgba(8, 15, 30, 0.9)";
  pathRoundRect(renderCtx, miniX, miniY, miniW, miniH, 12);
  renderCtx.fill();
  renderCtx.strokeStyle = "rgba(145, 226, 255, 0.24)";
  renderCtx.stroke();

  const arena = game.arena;
  renderCtx.strokeStyle = "rgba(120, 228, 255, 0.42)";
  renderCtx.lineWidth = 1.2;
  renderCtx.strokeRect(miniX + (arena.x / WORLD.width) * miniW, miniY + (arena.y / WORLD.height) * miniH, (arena.width / WORLD.width) * miniW, (arena.height / WORLD.height) * miniH);
  for (const fruit of game.fruits) {
    const fx = miniX + (fruit.x / WORLD.width) * miniW;
    const fy = miniY + (fruit.y / WORLD.height) * miniH;
    renderCtx.fillStyle = fruit.isUpgrade ? hsla(fruit.hue, 100, 80, 1) : hsla(fruit.hue, 100, 72, 0.8);
    renderCtx.beginPath();
    renderCtx.arc(fx, fy, fruit.isUpgrade ? 2.8 : 1.8, 0, TAU);
    renderCtx.fill();
  }
  for (const landmine of game.landmines) {
    const mx = miniX + (landmine.x / WORLD.width) * miniW;
    const my = miniY + (landmine.y / WORLD.height) * miniH;
    renderCtx.fillStyle = "rgba(255, 82, 82, 0.95)";
    renderCtx.beginPath();
    renderCtx.arc(mx, my, 2.2, 0, TAU);
    renderCtx.fill();
  }
  for (const snake of game.snakes) {
    const sx = miniX + (snake.head.x / WORLD.width) * miniW;
    const sy = miniY + (snake.head.y / WORLD.height) * miniH;
    renderCtx.fillStyle = snake.alive ? hsla(snake.hue, 100, 72, 0.96) : "rgba(120, 132, 140, 0.46)";
    renderCtx.beginPath();
    renderCtx.arc(sx, sy, snake === player ? 3.6 : 2.8, 0, TAU);
    renderCtx.fill();
  }

  const feedStartY = miniY + miniH + 24;
  if (feedRows > 0) {
    renderCtx.textAlign = "left";
    renderCtx.fillStyle = "rgba(188, 230, 255, 0.56)";
    renderCtx.font = "800 11px 'Segoe UI'";
    renderCtx.fillText("FEED", rightPanelX + 16, feedStartY - 10);
    let feedY = feedStartY + 8;
    renderCtx.font = "800 12px 'Segoe UI'";
    for (let i = 0; i < feedRows; i += 1) {
      const item = game.feed[i];
      const alpha = clamp(item.life / CONFIG.feedLife, 0, 1);
      renderCtx.fillStyle = hsla(item.hue, 100, 78, alpha);
      renderCtx.fillText(ellipsizeText(renderCtx, item.text, rightPanelWidth - 32), rightPanelX + 16, feedY);
      feedY += 18;
    }
  }
  }

  SG.drawHud = drawHud;
})();
