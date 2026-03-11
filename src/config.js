(() => {
  const SG = window.SnakeGame || (window.SnakeGame = {});

  const TAU = Math.PI * 2;
  const DPR_CAP = 2;

  const WORLD = {
    width: 2600,
    height: 1500
  };

  const CONFIG = {
    snakeCount: 10,
    startHp: 34,
    minAiHp: 30,
    maxHp: 58,
    minBoostHp: 10,
    minChargeHp: 6,
    snakeSpeed: 208,
    boostSpeed: 316,
    turnRate: 3.08,
    segmentSpacing: 13,
    rocketSpeed: 760,
    rocketLife: 1.12,
    rocketCooldown: 0.72,
    rocketDamage: 2.4,
    rocketRadius: 7,
    tripleRocketSpread: 0.15,
    wallDamage: 1.35,
    headCrashDamage: 1.45,
    bodyCrashDamage: 1.15,
    bodyCrashCooldown: 0.38,
    wallCrashCooldown: 0.32,
    headCrashCooldown: 0.24,
    chargeHoldDuration: 1.5,
    chargeCooldown: 1.9,
    chargeDashSpeed: 520,
    chargeDashDuration: 1.02,
    chargeDamage: 5.8,
    chargeHitCooldown: 0.34,
    arenaMinScale: 0.58,
    baseFruitTarget: 24,
    upgradeFruitTarget: 8,
    fruitSpawnMargin: 120,
    fruitValueMin: 2,
    fruitValueMax: 4,
    powerupFruitRadius: 18,
    speedFruitDuration: 9,
    tripleFruitDuration: 8,
    shieldFruitDuration: 10,
    shieldDamageReduction: 0.45,
    speedFruitSpeedBonus: 72,
    speedFruitBoostBonus: 84,
    boostHpInterval: 0.24,
    landmineDamage: 14,
    landmineBodyDamage: 11,
    landmineRadius: 16,
    landmineSpawnIntervalMin: 4.8,
    landmineSpawnIntervalMax: 8,
    landmineMax: 5,
    landmineActivationAliveCount: 6,
    landmineTriggerCooldown: 0.85,
    aiThinkIntervalMin: 0.16,
    aiThinkIntervalMax: 0.28,
    spawnMargin: 170,
    spawnSafeRadius: 220,
    maxParticles: 560,
    maxRockets: 72,
    feedLife: 4.2
  };

  const SETTINGS = {
    impactShake: true
  };

  const NAMES = [
    { name: "PLAYER", hue: 192, player: true },
    { name: "NOVA FANG", hue: 22 },
    { name: "VANTA COIL", hue: 330 },
    { name: "VOLT BASILISK", hue: 102 },
    { name: "ACID BYTE", hue: 146 },
    { name: "SOLAR VENOM", hue: 278 },
    { name: "ION REAPER", hue: 48 },
    { name: "EMBER CIRCUIT", hue: 12 },
    { name: "NEON WRAITH", hue: 164 },
    { name: "RIFT VIPER", hue: 236 }
  ];

  const BUFF_META = {
    speed: { label: "SPEED", short: "SPD", hue: 116 },
    triple: { label: "TRIPLE", short: "TRI", hue: 286 },
    shield: { label: "SHIELD", short: "SHD", hue: 198 }
  };

  const getSnakeProfile = (index) => NAMES[index] || {
    name: `VIPER ${String(index + 1).padStart(2, "0")}`,
    hue: (24 + index * 37) % 360
  };

  Object.assign(SG, {
    TAU,
    DPR_CAP,
    WORLD,
    CONFIG,
    SETTINGS,
    NAMES,
    BUFF_META,
    getSnakeProfile
  });
})();
