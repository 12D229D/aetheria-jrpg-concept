/* audio.js — Síntesis WebAudio: drone adaptativo por capas + SFX. Sin assets externos. */
'use strict';

const Sound = (() => {
  let ctx = null, master = null, layers = [];

  function init() {
    if (ctx) return;
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination);
    // Capas del drone: tuba grave, chelos (quinta), sintetizador modular (octava + filtro)
    const defs = [[55, 'sawtooth', 0.10], [82.4, 'triangle', 0], [110, 'sawtooth', 0], [164.8, 'square', 0]];
    defs.forEach(([f, type, g]) => {
      const o = ctx.createOscillator(), gain = ctx.createGain(), lp = ctx.createBiquadFilter();
      o.type = type; o.frequency.value = f; lp.type = 'lowpass'; lp.frequency.value = 420;
      gain.gain.value = g; o.connect(lp); lp.connect(gain); gain.connect(master); o.start();
      layers.push({ gain, lp });
    });
  }

  /* intensity 0..1 densifica la mezcla según la tensión tectónica (GDD §7) */
  function setIntensity(v) {
    if (!ctx) return;
    const t = ctx.currentTime;
    layers.forEach((l, i) => {
      const target = i === 0 ? 0.10 : Math.max(0, Math.min(1, v * 1.4 - i * 0.25)) * 0.06;
      l.gain.gain.setTargetAtTime(target, t, 0.4);
      l.lp.frequency.setTargetAtTime(380 + v * 1400, t, 0.4);
    });
  }

  function blip(freq, dur = 0.08, type = 'square', vol = 0.15, slide = 0) {
    if (!ctx) return;
    const t = ctx.currentTime, o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t + dur);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }

  return {
    init, setIntensity,
    hit: (band) => blip(BANDS[band].tone * 2, 0.07, 'square', 0.08, 0.5),
    parry: () => { blip(1760, 0.25, 'sine', 0.2); blip(2637, 0.3, 'sine', 0.1); },
    hurt: () => blip(90, 0.18, 'sawtooth', 0.18, 0.4),
    dial: (open) => blip(open ? 300 : 600, 0.25, 'sine', 0.12, open ? 0.3 : 2),
    skill: () => { blip(220, 0.4, 'sawtooth', 0.12, 3); blip(330, 0.4, 'triangle', 0.1, 2); },
    chord: () => [110, 138.6, 164.8, 220, 277.2].forEach((f, i) => setTimeout(() => blip(f, 1.4, 'sawtooth', 0.07), i * 40)),
    dodge: () => blip(500, 0.12, 'sine', 0.06, 0.4),
  };
})();
