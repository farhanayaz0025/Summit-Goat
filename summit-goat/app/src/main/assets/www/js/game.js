/* Summit Goat: game rules, goat physics, hazards and the main loop. */
(function () {
  'use strict';
  const SG = window.SG, C = SG.CFG, R = SG.render, lerp = SG.lerp;
  const sfx = (n) => SG.audio.play(n);
  const ui = () => SG.ui || {};

  const G = (SG.G = {
    mode: 'menu', level: 1, info: null, N: 0, time: 0, score: 0, startScore: 0, maxIdx: 0,
    poison: 0, invuln: 0, shake: 0, flash: 0, flashColor: '255,255,255',
    cam: { y: 0 }, goat: {}, fx: [], texts: [], flee: [], eagles: [],
    cleared: new Set(), clearedTo: 0, hidden: {}, cp: { idx: 0, score: 0 },
    eagleTimer: 9, cause: '', clearT: 0, shown: false, deadT: 0, stats: { jumps: 0 },
  });

  // ---- small helpers ---------------------------------------------------------
  function pop(s, x, y, c) { G.texts.push({ s, x, y, c: c || '#fff', life: 1.1, max: 1.1 }); }
  function burst(x, y, n, o) {
    for (let i = 0; i < n && G.fx.length < 400; i++) {
      const a = Math.random() * Math.PI * 2, sp = (o.speed || 120) * (0.3 + Math.random() * 0.7), l = (o.life || 0.6) * (0.6 + Math.random() * 0.6);
      G.fx.push({
        k: o.k || 'dust', x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - (o.up || 0),
        g: o.g == null ? 500 : o.g, life: l, max: l, r: (o.r || 3) * (0.6 + Math.random() * 0.8),
        c: o.c || '#fff', rot: Math.random() * 6, vr: (Math.random() - 0.5) * 10,
      });
    }
  }
  function placeOn(i) {
    const g = G.goat, b = SG.getBlock(i);
    g.idx = i; g.x = SG.blockX(b, G.time) + b.lo; g.y = b.y;
  }
  const isCleared = (i) => G.clearedTo >= i || G.cleared.has(i);

  // ---- level start ----------------------------------------------------------------
  function start(L, o) {
    o = o || {};
    SG.setLevel(L);
    const info = SG.levelInfo(L), from = o.fromIdx || 0;
    Object.assign(G, {
      level: L, info, N: info.blocks, time: 0, score: o.score || 0, startScore: o.score || 0,
      levelScore: o.levelScore != null ? o.levelScore : (o.score || 0), maxIdx: from,
      poison: 0, invuln: 0, shake: 0, flash: 0, fx: [], texts: [], flee: [], eagles: [],
      cleared: new Set(), clearedTo: from, hidden: {}, cp: { idx: from, score: o.score || 0 },
      eagleTimer: info.eagles ? 8 : 1e9, cause: '', clearT: 0, shown: false, deadT: 0, stats: { jumps: 0 },
    });
    Object.assign(G.goat, { mode: 'stand', face: 1, u: 0, toIdx: from, landT: -9, standT: 0, spin: 0, buf: 0, vx: 0, vy: 0 });
    placeOn(from);
    G.cam.y = G.goat.y;
    G.mode = o.menu ? 'menu' : 'play';
    if (!o.menu && ui().levelStart) ui().levelStart(G);
  }

  // ---- jumping and landing ---------------------------------------------------------
  function startJump() {
    const g = G.goat, toIdx = g.idx + 1;
    if (toIdx > G.N) return;
    const tb = SG.getBlock(toIdx);
    const tx = SG.blockX(tb, G.time + C.JUMP_TIME) + tb.lo;
    Object.assign(g, { mode: 'fly', t0: G.time, u: 0, toIdx, fx0: g.x, fy0: g.y, tx, ty: tb.y, buf: 0 });
    if (Math.abs(tx - g.x) > 6) g.face = tx > g.x ? 1 : -1;
    G.stats.jumps++;
    G.score += C.POINTS_JUMP;
    pop('+' + C.POINTS_JUMP, g.x, g.y - 78, '#ffe26e');
    burst(g.x, g.y, 5, { c: '#ffffff', speed: 90, up: 40, r: 3 });
    sfx('jump');
  }

  function startFlee(o, b) {
    const x = SG.blockX(b, G.time) + SG.obsOffset(o, G.time).x, dir = x > G.goat.x ? 1 : -1;
    G.flee.push({ type: o.type, x, y: b.y + 2, vx: dir * (130 + Math.random() * 70), vy: -230, rot: 0, vr: dir * 5, flip: dir < 0, size: o.size, life: 1 });
  }

  function land() {
    const g = G.goat, b = SG.getBlock(g.toIdx), t = G.time;
    if (G.hidden[b.i] && G.hidden[b.i] > t) { knockTo(g.idx, 'slip'); return; }   // block still crumbled: slip back
    g.idx = g.toIdx; g.mode = 'stand'; g.landT = t; g.standT = 0;
    g.x = SG.blockX(b, t) + b.lo; g.y = b.y;
    sfx('land');
    burst(g.x, g.y, 8, { c: '#ffffff', speed: 110, up: 30, r: 3.5 });

    if (!isCleared(b.i)) {
      const bx = SG.blockX(b, t);
      let leopard = null, scorpion = null;
      for (const o of b.obstacles) {
        if (Math.abs(g.x - (bx + SG.obsOffset(o, t).x)) < o.hw + C.GOAT_HW) { if (o.type === 'leopard') leopard = o; else scorpion = o; }
      }
      if (leopard) return die('leopard');
      if (scorpion) return sting();
      b.obstacles.forEach((o) => startFlee(o, b));
      G.cleared.add(b.i);
    }
    if (b.i > G.maxIdx) {
      G.maxIdx = b.i;
      G.score += C.POINTS_BLOCK;
      pop('+' + C.POINTS_BLOCK, g.x + 22, g.y - 52, '#9be36a');
      sfx('block');
      if (b.kind === 'checkpoint') {
        G.cp = { idx: b.i, score: G.score };
        sfx('checkpoint');
        if (ui().toast) ui().toast('Checkpoint: ' + b.i + ' blocks', 'good');
      }
    }
    if (b.i === G.N) return finishLevel();
    if (G.poison > 0) {
      G.poison--;
      if (G.poison <= 0) return die('poison');
    }
    if (g.buf && t - g.buf < 0.18) startJump();
    g.buf = 0;
  }

  // ---- hazards --------------------------------------------------------------------------
  function sting() {
    const g = G.goat;
    sfx('sting');
    G.flash = 0.35; G.flashColor = '120,220,60'; G.shake = 7;
    burst(g.x, g.y - 24, 12, { k: 'bubble', c: '#7fd34a', speed: 90, up: 80, g: -60, r: 4 });
    if (G.poison > 0) return die('poison');
    G.poison = C.POISON_JUMPS;
    pop('Poisoned!', g.x, g.y - 96, '#8be34a');
    knock(C.KNOCK_BLOCKS);
  }

  function knock(n) {
    const g = G.goat;
    knockTo(Math.max(0, (g.mode === 'fly' ? g.toIdx : g.idx) - n));
  }
  function knockTo(to, cause) {
    const g = G.goat, tb = SG.getBlock(to), dur = 0.7;
    Object.assign(g, {
      mode: 'knock', kt0: G.time, kdur: dur, kx0: g.x, ky0: g.y,
      kx1: SG.blockX(tb, G.time + dur) + tb.lo, ky1: tb.y, toIdx: to, spin: 0, buf: 0, kcause: cause || '',
    });
  }

  function crumble(b) {
    G.hidden[b.i] = G.time + 0.9;
    burst(SG.blockX(b, G.time), b.y + 20, 16, { c: '#8a91a3', speed: 160, up: 60, r: 5, life: 0.9 });
    sfx('crumble'); G.shake = 5;
    pop('Crumbled!', G.goat.x, G.goat.y - 90, '#ffd6a0');
    knockTo(Math.max(0, b.i - 1), 'crumble');
  }

  function die(cause) {
    const g = G.goat;
    Object.assign(g, { mode: 'dead', vx: -g.face * 90, vy: -380, spin: 0 });
    G.mode = 'dead'; G.cause = cause; G.deadT = 0; G.eagles = [];
    G.shake = 12; G.flash = 0.5; G.flashColor = cause === 'leopard' ? '224,65,58' : '120,220,60';
    sfx(cause === 'leopard' ? 'leopard' : 'sting');
    burst(g.x, g.y - 20, 14, { c: cause === 'leopard' ? '#ffb4a8' : '#8be34a', speed: 180, up: 80, r: 4 });
  }

  function finishLevel() {
    const g = G.goat;
    G.mode = 'clear'; G.clearT = 0; G.shown = false; G.eagles = [];
    G.flash = 0.35; G.flashColor = '255,255,255';
    for (let k = 0; k < 4; k++) burst(g.x, g.y - 60, 20, { k: 'conf', c: ['#ff5a4a', '#ffd34d', '#6fcf4b', '#6fb7ff'][k], speed: 260, up: 220, g: 380, r: 5, life: 1.8 });
    if (G.level === C.LEVELS) {
      G.score += C.POINTS_FINISH;
      pop('+' + C.POINTS_FINISH, g.x, g.y - 120, '#ffe26e');
      sfx('win');
    } else sfx('clear');
  }

  // ---- eagles ------------------------------------------------------------------------------
  function updateEagles(dt) {
    const info = G.info, g = G.goat, live = g.mode === 'stand' || g.mode === 'fly';
    if (info.eagles) {
      G.eagleTimer -= dt;
      if (G.eagleTimer <= 0 && !G.eagles.length && live) {
        const side = Math.random() < 0.5 ? -1 : 1;
        G.eagles.push({ side, state: 'warn', t: 0, y: g.y - 24, x: 0, fly: 0, hit: false });
        if (Math.random() < info.pDoubleEagle) G.eagles.push({ side: -side, state: 'warn', t: -0.9, y: g.y - 24, x: 0, fly: 0, hit: false });
        G.eagleTimer = lerp(info.eagleGapMin, info.eagleGapMax, Math.random()) + info.eagleWarn;
      }
    }
    for (let k = G.eagles.length - 1; k >= 0; k--) {
      const e = G.eagles[k];
      e.t += dt;
      if (e.t < 0) continue;
      if (e.state === 'warn') {
        if (e.t < info.eagleWarn - 0.3) e.y += (g.y - 24 - e.y) * Math.min(1, dt * 9);
        if (!e.beeped) { e.beeped = true; sfx('warn'); }
        if (e.t >= info.eagleWarn) { e.state = 'fly'; e.x = C.COL_CX + e.side * 340; sfx('eagle'); }
      } else {
        e.fly += dt;
        e.x -= e.side * info.eagleSpeed * dt;
        if (!e.hit && live && G.invuln <= 0 && Math.abs(e.x - g.x) < 45 && Math.abs(e.y - (g.y - 24)) < 41) {
          e.hit = true;
          burst(g.x, g.y - 24, 14, { k: 'feather', c: '#8a5a32', speed: 200, up: 60, g: 260, r: 5, life: 0.9 });
          pop('-' + C.KNOCK_BLOCKS + ' blocks', g.x, g.y - 90, '#ffb4a8');
          sfx('knock'); G.shake = 8;
          knock(C.KNOCK_BLOCKS);
        }
        if (Math.abs(e.x - C.COL_CX) > 390) G.eagles.splice(k, 1);
      }
    }
  }

  // ---- per-frame update ------------------------------------------------------------------------
  function update(dt) {
    const g = G.goat;
    G.time += dt;
    G.invuln = Math.max(0, G.invuln - dt);
    G.shake = Math.max(0, G.shake - dt * 30);
    G.flash = Math.max(0, G.flash - dt * 2.2);
    if (G.mode === 'play') updateEagles(dt);

    if (g.mode === 'stand') {
      const b = SG.getBlock(g.idx);
      g.x = SG.blockX(b, G.time) + b.lo; g.y = b.y;
      if (G.mode === 'play') {
        g.standT += dt;
        if (b.crumble && g.standT >= b.crumble) crumble(b);
      }
    } else if (g.mode === 'fly') {
      g.u = (G.time - g.t0) / C.JUMP_TIME;
      if (g.u >= 1) land();
      else { g.x = lerp(g.fx0, g.tx, g.u); g.y = lerp(g.fy0, g.ty, g.u) - 4 * C.ARC * g.u * (1 - g.u); }
    } else if (g.mode === 'knock') {
      const u = Math.min(1, (G.time - g.kt0) / g.kdur), e = u * u * (3 - 2 * u);
      g.x = lerp(g.kx0, g.kx1, e); g.y = lerp(g.ky0, g.ky1, e) - 46 * Math.sin(Math.PI * u);
      g.spin += dt * 9 * -g.face;
      if (u >= 1) {
        g.mode = 'stand'; g.idx = g.toIdx; g.landT = G.time; g.standT = 0; g.spin = 0;
        G.invuln = 1.2;
        sfx('land'); burst(g.x, g.y, 8, { c: '#ffffff', speed: 110, up: 30, r: 3.5 });
      }
    } else if (g.mode === 'dead') {
      G.deadT += dt;
      g.vy += 900 * dt; g.x += g.vx * dt; g.y += g.vy * dt; g.spin += dt * 6 * -g.face;
      if (G.deadT > 1.4 && !G.shown) { G.shown = true; sfx('over'); if (ui().gameOver) ui().gameOver(G); }
    }
    if (G.mode === 'clear') {
      G.clearT += dt;
      if (G.clearT > 1.7 && !G.shown) { G.shown = true; if (ui().levelDone) ui().levelDone(G); }
    }

    for (let k = G.flee.length - 1; k >= 0; k--) {
      const f = G.flee[k];
      f.vy += 900 * dt; f.x += f.vx * dt; f.y += f.vy * dt; f.rot += f.vr * dt; f.life -= dt * 0.8;
      if (f.life <= 0) G.flee.splice(k, 1);
    }
    for (let k = G.fx.length - 1; k >= 0; k--) {
      const p = G.fx[k];
      p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.rot += p.vr * dt; p.life -= dt;
      if (p.life <= 0) G.fx.splice(k, 1);
    }
    for (let k = G.texts.length - 1; k >= 0; k--) {
      const f = G.texts[k];
      f.y -= 38 * dt; f.life -= dt;
      if (f.life <= 0) G.texts.splice(k, 1);
    }
    if (G.mode === 'clear' && Math.random() < dt * 6) burst(g.x + (Math.random() - 0.5) * 120, g.y - 100, 6, { k: 'conf', c: ['#ff5a4a', '#ffd34d', '#6fcf4b', '#6fb7ff'][Math.floor(Math.random() * 4)], speed: 120, up: 80, g: 380, r: 5, life: 1.6 });

    G.cam.y += (g.y - G.cam.y) * (1 - Math.exp(-dt * 7));
  }

  // ---- public API -----------------------------------------------------------------------------------
  function tap() {
    if (G.mode !== 'play') return;
    const g = G.goat;
    if (g.mode === 'stand') { if (G.time - g.landT >= 0.05) startJump(); }
    else if (g.mode === 'fly') g.buf = G.time;
  }

  SG.game = {
    G,
    start,
    tap,
    pause: () => { if (G.mode === 'play') G.mode = 'pause'; },
    resume: () => { if (G.mode === 'pause') G.mode = 'play'; },
  };

  let last = 0;
  function frame(ts) {
    const dt = Math.min(0.05, (ts - last) / 1000 || 0.016);
    last = ts;
    if (G.mode !== 'pause') update(dt);
    R.backdrop(G);
    R.world(G);
    if (ui().hud) ui().hud(G);
    requestAnimationFrame(frame);
  }
  SG.startLoop = () => { start(1, { menu: true }); requestAnimationFrame(frame); };
})();
