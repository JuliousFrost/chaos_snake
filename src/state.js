(() => {
  const SG = window.SnakeGame || (window.SnakeGame = {});

  const view = {
    width: 0,
    height: 0,
    dpr: 1
  };

  const input = {
    left: false,
    right: false,
    boost: false,
    fire: false,
    charge: false
  };

  Object.assign(SG, { view, input });
})();
