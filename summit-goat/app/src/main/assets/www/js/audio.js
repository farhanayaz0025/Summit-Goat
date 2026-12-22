/* Summit Goat: tiny synthesized sound effects (Web Audio, no audio files). */
(function () {
  'use strict';
  const SG = (window.SG = window.SG || {});
  let ctx = null, master = null, muted = false;

  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      try {
        ctx = new AC();
        master = ctx.createGain();
        master.gain.value = 0.45;
        master.connect(ctx.destination);
      } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }

  function tone(f0, f1, dur, type, vol, delay) {
    const c = ensure(); if (!c || muted) return;
    const t = c.currentTime + (delay || 0);
    const o = c.createOscillator(), g = c.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(f0, t);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.25, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.03);
  }

  function noise(dur, vol, f0, f1, delay, type) {
    const c = ensure(); if (!c || muted) return;
    const t = c.currentTime + (delay || 0);
    const n = Math.max(1, Math.floor(c.sampleRate * dur));
    const buf = c.createBuffer(1, n, c.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    const s = c.createBufferSource(); s.buffer = buf;
    const f = c.createBiquadFilter(); f.type = type || 'lowpass';
    f.frequency.setValueAtTime(f0, t);
    f.frequency.exponentialRampToValueAtTime(Math.max(40, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  }

  const SFX = {
    click: () => tone(520, 640, 0.07, 'triangle', 0.18),
    jump: () => { tone(300, 640, 0.14, 'triangle', 0.26); },
    land: () => { tone(150, 60, 0.12, 'sine', 0.35); noise(0.08, 0.12, 900, 200); },
    block: () => { tone(880, 880, 0.07, 'sine', 0.16); tone(1320, 1320, 0.09, 'sine', 0.14, 0.06); },
    warn: () => { tone(900, 900, 0.09, 'square', 0.08); tone(900, 900, 0.09, 'square', 0.08, 0.16); },
    eagle: () => { noise(0.45, 0.22, 3800, 900, 0, 'bandpass'); tone(1500, 600, 0.4, 'sawtooth', 0.08); },
    knock: () => { tone(220, 70, 0.3, 'square', 0.22); noise(0.2, 0.2, 2200, 300); },
    leopard: () => { noise(0.55, 0.38, 900, 110); tone(140, 50, 0.6, 'sawtooth', 0.3); },
    sting: () => { tone(700, 120, 0.4, 'square', 0.2); tone(710, 130, 0.4, 'square', 0.12); },
    crumble: () => { noise(0.35, 0.25, 1400, 120); },
    checkpoint: () => { [523, 659, 784].forEach((f, k) => tone(f, f, 0.14, 'triangle', 0.2, k * 0.09)); },
    clear: () => { [523, 659, 784, 1046].forEach((f, k) => tone(f, f, 0.22, 'triangle', 0.24, k * 0.12)); },
    win: () => { [523, 659, 784, 1046, 784, 1046, 1318].forEach((f, k) => tone(f, f, 0.3, 'triangle', 0.26, k * 0.15)); },
    over: () => { [392, 330, 262, 196].forEach((f, k) => tone(f, f * 0.97, 0.3, 'triangle', 0.24, k * 0.17)); },
  };

  SG.audio = {
    unlock: ensure,
    play: (n) => { if (SFX[n]) SFX[n](); },
    setMuted: (m) => { muted = !!m; },
    isMuted: () => muted,
  };
})();
