(() => {
  const SG = window.SnakeGame;
  const { DPR_CAP, Game, input, view } = SG;

  const canvas = document.getElementById("game");
  if (!(canvas instanceof HTMLCanvasElement)) {
    throw new Error("Canvas element #game was not found.");
  }

  const ctx = canvas.getContext("2d", { alpha: false, desynchronized: true }) || canvas.getContext("2d");
  if (!ctx) {
    throw new Error("2D rendering context is unavailable.");
  }

  function resize() {
    view.width = window.innerWidth;
    view.height = window.innerHeight;
    view.dpr = Math.min(window.devicePixelRatio || 1, DPR_CAP);
    canvas.width = Math.round(view.width * view.dpr);
    canvas.height = Math.round(view.height * view.dpr);
  }

  resize();

  let game = new Game();
  let lastTime = performance.now();

  function restartGame() {
    game = new Game();
    lastTime = performance.now();
  }

  function togglePause() {
    game.paused = !game.paused;
  }

  window.addEventListener("resize", () => {
    resize();
    game.updateCamera(0);
  });

  window.addEventListener("blur", () => {
    game.paused = true;
    input.fire = false;
    input.charge = false;
    input.boost = false;
  });

  window.addEventListener("keydown", (event) => {
    const { code } = event;
    if (code === "ArrowLeft" || code === "KeyA") input.left = true;
    if (code === "ArrowRight" || code === "KeyD") input.right = true;
    if (code === "ArrowUp" || code === "KeyW") input.boost = true;
    if (code === "Space") {
      input.fire = true;
      event.preventDefault();
    }
    if (code === "KeyF") {
      input.charge = true;
      event.preventDefault();
    }
    if (code === "KeyP" || code === "Escape") {
      togglePause();
      event.preventDefault();
    }
    if (code === "KeyC" && game.paused) {
      game.toggleImpactShake();
      event.preventDefault();
    }
    if (code === "KeyR") {
      restartGame();
      event.preventDefault();
    }
  });

  window.addEventListener("keyup", (event) => {
    const { code } = event;
    if (code === "ArrowLeft" || code === "KeyA") input.left = false;
    if (code === "ArrowRight" || code === "KeyD") input.right = false;
    if (code === "ArrowUp" || code === "KeyW") input.boost = false;
    if (code === "Space") input.fire = false;
    if (code === "KeyF") input.charge = false;
  });

  function frame(time) {
    const dt = Math.min(0.033, (time - lastTime) / 1000 || 0.016);
    lastTime = time;
    game.update(dt);
    game.render(ctx);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
