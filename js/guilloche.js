/* Guilloche: the woven line patterns printed on banknotes and bond certificates.
   Everything is drawn live on <canvas data-g="..."> elements and drifts slowly.
   Motion is driven here in JS (not CSS) so it runs even when the system asks for reduced motion. */
(function () {
  'use strict';

  var TAU = Math.PI * 2;
  var INK = '#0E1D18', AMBER = '#D9822B', PAPER = '#F3EEE2';
  var STATIC = /[?&]static\b/.test(location.search);
  var items = [];
  var pointer = { x: 0, y: 0, tx: 0, ty: 0 };
  var looping = false;

  window.addEventListener('pointermove', function (e) {
    pointer.tx = e.clientX / window.innerWidth - 0.5;
    pointer.ty = e.clientY / window.innerHeight - 0.5;
  }, { passive: true });

  /* ---- presets ------------------------------------------------------- */
  // band: R radius, a wave height (both as a share of the full radius), n waves round the circle,
  // copies = how many phase-shifted lines are woven together, m/b = slow envelope, speed/rot = drift.
  var PRESETS = {
    hero: {
      kind: 'rosette', color: INK, alpha: 0.5, width: 0.65, interactive: true, ring: 'ring',
      rings: [0.99, 0.895, 0.715, 0.545, 0.4, 0.292, 0.196],
      bands: [
        { R: 0.943, a: 0.034, n: 72, copies: 4, speed: 0.10, rot: 0.004 },
        { R: 0.805, a: 0.074, n: 24, copies: 12, m: 6, b: 0.3, es: 0.05, speed: -0.07, rot: -0.006, par: 0.25 },
        { R: 0.63, a: 0.07, n: 16, copies: 14, m: 8, b: 0.4, es: -0.04, speed: 0.06, rot: 0.008, par: -0.2 },
        { R: 0.472, a: 0.058, n: 36, copies: 6, speed: -0.09, rot: -0.005, par: 0.15 },
        { R: 0.244, a: 0.038, n: 12, copies: 10, speed: 0.08, rot: 0.01 }
      ],
      seal: { r: 0.15, fill: AMBER, ink: PAPER }
    },
    night: {
      kind: 'rosette', color: AMBER, alpha: 0.4, width: 0.7,
      rings: [0.995, 0.79, 0.555, 0.335, 0.15],
      bands: [
        { R: 0.892, a: 0.085, n: 30, copies: 10, m: 5, b: 0.35, es: 0.04, speed: 0.06, rot: 0.004 },
        { R: 0.672, a: 0.1, n: 10, copies: 18, speed: -0.05, rot: -0.005 },
        { R: 0.445, a: 0.092, n: 20, copies: 8, m: 4, b: 0.4, es: -0.05, speed: 0.07, rot: 0.006 },
        { R: 0.243, a: 0.075, n: 6, copies: 14, speed: -0.06, rot: -0.008 }
      ]
    },
    wm: {
      kind: 'rosette', color: INK, alpha: 0.17, width: 0.6,
      rings: [0.99, 0.72, 0.47, 0.255],
      bands: [
        { R: 0.855, a: 0.11, n: 20, copies: 10, speed: 0.08, rot: 0.004 },
        { R: 0.595, a: 0.105, n: 12, copies: 12, speed: -0.07, rot: -0.005 },
        { R: 0.36, a: 0.09, n: 8, copies: 10, speed: 0.06 },
        { R: 0.16, a: 0.07, n: 6, copies: 8, speed: -0.06 }
      ]
    },
    // three small seals, told apart by how many petals they have: 5, 4 and 3
    'seal-0': {
      kind: 'rosette', color: INK, alpha: 0.85, width: 0.6, rings: [0.985, 0.2],
      bands: [{ R: 0.63, rw: 0.15, rm: 5, a: 0.15, n: 30, copies: 5, speed: 0.3, rot: 0.03 }],
      core: { r: 0.105, fill: AMBER }
    },
    'seal-1': {
      kind: 'rosette', color: INK, alpha: 0.85, width: 0.6, rings: [0.985, 0.2],
      bands: [{ R: 0.63, rw: 0.17, rm: 4, a: 0.14, n: 28, copies: 5, speed: 0.3, rot: -0.03 }],
      core: { r: 0.105, fill: AMBER }
    },
    'seal-2': {
      kind: 'rosette', color: INK, alpha: 0.85, width: 0.6, rings: [0.985, 0.2],
      bands: [{ R: 0.62, rw: 0.19, rm: 3, a: 0.14, n: 27, copies: 5, speed: 0.3, rot: 0.03 }],
      core: { r: 0.105, fill: AMBER }
    },
    ribbon: { kind: 'ribbon', color: INK, alpha: 0.55, width: 0.7, rules: true },
    'ribbon-s': { kind: 'ribbon', color: INK, alpha: 0.5, width: 0.6, rules: true, scale: 0.6 },
    'ribbon-n': { kind: 'ribbon', color: AMBER, alpha: 0.6, width: 0.7, rules: true }
  };

  /* ---- sizing -------------------------------------------------------- */
  function fit(it) {
    var c = it.canvas, w = c.clientWidth, h = c.clientHeight;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (!w || !h) return false;
    if (it.w !== w || it.h !== h || it.dpr !== dpr) {
      c.width = Math.round(w * dpr); c.height = Math.round(h * dpr);
      it.w = w; it.h = h; it.dpr = dpr;
    }
    it.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return true;
  }

  /* ---- rosette ------------------------------------------------------- */
  function drawRosette(it, t) {
    var ctx = it.ctx, o = it.o, w = it.w, h = it.h;
    var cx = w / 2, cy = h / 2, R = Math.min(w, h) / 2 * 0.985;
    var px = o.interactive ? pointer.x : 0, py = o.interactive ? pointer.y : 0;
    var b, c, i, B, N, rot, ph, th, env, r;
    ctx.clearRect(0, 0, w, h);
    ctx.lineJoin = 'round';
    ctx.strokeStyle = o.color;

    for (b = 0; b < o.bands.length; b++) {
      B = o.bands[b];
      N = Math.max(420, B.n * 14);
      rot = (B.rot || 0) * t + px * (B.par || 0);
      ctx.globalAlpha = o.alpha;
      ctx.lineWidth = o.width;
      for (c = 0; c < B.copies; c++) {
        ph = c / B.copies * TAU + t * (B.speed || 0) + py * (B.par || 0) * 2;
        ctx.beginPath();
        for (i = 0; i <= N; i++) {
          th = i / N * TAU;
          env = B.m ? (1 - B.b) + B.b * Math.cos(B.m * th + t * (B.es || 0)) : 1;
          r = R * (B.R + (B.rw ? B.rw * Math.cos(B.rm * th) : 0) + B.a * Math.sin(B.n * th + ph) * env);
          if (i) ctx.lineTo(cx + r * Math.cos(th + rot), cy + r * Math.sin(th + rot));
          else ctx.moveTo(cx + r * Math.cos(th + rot), cy + r * Math.sin(th + rot));
        }
        ctx.closePath();
        ctx.stroke();
      }
    }

    if (o.rings) {
      ctx.globalAlpha = Math.min(1, o.alpha * 1.5);
      ctx.lineWidth = o.width;
      for (i = 0; i < o.rings.length; i++) {
        ctx.beginPath(); ctx.arc(cx, cy, R * o.rings[i], 0, TAU); ctx.stroke();
      }
    }

    if (o.core) {
      ctx.globalAlpha = 1; ctx.fillStyle = o.core.fill;
      ctx.beginPath(); ctx.arc(cx, cy, R * o.core.r, 0, TAU); ctx.fill();
    }

    if (o.seal) {
      var s = R * o.seal.r, k, a0, long;
      // tick marks, like the edge of a coin
      ctx.globalAlpha = 0.9; ctx.strokeStyle = o.color; ctx.lineWidth = 0.8;
      for (i = 0; i < 96; i++) {
        a0 = i / 96 * TAU + t * 0.02;
        long = i % 8 === 0;
        ctx.beginPath();
        ctx.moveTo(cx + s * 1.1 * Math.cos(a0), cy + s * 1.1 * Math.sin(a0));
        ctx.lineTo(cx + s * (long ? 1.24 : 1.17) * Math.cos(a0), cy + s * (long ? 1.24 : 1.17) * Math.sin(a0));
        ctx.stroke();
      }
      ctx.globalAlpha = 1; ctx.fillStyle = o.seal.fill;
      ctx.beginPath(); ctx.arc(cx, cy, s, 0, TAU); ctx.fill();
      ctx.strokeStyle = o.seal.ink; ctx.globalAlpha = 0.55; ctx.lineWidth = 0.8;
      ctx.beginPath(); ctx.arc(cx, cy, s * 0.9, 0, TAU); ctx.stroke();
      // the Backstop mark: a ball stopped by a bar (drawn in a 32-unit box)
      k = s * 0.039;
      var ox = cx - 15.25 * k, oy = cy - 16 * k;
      ctx.globalAlpha = 1; ctx.fillStyle = o.seal.ink;
      ctx.beginPath(); ctx.arc(ox + 11.5 * k, oy + 16 * k, 7.5 * k, 0, TAU); ctx.fill();
      ctx.fillRect(ox + 21 * k, oy + 4 * k, 5.5 * k, 24 * k);
    }

    if (it.ringEl) it.ringEl.style.transform = 'rotate(' + (-t * 1.5 + px * 14).toFixed(3) + 'deg)';
    ctx.globalAlpha = 1;
  }

  /* ---- ribbon -------------------------------------------------------- */
  var FAMILIES = [
    { L: 118, A: 0.4, copies: 9, sp: 0.22, env: 520 },
    { L: 29.5, A: 0.15, copies: 3, sp: -0.5, env: 0 }
  ];
  function drawRibbon(it, t) {
    var ctx = it.ctx, o = it.o, w = it.w, h = it.h, mid = h / 2, sc = o.scale || 1;
    var f, c, x, e, ph, F;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = o.color; ctx.lineWidth = o.width; ctx.lineJoin = 'round';
    for (f = 0; f < FAMILIES.length; f++) {
      F = FAMILIES[f];
      ctx.globalAlpha = o.alpha * (f ? 0.8 : 1);
      for (c = 0; c < F.copies; c++) {
        ph = c / F.copies * TAU;
        ctx.beginPath();
        for (x = -2; x <= w + 2; x += 2) {
          e = F.env ? 0.38 + 0.62 * (0.5 + 0.5 * Math.cos(x / (F.env * sc) * TAU - t * 0.09)) : 1;
          var y = mid + h * F.A * Math.sin(x / (F.L * sc) * TAU + ph + t * F.sp) * e;
          if (x > -2) ctx.lineTo(x, y); else ctx.moveTo(x, y);
        }
        ctx.stroke();
      }
    }
    if (o.rules) {
      ctx.globalAlpha = Math.min(1, o.alpha * 1.5);
      ctx.beginPath(); ctx.moveTo(0, 0.5); ctx.lineTo(w, 0.5); ctx.moveTo(0, h - 0.5); ctx.lineTo(w, h - 0.5); ctx.stroke();
    }
    ctx.globalAlpha = 1;
  }

  /* ---- registry and loop -------------------------------------------- */
  var io = ('IntersectionObserver' in window) ? new IntersectionObserver(function (entries) {
    entries.forEach(function (en) {
      for (var i = 0; i < items.length; i++) if (items[i].canvas === en.target) items[i].visible = en.isIntersecting;
    });
  }, { rootMargin: '120px' }) : null;

  function draw(it, t) {
    if (!fit(it)) return;
    if (it.o.kind === 'ribbon') drawRibbon(it, t); else drawRosette(it, t);
  }

  function frame(now) {
    var t = now / 1000;
    pointer.x += (pointer.tx - pointer.x) * 0.04;
    pointer.y += (pointer.ty - pointer.y) * 0.04;
    for (var i = items.length - 1; i >= 0; i--) {
      var it = items[i];
      if (!it.canvas.isConnected) { if (io) io.unobserve(it.canvas); items.splice(i, 1); continue; }
      if (it.visible) draw(it, t);
    }
    requestAnimationFrame(frame);
  }

  function scan(root) {
    var list = (root || document).querySelectorAll('canvas[data-g]');
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c.__g) continue;
      var o = PRESETS[c.getAttribute('data-g')];
      if (!o) continue;
      var it = { canvas: c, ctx: c.getContext('2d'), o: o, visible: true };
      if (o.ring) it.ringEl = document.getElementById(o.ring);
      c.__g = it;
      items.push(it);
      if (io) io.observe(c);
      draw(it, 8);                       // first picture straight away, before any animation frame
    }
    if (!STATIC && !looping) { looping = true; requestAnimationFrame(frame); }
  }

  var rz;
  window.addEventListener('resize', function () {
    clearTimeout(rz);
    rz = setTimeout(function () { for (var i = 0; i < items.length; i++) draw(items[i], 8); }, 120);
  });

  window.Guilloche = { scan: scan };
})();
