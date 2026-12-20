/* Happy Birthday — a little story in four chapters.
   Everything on screen arrives as scattered dust or pieces that only make sense once they come together. */
(() => {
  'use strict';

  // =====================================================================
  //  EDIT THESE
  // =====================================================================
  const NAME = 'Priyanka';
  const CANDLES = 5;
  // Chapter four: each question is answered by a photo pegged to the clothesline.
  const QUESTIONS = [
    { q: 'Who can make my worst day better without even trying?', a: 'You, with that laugh', src: 'assets/photo1.jpg', alt: 'Priyanka laughing behind her hand', pos: '50% 25%' },
    { q: 'Who looks like a dream, even with a whole city glowing behind her?', a: 'You, obviously', src: 'assets/photo2.jpg', alt: 'Priyanka sitting in a round nest frame by the water at night', pos: '50% 55%' },
    { q: 'And who would I choose, every single time?', a: 'Always you', src: 'assets/photo3.jpg', alt: 'Priyanka resting her chin on her hand', pos: '50% 30%' },
  ];
  // =====================================================================

  const $ = (s) => document.querySelector(s);
  const sky = $('#sky'), stage = $('#stage');
  const sctx = sky.getContext('2d'), ctx = stage.getContext('2d');
  const eyebrow = $('#eyebrow'), ctitle = $('#ctitle'), cap = $('#caption'), actions = $('#actions');
  const intro = $('#intro'), openBtn = $('#openBtn'), soundBtn = $('#soundBtn'), progress = $('#progress');
  const letter = $('#letter'), closeBtn = $('#closeLetter'), replayBtn = $('#replayBtn');
  const coarse = matchMedia('(pointer: coarse)').matches;
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const SPEED = reduce ? 0.45 : 1;
  const MAXP = coarse ? 1500 : 2600;

  const rand = (a, b) => a + Math.random() * (b - a);
  const pick = (a) => a[(Math.random() * a.length) | 0];
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = (t) => 1 - Math.pow(1 - t, 3);
  const shuffle = (a) => { for (let i = a.length - 1; i > 0; i--) { const j = (Math.random() * (i + 1)) | 0; [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const mulberry = (s) => () => { s |= 0; s = (s + 0x6d2b79f5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  const PAL = ['#ffffff', '#ffe3f1', '#ffc4e1', '#ffb3d9', '#efe0ff'];
  const HEART = ['#ff8cc6', '#ffb3d9', '#ff6fae', '#ffd1e8', '#ffffff'];
  const GOLD = ['#fff6d8', '#ffe7a3', '#ffffff', '#ffd1e8'];
  const CONF = ['#ff8cc6', '#ffd36e', '#8fe3ff', '#c9a2ff', '#ffffff', '#ff6fae'];

  let W = 0, H = 0, DPR = 1, now = 0;

  // story state
  const S = {
    gen: null, genOpt: null,     // the current formation, so it can be rebuilt on resize
    beat: null,                  // {fx, fy}: heart particles pulse around this point
    cake: null, wishStar: null,
    mode: null,                  // 'blow' | 'cut' | null
    finale: false,               // the butterfly portrait is showing
    hint: false, skipReq: false,
  };

  // =====================================================================
  //  sky
  // =====================================================================
  let stars = [], bokeh = [], skyGrad = null, shoot = null, nextShoot = 6;
  function buildSky() {
    skyGrad = sctx.createLinearGradient(0, 0, 0, H);
    skyGrad.addColorStop(0, '#0b0a2a');
    skyGrad.addColorStop(0.42, '#221553');
    skyGrad.addColorStop(0.7, '#552a73');
    skyGrad.addColorStop(0.88, '#a84b90');
    skyGrad.addColorStop(1, '#f19bc7');
    const n = Math.min(420, Math.round((W * H) / 2600));
    stars = Array.from({ length: n }, () => {
      const y = Math.pow(Math.random(), 1.5) * H * 0.85;
      return { x: Math.random() * W, y, r: rand(0.3, 1.3), p: rand(0, 6.3), s: rand(0.4, 1.8), big: Math.random() < 0.06 };
    });
    bokeh = Array.from({ length: 12 }, () => ({ x: Math.random() * W, y: rand(H * 0.5, H), r: rand(14, 46), vx: rand(-6, 6), a: rand(0.05, 0.14), p: rand(0, 6.3) }));
  }
  function drawSky(dt) {
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    sctx.fillStyle = skyGrad; sctx.fillRect(0, 0, W, H);
    for (const s of stars) {
      const tw = 0.5 + 0.5 * Math.sin(now * s.s + s.p);
      const a = (0.25 + 0.75 * tw) * (1 - (s.y / H) * 0.7);
      sctx.globalAlpha = a; sctx.fillStyle = '#fff';
      sctx.beginPath(); sctx.arc(s.x, s.y, s.r, 0, 7); sctx.fill();
      if (s.big) {
        sctx.globalAlpha = a * 0.25; sctx.beginPath(); sctx.arc(s.x, s.y, s.r * 4, 0, 7); sctx.fill();
        sctx.globalAlpha = a * 0.6; sctx.fillRect(s.x - s.r * 5 * tw, s.y - 0.4, s.r * 10 * tw, 0.8); sctx.fillRect(s.x - 0.4, s.y - s.r * 5 * tw, 0.8, s.r * 10 * tw);
      }
    }
    for (const b of bokeh) {
      b.x += b.vx * dt; if (b.x < -60) b.x = W + 60; if (b.x > W + 60) b.x = -60;
      const g = sctx.createRadialGradient(b.x, b.y, 0, b.x, b.y, b.r);
      g.addColorStop(0, 'rgba(255,190,230,1)'); g.addColorStop(1, 'rgba(255,190,230,0)');
      sctx.globalAlpha = b.a * (0.7 + 0.3 * Math.sin(now * 0.7 + b.p)); sctx.fillStyle = g;
      sctx.beginPath(); sctx.arc(b.x, b.y, b.r, 0, 7); sctx.fill();
    }
    nextShoot -= dt;
    if (!shoot && nextShoot < 0 && !reduce) { shoot = { x: rand(W * 0.1, W * 0.8), y: rand(0, H * 0.3), t: 0 }; nextShoot = rand(7, 14); }
    if (shoot) {
      shoot.t += dt; const k = shoot.t / 1.1; const x = shoot.x + k * 260, y = shoot.y + k * 110;
      const g = sctx.createLinearGradient(x - 90, y - 38, x, y);
      g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(255,255,255,0.9)');
      sctx.globalAlpha = Math.sin(Math.PI * Math.min(1, k)); sctx.strokeStyle = g; sctx.lineWidth = 1.6;
      sctx.beginPath(); sctx.moveTo(x - 90, y - 38); sctx.lineTo(x, y); sctx.stroke();
      if (k >= 1) shoot = null;
    }
    sctx.globalAlpha = 1;
  }

  // =====================================================================
  //  glowing dust
  // =====================================================================
  const sprites = {};
  function glow(color) {
    if (sprites[color]) return sprites[color];
    const c = document.createElement('canvas'); c.width = c.height = 32;
    const x = c.getContext('2d'); const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.18, color); g.addColorStop(0.45, color + '55'); g.addColorStop(1, color + '00');
    x.fillStyle = g; x.fillRect(0, 0, 32, 32);
    return (sprites[color] = c);
  }

  let parts = [];
  function makeP(x, y) {
    return { x, y, sx: x, sy: y, cx: x, cy: y, tx: x, ty: y, t: 1, d: 0, dur: 1, a: 0, sa: 0, ta: 0, c: pick(PAL), g: true, s: 2, seed: Math.random() * 1000, wander: false, vx: 0, vy: 0, b: false };
  }
  function aim(p, x, y, dur, delay, swirl) {
    p.sx = p.x; p.sy = p.y; p.tx = x; p.ty = y; p.sa = p.a;
    const dx = x - p.x, dy = y - p.y, L = Math.hypot(dx, dy) || 1;
    const k = rand(-1, 1) * swirl * Math.max(L, Math.min(W, H) * 0.35);
    p.cx = (p.x + x) / 2 - (dy / L) * k; p.cy = (p.y + y) / 2 + (dx / L) * k;
    p.t = 0; p.d = delay; p.dur = dur * rand(0.8, 1.2);
  }
  function spawnPos(from) {
    if (from === 'candles' && CG) { const c = pick(CG.candles); return [c.fx + rand(-4, 4), c.fy + rand(-4, 4)]; }
    if (from === 'edges') { const s = Math.random() * 4 | 0; return s === 0 ? [rand(0, W), -20] : s === 1 ? [W + 20, rand(0, H)] : s === 2 ? [rand(0, W), H + 20] : [-20, rand(0, H)]; }
    if (from && typeof from === 'object') return [from.x + rand(-6, 6), from.y + rand(-6, 6)];
    return [rand(0, W), rand(0, H)];
  }

  // send the dust to a set of points; returns how long it takes, in ms
  function form(points, o = {}) {
    const dur = (o.dur ?? 2.6) * SPEED, spread = (o.spread ?? 1.2) * SPEED, swirl = o.swirl ?? 0.5;
    shuffle(points);
    const n = points.length;
    while (parts.length < n) { const [x, y] = spawnPos(o.from); const p = makeP(x, y); parts.push(p); }
    shuffle(parts);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (i < n) {
        const q = points[i];
        aim(p, q.x, q.y, dur, rand(0, spread), swirl);
        p.ta = q.a ?? 1; if (!o.keepColor) { p.c = q.c; p.g = q.g; p.s = q.s; }
        p.b = !!q.b; p.wander = false;
      } else {
        const ang = rand(0, 6.3), dist = Math.max(W, H) * rand(0.3, 0.8);
        aim(p, W / 2 + Math.cos(ang) * dist, H / 2 + Math.sin(ang) * dist, dur * 0.8, rand(0, spread), swirl);
        p.ta = 0; p.wander = false; p.b = false;
      }
    }
    if (o.remember !== false && o.gen) { S.gen = o.gen; S.genOpt = o; }
    return (dur * 1.2 + spread) * 1000;
  }
  const formGen = (gen, o = {}) => form(gen(), { ...o, gen });

  // loose, twinkling dust that looks like nothing in particular
  function scatter(o = {}) {
    S.gen = null;
    const n = o.count ?? Math.min(parts.length || 700, coarse ? 500 : 800);
    while (parts.length < n) { const [x, y] = spawnPos(o.from); parts.push(makeP(x, y)); }
    const dur = (o.dur ?? 2.4) * SPEED;
    parts.forEach((p, i) => {
      if (i < n) {
        aim(p, rand(0, W), rand(0, H * 0.85), dur, rand(0, (o.spread ?? 0.8) * SPEED), o.swirl ?? 0.6);
        p.ta = rand(0.15, 0.6); p.wander = true; p.vx = rand(-7, 7); p.vy = rand(-5, 5); p.b = false;
        if (!o.keepColor) { p.c = pick(PAL); p.g = true; p.s = rand(1, 2.2); }
      } else { aim(p, p.x + rand(-40, 40), p.y + rand(-40, 40), dur, rand(0, 0.5), 0.3); p.ta = 0; }
    });
  }
  // fade the dust where it is
  function fadeDust(sec) {
    for (const p of parts) { p.sx = p.cx = p.tx = p.x; p.sy = p.cy = p.ty = p.y; p.sa = p.a; p.ta = 0; p.t = 0; p.d = 0; p.dur = sec; p.wander = false; }
    S.gen = null;
  }
  // put dust exactly on top of a picture, so the picture can "fall apart"
  function dustFrom(points) {
    for (const q of points) { const p = makeP(q.x, q.y); p.a = p.ta = p.sa = 1; p.c = q.c; p.g = q.g; p.s = q.s; parts.push(p); }
  }

  function updateParts(dt) {
    let j = 0;
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      if (p.d > 0) p.d -= dt;
      else if (p.t < 1) {
        p.t = Math.min(1, p.t + dt / p.dur);
        const e = easeIO(p.t), u = 1 - e;
        p.x = u * u * p.sx + 2 * u * e * p.cx + e * e * p.tx;
        p.y = u * u * p.sy + 2 * u * e * p.cy + e * e * p.ty;
        p.a = p.sa + (p.ta - p.sa) * Math.min(1, p.t * 1.6);
      } else {
        if (p.wander) {
          p.tx += p.vx * dt; p.ty += p.vy * dt;
          if (p.tx < -10) p.tx = W + 10; if (p.tx > W + 10) p.tx = -10;
          if (p.ty < -10) p.ty = H * 0.85; if (p.ty > H * 0.9) p.ty = 0;
        }
        p.x = p.tx + Math.sin(now * 1.3 + p.seed) * 0.8; p.y = p.ty + Math.cos(now * 1.1 + p.seed) * 0.8;
        p.a = p.wander ? p.ta * (0.55 + 0.45 * Math.sin(now * 2 + p.seed)) : p.ta;
      }
      if (!(p.ta === 0 && p.t >= 1 && p.d <= 0)) parts[j++] = p;
    }
    parts.length = j;
  }
  function beatK() {
    const ph = (now * 1.05) % 1;
    return 1 + 0.06 * Math.exp(-(((ph - 0.08) / 0.05) ** 2)) + 0.04 * Math.exp(-(((ph - 0.28) / 0.06) ** 2));
  }
  function drawParts() {
    const k = S.beat ? beatK() : 1, bx = S.beat ? S.beat.fx * W : 0, by = S.beat ? S.beat.fy * H : 0;
    for (const p of parts) {
      if (p.g || p.a < 0.01) continue;
      let x = p.x, y = p.y; if (p.b) { x = bx + (x - bx) * k; y = by + (y - by) * k; }
      ctx.globalAlpha = p.a; ctx.fillStyle = p.c; ctx.fillRect(x - p.s / 2, y - p.s / 2, p.s, p.s);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (const p of parts) {
      if (!p.g || p.a < 0.01) continue;
      let x = p.x, y = p.y; if (p.b) { x = bx + (x - bx) * k; y = by + (y - by) * k; }
      const r = p.s * 2.3; ctx.globalAlpha = p.a * 0.8; ctx.drawImage(glow(p.c), x - r, y - r, r * 2, r * 2);
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  // ---------- turning drawings into points ----------
  const off = document.createElement('canvas');
  const octx = off.getContext('2d', { willReadFrequently: true });
  function sample(draw, o = {}) {
    off.width = Math.max(1, Math.round(W)); off.height = Math.max(1, Math.round(H));
    const w = off.width, h = off.height;
    octx.clearRect(0, 0, w, h); octx.save(); draw(octx); octx.restore();
    const d = octx.getImageData(0, 0, w, h).data;
    const max = Math.round(o.max || MAXP), th = o.th ?? 110;
    let filled = 0;
    for (let y = 0; y < h; y += 2) for (let x = 0; x < w; x += 2) if (d[(y * w + x) * 4 + 3] > th) filled++;
    const step = Math.max(2, Math.ceil(Math.sqrt((filled * 4) / max)));
    const pts = [];
    for (let y = 0; y < h; y += step) for (let x = 0; x < w; x += step) {
      const i = (y * w + x) * 4;
      if (d[i + 3] <= th) continue;
      if (o.colors) pts.push({ x, y, c: `rgb(${d[i]},${d[i + 1]},${d[i + 2]})`, g: false, s: step + 0.7, a: 1, b: o.b });
      else pts.push({ x: x + rand(-0.4, 0.4) * step, y: y + rand(-0.4, 0.4) * step, c: pick(o.pal || PAL), g: true, s: rand(1.3, 2.4), a: 1, b: o.b });
    }
    if (pts.length > max) { shuffle(pts); pts.length = max; }
    return pts;
  }
  function textPts(str, o = {}) {
    return sample((c) => {
      let size = o.size || 100;
      const fam = o.family || '"Great Vibes", cursive';
      c.font = `${o.weight || 400} ${size}px ${fam}`;
      while (c.measureText(str).width > W * 0.88 && size > 12) { size *= 0.92; c.font = `${o.weight || 400} ${size}px ${fam}`; }
      c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#fff';
      c.fillText(str, W / 2, o.y ?? H * 0.45);
    }, o);
  }
  function heartShape(c, cx, cy, size) {
    c.beginPath();
    for (let i = 0; i <= 120; i++) {
      const t = (i / 120) * Math.PI * 2;
      const x = 16 * Math.sin(t) ** 3, y = -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t));
      if (i) c.lineTo(cx + (x * size) / 16, cy + (y * size) / 16); else c.moveTo(cx + (x * size) / 16, cy + (y * size) / 16);
    }
    c.closePath();
  }
  const heartPts = (cx, cy, size, o = {}) => sample((c) => { heartShape(c, cx, cy, size); c.fillStyle = '#fff'; c.fill(); }, { pal: HEART, b: true, ...o });
  function starPts(cx, cy, R, o = {}) {
    return sample((c) => {
      c.beginPath();
      for (let i = 0; i < 10; i++) { const r = i % 2 ? R * 0.42 : R, a = -Math.PI / 2 + (i * Math.PI) / 5; c.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r); }
      c.closePath(); c.fillStyle = '#fff'; c.fill();
    }, { pal: GOLD, ...o });
  }

  // =====================================================================
  //  the cake
  // =====================================================================
  let CG = null;
  const cakeCan = document.createElement('canvas'), cakeCtx = cakeCan.getContext('2d');
  const TIERS = {
    b: { side: ['#cf4f93', '#ff9fcf', '#bd4585'], drip: '#fff0f7', top: '#ffe6f2', pearl: '#fff6fb' },
    t: { side: ['#efbfd7', '#fff3f8', '#e2abc7'], drip: '#ff7fbf', top: '#ff9fcf', pearl: '#ffd3ea' },
  };
  function layoutCake() {
    const cw = Math.min(W * 0.72, H * 0.46, 380), x = W / 2, plateY = H * 0.5 + cw * 0.36;
    const rnd = mulberry(11);
    const drips = (n) => Array.from({ length: n }, () => ({ u: rnd(), w: 0.018 + rnd() * 0.026, a: 0.3 + rnd() * 0.7 }));
    const b = { w: cw, h: cw * 0.34 }; b.x = x - b.w / 2; b.y = plateY - b.h; b.ey = b.w * 0.085; b.drips = drips(8);
    const t = { w: cw * 0.7, h: cw * 0.28 }; t.x = x - t.w / 2; t.y = b.y - t.h + b.ey * 0.7; t.ey = t.w * 0.085; t.drips = drips(6);
    const spr = Array.from({ length: 40 }, () => {
      const a = rnd() * 6.283, r = Math.sqrt(rnd()) * 0.86;
      return { x: x + Math.cos(a) * r * t.w / 2, y: t.y + t.ey + Math.sin(a) * r * t.ey, r: rnd() * 3.14, c: CONF[(rnd() * CONF.length) | 0] };
    });
    const ch = cw * 0.17, w = Math.max(5, cw * 0.03);
    const candles = Array.from({ length: CANDLES }, (_, i) => {
      const u = CANDLES === 1 ? 0.5 : i / (CANDLES - 1);
      const cx = t.x + t.w * (0.2 + 0.6 * u), base = t.y + t.ey + Math.sin(u * Math.PI) * t.ey * 0.45;
      return { x: cx, base, top: base - ch, w, fx: cx, fy: base - ch - cw * 0.025 };
    });
    CG = { cw, x, plateY, b, t, spr, candles, top: Math.min(...candles.map((c) => c.fy)) - cw * 0.08, bottom: plateY + cw * 0.09 };
    cakeCan.width = Math.round(W * DPR); cakeCan.height = Math.round(H * DPR);
    cakeCtx.setTransform(DPR, 0, 0, DPR, 0, 0);
    cakeCtx.clearRect(0, 0, W, H);
    drawTier(cakeCtx, b, TIERS.b); drawTier(cakeCtx, t, TIERS.t);
    for (const s of spr) { cakeCtx.save(); cakeCtx.translate(s.x, s.y); cakeCtx.rotate(s.r); cakeCtx.fillStyle = s.c; cakeCtx.fillRect(-cw * 0.009, -cw * 0.0035, cw * 0.018, cw * 0.007); cakeCtx.restore(); }
    for (const c of candles) drawCandle(cakeCtx, c);
  }
  function drawTier(c, r, col) {
    const cx = r.x + r.w / 2, rx = r.w / 2, ey = r.ey, top = r.y + ey, bot = r.y + r.h - ey;
    const g = c.createLinearGradient(r.x, 0, r.x + r.w, 0);
    g.addColorStop(0, col.side[0]); g.addColorStop(0.42, col.side[1]); g.addColorStop(1, col.side[2]);
    c.fillStyle = g; c.beginPath(); c.moveTo(r.x, top); c.lineTo(r.x, bot); c.ellipse(cx, bot, rx, ey, 0, Math.PI, 0, true); c.lineTo(r.x + r.w, top); c.closePath(); c.fill();
    c.fillStyle = col.pearl;
    for (let k = 0; k <= 24; k++) {
      const a = Math.PI - (Math.PI * k) / 24;
      c.beginPath(); c.arc(cx + Math.cos(a) * rx * 0.98, bot + Math.sin(a) * ey - r.h * 0.04, r.w * 0.012 + 1, 0, 7); c.fill();
    }
    const M = 80, edge = [];
    for (let i = 0; i <= M; i++) { const u = i / M, a = Math.PI - Math.PI * u; edge.push([cx + Math.cos(a) * rx, top + Math.sin(a) * ey, u]); }
    c.fillStyle = col.drip; c.beginPath(); c.moveTo(edge[0][0], edge[0][1]);
    for (const [x, y, u] of edge) {
      let d = r.h * 0.08;
      for (const dr of r.drips) d += r.h * 0.34 * dr.a * Math.exp(-(((u - dr.u) / dr.w) ** 2));
      c.lineTo(x, y + Math.min(d, r.h * 0.5));
    }
    for (let i = M; i >= 0; i--) c.lineTo(edge[i][0], edge[i][1]);
    c.closePath(); c.fill();
    c.fillStyle = col.top; c.beginPath(); c.ellipse(cx, top, rx, ey, 0, 0, 7); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.35)'; c.beginPath(); c.ellipse(cx - rx * 0.2, top - ey * 0.15, rx * 0.55, ey * 0.45, 0, 0, 7); c.fill();
  }
  function drawCandle(c, k) {
    c.fillStyle = 'rgba(120,30,80,0.25)'; c.beginPath(); c.ellipse(k.x, k.base, k.w * 1.1, k.w * 0.4, 0, 0, 7); c.fill();
    c.save(); c.beginPath(); c.rect(k.x - k.w / 2, k.top, k.w, k.base - k.top); c.clip();
    c.fillStyle = '#fff7fb'; c.fillRect(k.x - k.w / 2, k.top, k.w, k.base - k.top);
    c.fillStyle = '#ff8cc6';
    for (let y = k.top - k.w; y < k.base; y += k.w * 1.6) { c.beginPath(); c.moveTo(k.x - k.w, y + k.w); c.lineTo(k.x + k.w, y); c.lineTo(k.x + k.w, y + k.w * 0.6); c.lineTo(k.x - k.w, y + k.w * 1.6); c.fill(); }
    c.restore();
    c.strokeStyle = '#3a2440'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(k.x, k.top); c.lineTo(k.x, k.top - k.w * 0.8); c.stroke();
  }
  function drawPlate(c) {
    const g = CG, rx = g.cw * 0.62, ry = g.cw * 0.09;
    c.fillStyle = '#b9a2e6'; c.beginPath(); c.ellipse(g.x, g.plateY + ry * 0.35, rx, ry, 0, 0, 7); c.fill();
    const pg = c.createLinearGradient(0, g.plateY - ry, 0, g.plateY + ry);
    pg.addColorStop(0, '#ffffff'); pg.addColorStop(1, '#e6dcff');
    c.fillStyle = pg; c.beginPath(); c.ellipse(g.x, g.plateY, rx * 0.97, ry * 0.88, 0, 0, 7); c.fill();
  }
  // the inside of the cake, shown where it was cut
  function drawFace(c, x, side, w) {
    for (const [r, col] of [[CG.b, TIERS.b], [CG.t, TIERS.t]]) {
      const cx = r.x + r.w / 2, rx = r.w / 2;
      if (Math.abs(x - cx) >= rx) continue;
      const k = Math.sqrt(1 - ((x - cx) / rx) ** 2);
      const yT = r.y + r.ey + r.ey * k * 0.2, yB = r.y + r.h - r.ey + r.ey * k, x0 = side < 0 ? x - w : x;
      const h = yB - yT, bands = [[0.14, col.top], [0.2, '#ffe2b8'], [0.08, '#ff5c8a'], [0.2, '#ffe2b8'], [0.1, '#fff6ea'], [0.28, '#ffe2b8']];
      let y = yT;
      for (const [f, color] of bands) { c.fillStyle = color; c.fillRect(x0, y, w, h * f + 0.5); y += h * f; }
      const sh = c.createLinearGradient(x0, 0, x0 + w, 0);
      sh.addColorStop(side < 0 ? 0 : 1, 'rgba(80,20,60,0.25)'); sh.addColorStop(side < 0 ? 1 : 0, 'rgba(80,20,60,0)');
      c.fillStyle = sh; c.fillRect(x0, yT, w, h);
    }
  }
  function newCake(lit) {
    return { show: false, alpha: 0, cut: false, cutX: 0, sep: 0, candles: Array.from({ length: CANDLES }, () => ({ lit: !!lit, life: lit ? 1 : 0, res: rand(0.7, 1.3), seed: rand(0, 99) })) };
  }
  function drawCakeScene(c) {
    const k = S.cake; if (!k || !CG) return;
    c.globalAlpha = k.alpha; drawPlate(c);
    if (!k.cut) c.drawImage(cakeCan, 0, 0, W, H);
    else {
      const e = easeOut(Math.min(1, k.sep)), gap = CG.cw * 0.1 * e, ang = 0.05 * e;
      for (const side of [-1, 1]) {
        c.save();
        c.translate(side * gap, 0);
        c.translate(k.cutX, CG.plateY); c.rotate(side * ang); c.translate(-k.cutX, -CG.plateY);
        c.beginPath(); if (side < 0) c.rect(0, 0, k.cutX, H); else c.rect(k.cutX, 0, W - k.cutX, H); c.clip();
        c.drawImage(cakeCan, 0, 0, W, H);
        if (e > 0.02) drawFace(c, k.cutX, side, CG.cw * 0.05 * e);
        c.restore();
      }
    }
    c.globalAlpha = 1;
  }
  function drawFlame(x, y, s, seed, lean) {
    const fl = 1 + Math.sin(now * 17 + seed) * 0.06 + Math.sin(now * 29 + seed * 2) * 0.04;
    const h = s * 2.3 * fl, w = s * 0.75, tip = Math.sin(now * 6 + seed) * w * 0.25 + lean * w * 2.2;
    ctx.globalCompositeOperation = 'lighter';
    const gg = ctx.createRadialGradient(x, y, 0, x, y, s * 6);
    gg.addColorStop(0, 'rgba(255,205,130,0.45)'); gg.addColorStop(1, 'rgba(255,170,120,0)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, s * 6, 0, 7); ctx.fill();
    ctx.globalCompositeOperation = 'source-over';
    const g = ctx.createRadialGradient(x, y + h * 0.12, 0, x, y, h * 0.8);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.25, '#fff3b0'); g.addColorStop(0.6, '#ffb347'); g.addColorStop(1, 'rgba(255,90,40,0)');
    ctx.fillStyle = g; ctx.beginPath();
    ctx.moveTo(x + tip, y - h * 0.75);
    ctx.bezierCurveTo(x + w, y - h * 0.25, x + w, y + h * 0.2, x, y + h * 0.27);
    ctx.bezierCurveTo(x - w, y + h * 0.2, x - w, y - h * 0.25, x + tip, y - h * 0.75);
    ctx.fill();
  }

  // ---------- blowing ----------
  let wind = 0, mic = null;
  function putOut(st, i) {
    if (!st.lit) return;
    st.lit = false; st.life = 0;
    const c = CG.candles[i];
    for (let k = 0; k < 28; k++) smoke.push({ x: c.fx + rand(-2, 2), y: c.fy, vx: rand(-10, 10), vy: rand(-45, -20), r: rand(2, 4), a: rand(0.25, 0.55), life: rand(1.6, 3), age: 0, seed: rand(0, 9) });
    Sfx.puff();
  }
  function updateCandles(dt) {
    const k = S.cake; if (!k) return;
    if (mic) {
      mic.an.getFloatTimeDomainData(mic.buf);
      let sum = 0; for (let i = 0; i < mic.buf.length; i++) sum += mic.buf[i] * mic.buf[i];
      const rms = Math.sqrt(sum / mic.buf.length);
      if (rms < mic.base * 2) mic.base = mic.base * 0.97 + rms * 0.03;
      const blow = clamp((rms - Math.max(0.035, mic.base * 3)) * 7, 0, 1);
      wind += (blow - wind) * Math.min(1, dt * 10);
    } else wind *= 0.9;
    k.candles.forEach((st, i) => {
      if (!st.lit) return;
      if (S.mode === 'blow' && wind > 0.2) st.life -= dt * wind * st.res * 1.6;
      else st.life = Math.min(1, st.life + dt * 1.5);
      if (st.life < 0.15 && S.mode === 'blow') putOut(st, i);
    });
  }
  async function startMic() {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } });
      const ac = Sfx.unlock(); if (!ac) throw new Error('no audio');
      const src = ac.createMediaStreamSource(stream), an = ac.createAnalyser();
      an.fftSize = 1024; src.connect(an);
      mic = { stream, an, buf: new Float32Array(an.fftSize), base: 0.01 };
      return true;
    } catch (e) { return false; }
  }
  function stopMic() { if (mic) { mic.stream.getTracks().forEach((t) => t.stop()); mic = null; } }
  function hitFlame(x, y) {
    if (!S.cake || !CG) return false;
    const r = Math.max(26, CG.cw * 0.07);
    let hit = false;
    S.cake.candles.forEach((st, i) => { const c = CG.candles[i]; if (st.lit && Math.hypot(x - c.fx, y - c.fy) < r) { putOut(st, i); hit = true; } });
    return hit;
  }

  // ---------- cutting ----------
  let trail = [], stroke = null;
  function tryCut(pts) {
    if (!pts || pts.length < 2 || !CG) return;
    const ys = pts.map((p) => p.y), dy = Math.max(...ys) - Math.min(...ys);
    const inside = pts.filter((p) => p.y > CG.t.y && p.y < CG.plateY);
    const ax = inside.length ? inside.reduce((s, p) => s + p.x, 0) / inside.length : -1;
    const ok = dy > (CG.plateY - CG.t.y) * 0.45 && ax > CG.b.x + CG.b.w * 0.12 && ax < CG.b.x + CG.b.w * 0.88;
    if (ok) doCut(ax);
    else setHint('Swipe from the top of the cake all the way down');
  }
  function doCut(x) {
    if (!S.cake || S.cake.cut) return;
    S.cake.cut = true; S.cake.cutX = x; S.cake.sep = 0; S.mode = null; S.hint = false;
    document.body.classList.remove('cutting');
    Sfx.swish();
    for (let y = CG.t.y; y < CG.plateY; y += 6) sparks(x, y, 2, GOLD);
  }
  function drawKnifeHint() {
    if (!(S.mode === 'cut' && S.hint && CG)) return;
    const top = CG.t.y - CG.cw * 0.12, bot = CG.bottom, x = CG.x;
    ctx.save();
    ctx.setLineDash([6, 9]); ctx.lineDashOffset = -now * 30; ctx.strokeStyle = 'rgba(255,255,255,0.6)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, top); ctx.lineTo(x, bot); ctx.stroke(); ctx.setLineDash([]);
    const u = (now * 0.5) % 1, y = top + (bot - top) * easeIO(u), L = CG.cw * 0.3, bw = L * 0.1;
    ctx.globalAlpha = Math.sin(Math.PI * u);
    ctx.translate(x + bw * 0.4, y);
    const bg = ctx.createLinearGradient(-bw, 0, bw, 0); bg.addColorStop(0, '#d9dde8'); bg.addColorStop(0.5, '#ffffff'); bg.addColorStop(1, '#aab0c2');
    ctx.fillStyle = bg; ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-bw, -L * 0.18); ctx.lineTo(-bw, -L * 0.62); ctx.lineTo(bw * 0.25, -L * 0.62); ctx.lineTo(bw * 0.25, -L * 0.06); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#e0559f'; ctx.fillRect(-bw * 0.9, -L, bw * 1.4, L * 0.38);
    ctx.restore();
  }
  function drawTrail() {
    trail = trail.filter((p) => now - p.t < 0.45);
    if (trail.length < 2) return;
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let i = 1; i < trail.length; i++) {
      const a = 1 - (now - trail[i].t) / 0.45;
      if (trail[i].gap) continue;
      ctx.strokeStyle = `rgba(255,180,225,${a * 0.35})`; ctx.lineWidth = 12;
      ctx.beginPath(); ctx.moveTo(trail[i - 1].x, trail[i - 1].y); ctx.lineTo(trail[i].x, trail[i].y); ctx.stroke();
      ctx.strokeStyle = `rgba(255,255,255,${a})`; ctx.lineWidth = 3; ctx.stroke();
    }
    ctx.globalCompositeOperation = 'source-over';
  }

  // a soft card, used if a picture is missing
  function placeholder(i, w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const x = c.getContext('2d'), cols = [['#ffb3d9', '#8d63d6'], ['#ffd3a8', '#e85a9e'], ['#b8e1ff', '#b48cf2']][i % 3];
    const g = x.createLinearGradient(0, 0, w, h); g.addColorStop(0, cols[0]); g.addColorStop(1, cols[1]);
    x.fillStyle = g; x.fillRect(0, 0, w, h);
    heartShape(x, w / 2, h * 0.45, w * 0.15); x.strokeStyle = 'rgba(255,255,255,0.95)'; x.lineWidth = w * 0.012; x.stroke();
    return c;
  }

  // =====================================================================
  //  little extras: butterflies, sparks, smoke, confetti, tap hearts, the wish star
  // =====================================================================
  const WING = new Path2D('M0,-1 C5,-17 21,-20 20,-6 C19,0 9,2 0,1Z M0,1 C10,2 18,8 13,16 C9,20 3,12 0,4Z');
  const FLYCOL = [['#ffffff', '#ffb3d9', '#c2569a'], ['#fff0f7', '#ffb3d6', '#d0609e'], ['#f6eaff', '#dcb6ff', '#9f6fd8']];
  let flyGrads = null;
  const flies = Array.from({ length: coarse ? 4 : 6 }, () => ({ x: Math.random(), y: Math.random() * 0.7, h: rand(0, 6.3), sp: rand(28, 48), seed: rand(0, 99), size: rand(10, 16), col: (Math.random() * 3) | 0 }));
  function drawFlies(dt) {
    if (!flyGrads) flyGrads = FLYCOL.map(([a, b, c]) => { const g = ctx.createRadialGradient(6, -6, 0, 6, -6, 22); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, c); return g; });
    if (S.finale) return;
    for (const f of flies) {
      f.h += Math.sin(now * 0.7 + f.seed) * dt * 1.4;
      let x = f.x * W + Math.cos(f.h) * f.sp * dt, y = f.y * H + Math.sin(f.h) * f.sp * dt;
      if (x < 20 || x > W - 20 || y < 30 || y > H * 0.8) f.h += dt * 3;
      x = clamp(x, -30, W + 30); y = clamp(y, -30, H + 30);
      f.x = x / W; f.y = y / H;
      const flap = 0.25 + 0.75 * Math.abs(Math.sin(now * 9 + f.seed));
      ctx.save(); ctx.translate(x, y + Math.sin(now * 9 + f.seed) * 1.5); ctx.rotate(f.h + Math.PI / 2); ctx.scale(f.size / 20, f.size / 20);
      ctx.globalAlpha = 0.92; ctx.fillStyle = flyGrads[f.col];
      ctx.save(); ctx.scale(flap, 1); ctx.fill(WING); ctx.restore();
      ctx.save(); ctx.scale(-flap, 1); ctx.fill(WING); ctx.restore();
      ctx.fillStyle = '#4a2c5e'; ctx.beginPath(); ctx.ellipse(0, 2, 1.6, 9, 0, 0, 7); ctx.fill();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  }
  let sparkList = [];
  function sparks(x, y, n, pal = PAL) {
    for (let i = 0; i < n; i++) { const a = rand(0, 6.3), v = rand(30, 160); sparkList.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, age: 0, life: rand(0.5, 1.2), c: pick(pal), s: rand(1.2, 2.6) }); }
  }
  let smoke = [];
  let confetti = [];
  function throwConfetti(n, fromX, fromY) {
    for (let i = 0; i < n; i++) {
      const burst = fromX != null && i % 2 === 0;
      confetti.push({
        x: burst ? fromX : rand(0, W), y: burst ? fromY : rand(-H * 0.3, -10),
        vx: burst ? rand(-320, 320) : rand(-30, 30), vy: burst ? rand(-560, -200) : rand(60, 180),
        rot: rand(0, 6.3), vr: rand(-8, 8), w: rand(5, 9), h: rand(8, 14), c: pick(CONF), sw: rand(0, 6.3),
      });
    }
  }
  let taps = [];
  function tapHearts(x, y) {
    for (let i = 0; i < 6; i++) taps.push({ x: x + rand(-10, 10), y: y + rand(-6, 6), vx: rand(-30, 30), vy: rand(-90, -40), s: rand(6, 12), age: 0, life: rand(1.2, 2), c: pick(HEART) });
    sparks(x, y, 10);
  }
  function drawExtras(dt) {
    // smoke
    smoke = smoke.filter((p) => (p.age += dt) < p.life);
    for (const p of smoke) {
      p.x += p.vx * dt + Math.sin(p.age * 3 + p.seed) * 0.5; p.y += p.vy * dt; p.r += dt * 7;
      ctx.globalAlpha = p.a * (1 - p.age / p.life); ctx.fillStyle = '#ddd2f0';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
    }
    // tap hearts
    taps = taps.filter((p) => (p.age += dt) < p.life);
    for (const p of taps) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vy -= 10 * dt;
      ctx.globalAlpha = 1 - p.age / p.life; ctx.fillStyle = p.c;
      heartShape(ctx, p.x, p.y, p.s * (0.6 + 0.4 * Math.min(1, p.age * 4))); ctx.fill();
    }
    // confetti
    confetti = confetti.filter((p) => p.y < H + 30);
    for (const p of confetti) {
      p.vy += 380 * dt; p.vy = Math.min(p.vy, 220); p.vx *= 0.985; p.x += p.vx * dt + Math.sin(now * 3 + p.sw) * 0.6; p.y += p.vy * dt; p.rot += p.vr * dt;
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot); ctx.scale(1, Math.cos(now * 6 + p.sw));
      ctx.globalAlpha = 1; ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h); ctx.restore();
    }
    // sparks
    sparkList = sparkList.filter((p) => (p.age += dt) < p.life);
    ctx.globalCompositeOperation = 'lighter';
    for (const p of sparkList) {
      p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.95; p.vy *= 0.95;
      const r = p.s * 3.5; ctx.globalAlpha = 1 - p.age / p.life; ctx.drawImage(glow(p.c), p.x - r, p.y - r, r * 2, r * 2);
    }
    // the wish, now a star
    if (S.wishStar) {
      const w = S.wishStar, x = w.fx * W, y = w.fy * H, life = Math.min(1, (now - w.born) / 0.8);
      const tw = 0.75 + 0.25 * Math.sin(now * 2.2), R = 34 * tw * life;
      const g = ctx.createRadialGradient(x, y, 0, x, y, R);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.2, 'rgba(255,236,180,0.7)'); g.addColorStop(1, 'rgba(255,200,230,0)');
      ctx.globalAlpha = 1; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, R, 0, 7); ctx.fill();
      ctx.save(); ctx.translate(x, y); ctx.rotate(now * 0.15); ctx.fillStyle = 'rgba(255,248,225,0.9)';
      for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, -R * 1.2); ctx.lineTo(2, 0); ctx.lineTo(-2, 0); ctx.fill(); }
      ctx.restore();
    }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1;
  }

  // =====================================================================
  //  sound effects (made live, no files)
  // =====================================================================
  const Sfx = (() => {
    let ac = null, out = null;
    function get() {
      if (!ac) {
        try { ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = 0.55; out.connect(ac.destination); }
        catch (e) { return null; }
      }
      if (ac.state === 'suspended') ac.resume().catch(() => {});
      return ac;
    }
    const ok = () => get() && !(window.Music && window.Music.muted);
    function tone(f, t, dur, vol, type = 'sine') {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + dur + 0.05);
    }
    function noise(dur, type, f0, f1, vol) {
      const n = Math.floor(ac.sampleRate * dur), b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
      const s = ac.createBufferSource(); s.buffer = b;
      const fl = ac.createBiquadFilter(), t = ac.currentTime; fl.type = type;
      fl.frequency.setValueAtTime(f0, t); fl.frequency.exponentialRampToValueAtTime(f1, t + dur);
      const g = ac.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      s.connect(fl); fl.connect(g); g.connect(out); s.start(t);
    }
    return {
      unlock: get,
      chime() { if (!ok()) return; const t = ac.currentTime; [1318.5, 1568, 1975.5, 2637].forEach((f, i) => tone(f, t + i * 0.09, 1.3, 0.06)); },
      tick() { if (!ok()) return; tone(2093, ac.currentTime, 0.5, 0.05, 'triangle'); tone(3136, ac.currentTime + 0.04, 0.4, 0.03); },
      puff() { if (!ok()) return; noise(0.5, 'lowpass', 1600, 180, 0.4); },
      swish() { if (!ok()) return; noise(0.4, 'bandpass', 700, 4500, 0.35); },
      cheer() { if (!ok()) return; const t = ac.currentTime; [784, 988, 1175, 1568, 1976].forEach((f, i) => tone(f, t + i * 0.07, 1, 0.07, 'triangle')); noise(0.7, 'highpass', 3000, 8000, 0.06); },
    };
  })();

  // =====================================================================
  //  words that fly in letter by letter
  // =====================================================================
  function setText(el, str) {
    el.classList.remove('on', 'out'); el.textContent = '';
    if (!str) { el.removeAttribute('aria-label'); return; }
    el.setAttribute('aria-label', str);
    const spread = Math.min(W * 0.4, 260);
    str.split(' ').forEach((word, wi, arr) => {
      const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
      for (const ch of word) {
        const s = document.createElement('span'); s.className = 'ch'; s.textContent = ch;
        s.style.cssText = `--dx:${rand(-1, 1) * spread}px;--dy:${rand(-1, 1) * spread * 0.6}px;--r:${rand(-200, 200)}deg;--d:${rand(0, 0.7) * SPEED}s`;
        w.appendChild(s);
      }
      el.appendChild(w);
      if (wi < arr.length - 1) el.appendChild(document.createTextNode(' '));
    });
    void el.offsetWidth;
    requestAnimationFrame(() => el.classList.add('on'));
  }
  function clearText(el) {
    if (!el.textContent) return;
    el.classList.add('out');
    const was = el.getAttribute('aria-label');
    setTimeout(() => { if (el.getAttribute('aria-label') === was && el.classList.contains('out')) setText(el, ''); }, 900);
  }
  let hintTimer = 0;
  function setHint(str) {
    let h = actions.querySelector('.hint');
    if (!h) { h = document.createElement('p'); h.className = 'hint'; actions.prepend(h); }
    h.textContent = str;
    clearTimeout(hintTimer);
  }
  function clearActions() { actions.textContent = ''; }
  function addBtn(label, cls = 'btn') {
    const b = document.createElement('button'); b.type = 'button'; b.className = cls; b.textContent = label;
    actions.appendChild(b); return b;
  }

  // =====================================================================
  //  the story
  // =====================================================================
  class Cancel extends Error {}
  let epoch = 0;
  const wait = (ms) => { const e = epoch; return new Promise((res, rej) => setTimeout(() => (e === epoch ? res() : rej(new Cancel())), ms)); };
  const waitUntil = (fn) => { const e = epoch; return new Promise((res, rej) => { const id = setInterval(() => { if (e !== epoch) { clearInterval(id); rej(new Cancel()); } else if (fn()) { clearInterval(id); res(); } }, 60); }); };
  const waitOrTap = async (ms) => { S.skipReq = false; const end = performance.now() + ms; await waitUntil(() => S.skipReq || performance.now() > end); S.skipReq = false; };
  function nextBtn(label, cls = 'btn btn-glow') {
    const e = epoch;
    return new Promise((res, rej) => {
      const b = addBtn(label, cls);
      b.focus({ preventScroll: true });
      b.addEventListener('click', () => { clearActions(); e === epoch ? res() : rej(new Cancel()); }, { once: true });
    });
  }
  const dots = [...progress.children];
  function setProgress(i) { dots.forEach((d, j) => { d.className = 'dot' + (j < i ? ' done' : j === i ? ' now' : ''); }); }
  async function heading(eb, title) {
    setText(eyebrow, eb); await wait(350); setText(ctitle, title);
  }
  function clearAll() { clearText(eyebrow); clearText(ctitle); clearText(cap); }

  // ---- Chapter 1: butterflies paint her portrait, then one writes her name ----
  async function chapter1() {
    setProgress(0);
    const ok = window.Finale ? await window.Finale.ready : false;
    if (ok) {
      fadeDust(1.6);
      S.finale = true;
      let shown = false;
      window.Finale.start(() => { shown = true; });
      await waitUntil(() => shown);
      Sfx.chime();
    } else {
      // if the portrait files are missing, the stars spell it out instead
      const ms = formGen(finalPts, { dur: 3.2, spread: 1.5 });
      S.beat = { fx: 0.5, fy: 0.46 };
      await wait(ms); Sfx.chime();
    }
    setHint('Tap anywhere for a little magic');
    await nextBtn('Turn the page');
    S.beat = null;
    if (S.finale) { S.finale = false; window.Finale.reset(); await wait(1700); }
    scatter(); await wait(900);
  }
  function finalPts() {
    return [
      ...textPts('Happy Birthday', { y: H * 0.24, size: Math.min(W * 0.13, 96), max: MAXP * 0.3 }),
      ...heartPts(W / 2, H * 0.46, Math.min(W * 0.2, H * 0.14), { max: MAXP * 0.35 }),
      ...textPts(NAME, { y: H * 0.68, size: Math.min(W * 0.21, 140), max: MAXP * 0.35 }),
    ];
  }

  // ---- Chapter 2: make a wish ----
  async function chapter2() {
    setProgress(1);
    await heading('Chapter two', 'Make a wish');
    setText(cap, 'First, something sweet…');
    await wait(1400);
    S.cake = newCake(false);
    const ms = formGen(() => sample((c) => { drawPlate(c); c.drawImage(cakeCan, 0, 0, W, H); }, { colors: true }), { dur: 3, spread: 1.4 });
    await wait(ms);
    S.cake.show = true; fadeDust(0.9);
    await wait(1000);
    clearText(cap);
    for (let i = 0; i < CANDLES; i++) {
      const c = CG.candles[i];
      sparks(c.fx, c.fy, 14, GOLD); S.cake.candles[i].lit = true; S.cake.candles[i].life = 0.05; Sfx.tick();
      await wait(380);
    }
    await wait(800);
    setText(cap, 'Close your eyes and make a wish…');
    await wait(3400);
    setText(cap, 'Now blow out the candles.');
    S.mode = 'blow';
    setHint('Tap each flame to blow it out');
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      const b = addBtn('Blow into the mic', 'btn ghost');
      b.addEventListener('click', async () => {
        b.disabled = true;
        const ok = await startMic();
        b.remove();
        setHint(ok ? 'Blow gently at your screen' : 'The mic isn’t available here, so tap the flames');
      });
    }
    const e = epoch;
    setTimeout(() => {
      if (e !== epoch || S.mode !== 'blow') return;
      const l = addBtn('Blow them out for me', 'link-btn');
      l.addEventListener('click', () => { l.remove(); S.cake.candles.forEach((st, i) => setTimeout(() => putOut(st, i), i * 140)); });
    }, 12000);
    await waitUntil(() => S.cake.candles.every((c) => !c.lit));
    S.mode = null; stopMic(); clearActions();
    await wait(500);
    Sfx.cheer(); throwConfetti(coarse ? 110 : 170, CG.x, CG.t.y);
    setText(cap, 'Wish made.');
    await wait(2600);
    clearText(eyebrow); clearText(ctitle);
    setText(cap, 'It floated all the way up…');
    const R = Math.min(W, H) * 0.1;
    let m2 = formGen(() => starPts(W / 2, H * 0.22, R, { max: coarse ? 700 : 1000 }), { from: 'candles', dur: 2.6, spread: 1.2, swirl: 0.35 });
    await wait(m2 + 900);
    S.gen = null;
    const pts = parts.map(() => ({ x: W * 0.82, y: H * 0.14, c: '#fff6d8', g: true, s: 1.4, a: 0 }));
    m2 = form(pts, { dur: 1.6, spread: 0.5, swirl: 0.3, remember: false });
    await wait(m2 * 0.75);
    S.wishStar = { fx: 0.82, fy: 0.14, born: now }; Sfx.chime(); sparks(W * 0.82, H * 0.14, 24, GOLD);
    setText(cap, '…and became a star. Look, it’s still shining.');
    await wait(1800);
    await nextBtn('Turn the page');
    clearAll(); await wait(700);
  }

  // ---- Chapter 3: the first slice ----
  async function chapter3() {
    setProgress(2);
    if (!S.cake) { S.cake = newCake(false); S.cake.show = true; S.cake.alpha = 1; }
    await heading('Chapter three', 'The first slice');
    setText(cap, 'Now for the best part…');
    await wait(1800);
    setText(cap, 'Swipe down across the cake to cut it.');
    S.mode = 'cut'; S.hint = true; document.body.classList.add('cutting');
    const e = epoch;
    setTimeout(() => {
      if (e !== epoch || S.mode !== 'cut') return;
      const l = addBtn('Cut it for me', 'link-btn');
      l.addEventListener('click', () => { l.remove(); doCut(CG.x + CG.cw * 0.04); });
    }, 11000);
    await waitUntil(() => S.cake.cut);
    clearActions();
    await wait(700);
    throwConfetti(coarse ? 60 : 90, CG.x, CG.t.y);
    setText(cap, 'The first slice is always yours…');
    await wait(2800);
    clearText(cap);
    // the cake falls apart into sweet dust, and the dust remembers the shape of a heart
    dustFrom(sample((c) => drawCakeScene(c), { colors: true }));
    S.cake.show = false; S.cake = null;
    await wait(500);
    const ms = formGen(() => heartPts(W / 2, H * 0.46, Math.min(W * 0.27, H * 0.21)), { dur: 3, spread: 1.3, keepColor: true });
    S.beat = { fx: 0.5, fy: 0.46 };
    await wait(ms); Sfx.chime();
    setText(cap, '…just like my heart.');
    await wait(1800);
    await nextBtn('Turn the page');
    S.beat = null; clearAll(); scatter(); await wait(1400);
  }

  // ---- Chapter 4: a few little questions, answered on a clothesline ----
  const line = $('#line'), ropePath = $('#ropePath');
  const ropeY = (x) => { const u = (x / W) * 2 - 1; return H * 0.26 + H * 0.07 * (1 - u * u); };
  const drawRope = () => ropePath.setAttribute('d', `M 0 ${H * 0.26} Q ${W / 2} ${H * 0.4} ${W} ${H * 0.26}`);
  const SIZES = { big: () => Math.min(W * 0.56, H * 0.33, 330), small: () => Math.min(W * 0.3, H * 0.29, 280), mid: () => Math.min(W * 0.34, H * 0.31, 300) };
  let pols = [];
  function placePol(f, fx, w) {
    f._fx = fx; f._w = w;
    const x = fx * W;
    f.style.width = w + 'px'; f.style.padding = `${w * 0.06}px ${w * 0.06}px 0`; f.style.left = (x - w / 2) + 'px'; f.style.top = (ropeY(x) - 4) + 'px';
    f.lastChild.style.fontSize = Math.max(13, w * 0.1) + 'px';
  }
  function makePol(q, i) {
    const f = document.createElement('figure'); f.className = 'pol';
    const pin = document.createElement('span'); pin.className = 'pin';
    const img = document.createElement('img'); img.alt = q.alt; img.style.objectPosition = q.pos || '50% 30%';
    img.addEventListener('error', () => { img.src = placeholder(i, 640, 800).toDataURL('image/jpeg', 0.85); }, { once: true });
    img.src = q.src;
    const cp = document.createElement('figcaption'); cp.textContent = q.a;
    f.append(pin, img, cp); line.appendChild(f); pols.push(f);
    return f;
  }
  function slideTo(f, fx, key, ms) {
    const e0 = epoch;
    return new Promise((res, rej) => {
      const x0 = f._fx, w0 = f._w, w1 = SIZES[key](), t0 = performance.now();
      f.classList.remove('swing'); f.classList.add('moving');
      const step = (ts) => {
        if (e0 !== epoch) { rej(new Cancel()); return; }
        const u = clamp((ts - t0) / (ms * SPEED), 0, 1), e = easeIO(u);
        placePol(f, x0 + (fx - x0) * e, w0 + (w1 - w0) * e);
        if (u < 1) requestAnimationFrame(step);
        else { f._key = key; f.classList.remove('moving'); void f.offsetWidth; f.classList.add('swing'); res(); }
      };
      requestAnimationFrame(step);
    });
  }
  function clearLine() { pols.forEach((f) => f.remove()); pols = []; line.classList.remove('on'); line.hidden = true; }

  async function chapter4() {
    setProgress(3);
    await heading('Chapter four', 'A few little questions');
    setText(cap, 'Answer these in your head. Honestly.');
    await wait(2600);
    clearText(cap);
    line.hidden = false; drawRope(); void line.offsetWidth; line.classList.add('on');
    await wait(1400);
    const n = QUESTIONS.length;
    const slots = n === 3 ? [1 / 6, 5 / 6, 0.5] : QUESTIONS.map((_, i) => (i + 0.5) / n);
    for (let i = 0; i < n; i++) {
      const q = QUESTIONS[i];
      setText(cap, q.q);
      await wait(2800);
      const f = makePol(q, i), big = SIZES.big();
      placePol(f, 1 + big / W, big);
      Sfx.swish();
      await slideTo(f, 0.5, 'big', 1900);
      await wait(500);
      f.classList.add('answered'); Sfx.chime();
      sparks(W / 2, ropeY(W / 2) + big * 1.15, 18, HEART);
      await waitOrTap(5000);
      clearText(cap);
      await slideTo(f, slots[i], i === n - 1 ? 'mid' : 'small', 1500);
    }
    cap.classList.add('high');
    setText(cap, 'Every answer is you.');
    Sfx.cheer(); throwConfetti(coarse ? 90 : 140);
    await wait(1800);
    const lb = addBtn('Read your letter', 'btn btn-glow');
    lb.addEventListener('click', openLetter);
    lb.focus({ preventScroll: true });
  }

  const CHAPTERS = [chapter1, chapter2, chapter3, chapter4];
  async function run(from = 0) {
    try { for (let i = from; i < CHAPTERS.length; i++) await CHAPTERS[i](); }
    catch (e) { if (!(e instanceof Cancel)) console.error(e); }
  }
  function resetStory() {
    epoch++;
    stopMic(); clearActions(); setText(eyebrow, ''); setText(ctitle, ''); setText(cap, '');
    clearLine(); cap.classList.remove('high');
    Object.assign(S, { gen: null, beat: null, cake: null, wishStar: null, mode: null, hint: false, skipReq: false, finale: false });
    if (window.Finale) window.Finale.reset();
    document.body.classList.remove('cutting');
    confetti = []; smoke = [];
    scatter();
  }
  function replay() {
    closeLetter(false);
    resetStory();
    setTimeout(() => run(0), 900);
  }

  // ---------- letter: a sealed envelope first ----------
  const sealBtn = $('#sealBtn'), petals = $('#petals');
  for (let i = 0; i < 18; i++) {
    const p = document.createElement('i');
    p.style.cssText = `left:${rand(0, 100)}%;animation-duration:${rand(7, 13)}s;animation-delay:${-rand(0, 12)}s;--sx:${rand(-140, 140)}px;--rot:${rand(300, 900)}deg;width:${rand(10, 17)}px;height:${rand(8, 13)}px`;
    petals.appendChild(p);
  }
  let letterT = [];
  function openLetter() {
    letterT.forEach(clearTimeout); letterT = [];
    letter.classList.remove('open', 'unsealed', 'rising', 'reading');
    letter.hidden = false;
    requestAnimationFrame(() => requestAnimationFrame(() => letter.classList.add('open')));
    letterT.push(setTimeout(() => sealBtn.focus({ preventScroll: true }), 60));
  }
  sealBtn.addEventListener('click', () => {
    letter.classList.add('unsealed'); Sfx.tick();
    letterT.push(setTimeout(() => { letter.classList.add('rising'); Sfx.swish(); }, 750));
    letterT.push(setTimeout(() => { letter.classList.add('reading'); Sfx.chime(); closeBtn.focus({ preventScroll: true }); }, 1950));
  });
  function closeLetter(focusBack = true) {
    letterT.forEach(clearTimeout); letterT = [];
    letter.classList.remove('open');
    letterT.push(setTimeout(() => { letter.hidden = true; letter.classList.remove('unsealed', 'rising', 'reading'); }, 500));
    if (focusBack) { const b = actions.querySelector('button'); if (b) b.focus({ preventScroll: true }); }
  }
  closeBtn.addEventListener('click', () => closeLetter());
  letter.addEventListener('click', (e) => { if (e.target === letter) closeLetter(); });
  replayBtn.addEventListener('click', replay);
  const letterImg = $('#letterImg');
  letterImg.addEventListener('error', () => { letterImg.src = placeholder(0, 640, 520).toDataURL('image/jpeg', 0.85); }, { once: true });

  // =====================================================================
  //  input
  // =====================================================================
  stage.addEventListener('pointerdown', (e) => {
    const x = e.clientX, y = e.clientY;
    if (S.mode === 'cut') {
      stroke = [{ x, y }]; trail.push({ x, y, t: now, gap: true }); S.hint = false;
      try { stage.setPointerCapture(e.pointerId); } catch (_) {}
      return;
    }
    if (S.mode === 'blow' && hitFlame(x, y)) return;
    S.skipReq = true;
    if (!S.finale) tapHearts(x, y);
  });
  stage.addEventListener('pointermove', (e) => {
    if (!stroke) return;
    const p = { x: e.clientX, y: e.clientY }; stroke.push(p); trail.push({ ...p, t: now });
  });
  const endStroke = () => { if (stroke) { const s = stroke; stroke = null; if (S.mode === 'cut') tryCut(s); } };
  stage.addEventListener('pointerup', endStroke);
  stage.addEventListener('pointercancel', () => { stroke = null; });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !letter.hidden) closeLetter();
    if ((e.key === 'Enter' || e.key === ' ') && S.mode === 'cut' && document.activeElement === document.body) { e.preventDefault(); doCut(CG.x); }
  });
  soundBtn.addEventListener('click', () => {
    const m = window.Music.toggle();
    soundBtn.classList.toggle('muted', m);
    soundBtn.setAttribute('aria-label', m ? 'Play music' : 'Mute music');
  });

  // =====================================================================
  //  layout & loop
  // =====================================================================
  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    for (const c of [sky, stage]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); }
    buildSky(); layoutCake(); flyGrads = null;
  }
  let resizeT = 0;
  window.addEventListener('resize', () => {
    clearTimeout(resizeT);
    resizeT = setTimeout(() => {
      layout();
      if (S.gen) form(S.gen(), { ...S.genOpt, dur: 0.8, spread: 0.15, gen: S.gen });
      if (!line.hidden) { drawRope(); pols.forEach((f) => placePol(f, f._fx, f._key ? SIZES[f._key]() : f._w)); }
    }, 150);
  });

  let last = 0;
  function frame(ts) {
    const t = ts / 1000, dt = Math.min(0.05, last ? t - last : 0.016); last = t; now = t;
    drawSky(dt);
    ctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    ctx.clearRect(0, 0, W, H);
    updateParts(dt);
    if (S.cake) {
      if (S.cake.show) S.cake.alpha = Math.min(1, S.cake.alpha + dt / 0.9);
      if (S.cake.cut) S.cake.sep = Math.min(1, S.cake.sep + dt / 1.2);
      updateCandles(dt);
      if (S.cake.alpha > 0) {
        drawCakeScene(ctx);
        if (!S.cake.cut) S.cake.candles.forEach((st, i) => { if (st.lit) { const c = CG.candles[i]; drawFlame(c.fx, c.fy, CG.cw * 0.045 * clamp(st.life, 0.15, 1), st.seed, S.mode === 'blow' ? wind * (0.6 + 0.4 * st.res) : 0); } });
      }
    }
    drawParts();
    drawExtras(dt);
    drawKnifeHint();
    drawTrail();
    drawFlies(dt);
    requestAnimationFrame(frame);
  }

  // =====================================================================
  //  go
  // =====================================================================
  layout();
  scatter({ count: coarse ? 500 : 800 });
  requestAnimationFrame(frame);

  const fontsReady = Promise.race([
    Promise.all([document.fonts.load('100px "Great Vibes"'), document.fonts.load('italic 500 20px "Cormorant Garamond"')]),
    new Promise((r) => setTimeout(r, 3500)),
  ]).catch(() => {});
  // warm up the clothesline photos so they appear instantly later
  QUESTIONS.forEach((q) => { const im = new Image(); im.src = q.src; });
  const ready = Promise.all([fontsReady, window.Finale ? window.Finale.ready : null]).then(() => {
    openBtn.disabled = false; openBtn.textContent = 'Begin the story';
  });

  openBtn.addEventListener('click', () => {
    window.Music.start(); Sfx.unlock();
    intro.classList.add('gone'); setTimeout(() => { intro.hidden = true; }, 1300);
    soundBtn.hidden = false; progress.hidden = false;
    // #chapter-2, #chapter-3 or #chapter-4 in the address jumps straight there (handy while reviewing)
    const m = location.hash.match(/^#chapter-([1-4])$/);
    setTimeout(() => run(m ? +m[1] - 1 : 0), 900);
  });
  ready.catch(() => { openBtn.textContent = 'Please refresh the page'; });
})();
