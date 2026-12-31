// RPG UI: fight animations on one canvas over the stage, plus the hurt shake on DOM parts.
// Looks (engine/words.js RPG.actLook): slash (lunge + slash arc), bonk (lunge + star), shot (fast shots),
// burst (cast glow + orb + burst), beam (big move: stage shake + band), heal (rising sparks), shield (ring),
// combo (two-colour burst). Each one is under 700 ms and calls `hit` at the moment of contact.
// Anything that takes damage shakes side to side (~300 ms, a few px; a crit shakes more) with a white then red
// flash; a miss does not shake. Tap skips: the rest of the round shows at once. Reduced motion: no motion,
// a still flash only. One rAF loop that sleeps when nothing moves. Reads no rules. window.RPGUI.anim.
(function (root) {
  'use strict';
  var ui = root.RPGUI = root.RPGUI || {}, doc = root.document;
  var A = ui.anim = { fast: false };
  var fx = [], raf = 0, cv = null, g = null, W = 0, H = 0;
  var N = '#1f1c4d';
  function calm() { return ui.calm ? ui.calm() : false; }
  function now() { return root.performance ? root.performance.now() : Date.now(); }
  // An element's effect colour comes from the scenario's art (art.elColors), else pink.
  A.col = function (el) { var C = ui.art && ui.art.elColors; return (C && C[el]) || '#ff5fa8'; };
  // ease-out cubic and a rise-then-fade envelope
  function eo(p) { return 1 - Math.pow(1 - p, 3); }
  function env(p) { return p < 0.15 ? eo(p / 0.15) : 1 - (p - 0.15) / 0.85; }

  // The canvas over the stage (made on demand, sized to the stage, dpr up to 2).
  A.attach = function (stage) {
    if (!stage) return;
    cv = stage.querySelector('canvas.fg-cv');
    if (!cv) { cv = doc.createElement('canvas'); cv.className = 'fg-cv'; cv.setAttribute('aria-hidden', 'true'); stage.appendChild(cv); }
    var r = stage.getBoundingClientRect(), d = Math.min(2, root.devicePixelRatio || 1);
    W = r.width; H = r.height;
    cv.width = Math.round(W * d); cv.height = Math.round(H * d);
    g = cv.getContext('2d');
    if (g) g.setTransform(d, 0, 0, d, 0, 0);
    A.stage = stage;
  };
  // The centre of a DOM part in stage pixels.
  A.at = function (el, fy) {
    if (!el || !A.stage) return [W / 2, H / 2];
    var r = el.getBoundingClientRect(), R = A.stage.getBoundingClientRect();
    return [r.left - R.left + r.width / 2, r.top - R.top + r.height * (fy == null ? 0.45 : fy)];
  };
  function add(type, life, o) { o.type = type; o.t0 = now() + (o.delay || 0); o.life = life; fx.push(o); if (fx.length > 40) fx.shift(); kick(); return o; }
  function kick() { if (!raf && g) raf = root.requestAnimationFrame(frame); }
  function frame() {
    raf = 0;
    if (!g) return;
    var t = now();
    g.clearRect(-4, -4, W + 8, H + 8);
    fx = fx.filter(function (f) { return t < f.t0 + f.life; });
    fx.forEach(function (f) {
      var p = (t - f.t0) / f.life;
      if (p < 0) return;
      g.save(); DRAW[f.type](f, Math.min(1, p)); g.restore();
    });
    if (fx.length) raf = root.requestAnimationFrame(frame);
  }
  function stroke(w, c) { g.lineWidth = w; g.strokeStyle = c; g.lineCap = 'round'; g.lineJoin = 'round'; }
  var DRAW = {
    slash: function (f, p) {   // a white arc with a navy edge, swept across the target
      var a0 = -2.4, a1 = a0 + 2.2 * eo(Math.min(1, p * 1.6)), r = f.r, x = f.x, y = f.y;
      g.globalAlpha = 1 - Math.max(0, (p - 0.55) / 0.45);
      g.beginPath(); g.arc(x, y, r, a0, a1); stroke(9, N); g.stroke();
      g.beginPath(); g.arc(x, y, r, a0, a1); stroke(5, '#ffffff'); g.stroke();
    },
    star: function (f, p) {   // a bonk: a small star and ring
      var s = 6 + 14 * eo(p);
      g.globalAlpha = env(p);
      g.beginPath(); g.arc(f.x, f.y, s * 1.6, 0, 6.283); stroke(3, N); g.stroke();
      g.beginPath();
      for (var i = 0; i < 10; i++) { var a = i * 0.628 - 1.57, rr = i % 2 ? s * 0.45 : s; g.lineTo(f.x + Math.cos(a) * rr, f.y + Math.sin(a) * rr); }
      g.closePath(); g.fillStyle = f.c || '#ffe36e'; g.fill(); stroke(2.4, N); g.stroke();
    },
    shot: function (f, p) {   // a fast streak from a to b
      var q = eo(p), x = f.a[0] + (f.b[0] - f.a[0]) * q, y = f.a[1] + (f.b[1] - f.a[1]) * q, bx = f.a[0] + (f.b[0] - f.a[0]) * Math.max(0, q - 0.25), by = f.a[1] + (f.b[1] - f.a[1]) * Math.max(0, q - 0.25);
      g.beginPath(); g.moveTo(bx, by); g.lineTo(x, y); stroke(7, N); g.stroke(); stroke(3.5, f.c); g.stroke();
    },
    ring: function (f, p) {   // a cast glow or a shield: a ring that grows and fades
      var r = f.r0 + (f.r1 - f.r0) * eo(p);
      g.globalAlpha = env(p);
      g.beginPath(); g.arc(f.x, f.y, r, 0, 6.283); stroke(f.w + 3, N); g.stroke(); stroke(f.w, f.c); g.stroke();
    },
    orb: function (f, p) {   // a coloured orb flying on a low arc
      var q = eo(p), x = f.a[0] + (f.b[0] - f.a[0]) * q, y = f.a[1] + (f.b[1] - f.a[1]) * q - Math.sin(q * 3.1416) * 30;
      g.beginPath(); g.arc(x, y, 9, 0, 6.283); g.fillStyle = f.c; g.fill(); stroke(2.6, N); g.stroke();
      g.beginPath(); g.arc(x - 3, y - 3, 2.6, 0, 6.283); g.fillStyle = '#ffffff'; g.fill();
    },
    burst: function (f, p) {   // ring + 8 shards flying out
      var q = eo(p), r = 10 + 40 * q;
      g.globalAlpha = 1 - p;
      g.beginPath(); g.arc(f.x, f.y, r, 0, 6.283); stroke(7, N); g.stroke(); stroke(4, f.c); g.stroke();
      for (var i = 0; i < 8; i++) {
        var a = i * 0.785 + 0.3, d = 14 + 44 * q;
        g.beginPath(); g.moveTo(f.x + Math.cos(a) * d, f.y + Math.sin(a) * d); g.lineTo(f.x + Math.cos(a) * (d + 9), f.y + Math.sin(a) * (d + 9));
        stroke(5, N); g.stroke(); stroke(2.5, f.c2 || f.c); g.stroke();
      }
    },
    twinkle: function (f, p) {   // heal: plus signs rising
      g.globalAlpha = env(p);
      for (var i = 0; i < 5; i++) {
        var x = f.x + (i - 2) * 13, y = f.y + 10 - 46 * eo(Math.max(0, p - i * 0.06)), s = 5;
        g.beginPath(); g.moveTo(x - s, y); g.lineTo(x + s, y); g.moveTo(x, y - s); g.lineTo(x, y + s); stroke(6, N); g.stroke(); stroke(3, '#b9f14d'); g.stroke();
      }
    },
    band: function (f, p) {   // a big move: a wide band of colour across the stage
      g.globalAlpha = env(p) * 0.85;
      g.fillStyle = f.c; g.fillRect(0, H * 0.55 - 18, W, 36);
      g.globalAlpha = env(p); g.fillStyle = N; g.fillRect(0, H * 0.55 - 20, W, 3); g.fillRect(0, H * 0.55 + 17, W, 3);
    }
  };
  // One CSS class played once (removed when its animation ends).
  function once(el, cls) { if (!el) return; cls.split(' ').forEach(function (c) { el.classList.remove(c); }); void el.offsetWidth; cls.split(' ').forEach(function (c) { el.classList.add(c); }); }
  // A part takes damage: side shake (crit: more) and a white-then-red flash; reduced motion: a still flash only.
  A.hurt = function (els, crit) {
    (els || []).forEach(function (el) {
      if (!el) return;
      if (calm()) { el.classList.add('hit-still'); setTimeout(function () { el.classList.remove('hit-still'); }, 300); return; }
      once(el, crit ? 'hurt big' : 'hurt');
    });
  };
  function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }
  // Play one action. o: { look, from (DOM), to (DOM), el, crit, hit: fn at contact }. Resolves when it ends.
  A.play = function (o) {
    var hit = o.hit || function () {};
    if (A.fast || calm() || !g || !o.look) { hit(); return Promise.resolve(); }
    var a = A.at(o.from, 0.3), b = A.at(o.to), c = A.col(o.el), T = 0, end = 460;
    switch (o.look) {
      case 'slash': case 'bite':
        once(o.from, o.foe ? 'lunge-dn' : 'lunge-up');
        add('slash', 300, { x: b[0], y: b[1], r: o.look === 'bite' ? 18 : 30, delay: 120 }); T = 190; break;
      case 'bonk':
        once(o.from, 'lunge-up'); add('star', 340, { x: b[0], y: b[1] - 6, c: '#ffe36e', delay: 150 }); T = 200; break;
      case 'shot':
        add('shot', 200, { a: a, b: b, c: '#ffe36e' }); add('shot', 200, { a: [a[0] + 8, a[1]], b: [b[0] + 6, b[1] + 8], c: '#ffe36e', delay: 90 }); T = 190; end = 420; break;
      case 'burst':
        once(o.from, 'cast'); add('ring', 260, { x: a[0], y: a[1] + 20, r0: 16, r1: 46, w: 4, c: c });
        add('orb', 200, { a: a, b: b, c: c, delay: 180 }); add('burst', 300, { x: b[0], y: b[1], c: c, delay: 380 }); T = 390; end = 660; break;
      case 'beam':
        once(A.stage, 'shake'); add('band', 520, { c: '#ff6b5a' }); T = 220; end = 600; break;
      case 'heal':
        once(o.from, 'cast'); add('twinkle', 480, { x: b[0], y: b[1] }); T = 160; end = 520; break;
      case 'shield':
        once(o.from, 'cast'); add('ring', 420, { x: b[0], y: b[1], r0: 20, r1: 40, w: 5, c: '#4fe3ec' }); T = 160; end = 460; break;
      case 'combo':
        add('ring', 300, { x: b[0], y: b[1], r0: 50, r1: 12, w: 5, c: '#8f5cff' }); add('burst', 380, { x: b[0], y: b[1], c: c, c2: '#8f5cff', delay: 260 }); T = 300; end = 700; break;
      default: T = 0; end = 250;
    }
    return wait(T).then(function () { hit(); return wait(A.fast ? 0 : end - T); });
  };
  // Skip the rest of the round: clear the canvas; later plays resolve at once.
  A.skip = function () { A.fast = true; fx = []; if (g) g.clearRect(-4, -4, W + 8, H + 8); };
  A.reset = function () { A.fast = false; fx = []; };
})(typeof window !== 'undefined' ? window : globalThis);
