/* Summit Goat: menus, HUD, input, saved progress and start-up. */
(function () {
  'use strict';
  const SG = window.SG, C = SG.CFG, game = SG.game, G = SG.G;
  const $ = (id) => document.getElementById(id);
  const KEY = 'summitGoat.v1';
  const fmt = (n) => Number(n).toLocaleString('en-US');

  // ---- saved progress (best effort, never required) -------------------------------------------
  let save = { best: 0, bestLevel: 1, cont: null, muted: false };
  try { Object.assign(save, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { /* private mode */ }
  const persist = () => { try { localStorage.setItem(KEY, JSON.stringify(save)); } catch (e) { /* ignore */ } };
  SG.audio.setMuted(save.muted);

  // ---- panels ---------------------------------------------------------------------------------------
  const PANELS = ['menu', 'levels', 'howto', 'pause', 'clear', 'over', 'win'];
  function show(name) {
    PANELS.forEach((p) => { $(p).hidden = p !== name; });
    const el = name && $(name);
    if (el) { const b = el.querySelector('.btn-primary') || el.querySelector('.btn'); if (b) b.focus({ preventScroll: true }); }
  }
  const stat = (k, v) => '<div><dt>' + k + '</dt><dd>' + v + '</dd></div>';

  function refreshMenu() {
    $('btn-continue').hidden = !(save.cont && (save.cont.level > 1 || save.cont.score > 0));
    if (save.cont && !$('btn-continue').hidden) $('btn-continue').textContent = 'Continue level ' + save.cont.level;
    $('menu-best').textContent = save.best ? 'Best score ' + fmt(save.best) + ' / reached level ' + save.bestLevel : '';
  }
  function toMenu() {
    game.start(1, { menu: true });
    $('hud').hidden = true;
    refreshMenu();
    show('menu');
  }

  function run(level, opts) {
    show(null);
    $('hud').hidden = false;
    game.start(level, opts);
  }

  function buildLevels() {
    const grid = $('level-grid');
    let html = '';
    for (let L = 1; L <= C.LEVELS; L++) {
      const blocks = L * C.BLOCKS_STEP;
      html += '<button type="button" class="lv" data-level="' + L + '" aria-label="Level ' + L + ', ' + fmt(blocks) + ' blocks">' +
        '<span>' + L + '</span><small>' + (blocks >= 1000 ? blocks / 1000 + 'k' : blocks) + '</small></button>';
    }
    grid.innerHTML = html;
  }

  // ---- HUD ------------------------------------------------------------------------------------------------
  const last = {};
  function setText(id, v) { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } }
  let toastTimer = 0, bannerTimer = 0;

  SG.ui = {
    hud(g) {
      if ($('hud').hidden) return;
      setText('hud-level', 'Level ' + g.level + ' / ' + C.LEVELS);
      setText('hud-score', fmt(g.score));
      const idx = g.goat.idx, pct = Math.round((idx / g.N) * 1000) / 10;
      setText('hud-blocks', fmt(idx) + ' / ' + fmt(g.N) + ' blocks');
      if (last.pct !== pct) { last.pct = pct; $('hud-fill').style.width = pct + '%'; $('hud-bar').setAttribute('aria-valuenow', Math.round(pct)); }
      const poisoned = g.poison > 0 && g.mode !== 'clear';
      if (last.poison !== g.poison) {
        last.poison = g.poison;
        $('hud-poison').hidden = !poisoned;
        $('hud-poison').textContent = 'Poisoned: ' + g.poison + ' jump' + (g.poison > 1 ? 's' : '') + ' left';
      }
    },
    toast(text, kind) {
      const t = $('toast');
      t.textContent = text; t.className = 'show ' + (kind || '');
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => { t.className = ''; }, 2200);
    },
    levelStart(g) {
      save.cont = { level: g.level, score: g.levelScore };
      save.bestLevel = Math.max(save.bestLevel, g.level);
      persist();
      $('banner-title').textContent = 'Level ' + g.level;
      $('banner-sub').textContent = fmt(g.N) + ' blocks to the summit';
      $('banner').hidden = false;
      $('banner').classList.remove('go'); void $('banner').offsetWidth; $('banner').classList.add('go');
      clearTimeout(bannerTimer);
      bannerTimer = setTimeout(() => { $('banner').hidden = true; }, 2200);
    },
    levelDone(g) {
      save.best = Math.max(save.best, g.score);
      if (g.level >= C.LEVELS) {
        save.cont = null; persist();
        $('win-stats').innerHTML = stat('Levels', C.LEVELS + ' / ' + C.LEVELS) + stat('Summit bonus', '+' + fmt(C.POINTS_FINISH)) + stat('Score', fmt(g.score));
        show('win');
        return;
      }
      save.cont = { level: g.level + 1, score: g.score };
      save.bestLevel = Math.max(save.bestLevel, g.level + 1);
      persist();
      $('clear-title').textContent = 'Level ' + g.level + ' cleared';
      $('clear-stats').innerHTML = stat('Blocks climbed', fmt(g.N)) + stat('Jumps', fmt(g.stats.jumps)) + stat('Score', fmt(g.score)) + stat('Level ' + (g.level + 1) + ' has', fmt((g.level + 1) * C.BLOCKS_STEP) + ' blocks');
      show('clear');
    },
    gameOver(g) {
      save.best = Math.max(save.best, g.score);
      persist();
      $('over-cause').textContent = g.cause === 'leopard' ? 'You landed on a leopard.' : 'The scorpion poison got you.';
      $('over-stats').innerHTML = stat('Score', fmt(g.score)) + stat('Level', g.level + ' / ' + C.LEVELS) + stat('Block', fmt(g.goat.idx) + ' / ' + fmt(g.N)) + stat('Best score', fmt(save.best));
      $('btn-retry').textContent = g.cp.idx > 0 ? 'Retry from block ' + fmt(g.cp.idx) : 'Try level again';
      show('over');
    },
  };

  // ---- actions ----------------------------------------------------------------------------------------------------
  function retry() {
    if (G.mode === 'dead' && G.cp.idx > 0) run(G.level, { fromIdx: G.cp.idx, score: G.cp.score, levelScore: G.levelScore });
    else run(G.level, { score: G.levelScore });
  }
  function setSoundIcon() {
    const m = SG.audio.isMuted();
    $('btn-sound').classList.toggle('muted', m);
    $('btn-sound').setAttribute('aria-label', m ? 'Sound off' : 'Sound on');
  }
  function pause() {
    if (G.mode !== 'play') return;
    game.pause(); show('pause');
  }

  const ACTIONS = {
    play: () => run(1, { score: 0 }),
    continue: () => run(save.cont.level, { score: save.cont.score }),
    levels: () => show('levels'),
    howto: () => show('howto'),
    back: () => show('menu'),
    pause,
    resume: () => { show(null); game.resume(); },
    retry: () => { if (G.mode === 'pause') run(G.level, { score: G.levelScore }); else retry(); },
    restart: () => run(1, { score: 0 }),
    next: () => run(G.level + 1, { score: G.score }),
    menu: toMenu,
    sound: () => { save.muted = !SG.audio.isMuted(); SG.audio.setMuted(save.muted); persist(); setSoundIcon(); SG.audio.play('click'); },
  };

  document.addEventListener('click', (e) => {
    const lv = e.target.closest('.lv');
    if (lv) { SG.audio.unlock(); SG.audio.play('click'); run(+lv.dataset.level, { score: 0 }); return; }
    const b = e.target.closest('[data-act]');
    if (!b) return;
    SG.audio.unlock();
    if (b.dataset.act !== 'sound') SG.audio.play('click');
    ACTIONS[b.dataset.act]();
    if (b.blur) b.blur();
  });

  // ---- jump input: tap, click, Space, Up, W ---------------------------------------------------------------------
  const stage = SG.render.canvas;
  stage.addEventListener('pointerdown', (e) => { e.preventDefault(); SG.audio.unlock(); game.tap(); });
  document.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'Escape' || e.code === 'KeyP') { if (G.mode === 'play') pause(); else if (G.mode === 'pause') ACTIONS.resume(); return; }
    if (e.code === 'KeyM') { ACTIONS.sound(); return; }
    if (G.mode === 'play' && (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW')) {
      e.preventDefault(); SG.audio.unlock(); game.tap();
    }
  });
  document.addEventListener('keyup', (e) => { if (G.mode === 'play' && e.code === 'Space') e.preventDefault(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) pause(); });
  window.addEventListener('blur', pause);
  window.addEventListener('resize', () => SG.render.resize());
  ['gesturestart', 'dblclick'].forEach((n) => document.addEventListener(n, (e) => e.preventDefault()));

  // ---- start-up ------------------------------------------------------------------------------------------------------
  buildLevels();
  setSoundIcon();
  SG.render.resize(true);
  SG.render.load().then(() => {
    SG.render.resize(true);
    SG.startLoop();
    refreshMenu();
    $('loading').hidden = true;
    show('menu');
  }).catch((err) => {
    $('loading-text').textContent = 'Could not load the artwork. Open the game from its folder or a web server. ' + err.message;
  });
})();
