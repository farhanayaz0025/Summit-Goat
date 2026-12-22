/* Summit Goat: rules, tuning knobs and the level generator.
   Plain data and pure functions. A level always builds the same way for the same number. */
(function () {
  'use strict';
  const SG = (window.SG = window.SG || {});

  const C = (SG.CFG = {
    LEVELS: 100,
    BLOCKS_STEP: 100,        // level n has n * 100 blocks
    POINTS_JUMP: 2,          // every jump
    POINTS_BLOCK: 5,         // every new block reached
    POINTS_FINISH: 1000,     // bonus for reaching the top of level 100
    KNOCK_BLOCKS: 2,         // eagle and scorpion push the goat this many blocks down
    POISON_JUMPS: 1,         // jumps left after a scorpion sting, then game over
    CHECKPOINT_EVERY: 100,   // a safe resting block every 100 blocks
    COL_W: 480,
    COL_CX: 240,
    STEP_Y: 104,             // vertical distance between blocks
    JUMP_TIME: 0.44,
    ARC: 62,
    GOAT_HW: 8,
    SCORPION_FROM: 2,
    EAGLE_FROM: 3,
    DRIFT_FROM: 8,
    CRUMBLE_FROM: 10,
    DOUBLE_FROM: 20,
  });

  const lerp = (a, b, t) => a + (b - a) * t;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  SG.lerp = lerp;
  SG.clamp = clamp;

  function mix(h) {
    h = Math.imul(h ^ (h >>> 16), 0x85ebca6b);
    h = Math.imul(h ^ (h >>> 13), 0xc2b2ae35);
    return (h ^ (h >>> 16)) >>> 0;
  }
  // deterministic random number in [0,1) for (level, block, salt)
  SG.rand = (L, i, s) => mix(mix(mix(L * 73856093 + 1) ^ (i * 19349663 + 7)) ^ (s * 83492791 + 13)) / 4294967296;

  const infoCache = {};
  SG.levelInfo = function (L) {
    if (infoCache[L]) return infoCache[L];
    const d = (L - 1) / (C.LEVELS - 1);
    const e = clamp((L - C.EAGLE_FROM) / (C.LEVELS - C.EAGLE_FROM), 0, 1);
    const c = clamp((L - C.CRUMBLE_FROM) / (C.LEVELS - C.CRUMBLE_FROM), 0, 1);
    return (infoCache[L] = {
      level: L,
      blocks: L * C.BLOCKS_STEP,
      d,
      bw: lerp(130, 108, d),
      pObstacle: lerp(0.22, 0.68, d),
      pScorpion: L >= C.SCORPION_FROM ? lerp(0.3, 0.45, d) : 0,
      speedMul: lerp(1, 1.7, d),
      leopardHW: lerp(22, 28, d),
      scorpionHW: lerp(14, 18, d),
      loBase: lerp(46, 28, d),
      pDouble: L >= C.DOUBLE_FROM ? lerp(0.05, 0.4, (L - C.DOUBLE_FROM) / 80) : 0,
      pDrift: L >= C.DRIFT_FROM ? lerp(0.08, 0.38, d) : 0,
      driftAmp: lerp(16, 60, d),
      driftSpeed: lerp(0.9, 2.2, d),
      pCrumble: L >= C.CRUMBLE_FROM ? lerp(0.05, 0.22, c) : 0,
      crumbleTime: lerp(1.8, 0.65, c),
      eagles: L >= C.EAGLE_FROM,
      eagleGapMin: lerp(15, 5.5, e),
      eagleGapMax: lerp(26, 9, e),
      eagleWarn: lerp(1.35, 0.7, e),
      eagleSpeed: lerp(360, 620, e),
      pDoubleEagle: L >= 40 ? lerp(0.1, 0.5, (L - 40) / 60) : 0,
      markerAlpha: lerp(1, 0.5, d),
    });
  };

  // ---- blocks ------------------------------------------------------------
  const STYLES = ['grass', 'rock', 'snow', 'ice'];
  const crumbleBase = (info, L, i) => info.pCrumble > 0 && i > 5 && SG.rand(L, i, 8) < info.pCrumble;

  function makeObstacle(info, b, type, R, k) {
    const leopard = type === 'leopard';
    const hw = leopard ? info.leopardHW : info.scorpionHW;
    const base = leopard ? 70 + 50 * R(20 + k) : 26 + 30 * R(20 + k);
    return {
      type,
      hw,
      size: hw / (leopard ? 22 : 14),
      range: Math.max(10, b.w / 2 - (leopard ? 28 : 16)),
      speed: base * info.speedMul,
      phase: R(30 + k),
    };
  }

  SG.makeBlock = function (L, i) {
    const info = SG.levelInfo(L);
    const R = (s) => SG.rand(L, i, s);
    const b = {
      i, y: -i * C.STEP_Y, kind: 'normal', w: info.bw, x0: C.COL_CX, lo: 0,
      amp: 0, dspeed: 0, dphase: 0, crumble: 0, obstacles: [],
      style: STYLES[Math.min(3, Math.floor((L - 1) / 25 + 0.9 * (i / info.blocks)))],
    };
    if (i === 0) { b.kind = 'start'; b.w = 150; return b; }
    if (i === info.blocks) { b.kind = 'summit'; b.w = 200; return b; }
    if (i % C.CHECKPOINT_EVERY === 0) { b.kind = 'checkpoint'; b.w = 150; return b; }

    const side = (i % 2 ? 1 : -1) * (R(1) < 0.18 ? -1 : 1);
    b.x0 = C.COL_CX + side * (30 + (40 + 40 * info.d) * R(2));
    if (R(9) < info.pDrift) {
      b.amp = info.driftAmp * (0.6 + 0.4 * R(10));
      b.dspeed = info.driftSpeed * (0.8 + 0.4 * R(11));
      b.dphase = R(12) * Math.PI * 2;
      const room = 165 - b.amp;
      b.x0 = C.COL_CX + clamp(b.x0 - C.COL_CX, -room, room);
    }
    if (crumbleBase(info, L, i) && !crumbleBase(info, L, i - 1)) b.crumble = info.crumbleTime;
    if (!b.crumble && i > 3 && R(3) < info.pObstacle) {
      const first = info.pScorpion > 0 && R(13) < info.pScorpion ? 'scorpion' : 'leopard';
      b.obstacles.push(makeObstacle(info, b, first, R, 0));
      if (R(14) < info.pDouble) b.obstacles.push(makeObstacle(info, b, first === 'leopard' ? 'scorpion' : 'leopard', R, 1));
    }
    const sgn = R(4) < 0.5 ? -1 : 1;
    b.lo = sgn * (b.obstacles.length ? info.loBase * (0.85 + 0.3 * R(5)) : 8 + 30 * R(5));
    b.lo = clamp(b.lo, -(b.w / 2 - 12), b.w / 2 - 12);
    return b;
  };

  let cache = { level: 0, map: new Map() };
  SG.setLevel = (L) => { cache = { level: L, map: new Map() }; };
  SG.getBlock = (i) => {
    let b = cache.map.get(i);
    if (!b) { b = SG.makeBlock(cache.level, i); cache.map.set(i, b); }
    return b;
  };
  SG.blockX = (b, t) => b.x0 + (b.amp ? b.amp * Math.sin(b.dphase + b.dspeed * t) : 0);
  // patrol offset of an obstacle on its block at time t: { x, dir }
  SG.obsOffset = (o, t) => {
    const u = o.phase + (t * o.speed) / (o.range * 2);
    const f = u - Math.floor(u);
    return { x: ((f < 0.5 ? f * 2 : 2 - f * 2) * 2 - 1) * o.range, dir: f < 0.5 ? 1 : -1 };
  };

  // ---- sky ---------------------------------------------------------------
  const SKY = [['#5fb2f0', '#d4efff'], ['#5a9be0', '#cfe4f8'], ['#4b7fcf', '#c6d8f2'], ['#2f55a6', '#9db7e6']];
  const hex = (s) => [1, 3, 5].map((k) => parseInt(s.substr(k, 2), 16));
  const mixCol = (a, b, t) => {
    const x = hex(a), y = hex(b);
    return 'rgb(' + x.map((v, k) => Math.round(lerp(v, y[k], t))).join(',') + ')';
  };
  SG.tierF = (L, frac) => (L - 1) / 25 + 0.9 * frac;
  SG.skyAt = (tf) => {
    const k = clamp(Math.floor(tf), 0, 3), t = k >= 3 ? 0 : tf - k, n = Math.min(3, k + 1);
    return { top: mixCol(SKY[k][0], SKY[n][0], t), bot: mixCol(SKY[k][1], SKY[n][1], t) };
  };
})();
