/* A soft, original music-box + pad tune, generated live with Web Audio.
   To use your own song instead, drop an MP3 at assets/music.mp3 — it will be used automatically. */
window.Music = (() => {
  'use strict';
  const BPM = 68;
  const E = 60 / BPM / 2; // one eighth note, seconds
  const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);

  // D major: Dmaj7 – Bm7 – Gmaj7 – A
  const CHORDS = [
    { pad: [50, 54, 57, 61], bass: 38 },
    { pad: [47, 50, 54, 57], bass: 35 },
    { pad: [43, 47, 50, 54], bass: 43 },
    { pad: [45, 49, 52, 57], bass: 45 },
  ];
  // 8-bar melody, [midi, length in eighths]; null = rest
  const MELODY = [
    [[78, 2], [76, 1], [78, 1], [81, 4]],
    [[83, 3], [81, 1], [78, 4]],
    [[79, 2], [78, 1], [76, 1], [74, 2], [76, 2]],
    [[76, 6], [null, 2]],
    [[78, 2], [76, 1], [78, 1], [86, 2], [85, 2]],
    [[83, 3], [81, 1], [78, 2], [74, 2]],
    [[76, 2], [78, 1], [79, 1], [78, 2], [76, 2]],
    [[74, 8]],
  ];
  // onset lookup: bar -> { beat: [midi, len] }
  const ONSETS = MELODY.map((bar) => {
    const map = {}; let b = 0;
    for (const [m, l] of bar) { if (m !== null) map[b] = [m, l]; b += l; }
    return map;
  });
  const ARP = [0, 1, 2, 3, 4, 3, 2, 1];

  let ctx = null, master, dry, wet, timer = null, nextTime = 0, step = 0;
  let muted = false, started = false;
  let audioEl = null, useFile = false;
  const VOL = 0.9;

  // Look for a custom song
  fetch('assets/music.mp3', { method: 'HEAD' }).then((r) => {
    if (r.ok) { useFile = true; audioEl = new Audio('assets/music.mp3'); audioEl.loop = true; audioEl.preload = 'auto'; }
  }).catch(() => {});

  function impulse(sec, decay) {
    const len = Math.floor(ctx.sampleRate * sec);
    const buf = ctx.createBuffer(2, len, ctx.sampleRate);
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
    return buf;
  }

  function init() {
    ctx = new (window.AudioContext || window.webkitAudioContext)();
    master = ctx.createGain(); master.gain.value = 0;
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -18; comp.ratio.value = 3;
    master.connect(comp); comp.connect(ctx.destination);
    const rev = ctx.createConvolver(); rev.buffer = impulse(3.6, 2.4);
    wet = ctx.createGain(); wet.gain.value = 0.45; wet.connect(rev); rev.connect(master);
    dry = ctx.createGain(); dry.gain.value = 0.75; dry.connect(master);
  }

  function out(node, send) {
    node.connect(dry);
    const s = ctx.createGain(); s.gain.value = send; node.connect(s); s.connect(wet);
  }

  function pluck(m, t, vel, len) {
    const o = ctx.createOscillator(), o2 = ctx.createOscillator();
    const g = ctx.createGain(), g2 = ctx.createGain(), f = ctx.createBiquadFilter();
    o.type = 'sine'; o.frequency.value = mtof(m);
    o2.type = 'triangle'; o2.frequency.value = mtof(m) * 2; g2.gain.value = 0.1;
    f.type = 'lowpass'; f.frequency.value = 2400;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(f); out(f, 0.9);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);
    o.start(t); o2.start(t); o.stop(t + len + 0.05); o2.stop(t + len + 0.05);
  }

  function lead(m, t, dur, vel) {
    const f0 = mtof(m);
    const o = ctx.createOscillator(), o2 = ctx.createOscillator();
    const g = ctx.createGain(), g2 = ctx.createGain(), lp = ctx.createBiquadFilter();
    const lfo = ctx.createOscillator(), lg = ctx.createGain();
    o.type = 'sine'; o.frequency.value = f0;
    o2.type = 'triangle'; o2.frequency.value = f0; g2.gain.value = 0.18;
    lfo.frequency.value = 5.2; lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f0 * 0.004, t + 0.6);
    lfo.connect(lg); lg.connect(o.frequency); lg.connect(o2.frequency);
    lp.type = 'lowpass'; lp.frequency.value = 3200;
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(lp); out(lp, 1.0);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vel, t + 0.04);
    g.gain.exponentialRampToValueAtTime(vel * 0.55, t + Math.min(dur, 1.2));
    g.gain.setTargetAtTime(0.0001, t + dur, 0.28);
    const end = t + dur + 1.6;
    o.start(t); o2.start(t); lfo.start(t); o.stop(end); o2.stop(end); lfo.stop(end);
  }

  function pad(notes, t, dur) {
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1000;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(1, t + 1.3);
    g.gain.setValueAtTime(1, t + dur - 0.2);
    g.gain.linearRampToValueAtTime(0.0001, t + dur + 1.6);
    lp.connect(g); out(g, 0.8);
    for (const n of notes) {
      for (const det of [-7, 7]) {
        const o = ctx.createOscillator(), og = ctx.createGain();
        o.type = 'triangle'; o.frequency.value = mtof(n + 12); o.detune.value = det;
        og.gain.value = 0.018;
        o.connect(og); og.connect(lp);
        o.start(t); o.stop(t + dur + 1.8);
      }
    }
  }

  function bass(m, t, dur) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'sine'; o.frequency.value = mtof(m);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.05);
    g.gain.exponentialRampToValueAtTime(0.04, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + 0.6);
    o.connect(g); out(g, 0.3);
    o.start(t); o.stop(t + dur + 0.7);
  }

  function playStep(s, t) {
    const bar = Math.floor(s / 8), beat = s % 8;
    const chord = CHORDS[bar % 4];
    if (beat === 0) { pad(chord.pad, t, 8 * E); bass(chord.bass, t, 8 * E * 0.95); }
    // arpeggio enters after the first two bars
    if (s >= 16) {
      const tones = chord.pad.map((n) => n + 12).concat([chord.pad[0] + 24]);
      pluck(tones[ARP[beat]], t, beat === 0 ? 0.075 : 0.05, 2.2);
    }
    // melody enters at bar 4, rests every third time round
    if (s >= 32) {
      const ms = s - 32, mcycle = Math.floor(ms / 64), mbar = Math.floor(ms / 8) % 8;
      if (mcycle % 3 !== 2) {
        const on = ONSETS[mbar][beat];
        if (on) lead(on[0], t, on[1] * E * 0.95, 0.12);
      }
    }
  }

  function scheduler() {
    while (nextTime < ctx.currentTime + 0.4) {
      playStep(step, nextTime);
      nextTime += E; step++;
    }
  }

  function start() {
    if (started) return; started = true;
    if (useFile && audioEl) {
      audioEl.volume = 0; audioEl.play().catch(() => {});
      let v = 0; const id = setInterval(() => { v = Math.min(1, v + 0.05); audioEl.volume = muted ? 0 : v; if (v >= 1) clearInterval(id); }, 150);
      return;
    }
    init();
    ctx.resume();
    nextTime = ctx.currentTime + 0.1;
    master.gain.setValueAtTime(0, ctx.currentTime);
    master.gain.linearRampToValueAtTime(VOL, ctx.currentTime + 4);
    timer = setInterval(scheduler, 100);
    scheduler();
  }

  function setMuted(m) {
    muted = m;
    if (audioEl && useFile) { audioEl.muted = m; return; }
    if (ctx) master.gain.setTargetAtTime(m ? 0 : VOL, ctx.currentTime, 0.25);
  }

  document.addEventListener('visibilitychange', () => {
    if (!started) return;
    if (useFile && audioEl) { if (document.hidden) audioEl.pause(); else audioEl.play().catch(() => {}); return; }
    if (!ctx) return;
    if (document.hidden) ctx.suspend(); else ctx.resume();
  });

  return { start, toggle() { setMuted(!muted); return muted; }, get muted() { return muted; } };
})();
