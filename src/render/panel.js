(() => {
  const SG = window.SnakeGame;
  const { pathRoundRect } = SG;

  function drawPanel(renderCtx, x, y, width, height) {
    renderCtx.save();
    const panelFill = renderCtx.createLinearGradient(x, y, x, y + height);
    panelFill.addColorStop(0, "rgba(12, 20, 40, 0.8)");
    panelFill.addColorStop(0.55, "rgba(7, 12, 26, 0.74)");
    panelFill.addColorStop(1, "rgba(4, 8, 20, 0.82)");
    renderCtx.fillStyle = panelFill;
    renderCtx.strokeStyle = "rgba(136, 228, 255, 0.18)";
    renderCtx.lineWidth = 1.5;
    renderCtx.shadowBlur = 18;
    renderCtx.shadowColor = "rgba(75, 191, 255, 0.16)";
    pathRoundRect(renderCtx, x, y, width, height, 16);
    renderCtx.fill();
    renderCtx.stroke();
    renderCtx.shadowBlur = 0;
    renderCtx.fillStyle = "rgba(255, 255, 255, 0.05)";
    pathRoundRect(renderCtx, x + 1.5, y + 1.5, width - 3, Math.max(18, height * 0.14), 14);
    renderCtx.fill();
    renderCtx.restore();
  }

  SG.drawPanel = drawPanel;
})();
