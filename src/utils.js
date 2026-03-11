(() => {
  const SG = window.SnakeGame || (window.SnakeGame = {});
  const { TAU } = SG;

  const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
  const lerp = (a, b, t) => a + (b - a) * t;
  const rand = (min, max) => min + Math.random() * (max - min);
  const randInt = (min, max) => Math.floor(rand(min, max + 1));
  const distance = (ax, ay, bx, by) => Math.hypot(bx - ax, by - ay);
  const distanceSq = (ax, ay, bx, by) => {
    const dx = bx - ax;
    const dy = by - ay;
    return dx * dx + dy * dy;
  };
  const angleTo = (ax, ay, bx, by) => Math.atan2(by - ay, bx - ax);
  const normalizeAngle = (angle) => Math.atan2(Math.sin(angle), Math.cos(angle));
  const angleDiff = (from, to) => normalizeAngle(to - from);
  const formatTime = (value) => {
    const total = Math.max(0, Math.floor(value));
    const minutes = String(Math.floor(total / 60)).padStart(2, "0");
    const seconds = String(total % 60).padStart(2, "0");
    return minutes + ":" + seconds;
  };
  const hsla = (h, s, l, a) => `hsla(${h} ${s}% ${l}% / ${a})`;
  const circleIntersectsBounds = (x, y, radius, bounds) => !bounds || (
    x + radius >= bounds.left &&
    x - radius <= bounds.right &&
    y + radius >= bounds.top &&
    y - radius <= bounds.bottom
  );
  const shuffle = (items) => {
    for (let i = items.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [items[i], items[j]] = [items[j], items[i]];
    }
    return items;
  };
  const pathRoundRect = (renderCtx, x, y, width, height, radius) => {
    const r = Math.min(radius, width * 0.5, height * 0.5);
    renderCtx.beginPath();
    renderCtx.moveTo(x + r, y);
    renderCtx.lineTo(x + width - r, y);
    renderCtx.quadraticCurveTo(x + width, y, x + width, y + r);
    renderCtx.lineTo(x + width, y + height - r);
    renderCtx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
    renderCtx.lineTo(x + r, y + height);
    renderCtx.quadraticCurveTo(x, y + height, x, y + height - r);
    renderCtx.lineTo(x, y + r);
    renderCtx.quadraticCurveTo(x, y, x + r, y);
    renderCtx.closePath();
  };
  const wrapTextLines = (renderCtx, text, maxWidth) => {
    const value = String(text ?? "");
    if (!value) return [""];
    if (!Number.isFinite(maxWidth) || maxWidth <= 0) return [value];

    const words = value.split(/\s+/).filter(Boolean);
    if (!words.length) return [""];

    const lines = [];
    let current = words[0];
    for (let i = 1; i < words.length; i += 1) {
      const candidate = current + " " + words[i];
      if (renderCtx.measureText(candidate).width <= maxWidth) current = candidate;
      else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
    return lines;
  };
  const drawWrappedText = (renderCtx, text, x, y, maxWidth, lineHeight) => {
    const lines = Array.isArray(text) ? text : wrapTextLines(renderCtx, text, maxWidth);
    for (let i = 0; i < lines.length; i += 1) {
      renderCtx.fillText(lines[i], x, y + i * lineHeight);
    }
    return lines.length;
  };
  const ellipsizeText = (renderCtx, text, maxWidth) => {
    const value = String(text ?? "");
    if (!Number.isFinite(maxWidth) || maxWidth <= 0 || renderCtx.measureText(value).width <= maxWidth) return value;
    let clipped = value;
    while (clipped.length > 0 && renderCtx.measureText(clipped + "...").width > maxWidth) {
      clipped = clipped.slice(0, -1);
    }
    return (clipped.trimEnd() || value.slice(0, 1)) + "...";
  };
  const measureWrappedListHeight = (renderCtx, items, maxWidth, lineHeight, itemGap) => {
    if (!items.length) return 0;
    let height = 0;
    for (const item of items) {
      height += wrapTextLines(renderCtx, item, maxWidth - 18).length * lineHeight + itemGap;
    }
    return Math.max(0, height - itemGap);
  };
  const drawWrappedList = (renderCtx, items, x, y, maxWidth, lineHeight, itemGap) => {
    let cursor = y;
    for (const item of items) {
      const lines = wrapTextLines(renderCtx, item, maxWidth - 18);
      renderCtx.beginPath();
      renderCtx.arc(x + 5, cursor - 5, 3, 0, TAU);
      renderCtx.fill();
      renderCtx.fillText(lines[0], x + 16, cursor);
      for (let i = 1; i < lines.length; i += 1) {
        renderCtx.fillText(lines[i], x + 16, cursor + i * lineHeight);
      }
      cursor += lines.length * lineHeight + itemGap;
    }
    return cursor;
  };
  const pickUpgradeKind = () => {
    const roll = Math.random();
    if (roll < 0.38) return "speed";
    if (roll < 0.7) return "triple";
    return "shield";
  };

  Object.assign(SG, {
    clamp,
    lerp,
    rand,
    randInt,
    distance,
    distanceSq,
    angleTo,
    normalizeAngle,
    angleDiff,
    formatTime,
    hsla,
    circleIntersectsBounds,
    shuffle,
    pathRoundRect,
    wrapTextLines,
    drawWrappedText,
    ellipsizeText,
    measureWrappedListHeight,
    drawWrappedList,
    pickUpgradeKind
  });
})();
