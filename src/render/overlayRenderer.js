(() => {
  const SG = window.SnakeGame;
  const {
    view,
    clamp,
    drawWrappedList,
    formatTime,
    hsla,
    measureWrappedListHeight,
    pathRoundRect,
    drawPanel
  } = SG;

  function drawOverlay(game, renderCtx) {
  if (game.flash > 0) {
    renderCtx.fillStyle = `rgba(255, 255, 255, ${game.flash * 0.18})`;
    renderCtx.fillRect(0, 0, view.width, view.height);
  }

  const vignette = renderCtx.createRadialGradient(
    view.width / 2,
    view.height / 2,
    Math.min(view.width, view.height) * 0.2,
    view.width / 2,
    view.height / 2,
    Math.max(view.width, view.height) * 0.65
  );
  vignette.addColorStop(0, "rgba(0,0,0,0)");
  vignette.addColorStop(1, "rgba(0,0,0,0.48)");
  renderCtx.fillStyle = vignette;
  renderCtx.fillRect(0, 0, view.width, view.height);

  if (!game.player.alive && !game.finished) {
    const alpha = 0.32 + Math.sin(game.time * 5) * 0.08 + game.playerEliminatedPulse * 0.2;
    renderCtx.fillStyle = `rgba(255, 58, 58, ${alpha})`;
    renderCtx.font = "900 34px 'Segoe UI'";
    renderCtx.textAlign = "center";
    renderCtx.fillText("PLAYER ELIMINATED", view.width / 2, 80);
    renderCtx.fillStyle = "rgba(255, 218, 218, 0.8)";
    renderCtx.font = "700 16px 'Segoe UI'";
    renderCtx.fillText("The camera follows the leader now. Press R to jump back in.", view.width / 2, 108);
  }

  if (game.paused) {
    renderCtx.fillStyle = "rgba(4, 7, 16, 0.68)";
    renderCtx.fillRect(0, 0, view.width, view.height);

    const panelWidth = Math.min(980, view.width - 36);
    const compactLayout = panelWidth < 880 || view.height < 700;
    const cards = [
      {
        title: "WIN",
        items: [
          "Be the last snake alive.",
          "Fruit heals and powers skills.",
          "Arena shrinks as snakes fall."
        ]
      },
      {
        title: "KEYS",
        items: [
          "A / D turn",
          "W boost, Space rocket",
          "Hold F for fang dash"
        ]
      },
      {
        title: "DANGER",
        items: [
          "Red mines arm late game.",
          "Esc / P pause, R restart.",
          `C toggles shake: ${game.settings.impactShake ? "ON" : "OFF"}`
        ]
      }
    ];

    renderCtx.font = compactLayout ? "700 14px 'Segoe UI'" : "700 15px 'Segoe UI'";
    renderCtx.textAlign = "left";
    const innerWidth = panelWidth - 68;
    const cardGap = compactLayout ? 14 : 18;
    const cardWidth = compactLayout ? innerWidth : (innerWidth - cardGap * 2) / 3;
    const lineHeight = compactLayout ? 19 : 20;
    const itemGap = 6;
    const cardHeights = cards.map((card) => 52 + measureWrappedListHeight(renderCtx, card.items, cardWidth - 28, lineHeight, itemGap));
    const cardsHeight = compactLayout
      ? cardHeights.reduce((sum, height) => sum + height, 0) + cardGap * (cards.length - 1)
      : Math.max(...cardHeights);
    const panelHeight = compactLayout ? 136 + cardsHeight : 160 + cardsHeight;
    const panelX = (view.width - panelWidth) / 2;
    const panelY = Math.max(16, (view.height - panelHeight) / 2);

    const drawSectionBox = (x, y, width, height) => {
      renderCtx.save();
      renderCtx.fillStyle = "rgba(7, 13, 26, 0.58)";
      renderCtx.strokeStyle = "rgba(138, 226, 255, 0.14)";
      renderCtx.lineWidth = 1;
      pathRoundRect(renderCtx, x, y, width, height, 16);
      renderCtx.fill();
      renderCtx.stroke();
      renderCtx.restore();
    };

    drawPanel(renderCtx, panelX, panelY, panelWidth, panelHeight);
    renderCtx.fillStyle = "rgba(242, 250, 255, 0.96)";
    renderCtx.font = "900 44px 'Segoe UI'";
    renderCtx.textAlign = "center";
    renderCtx.fillText("PAUSED", view.width / 2, panelY + 58);
    renderCtx.fillStyle = "rgba(188, 228, 255, 0.68)";
    renderCtx.font = "700 15px 'Segoe UI'";
    renderCtx.fillText("Quick reference", view.width / 2, panelY + 82);

    let cardY = panelY + 110;
    for (let i = 0; i < cards.length; i += 1) {
      const card = cards[i];
      const x = compactLayout ? panelX + 34 : panelX + 34 + i * (cardWidth + cardGap);
      const y = compactLayout ? cardY : panelY + 110;
      const height = compactLayout ? cardHeights[i] : cardsHeight;
      drawSectionBox(x, y, cardWidth, height);
      renderCtx.textAlign = "left";
      renderCtx.fillStyle = "rgba(226, 245, 255, 0.94)";
      renderCtx.font = "900 18px 'Segoe UI'";
      renderCtx.fillText(card.title, x + 14, y + 24);
      renderCtx.fillStyle = "rgba(213, 238, 255, 0.84)";
      renderCtx.font = compactLayout ? "700 14px 'Segoe UI'" : "700 15px 'Segoe UI'";
      drawWrappedList(renderCtx, card.items, x + 14, y + 50, cardWidth - 28, lineHeight, itemGap);
      if (compactLayout) cardY += height + cardGap;
    }
  }

  if (game.finished) {
    renderCtx.fillStyle = "rgba(4, 7, 16, 0.52)";
    renderCtx.fillRect(0, 0, view.width, view.height);

    const title = game.winner ? `${game.winner.name} WINS` : "TOTAL ANNIHILATION";
    const subtitle = game.winner === game.player
      ? "You ruled the arena."
      : game.player.alive
        ? "The dust settles."
        : "You got shredded before the end.";

    renderCtx.textAlign = "center";
    renderCtx.fillStyle = "rgba(208, 236, 255, 0.72)";
    renderCtx.font = "800 16px 'Segoe UI'";
    renderCtx.fillText("CONGRATULATIONS", view.width / 2, view.height / 2 - 78);
    renderCtx.fillStyle = game.winner ? hsla(game.winner.hue, 100, 74, 0.98) : "rgba(255, 168, 120, 0.95)";
    renderCtx.font = "900 54px 'Segoe UI'";
    renderCtx.fillText(title, view.width / 2, view.height / 2 - 28);
    renderCtx.fillStyle = "rgba(242, 250, 255, 0.92)";
    renderCtx.font = "700 20px 'Segoe UI'";
    renderCtx.fillText(subtitle, view.width / 2, view.height / 2 + 10);
    renderCtx.font = "700 16px 'Segoe UI'";
    renderCtx.fillStyle = "rgba(206, 232, 255, 0.82)";
    renderCtx.fillText("Press R to restart the match.", view.width / 2, view.height / 2 + 40);
    renderCtx.fillText(
      `Player stats: HP ${Math.ceil(game.player.hp)} | Kills ${game.player.kills} | Fruit ${game.player.fruits} | Survival ${formatTime(game.player.survival)}`,
      view.width / 2,
      view.height / 2 + 66
    );
  }
  }

  SG.drawOverlay = drawOverlay;
})();
