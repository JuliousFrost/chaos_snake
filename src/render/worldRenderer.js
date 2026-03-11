(() => {
  const SG = window.SnakeGame;
  const { CONFIG, TAU, WORLD, circleIntersectsBounds, hsla } = SG;

  function drawParticles(game, renderCtx, layer, bounds = null) {
    for (const particle of game.particles) {
      if (particle.layer !== layer) continue;
      const radius = particle.shape === "text"
        ? 72
        : Math.max(6, particle.size, particle.sizeEnd, particle.glow * 0.9);
      if (!circleIntersectsBounds(particle.x, particle.y, radius, bounds)) continue;
      particle.draw(renderCtx);
    }
  }

  function drawWorld(game, renderCtx) {
  if (game.staticWorldCanvas) {
    renderCtx.drawImage(game.staticWorldCanvas, 0, 0);
  } else {
    renderCtx.fillStyle = "#071322";
    renderCtx.fillRect(0, 0, WORLD.width, WORLD.height);
  }

  for (const nebula of game.nebulae) {
    const offsetX = Math.sin(game.time * 0.08 + nebula.drift) * 24;
    const offsetY = Math.cos(game.time * 0.06 + nebula.drift) * 18;
    const gradient = renderCtx.createRadialGradient(
      nebula.x + offsetX,
      nebula.y + offsetY,
      0,
      nebula.x + offsetX,
      nebula.y + offsetY,
      nebula.radius
    );
    gradient.addColorStop(0, hsla(nebula.hue, 100, 60, 0.12));
    gradient.addColorStop(0.55, hsla(nebula.hue + 30, 90, 46, 0.05));
    gradient.addColorStop(1, "rgba(0,0,0,0)");
    renderCtx.fillStyle = gradient;
    renderCtx.beginPath();
    renderCtx.arc(nebula.x + offsetX, nebula.y + offsetY, nebula.radius, 0, TAU);
    renderCtx.fill();
  }

  const arena = game.arena;
  renderCtx.fillStyle = "rgba(2, 6, 12, 0.54)";
  renderCtx.fillRect(0, 0, WORLD.width, arena.y);
  renderCtx.fillRect(0, arena.y, arena.x, arena.height);
  renderCtx.fillRect(arena.x + arena.width, arena.y, WORLD.width - (arena.x + arena.width), arena.height);
  renderCtx.fillRect(0, arena.y + arena.height, WORLD.width, WORLD.height - (arena.y + arena.height));

  renderCtx.strokeStyle = "rgba(112, 231, 255, 0.52)";
  renderCtx.lineWidth = 8;
  renderCtx.shadowBlur = 20;
  renderCtx.shadowColor = "rgba(78, 194, 255, 0.42)";
  renderCtx.strokeRect(arena.x, arena.y, arena.width, arena.height);
  renderCtx.shadowBlur = 0;

  renderCtx.strokeStyle = "rgba(255, 255, 255, 0.14)";
  renderCtx.lineWidth = 2;
  renderCtx.strokeRect(arena.x + 14, arena.y + 14, arena.width - 28, arena.height - 28);
  }

  function drawWorldObjects(game, renderCtx) {
  const bounds = game.getRenderBounds(180);
  drawParticles(game, renderCtx, "back", bounds);
  for (const fruit of game.fruits) {
    if (circleIntersectsBounds(fruit.x, fruit.y, fruit.radius * 2.4, bounds)) fruit.draw(renderCtx, game.time);
  }
  for (const landmine of game.landmines) {
    if (circleIntersectsBounds(landmine.x, landmine.y, landmine.radius * 3, bounds)) landmine.draw(renderCtx, game.time);
  }
  for (const snake of game.snakes) {
    const bodyRadius = snake.headRadius + snake.body.length * CONFIG.segmentSpacing * 0.82;
    if (circleIntersectsBounds(snake.head.x, snake.head.y, bodyRadius, bounds)) snake.draw(renderCtx, game.time, bounds);
  }
  for (const rocket of game.rockets) {
    if (circleIntersectsBounds(rocket.x, rocket.y, 42, bounds)) rocket.draw(renderCtx);
  }
  drawParticles(game, renderCtx, "front", bounds);
  }

  Object.assign(SG, { drawWorld, drawWorldObjects });
})();
