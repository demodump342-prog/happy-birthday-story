/* The finale: butterflies paint her portrait, then one writes her name.
   Adapted from the original birthday page; the story calls Finale.start() at the end. */
(() => {
  'use strict';

  // ---------- configuration ----------
  const PHOTO_SRC = 'assets/photo.jpg';
  const MASK_SRC = 'assets/mask.png';
  // Eye positions in photo pixels (used to aim the gentle head tilt)
  const EYES = [
    { cx: 359, cy: 386, rx: 40, ry: 13, ang: 0.24 },
    { cx: 498, cy: 405, rx: 33, ry: 14, ang: 0.16 },
  ];
  const FACE = { cx: 430, cy: 430, rx: 165, ry: 215 }; // finer brushwork here

  // ---------- setup ----------
  const $ = (s) => document.querySelector(s);
  const sky = $('#fsky'), paint = $('#paint'), fx = $('#fx');
  const sctx = sky.getContext('2d'), pctx = paint.getContext('2d'), fctx = fx.getContext('2d');
  const coarse = matchMedia('(pointer: coarse)').matches;

  const rand = (a, b) => a + Math.random() * (b - a);
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const smooth = (t) => t * t * (3 - 2 * t);
  const easeInOut = (t) => 0.5 - 0.5 * Math.cos(Math.PI * t);

  let W = 0, H = 0, DPR = 1;
  const L = { x: 0, y: 0, w: 0, h: 0, s: 1 }; // portrait rect in CSS px; s = CSS px per photo px
  let SW = 0, SH = 0;
  let photoCanvas, photoCtx, photoData, alphaMap, lumMap;
  let dabCanvas, dctx, skyBg;

  let stars = [];
  let shooting = null, nextShoot = 5;

  let targets = [], launchIdx = 0, dabFlying = 0;
  const landed = [], flyers = [], resting = [], ambient = [], glints = [], hearts = [];
  let restMax = coarse ? 26 : 40, hairCount = 1;

  let phase = 'intro'; // intro | build | reveal | live
  let buildStart = 0, revealStart = 0, revealT = 0, liveF = 0;
  let now = 0;

  const gaze = { x: 0, y: 0, tx: 0, ty: 0, lastInput: -99, wx: 99, wy: 99, nextWander: 0, orient: null, orientAt: -99 };
  let pointer = null;

  // ---------- butterfly sprites ----------
  const VARIANTS = [
    ['#ffe3f1', '#ff9fd0', '#c2569a'],
    ['#ffffff', '#ffd3ea', '#e07ab3'],
    ['#fff0f7', '#ffb3d6', '#d0609e'],
    ['#f6eaff', '#dcb6ff', '#9f6fd8'],
  ];
  const FRAMES = 8, SPR = 64;

  function drawButterfly([c0, c1, c2], open) {
    const c = document.createElement('canvas');
    c.width = c.height = SPR * 2;
    const x = c.getContext('2d');
    x.scale(2, 2); x.translate(SPR / 2, SPR / 2);
    x.shadowColor = 'rgba(255, 190, 235, 0.85)'; x.shadowBlur = 6;
    for (const side of [1, -1]) {
      x.save(); x.scale(side * open, 1);
      const g = x.createRadialGradient(4, -2, 1, 8, 0, 20);
      g.addColorStop(0, c0); g.addColorStop(0.55, c1); g.addColorStop(1, c2);
      x.fillStyle = g;
      x.beginPath(); x.moveTo(0, -1); x.bezierCurveTo(5, -17, 21, -20, 20, -6); x.bezierCurveTo(19, 0, 9, 2, 0, 1); x.fill();
      x.beginPath(); x.moveTo(0, 1); x.bezierCurveTo(10, 2, 18, 8, 13, 16); x.bezierCurveTo(9, 20, 3, 12, 0, 4); x.fill();
      x.restore();
    }
    x.shadowBlur = 0;
    x.fillStyle = '#4a2c5e';
    x.beginPath(); x.ellipse(0, 2, 1.6, 9, 0, 0, Math.PI * 2); x.fill();
    x.strokeStyle = '#4a2c5e'; x.lineWidth = 0.8;
    x.beginPath(); x.moveTo(-0.5, -6); x.quadraticCurveTo(-3, -12, -5, -13); x.moveTo(0.5, -6); x.quadraticCurveTo(3, -12, 5, -13); x.stroke();
    return c;
  }
  const sprites = VARIANTS.map((v) => {
    const a = [];
    for (let i = 0; i < FRAMES; i++) a.push(drawButterfly(v, 0.16 + 0.84 * Math.abs(Math.cos((Math.PI * i) / FRAMES))));
    return a;
  });

  function drawSprite(ctx, v, x, y, size, rot, frame, alpha) {
    const c = Math.cos(rot) * DPR, s = Math.sin(rot) * DPR;
    ctx.setTransform(c, s, -s, c, x * DPR, y * DPR);
    ctx.globalAlpha = alpha == null ? 1 : alpha;
    ctx.drawImage(sprites[v][frame], -size / 2, -size / 2, size, size);
  }
  const flapFrame = (hz, ph) => Math.floor((now * hz + ph) * FRAMES) % FRAMES;

  // ---------- sky ----------
  function buildSky() {
    skyBg = document.createElement('canvas');
    skyBg.width = sky.width; skyBg.height = sky.height;
    const x = skyBg.getContext('2d');
    // starry blue night at the top, melting into pink twilight near the clouds
    const g = x.createLinearGradient(0, 0, 0, skyBg.height);
    g.addColorStop(0, '#080a2c');
    g.addColorStop(0.38, '#16195a');
    g.addColorStop(0.6, '#3d2a78');
    g.addColorStop(0.8, '#a2488f');
    g.addColorStop(1, '#f39ac2');
    x.fillStyle = g; x.fillRect(0, 0, skyBg.width, skyBg.height);
    // soft pink halo behind her so the portrait melts into the sky
    const cx = (SW ? L.x + L.w / 2 : W / 2) * DPR, cy = (SW ? L.y + L.h * 0.42 : H * 0.45) * DPR;
    const rad = (SW ? Math.max(L.w, L.h) * 0.75 : Math.max(W, H) * 0.5) * DPR;
    const r = x.createRadialGradient(cx, cy, 0, cx, cy, rad);
    r.addColorStop(0, 'rgba(255, 150, 205, 0.42)');
    r.addColorStop(0.45, 'rgba(240, 120, 200, 0.18)');
    r.addColorStop(1, 'rgba(200, 110, 220, 0)');
    x.fillStyle = r; x.fillRect(0, 0, skyBg.width, skyBg.height);
  }
  let bokeh = [];
  function initStars() {
    const n = Math.round(clamp((W * H) / 4500, 120, 340));
    stars = [];
    for (let i = 0; i < n; i++) {
      const r = rand(0.4, 1.6);
      stars.push({ x: Math.random(), y: Math.pow(Math.random(), 1.6) * 0.8, r, p: rand(0, 6.28), sp: rand(0.7, 2.4), big: r > 1.3 && Math.random() < 0.7 });
    }
    bokeh = [];
    const nb = coarse ? 16 : 24;
    for (let i = 0; i < nb; i++) bokeh.push(newBokeh(rand(0.3, 1.05)));
  }
  function newBokeh(y) {
    return { x: Math.random(), y, r: rand(8, 34), a: rand(0.07, 0.2), sp: rand(5, 14), sw: rand(0.3, 0.9), ph: rand(0, 6.28), c: Math.random() < 0.7 ? '255,170,215' : '255,235,245' };
  }
  function drawSky(dt) {
    sctx.setTransform(1, 0, 0, 1, 0, 0);
    sctx.globalAlpha = 1;
    sctx.drawImage(skyBg, 0, 0);
    sctx.setTransform(DPR, 0, 0, DPR, 0, 0);
    sctx.fillStyle = '#fff';
    // stars fade almost out and glow back; the bigger ones get a halo and a little sparkle
    for (const s of stars) {
      const tw = 0.5 + 0.5 * Math.sin(now * s.sp + s.p);
      const a = 0.05 + 0.95 * tw * tw;
      const sx = s.x * W, sy = s.y * H;
      if (s.big) {
        const hr = s.r * 7;
        const gl = sctx.createRadialGradient(sx, sy, 0, sx, sy, hr);
        gl.addColorStop(0, `rgba(255,230,245,${0.5 * a})`); gl.addColorStop(1, 'rgba(255,230,245,0)');
        sctx.globalAlpha = 1; sctx.fillStyle = gl;
        sctx.beginPath(); sctx.arc(sx, sy, hr, 0, Math.PI * 2); sctx.fill();
        if (a > 0.55) {
          const len = s.r * 6 * a;
          sctx.globalAlpha = (a - 0.55) * 1.8; sctx.strokeStyle = '#fff'; sctx.lineWidth = 0.7;
          sctx.beginPath(); sctx.moveTo(sx - len, sy); sctx.lineTo(sx + len, sy); sctx.moveTo(sx, sy - len); sctx.lineTo(sx, sy + len); sctx.stroke();
        }
        sctx.fillStyle = '#fff';
      }
      sctx.globalAlpha = a;
      sctx.beginPath(); sctx.arc(sx, sy, s.r, 0, Math.PI * 2); sctx.fill();
    }
    sctx.globalAlpha = 1;
    // drifting pink bokeh lights
    for (let i = 0; i < bokeh.length; i++) {
      const b = bokeh[i];
      b.y -= (b.sp * dt) / H;
      if (b.y < 0.25) { bokeh[i] = newBokeh(1.08); continue; }
      const bx = b.x * W + Math.sin(now * b.sw + b.ph) * 18, by = b.y * H;
      const fade = clamp((b.y - 0.25) / 0.2, 0, 1);
      const gr = sctx.createRadialGradient(bx, by, 0, bx, by, b.r);
      gr.addColorStop(0, `rgba(${b.c},${b.a * fade})`);
      gr.addColorStop(0.7, `rgba(${b.c},${b.a * 0.6 * fade})`);
      gr.addColorStop(1, `rgba(${b.c},0)`);
      sctx.fillStyle = gr;
      sctx.beginPath(); sctx.arc(bx, by, b.r, 0, Math.PI * 2); sctx.fill();
    }
    sctx.fillStyle = '#fff';
    if (!shooting && now > nextShoot) {
      shooting = { x: rand(0.3, 1.0) * W, y: rand(0.02, 0.3) * H, vx: -rand(520, 760), vy: rand(180, 300), life: 0 };
      nextShoot = now + rand(6, 13);
    }
    if (shooting) {
      const s = shooting; s.life += dt; s.x += s.vx * dt; s.y += s.vy * dt;
      const a = Math.sin(Math.min(1, s.life / 0.9) * Math.PI);
      const tx = s.x - s.vx * 0.14, ty = s.y - s.vy * 0.14;
      const g = sctx.createLinearGradient(s.x, s.y, tx, ty);
      g.addColorStop(0, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)');
      sctx.strokeStyle = g; sctx.lineWidth = 1.6; sctx.lineCap = 'round';
      sctx.beginPath(); sctx.moveTo(s.x, s.y); sctx.lineTo(tx, ty); sctx.stroke();
      if (s.life > 0.9) shooting = null;
    }
  }

  // ---------- layout ----------
  function layout() {
    DPR = Math.min(window.devicePixelRatio || 1, 2);
    W = window.innerWidth; H = window.innerHeight;
    for (const c of [sky, paint, fx]) { c.width = Math.round(W * DPR); c.height = Math.round(H * DPR); }
    if (SW) {
      const aspect = SW / SH;
      const top = H * 0.15, avail = H * 0.84;
      const h = Math.min(avail, (W * 0.94) / aspect);
      L.h = h; L.w = h * aspect; L.x = (W - L.w) / 2; L.y = top + (avail - h) * 0.4; L.s = h / SH;
      paint.style.transformOrigin = `${L.x + L.w / 2}px ${L.y + L.h * 0.5}px`;
      rebuildDabs();
    }
    buildSky(); initStars();
  }
  let resizeTimer = null;
  window.addEventListener('resize', () => { clearTimeout(resizeTimer); resizeTimer = setTimeout(layout, 120); });

  // ---------- photo ----------
  const loadImg = (src) => new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });

  async function prepare() {
    const [img, mask] = await Promise.all([loadImg(PHOTO_SRC), loadImg(MASK_SRC)]);
    SW = img.naturalWidth; SH = img.naturalHeight;
    photoCanvas = document.createElement('canvas'); photoCanvas.width = SW; photoCanvas.height = SH;
    photoCtx = photoCanvas.getContext('2d', { willReadFrequently: true });
    photoCtx.drawImage(img, 0, 0);
    // soft dreamy glow (bloom) where the browser supports canvas filters
    if (typeof photoCtx.filter === 'string') {
      photoCtx.save();
      photoCtx.filter = 'blur(14px)';
      photoCtx.globalCompositeOperation = 'screen';
      photoCtx.globalAlpha = 0.2;
      photoCtx.drawImage(img, 0, 0);
      photoCtx.restore();
    }
    const pd = photoCtx.getImageData(0, 0, SW, SH), p = pd.data;
    const mc = document.createElement('canvas'); mc.width = SW; mc.height = SH;
    const mx = mc.getContext('2d'); mx.drawImage(mask, 0, 0, SW, SH);
    const md = mx.getImageData(0, 0, SW, SH).data;
    alphaMap = new Float32Array(SW * SH); lumMap = new Float32Array(SW * SH);
    const fadeStart = SH * 0.78;
    for (let y = 0; y < SH; y++) {
      const fy = y > fadeStart ? smooth(1 - (y - fadeStart) / (SH - fadeStart)) : 1;
      for (let x = 0; x < SW; x++) {
        const i = y * SW + x, o = i * 4;
        const fx0 = smooth(clamp(Math.min(x, SW - 1 - x) / (SW * 0.07), 0, 1));
        const a = smooth(clamp((md[o] / 255 - 0.25) / 0.55, 0, 1)) * fy * fx0;
        // Instagram-style grade: brighter, a touch more contrast, richer colour, soft matte, pink tone
        let r = p[o] / 255 * 1.07, g = p[o + 1] / 255 * 1.07, b = p[o + 2] / 255 * 1.07;
        r = (r - 0.5) * 1.06 + 0.5; g = (g - 0.5) * 1.06 + 0.5; b = (b - 0.5) * 1.06 + 0.5;
        const l = 0.299 * r + 0.587 * g + 0.114 * b;
        r = l + (r - l) * 1.14; g = l + (g - l) * 1.14; b = l + (b - l) * 1.14;
        r = 0.04 + r * 0.95 + 0.025; g = 0.03 + g * 0.95; b = 0.045 + b * 0.95 + 0.02;
        // pink rim light toward the soft edges, so she blends into the sky
        const rim = clamp((1 - a) * 1.2, 0, 1) * 0.55;
        r += (1.0 - r) * rim; g += (0.68 - g) * rim; b += (0.86 - b) * rim;
        p[o] = clamp(r, 0, 1) * 255; p[o + 1] = clamp(g, 0, 1) * 255; p[o + 2] = clamp(b, 0, 1) * 255;
        alphaMap[i] = a; p[o + 3] = Math.round(a * 255);
        lumMap[i] = (0.299 * p[o] + 0.587 * p[o + 1] + 0.114 * p[o + 2]) / 255;
      }
    }
    photoCtx.putImageData(pd, 0, 0);
    photoData = pd;
    layout();
  }

  // ---------- gentle head tilt toward your finger ----------
  function updateGaze(dt) {
    const sx = L.x + ((EYES[0].cx + EYES[1].cx) / 2) * L.s;
    const sy = L.y + ((EYES[0].cy + EYES[1].cy) / 2) * L.s;
    const K = Math.max(140, Math.min(W, H) * 0.3);
    const lookAt = (px, py) => {
      const vx = px - sx, vy = py - sy;
      gaze.tx = vx / Math.sqrt(vx * vx + K * K);
      gaze.ty = vy / Math.sqrt(vy * vy + K * K);
    };
    if (pointer && now - gaze.lastInput < 3.5) {
      lookAt(pointer.x, pointer.y);
      gaze.nextWander = now + rand(1.5, 3);
    } else if (gaze.orient && now - gaze.orientAt < 1) {
      gaze.tx = clamp(gaze.orient.g / 30, -1, 1);
      gaze.ty = clamp((gaze.orient.b - 45) / 30, -1, 1);
    } else if (now > gaze.nextWander) {
      const r = Math.random();
      if (r < 0.45) { gaze.tx = 0; gaze.ty = 0; }               // look right at you
      else if (r < 0.65 && pointer) lookAt(pointer.x, pointer.y);
      else { gaze.tx = rand(-0.8, 0.8); gaze.ty = rand(-0.45, 0.6); }
      gaze.nextWander = now + rand(1.6, 4);
    }
    const k = 1 - Math.pow(0.00004, dt);
    gaze.x += (gaze.tx - gaze.x) * k;
    gaze.y += (gaze.ty - gaze.y) * k;
  }

  // ---------- painted dabs ----------
  function rebuildDabs() {
    dabCanvas = document.createElement('canvas');
    dabCanvas.width = paint.width; dabCanvas.height = paint.height;
    dctx = dabCanvas.getContext('2d');
    for (const t of landed) drawDab(t);
  }
  function drawDab(t) {
    const x = (L.x + t.x * L.s) * DPR, y = (L.y + t.y * L.s) * DPR, r = t.r * L.s * DPR;
    const c = Math.cos(t.ang), s = Math.sin(t.ang);
    dctx.setTransform(c, s, -s, c, x, y);
    dctx.globalAlpha = 0.92 * t.a;
    dctx.fillStyle = t.col;
    dctx.beginPath(); dctx.ellipse(0, 0, r * 1.35, r * 0.78, 0, 0, Math.PI * 2); dctx.fill();
  }

  function buildTargets() {
    targets = [];
    const maxCount = coarse ? 3000 : 5200;
    let step = (coarse ? 6.5 : 6) / L.s;
    let area = 0;
    for (let i = 0; i < alphaMap.length; i += 7) if (alphaMap[i] > 0.5) area += 7;
    const est = area / (step * step) + (Math.PI * FACE.rx * FACE.ry) / Math.pow(step * 0.6, 2);
    if (est > maxCount) step *= Math.sqrt(est / maxCount);
    const d = photoData.data;
    let hair = 0;
    const grid = (st, inFace) => {
      for (let y = st / 2; y < SH; y += st) for (let x = st / 2; x < SW; x += st) {
        const px = Math.round(x + rand(-0.45, 0.45) * st), py = Math.round(y + rand(-0.45, 0.45) * st);
        if (px < 3 || py < 3 || px >= SW - 3 || py >= SH - 3) continue;
        const i = py * SW + px;
        if (alphaMap[i] < 0.5) continue;
        const fd = Math.pow((px - FACE.cx) / FACE.rx, 2) + Math.pow((py - FACE.cy) / FACE.ry, 2);
        if (inFace && fd > 1) continue;
        const gx = lumMap[i + 2] - lumMap[i - 2], gy = lumMap[i + 2 * SW] - lumMap[i - 2 * SW];
        const ang = Math.atan2(gy, gx) + Math.PI / 2 + rand(-0.3, 0.3);
        const j = rand(-10, 10), o = i * 4;
        const isHair = !inFace && fd > 1.1 && lumMap[i] < 0.33;
        if (isHair) hair++;
        targets.push({
          x: px, y: py, r: st * 0.62, ang, a: alphaMap[i], face: inFace, hair: isHair,
          col: `rgb(${clamp(d[o] + j, 0, 255) | 0},${clamp(d[o + 1] + j, 0, 255) | 0},${clamp(d[o + 2] + j, 0, 255) | 0})`,
        });
      }
    };
    grid(step, false);
    grid(step * 0.6, true);
    hairCount = Math.max(1, hair);
    for (const t of targets) t.launch = t.face ? rand(5.5, 10.5) : Math.pow(Math.random(), 0.85) * 9 + 0.3;
    targets.sort((a, b) => a.launch - b.launch);
    launchIdx = 0;
  }

  // ---------- flyers ----------
  // A flyer follows a cubic curve from p0 to its target (photo coords via tgt, or fixed CSS coords).
  function targetCss(f) {
    if (f.tgt) return { x: L.x + f.tgt.x * L.s, y: L.y + f.tgt.y * L.s };
    return { x: f.tx, y: f.ty };
  }
  function bez(f, u) {
    const T = targetCss(f);
    const c1x = (f.p0x + T.x) / 2 + f.c1x, c1y = (f.p0y + T.y) / 2 + f.c1y;
    const c2x = T.x + f.c2x, c2y = T.y + f.c2y;
    const m = 1 - u;
    return {
      x: m * m * m * f.p0x + 3 * m * m * u * c1x + 3 * m * u * u * c2x + u * u * u * T.x,
      y: m * m * m * f.p0y + 3 * m * m * u * c1y + 3 * m * u * u * c2y + u * u * u * T.y,
    };
  }
  function spawnDabFlyer(t) {
    const a = rand(0, Math.PI * 2);
    flyers.push({
      kind: 'dab', tgt: t,
      p0x: W / 2 + Math.cos(a) * W * 0.75, p0y: H / 2 + Math.sin(a) * H * 0.75,
      c1x: rand(-0.25, 0.25) * W, c1y: rand(-0.25, 0.25) * H,
      c2x: rand(-70, 70), c2y: rand(-140, -30),
      t0: now, dur: rand(2.0, 3.4), size: rand(16, 25), v: (Math.random() * 4) | 0, hz: rand(9, 14), ph: Math.random(),
    });
    dabFlying++;
  }
  function addResting(t, v) {
    resting.push({ x: t.x, y: t.y, v, ph: Math.random() * 6.28, hz: rand(0.25, 0.5), rot: rand(-0.6, 0.6), size: rand(18, 24), flying: false, nextMove: now + rand(6, 16) });
  }
  function moveResting(r) {
    const hairT = targets.filter((t) => t.hair);
    if (!hairT.length) return;
    const t = hairT[(Math.random() * hairT.length) | 0];
    const from = { x: L.x + r.x * L.s, y: L.y + r.y * L.s };
    r.flying = true;
    flyers.push({
      kind: 'rest', ref: r, tgt: t, p0x: from.x, p0y: from.y,
      c1x: rand(-80, 80), c1y: rand(-120, -40), c2x: rand(-50, 50), c2y: rand(-80, -20),
      t0: now, dur: rand(2.2, 3.4), size: r.size, v: r.v, hz: rand(9, 12), ph: Math.random(),
    });
  }
  function burst(x, y) {
    for (let i = 0; i < 12; i++) {
      const a = rand(0, Math.PI * 2), R = Math.max(W, H) * rand(0.6, 0.9);
      flyers.push({
        kind: 'free', p0x: x, p0y: y, tx: x + Math.cos(a) * R, ty: y + Math.sin(a) * R,
        c1x: rand(-120, 120), c1y: rand(-160, 40), c2x: rand(-100, 100), c2y: rand(-100, 100),
        t0: now - rand(0, 0.15), dur: rand(2.2, 3.2), size: rand(18, 28), v: (Math.random() * 4) | 0, hz: rand(10, 14), ph: Math.random(),
      });
    }
    for (let i = 0; i < 6; i++) hearts.push({ x: x + rand(-30, 30), y: y + rand(-10, 10), vx: rand(-25, 25), vy: rand(-90, -50), s: rand(8, 15), t0: now, life: rand(1.8, 2.8), hue: Math.random() < 0.5 ? '255,140,200' : '255,200,230' });
  }
  function initAmbient() {
    ambient.length = 0;
    const n = coarse ? 8 : 12;
    for (let i = 0; i < n; i++) ambient.push({ ax: rand(0.08, 0.92), ay: rand(0.12, 0.8), rx: rand(0.05, 0.16), ry: rand(0.04, 0.1), sp: rand(0.12, 0.3), ph: rand(0, 6.28), size: rand(20, 30), v: (Math.random() * 4) | 0, hz: rand(8, 11), fph: Math.random() });
  }

  function arrive(f) {
    if (f.kind === 'dab') {
      dabFlying--;
      landed.push(f.tgt); drawDab(f.tgt);
      const T = targetCss(f);
      if (Math.random() < 0.18) glints.push({ x: T.x, y: T.y, t0: now });
      if (f.tgt.hair && resting.length < restMax && Math.random() < (restMax / hairCount) * 1.6) addResting(f.tgt, f.v);
    } else if (f.kind === 'rest') {
      f.ref.x = f.tgt.x; f.ref.y = f.tgt.y; f.ref.flying = false; f.ref.nextMove = now + rand(7, 18);
    }
  }

  // ---------- phases ----------
  const title = $('#title'), whisper = $('#whisper');
  let onShow = null, active = false, running = false;
  const timers = [];
  const later = (ms, fn) => timers.push(setTimeout(fn, ms));

  function startBuild() {
    buildTargets();
    landed.length = 0; resting.length = 0; flyers.length = 0; dabFlying = 0;
    rebuildDabs();
    revealT = 0; liveF = 0;
    phase = 'build'; buildStart = now;
    later(1500, () => whisper.classList.add('show'));
    later(8500, () => whisper.classList.remove('show'));
  }
  function startReveal() {
    phase = 'reveal'; revealStart = now;
    initAmbient();
    // her name waits until the portrait is finished, then a butterfly writes it
    later(3000, () => title.classList.add('eyebrow-in'));
    later(3800, writeName);
    later(7000, () => title.classList.add('filled'));
    later(7900, () => title.classList.add('sub-in'));
    later(9200, () => { if (onShow) onShow(); });
  }

  const nameSvg = $('#nameSvg'), wipeRect = $('#wipeRect'), nameStroke = $('#nameStroke'), pen = $('#pen');
  let penAnim = 0;
  function writeName() {
    let x0 = 0, x1 = 640;
    try { const bb = nameStroke.getBBox(); if (bb.width > 0) { x0 = bb.x - 6; x1 = bb.x + bb.width + 12; } } catch (e) { /* use full width */ }
    title.classList.add('writing');
    pen.classList.remove('away'); pen.style.transform = ''; pen.classList.add('on');
    const dur = 3600, t0 = performance.now();
    const step = (ts) => {
      const u = clamp((ts - t0) / dur, 0, 1), x = x0 + (x1 - x0) * easeInOut(u);
      wipeRect.setAttribute('width', String(x));
      const r = nameSvg.getBoundingClientRect(), sc = r.width / 640;
      const yy = 88 + Math.sin(x * 0.06) * 26;
      pen.style.left = `${r.left + x * sc}px`;
      pen.style.top = `${r.top + yy * sc}px`;
      if (u < 1) penAnim = requestAnimationFrame(step);
      else {
        wipeRect.setAttribute('width', '640');
        pen.classList.add('away');
        pen.style.transform = 'translate(70px, -140px) rotate(18deg)';
      }
    };
    penAnim = requestAnimationFrame(step);
  }
  function resetTitle() {
    cancelAnimationFrame(penAnim);
    title.className = 'title';
    wipeRect.setAttribute('width', '0');
    pen.classList.remove('on', 'away'); pen.style.transform = '';
  }
  function stepPhases() {
    if (phase === 'build') {
      const el = now - buildStart;
      while (launchIdx < targets.length && targets[launchIdx].launch <= el) spawnDabFlyer(targets[launchIdx++]);
      if (launchIdx >= targets.length && dabFlying <= 0) startReveal();
    }
    if (phase === 'reveal' || phase === 'live') {
      revealT = smooth(clamp((now - revealStart) / 2.8, 0, 1));
      liveF = smooth(clamp((now - revealStart - 1) / 2.5, 0, 1));
      if (phase === 'reveal' && revealT >= 1) phase = 'live';
    }
    if (phase === 'live') {
      for (const r of resting) if (!r.flying && now > r.nextMove) { moveResting(r); break; }
    }
  }

  // ---------- render ----------
  function drawPaint() {
    pctx.setTransform(1, 0, 0, 1, 0, 0);
    pctx.globalAlpha = 1;
    pctx.clearRect(0, 0, paint.width, paint.height);
    if (revealT < 1) { pctx.globalAlpha = 1 - revealT; pctx.drawImage(dabCanvas, 0, 0); }
    if (revealT > 0) {
      pctx.globalAlpha = revealT;
      pctx.imageSmoothingEnabled = true; pctx.imageSmoothingQuality = 'high';
      pctx.drawImage(photoCanvas, L.x * DPR, L.y * DPR, L.w * DPR, L.h * DPR);
    }
    for (const r of resting) {
      if (r.flying) continue;
      const open = Math.pow((Math.sin(now * r.hz * 6.283 + r.ph) + 1) / 2, 4);
      const frame = Math.min(FRAMES / 2, Math.floor(open * (FRAMES / 2 + 1)));
      drawSprite(pctx, r.v, L.x + r.x * L.s, L.y + r.y * L.s, r.size, r.rot, frame, 1);
    }
    pctx.globalAlpha = 1;
  }

  function heartPath(ctx, s) {
    ctx.beginPath();
    ctx.moveTo(0, s * 0.35);
    ctx.bezierCurveTo(-s * 1.1, -s * 0.35, -s * 0.45, -s * 1.05, 0, -s * 0.45);
    ctx.bezierCurveTo(s * 0.45, -s * 1.05, s * 1.1, -s * 0.35, 0, s * 0.35);
  }

  function drawFx(dt) {
    fctx.setTransform(1, 0, 0, 1, 0, 0);
    fctx.globalAlpha = 1;
    fctx.clearRect(0, 0, fx.width, fx.height);

    // ambient butterflies after the reveal
    if (liveF > 0) {
      // keep them off her face so they never cover her eyes
      const fcx = L.x + FACE.cx * L.s, fcy = L.y + (FACE.cy - 30) * L.s;
      const frx = FACE.rx * L.s * 0.85, fry = FACE.ry * L.s * 0.75;
      for (const a of ambient) {
        const t = now * a.sp + a.ph;
        const x = (a.ax + Math.sin(t) * a.rx) * W, y = (a.ay + Math.sin(t * 1.7 + 1) * a.ry) * H;
        const dx = Math.cos(t) * a.rx * W, dy = Math.cos(t * 1.7 + 1) * 1.7 * a.ry * H;
        const fd = Math.sqrt(Math.pow((x - fcx) / frx, 2) + Math.pow((y - fcy) / fry, 2));
        const fa = clamp((fd - 1) / 0.35, 0, 1);
        if (fa <= 0) continue;
        drawSprite(fctx, a.v, x, y, a.size, Math.atan2(dy, dx) + Math.PI / 2, flapFrame(a.hz, a.fph), 0.9 * liveF * fa);
      }
    }

    // flyers
    for (let i = flyers.length - 1; i >= 0; i--) {
      const f = flyers[i];
      const u = (now - f.t0) / f.dur;
      if (u >= 1) { arrive(f); flyers[i] = flyers[flyers.length - 1]; flyers.pop(); continue; }
      if (u < 0) continue;
      const e = easeInOut(u);
      const p = bez(f, e), q = bez(f, Math.min(1, e + 0.02));
      const wob = Math.sin(now * 5 + f.ph * 6.28) * 4 * (1 - u);
      let size = f.size, alpha = 1;
      if (f.kind === 'dab' && u > 0.82) size *= 1 - ((u - 0.82) / 0.18) * 0.75;
      if (f.kind === 'free' && u > 0.7) alpha = 1 - (u - 0.7) / 0.3;
      drawSprite(fctx, f.v, p.x + wob, p.y, size, Math.atan2(q.y - p.y, q.x - p.x) + Math.PI / 2, flapFrame(f.hz, f.ph), alpha);
    }

    // glints where butterflies land
    for (let i = glints.length - 1; i >= 0; i--) {
      const g = glints[i], t = (now - g.t0) / 0.6;
      if (t >= 1) { glints.splice(i, 1); continue; }
      const s = 5 * (1 - t) + 1;
      fctx.setTransform(DPR, 0, 0, DPR, g.x * DPR, g.y * DPR);
      fctx.globalAlpha = 1 - t;
      fctx.fillStyle = '#fff';
      fctx.beginPath();
      fctx.moveTo(0, -s); fctx.quadraticCurveTo(0, 0, s, 0); fctx.quadraticCurveTo(0, 0, 0, s);
      fctx.quadraticCurveTo(0, 0, -s, 0); fctx.quadraticCurveTo(0, 0, 0, -s); fctx.fill();
    }

    // hearts from taps
    for (let i = hearts.length - 1; i >= 0; i--) {
      const h = hearts[i], t = (now - h.t0) / h.life;
      if (t >= 1) { hearts.splice(i, 1); continue; }
      h.x += h.vx * dt; h.y += h.vy * dt;
      fctx.setTransform(DPR, 0, 0, DPR, (h.x + Math.sin(now * 3 + i) * 6) * DPR, h.y * DPR);
      fctx.globalAlpha = (1 - t) * Math.min(1, t * 6);
      fctx.fillStyle = `rgb(${h.hue})`;
      fctx.shadowColor = `rgba(${h.hue},0.8)`; fctx.shadowBlur = 10 * DPR;
      heartPath(fctx, h.s); fctx.fill();
      fctx.shadowBlur = 0;
    }
    fctx.globalAlpha = 1;
  }

  function applyTilt() {
    if (liveF <= 0) { paint.style.transform = ''; return; }
    const br = Math.sin(now * 1.35) * 0.006 * liveF;
    const ry = gaze.x * 3 * liveF, rx = -gaze.y * 2 * liveF;
    paint.style.transform = `perspective(1400px) rotateY(${ry.toFixed(3)}deg) rotateX(${rx.toFixed(3)}deg) scale(${(1 + br).toFixed(4)}) translateY(${(-br * 40).toFixed(2)}px)`;
  }

  let last = performance.now();
  function frame(ts) {
    const dt = Math.min(0.05, Math.max(0, (ts - last) / 1000));
    last = ts; now += dt;
    drawSky(dt);
    if (SW && dabCanvas) {
      stepPhases();
      if (revealT > 0) updateGaze(dt);
      drawPaint();
      drawFx(dt);
      applyTilt();
    }
    if (active) requestAnimationFrame(frame); else running = false;
  }

  // ---------- input ----------
  window.addEventListener('pointermove', (e) => { pointer = { x: e.clientX, y: e.clientY }; gaze.lastInput = now; }, { passive: true });
  window.addEventListener('pointerdown', (e) => {
    if (!active) return;
    pointer = { x: e.clientX, y: e.clientY }; gaze.lastInput = now;
    if (e.target.closest && e.target.closest('button, #letter, #intro')) return;
    if (phase === 'reveal' || phase === 'live') burst(e.clientX, e.clientY);
  });
  if (coarse && typeof DeviceOrientationEvent !== 'undefined' && typeof DeviceOrientationEvent.requestPermission !== 'function') {
    window.addEventListener('deviceorientation', (e) => {
      if (e.gamma == null || e.beta == null) return;
      gaze.orient = { g: e.gamma, b: e.beta }; gaze.orientAt = now;
    });
  }

  // ---------- the story drives it ----------
  layout();
  const ready = prepare().then(() => true).catch(() => false);
  window.Finale = {
    ready,
    start(cb) {
      timers.forEach(clearTimeout); timers.length = 0;
      onShow = cb; active = true;
      resetTitle(); ambient.length = 0; hearts.length = 0; paint.style.transform = '';
      document.body.classList.add('finale');
      layout();
      if (!running) { running = true; last = performance.now(); requestAnimationFrame(frame); }
      startBuild();
    },
    reset() {
      timers.forEach(clearTimeout); timers.length = 0; onShow = null;
      resetTitle(); whisper.classList.remove('show');
      document.body.classList.remove('finale');
      phase = 'intro'; revealT = 0; liveF = 0;
      flyers.length = 0; resting.length = 0; ambient.length = 0; hearts.length = 0; glints.length = 0; landed.length = 0; dabFlying = 0;
      later(1700, () => { if (!document.body.classList.contains('finale')) { active = false; paint.style.transform = ''; if (dabCanvas) rebuildDabs(); } });
    },
  };
})();
