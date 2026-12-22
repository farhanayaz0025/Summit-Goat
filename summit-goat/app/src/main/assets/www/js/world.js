/* Summit Goat: draws blocks, animals, goat and effects in world space. */
(function () {
  'use strict';
  const SG = window.SG, C = SG.CFG, R = SG.render, V = R.view, ctx = R.ctx;
  const INK = '#27304a';
  const FONT = "900 22px 'Big Shoulders Display','Arial Narrow',Impact,sans-serif";
  const ANCHOR = { idle: [80, 141], poison: [80, 141], hurt: [80, 141], dead: [80, 125], jump: [80, 128], fall: [80, 130] };

  function drawFlag(x, y) {
    ctx.save();
    ctx.lineWidth = 3; ctx.strokeStyle = INK; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 44, y + 2); ctx.lineTo(x + 44, y - 50); ctx.stroke();
    ctx.fillStyle = '#e0413a';
    ctx.beginPath(); ctx.moveTo(x + 44, y - 50); ctx.lineTo(x + 70, y - 41); ctx.lineTo(x + 44, y - 32); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawBlock(G, b) {
    const t = G.time, g = G.goat;
    let x = SG.blockX(b, t), alpha = 1, crack = 0;
    const hid = G.hidden[b.i];
    if (hid && hid > t) alpha = 0.14;
    else if (hid && t - hid < 0.25) alpha = 0.14 + ((t - hid) / 0.25) * 0.86;
    if (b.kind === 'summit') { R.spr('summit', x, b.y, 130, 196, { alpha }); return; }
    if (b.crumble) {
      crack = 0.45;
      if (g.idx === b.i && g.mode === 'stand' && G.mode === 'play') {
        const f = Math.min(1, g.standT / b.crumble);
        crack = 0.45 + 0.55 * f;
        x += Math.sin(t * 70) * 2.4 * f;
      }
    }
    R.spr('block_' + b.style, x, b.y, 75, 11, { ws: b.w / 130, alpha });
    if (crack > 0 && alpha > 0.5) R.spr('block_crack', x, b.y, 75, 11, { ws: b.w / 130, alpha: crack });
    if (b.kind === 'checkpoint') drawFlag(x, b.y);
  }

  function drawObstacles(G, b) {
    if (G.clearedTo >= b.i || G.cleared.has(b.i)) return;
    const t = G.time, bx = SG.blockX(b, t);
    for (const o of b.obstacles) {
      const p = SG.obsOffset(o, t), leopard = o.type === 'leopard';
      const f = (Math.floor(t * (leopard ? 7 : 5) + o.phase * 10) % 2) + 1;
      R.spr(o.type + '_' + f, bx + p.x, b.y + (leopard ? 3 : 2), leopard ? 105 : 62, leopard ? 100 : 86, { flip: p.dir < 0, ws: o.size });
    }
  }

  function drawMarker(G) {
    const g = G.goat;
    if (G.mode !== 'play' || g.mode !== 'stand' || g.idx >= G.N) return;
    const tb = SG.getBlock(g.idx + 1);
    const x = SG.blockX(tb, G.time + C.JUMP_TIME) + tb.lo;
    const pulse = 0.75 + 0.25 * Math.sin(G.time * 6);
    ctx.save();
    ctx.globalAlpha = G.info.markerAlpha * pulse;
    ctx.fillStyle = 'rgba(255,226,110,.32)';
    ctx.strokeStyle = '#ffe26e';
    ctx.lineWidth = 2.4;
    ctx.beginPath(); ctx.ellipse(x, tb.y + 2, 15, 4.6, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.restore();
  }

  function drawGoat(G) {
    const g = G.goat, t = G.time;
    let pose = 'idle', rot = 0, sx = 1, sy = 1;
    if (g.mode === 'fly') { pose = g.u < 0.5 ? 'jump' : 'fall'; sy = 1 + 0.08 * Math.sin(Math.PI * g.u); sx = 1 - 0.05 * Math.sin(Math.PI * g.u); }
    else if (g.mode === 'knock') { pose = 'hurt'; rot = g.spin; }
    else if (g.mode === 'dead') { pose = 'dead'; rot = g.spin; }
    else {
      const sq = Math.max(0, 1 - (t - g.landT) / 0.14);
      sy = 1 - 0.16 * sq + 0.012 * Math.sin(t * 4); sx = 1 + 0.12 * sq;
    }
    if (G.poison > 0 && pose !== 'dead') pose = 'poison';
    const a = ANCHOR[pose];
    let alpha = 1;
    if (G.invuln > 0 && g.mode !== 'dead') alpha = Math.sin(t * 40) > 0 ? 0.45 : 1;
    R.spr('goat_' + pose, g.x, g.y + 2, a[0], a[1], { flip: g.face < 0, rot, sx, sy, alpha });
  }

  function drawEagles(G) {
    for (const e of G.eagles) {
      if (e.t < 0) continue;
      if (e.state === 'warn') {
        const x = e.side < 0 ? 36 : 444, k = 0.8 + 0.2 * Math.sin(G.time * 14);
        ctx.save();
        ctx.strokeStyle = 'rgba(224,65,58,.45)'; ctx.lineWidth = 3; ctx.setLineDash([14, 12]);
        ctx.beginPath(); ctx.moveTo(0, e.y); ctx.lineTo(480, e.y); ctx.stroke();
        ctx.restore();
        R.spr('warn', x, e.y, 32, 32, { sx: k, sy: k });
      } else {
        const f = (Math.floor(G.time * 9) % 2) + 1;
        R.spr('eagle_' + f, e.x, e.y + Math.sin(G.time * 9) * 3, 95, 78, { flip: e.side > 0, alpha: Math.min(1, e.fly * 6) });
      }
    }
  }

  function drawFx(G) {
    for (const p of G.fx) {
      const a = Math.max(0, p.life / p.max);
      ctx.save();
      ctx.globalAlpha = p.k === 'conf' ? Math.min(1, a * 3) : a;
      ctx.translate(p.x, p.y);
      if (p.rot) ctx.rotate(p.rot);
      ctx.fillStyle = p.c;
      if (p.k === 'conf' || p.k === 'feather') ctx.fillRect(-p.r, -p.r * 0.45, p.r * 2, p.r * 0.9);
      else if (p.k === 'bubble') { ctx.strokeStyle = p.c; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 0, p.r, 0, 7); ctx.stroke(); }
      else { ctx.beginPath(); ctx.arc(0, 0, p.r * (p.k === 'dust' ? 1.4 - a * 0.5 : 1), 0, 7); ctx.fill(); }
      ctx.restore();
    }
    ctx.font = FONT; ctx.textAlign = 'center'; ctx.lineJoin = 'round';
    for (const f of G.texts) {
      ctx.globalAlpha = Math.min(1, f.life / (f.max * 0.4));
      ctx.lineWidth = 5; ctx.strokeStyle = INK; ctx.strokeText(f.s, f.x, f.y);
      ctx.fillStyle = f.c; ctx.fillText(f.s, f.x, f.y);
    }
    ctx.globalAlpha = 1;
  }

  R.world = (G) => {
    const sh = G.shake > 0.1 ? G.shake : 0;
    const ox = (Math.random() - 0.5) * sh, oy = (Math.random() - 0.5) * sh;
    ctx.setTransform(V.dpr * V.S, 0, 0, V.dpr * V.S, V.dpr * (V.cw / 2 - C.COL_CX * V.S + ox), V.dpr * (V.ch * V.anch - G.cam.y * V.S + oy));
    const topY = G.cam.y - (V.ch * V.anch) / V.S, botY = G.cam.y + (V.ch * (1 - V.anch)) / V.S;
    const i0 = Math.max(0, Math.floor(-botY / C.STEP_Y) - 1), i1 = Math.min(G.N, Math.ceil(-topY / C.STEP_Y) + 2);
    for (let i = i0; i <= i1; i++) drawBlock(G, SG.getBlock(i));
    drawMarker(G);
    for (let i = i0; i <= i1; i++) drawObstacles(G, SG.getBlock(i));
    for (const f of G.flee) {
      R.spr(f.type + '_1', f.x, f.y, f.type === 'leopard' ? 105 : 62, f.type === 'leopard' ? 100 : 86, { rot: f.rot, flip: f.flip, ws: f.size, alpha: Math.max(0, f.life) });
    }
    drawEagles(G);
    drawGoat(G);
    drawFx(G);

    ctx.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    if (G.poison > 0 && G.goat.mode !== 'dead') {
      const a = 0.22 + 0.1 * Math.sin(G.time * 5);
      const vg = ctx.createRadialGradient(V.cw / 2, V.ch / 2, V.ch * 0.25, V.cw / 2, V.ch / 2, Math.max(V.cw, V.ch) * 0.7);
      vg.addColorStop(0, 'rgba(110,210,60,0)'); vg.addColorStop(1, 'rgba(90,190,40,' + a + ')');
      ctx.fillStyle = vg; ctx.fillRect(0, 0, V.cw, V.ch);
    }
    if (G.flash > 0.02) { ctx.fillStyle = 'rgba(' + G.flashColor + ',' + Math.min(0.6, G.flash) + ')'; ctx.fillRect(0, 0, V.cw, V.ch); }
  };
})();
