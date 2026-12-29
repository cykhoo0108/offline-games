// Pip Climb 3D dice tumble (v1.260.0, offline-apps-design/new-ideas/fun-libs plain-dice.js): when dice are rolled,
// each falls into its spot, tumbling as a cube, bounces once and lands on its real face. Plain canvas, no library:
// each face is flat, so one setTransform puts it on screen; faces turned away are skipped, the rest drawn back to front.
// Visual only: it reads the numbers already on the tray buttons and never touches the run, so rules, sim and bot are
// the same. About 0.56 s at Normal speed, half at Fast. Off (the plain face at once) with Speed Off, the app's Effects
// switch or reduced motion. A tap or key anywhere ends it at once (and the tap still reaches what it hit).
//   DiceRoll3D.play([die buttons]) -> true when it runs; DiceRoll3D.stop(); DiceRoll3D.last: frames, worst frame (ms).
(function () {
  'use strict';
  var TAU = Math.PI * 2, HP = Math.PI / 2, DUR = 0.38, GAP = 0.035;
  // Each face: value, its out normal, its own x and y axes. Opposites add to 7.
  var FACES = [[1, [0, 0, 1], [1, 0, 0], [0, 1, 0]], [6, [0, 0, -1], [-1, 0, 0], [0, 1, 0]],
    [3, [1, 0, 0], [0, 0, -1], [0, 1, 0]], [4, [-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [2, [0, -1, 0], [1, 0, 0], [0, 0, 1]], [5, [0, 1, 0], [1, 0, 0], [0, 0, -1]]];
  // [rx, ry] that turns each value to the front, upright (checked: its x and y axes land on the screen's).
  var TARGET = { 1: [0, 0], 2: [-HP, 0], 3: [0, HP], 4: [0, -HP], 5: [HP, 0], 6: [0, Math.PI] };
  // Pips in the tray's 3 x 3 grid (ui/base.js PIPS), so the landed face matches the button.
  var PIPS = { 1: [4], 2: [2, 6], 3: [2, 4, 6], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
  var mq = window.matchMedia ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  var run = null;

  function k() {
    if (mq && mq.matches) return 0;
    if (window.FX && FX.on && !FX.on()) return 0;
    return window.PF ? PF.k() : 1;
  }
  function rx(v, a) { var c = Math.cos(a), s = Math.sin(a); return [v[0], v[1] * c - v[2] * s, v[2] * c + v[1] * s]; }
  function ry(v, a) { var c = Math.cos(a), s = Math.sin(a); return [v[0] * c - v[2] * s, v[1], v[2] * c + v[0] * s]; }
  function clamp(x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function spin() { return (Math.random() < 0.5 ? -1 : 1) * (TAU + rnd(-0.7, 0.7)); }

  // Height (in die sizes), turn and slide at p (0..1 of its own time): falls, lands at .55, one small hop, rests.
  function pose(d, p) {
    var tg = TARGET[d.v], h, q;
    if (p < 0.55) { q = p / 0.55; h = d.h0 * (1 - q * q); }
    else if (p < 0.82) { q = (p - 0.55) / 0.27; h = 0.16 * 4 * q * (1 - q); }
    else h = 0;
    var e = 1 - Math.pow(1 - clamp(p / 0.82), 3);
    return { h: h, rx: tg[0] + d.sx * (1 - e), ry: tg[1] + d.sy * (1 - e), dx: d.dx * (1 - e), sq: p > 0.55 && p < 0.62 ? 0.9 : 1 };
  }

  function drawDie(g, dpr, d, p) {
    var S = d.S, s = S / 2, P = pose(d, p), list = [];
    var x = d.x + P.dx * S, y = d.y - P.h * S;
    function view(v) { return rx(ry(v, P.ry), P.rx); }
    // Shadow on the spot, smaller and lighter while high.
    var sk = 1 - Math.min(P.h / d.h0, 1) * 0.6;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.fillStyle = 'rgba(0,0,0,' + (0.18 * sk).toFixed(3) + ')';
    g.beginPath(); g.ellipse(d.x, d.y + s * 0.92, s * 0.95 * sk, s * 0.2 * sk, 0, 0, TAU); g.fill();
    FACES.forEach(function (f) {
      var n = view(f[1]);
      if (n[2] <= 0.02) return;
      list.push({ v: f[0], z: n[2], c: [n[0] * s, n[1] * s * P.sq], u: view(f[2]), w: view(f[3]) });
    });
    list.sort(function (a, b) { return a.z - b.z; });
    var r = Math.min(9, S * 0.17), lw = 2, pr = S * 0.8 / 3 * 0.36;
    list.forEach(function (f) {
      g.setTransform(dpr * f.u[0], dpr * f.u[1] * P.sq, dpr * f.w[0], dpr * f.w[1] * P.sq, dpr * (x + f.c[0]), dpr * (y + f.c[1]));
      g.beginPath();
      if (g.roundRect) g.roundRect(-s + lw / 2, -s + lw / 2, S - lw, S - lw, r); else g.rect(-s + lw / 2, -s + lw / 2, S - lw, S - lw);
      g.fillStyle = d.paper; g.fill(); g.lineWidth = lw; g.strokeStyle = d.ink; g.stroke();
      g.fillStyle = d.pip;
      var cell = S * 0.8 / 3;
      PIPS[f.v].forEach(function (i) {
        g.beginPath(); g.arc((i % 3 - 1) * cell, (Math.floor(i / 3) - 1) * cell, pr, 0, TAU); g.fill();
      });
    });
  }

  function stop() {
    if (!run) return;
    var r = run; run = null;
    cancelAnimationFrame(r.raf);
    document.removeEventListener('pointerdown', stop, true);
    document.removeEventListener('keydown', stop, true);
    r.cv.remove();
    r.dice.forEach(function (d) { d.el.classList.remove('d3-hide'); });
    api.last = { frames: r.frames, worst: Math.round(r.worst * 10) / 10, draw: Math.round(r.draw * 100) / 100, drawAvg: r.frames ? Math.round(r.drawSum / r.frames * 100) / 100 : 0, ms: Math.round(performance.now() - r.t0), skipped: !r.ended };
  }

  function play(els) {
    stop();
    var kk = k();
    if (!kk || !els || !els.length || !document.body) return false;
    var dice = [], top = Infinity, bottom = -Infinity, pick = [];
    Array.prototype.forEach.call(els, function (el) {
      var v = +((el.getAttribute('aria-label') || '').match(/Die (\d+)/) || [])[1];
      if (!el.isConnected || el.classList.contains('tri') || !PIPS[v]) return;   // the Mage's triangle d4: its CSS drop
      el.classList.add('d3-done');   // its CSS drop off first, so the box is measured where it rests
      pick.push([el, v]);
    });
    pick.forEach(function (o) {
      var el = o[0], v = o[1], b = el.getBoundingClientRect(), cs = getComputedStyle(el), pe = el.querySelector('i.p');
      if (!b.width) return;
      dice.push({ el: el, v: v, S: b.width, x: b.left + b.width / 2, y: b.top + b.height / 2, h0: 1.4 + Math.random() * 0.3,
        sx: spin(), sy: spin(), dx: rnd(-0.18, 0.18), delay: dice.length * GAP,
        paper: cs.backgroundColor, ink: cs.borderTopColor, pip: pe ? getComputedStyle(pe).backgroundColor : cs.color });
      top = Math.min(top, b.top - b.width * 2.4); bottom = Math.max(bottom, b.bottom + b.width * 0.4);
    });
    if (!dice.length) { pick.forEach(function (o) { o[0].classList.remove('d3-done'); }); return false; }
    var w = document.documentElement.clientWidth, dpr = Math.min(window.devicePixelRatio || 1, 2);
    top = Math.max(0, Math.floor(top)); var h = Math.ceil(bottom) - top;
    var cv = document.createElement('canvas');
    cv.className = 'd3-cv'; cv.setAttribute('aria-hidden', 'true');
    cv.style.top = top + 'px'; cv.style.width = w + 'px'; cv.style.height = h + 'px';
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    document.body.appendChild(cv);
    var g = cv.getContext('2d');
    if (!g) { cv.remove(); return false; }
    dice.forEach(function (d) { d.y -= top; d.el.classList.add('d3-hide'); });
    var total = (DUR + (dice.length - 1) * GAP) * kk;
    run = { cv: cv, dice: dice, raf: 0, t0: performance.now(), last: 0, frames: 0, worst: 0, draw: 0, drawSum: 0, ended: false };
    var me = run;
    function frame(now) {
      if (run !== me) return;
      if (me.last) { var dt = now - me.last; if (dt > me.worst) me.worst = dt; }
      me.last = now; me.frames++;
      var t = (now - me.t0) / 1000;
      var c0 = performance.now();
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height);
      dice.forEach(function (d) { drawDie(g, dpr, d, clamp((t / kk - d.delay) / DUR)); });
      var cost = performance.now() - c0; me.drawSum += cost; if (me.frames > 1 && cost > me.draw) me.draw = cost;   // what a frame costs us after the first (tests)
      if (t >= total) { me.ended = true; stop(); return; }
      me.raf = requestAnimationFrame(frame);
    }
    document.addEventListener('pointerdown', stop, true);
    document.addEventListener('keydown', stop, true);
    run.raf = requestAnimationFrame(frame);
    return true;
  }

  var api = { play: play, stop: stop, on: function () { return !!k(); }, busy: function () { return !!run; }, last: null, TARGET: TARGET, FACES: FACES };
  window.DiceRoll3D = api;
})();
