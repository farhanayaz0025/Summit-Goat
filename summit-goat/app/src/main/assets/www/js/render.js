/* Summit Goat: canvas setup, sprite cache and the sky/mountain/cloud backdrop. */
(function () {
  'use strict';
  const SG = window.SG, C = SG.CFG;
  const canvas = document.getElementById('stage');
  const ctx = canvas.getContext('2d');
  const R = (SG.render = { ctx });
  const V = (R.view = { cw: 1, ch: 1, dpr: 1, S: 1, anch: 0.66 });

  // name: [file, svgWidth, svgHeight, worldScale]  (worldScale = world units per svg unit)
  const DEFS = {};
  const add = (name, file, w, h, k, size) => { DEFS[name] = { file, w, h, k, size }; };
  ['idle', 'jump', 'fall', 'hurt', 'poison', 'dead'].forEach((p) => add('goat_' + p, 'goat_' + p + '.svg', 160, 160, 0.36));
  [1, 2].forEach((f) => {
    add('leopard_' + f, 'leopard_' + f + '.svg', 210, 112, 0.35);
    add('scorpion_' + f, 'scorpion_' + f + '.svg', 130, 92, 0.36);
    add('eagle_' + f, 'eagle_' + f + '.svg', 190, 150, 0.42);
  });
  ['grass', 'rock', 'snow', 'ice', 'crack'].forEach((s) => add('block_' + s, 'block_' + s + '.svg', 150, 72, 130 / 150));
  add('summit', 'summit.svg', 260, 280, 0.85);
  add('warn', 'warn.svg', 64, 64, 0.7);
  add('cloud_a', 'cloud_a.svg', 220, 120, 1, (v) => ({ w: 220 * v.S * 0.9, h: 0 }));
  add('cloud_b', 'cloud_b.svg', 200, 110, 1, (v) => ({ w: 200 * v.S * 0.9, h: 0 }));
  add('mtn_far', 'mountains_far.svg', 1080, 340, 1, (v) => ({ w: v.ch * 0.34 * (1080 / 340), h: 0 }));
  add('mtn_near', 'mountains_near.svg', 1080, 300, 1, (v) => ({ w: v.ch * 0.3 * (1080 / 300), h: 0 }));

  R.load = () => Promise.all(Object.keys(DEFS).map((name) => new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => { DEFS[name].img = img; res(); };
    img.onerror = () => rej(new Error('Missing artwork: ' + DEFS[name].file));
    img.src = 'assets/' + DEFS[name].file;
  })));

  // rasterize every sprite once at the pixel size it will be drawn at
  function rebuild() {
    for (const name in DEFS) {
      const d = DEFS[name];
      if (!d.img) continue;
      const sz = d.size ? d.size(V) : { w: d.w * d.k * V.S };
      const pw = Math.max(2, Math.min(4096, Math.ceil(sz.w * V.dpr)));
      const ph = Math.max(2, Math.ceil((pw * d.h) / d.w));
      const c = d.cv || (d.cv = document.createElement('canvas'));
      c.width = pw; c.height = ph;
      c.getContext('2d').drawImage(d.img, 0, 0, pw, ph);
      d.pw = pw; d.ph = ph;
    }
  }

  let rebuildTimer = 0;
  R.resize = (now) => {
    V.cw = Math.max(1, window.innerWidth);
    V.ch = Math.max(1, window.innerHeight);
    V.dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    V.S = Math.max(0.3, Math.min(V.cw / C.COL_W, V.ch / 640));
    canvas.width = Math.round(V.cw * V.dpr);
    canvas.height = Math.round(V.ch * V.dpr);
    clearTimeout(rebuildTimer);
    if (now) rebuild(); else rebuildTimer = setTimeout(rebuild, 120);
  };

  // draw a sprite in world space. (ax, ay) is the anchor point in svg units.
  R.spr = (name, x, y, ax, ay, o) => {
    const d = DEFS[name];
    if (!d || !d.cv) return;
    o = o || {};
    const ws = o.ws || 1;
    ctx.save();
    ctx.translate(x, y);
    if (o.rot) ctx.rotate(o.rot);
    ctx.scale((o.sx || 1) * (o.flip ? -1 : 1) * ws, (o.sy || 1) * ws);
    if (o.alpha != null) ctx.globalAlpha = o.alpha;
    ctx.drawImage(d.cv, -ax * d.k, -ay * d.k, d.w * d.k, d.h * d.k);
    ctx.restore();
  };

  // ---- backdrop (screen space) --------------------------------------------
  function tile(name, baseY, hCss, parx, fill) {
    const d = DEFS[name];
    if (!d || !d.cv) return;
    const w = (d.pw / V.dpr), h = (d.ph / V.dpr);
    ctx.fillStyle = fill;
    ctx.fillRect(0, baseY - 1, V.cw, V.ch - baseY + 2);
    let x = -((parx % w) + w) % w;
    for (; x < V.cw; x += w - 1) ctx.drawImage(d.cv, x, baseY - h, w, h);
  }

  function clouds(G, factor, count, sizeMul, alpha, salt) {
    const bandH = 300;
    const topWorld = G.cam.y * factor - (V.ch * V.anch) / V.S - 160;
    const botWorld = G.cam.y * factor + (V.ch * (1 - V.anch)) / V.S + 160;
    const k0 = Math.floor(-botWorld / bandH), k1 = Math.ceil(-topWorld / bandH);
    ctx.globalAlpha = alpha;
    for (let k = k0; k <= k1; k++) {
      for (let n = 0; n < count; n++) {
        const r1 = SG.rand(salt, k, n * 3 + 1), r2 = SG.rand(salt, k, n * 3 + 2), r3 = SG.rand(salt, k, n * 3 + 3);
        const span = V.cw + 320;
        const x = ((r1 * span + G.time * (4 + 10 * r3) * V.S) % span) - 160;
        const y = V.ch * V.anch + (-k * bandH - r2 * bandH - G.cam.y * factor) * V.S;
        const d = DEFS[r3 < 0.5 ? 'cloud_a' : 'cloud_b'];
        if (!d || !d.cv) continue;
        const sc = (0.6 + 0.8 * r3) * sizeMul;
        ctx.drawImage(d.cv, x, y, (d.pw / V.dpr) * sc, (d.ph / V.dpr) * sc);
      }
    }
    ctx.globalAlpha = 1;
  }

  R.backdrop = (G) => {
    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    const frac = G.N ? Math.min(1, G.goat.idx / G.N) : 0;
    const sky = SG.skyAt(SG.tierF(G.level, frac));
    const g = ctx.createLinearGradient(0, 0, 0, V.ch);
    g.addColorStop(0, sky.top); g.addColorStop(1, sky.bot);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, V.cw, V.ch);
    // soft sun glow, fades as the climb gets colder
    const sun = ctx.createRadialGradient(V.cw * 0.82, V.ch * 0.16, 0, V.cw * 0.82, V.ch * 0.16, V.ch * 0.4);
    const a = Math.max(0, 0.5 - SG.tierF(G.level, frac) * 0.13);
    sun.addColorStop(0, 'rgba(255,248,214,' + a + ')'); sun.addColorStop(1, 'rgba(255,248,214,0)');
    ctx.fillStyle = sun; ctx.fillRect(0, 0, V.cw, V.ch);

    const climbed = -G.cam.y * V.S;
    clouds(G, 0.3, 1, 0.7, 0.8, 11);
    tile('mtn_far', V.ch * 0.8 + climbed * 0.03, V.ch * 0.34, G.time * 1.5, '#dfe6f3');
    tile('mtn_near', V.ch * 0.94 + climbed * 0.06, V.ch * 0.3, 0, '#93a6a0');
    clouds(G, 0.7, 1, 1.1, 0.95, 23);
  };

  R.canvas = canvas;
})();
