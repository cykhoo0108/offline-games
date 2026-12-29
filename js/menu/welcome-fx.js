// First-visit welcome (v1.252.0): the dot burst when a profile tile is tapped. Motion only, reads no rules.
// js/menu/welcome-ui.js calls it only when Effects is on and motion is not reduced. One rAF loop that stops when done.
(function (root) {
  'use strict';
  var COLS = ['#e8a65a', '#24548a', '#f3a6a0', '#5f8f4e', '#d9b44a'];
  var dots = [], running = false, cv = null, g = null, W = 0, H = 0, dpr = 1, last = 0;

  function fit() {
    dpr = Math.min(2, root.devicePixelRatio || 1);
    W = root.innerWidth; H = root.innerHeight;
    cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }
  function frame(now) {
    var dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
    last = now;
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    g.clearRect(0, 0, W, H);
    dots = dots.filter(function (d) { d.t += dt; return d.t < d.life; });
    dots.forEach(function (d) {
      var p = d.t / d.life, e = 1 - Math.pow(1 - p, 3);   // ease out: fast, then settles
      var x = d.x + Math.cos(d.a) * d.r * e, y = d.y + Math.sin(d.a) * d.r * e;
      g.globalAlpha = p < 0.15 ? p / 0.15 : 1 - (p - 0.15) / 0.85;
      g.fillStyle = d.c;
      g.beginPath();
      g.arc(x, y, d.s * (1 - p * 0.5), 0, Math.PI * 2);
      g.fill();
    });
    g.globalAlpha = 1;
    if (dots.length) root.requestAnimationFrame(frame);
    else { running = false; g.clearRect(0, 0, W, H); }
  }
  // A ring of 10 dots from (x, y), in viewport pixels, 0.5 s.
  function burst(canvas, x, y) {
    if (!canvas || !canvas.getContext) return;
    if (cv !== canvas) { cv = canvas; g = cv.getContext('2d'); }
    if (!g) return;
    fit();
    for (var i = 0; i < 10; i++) {
      dots.push({ x: x, y: y, a: i / 10 * Math.PI * 2 + 0.3, r: 34 + (i % 3) * 10, s: 3 + (i % 2), c: COLS[i % COLS.length], t: 0, life: 0.5 });
    }
    if (!running) { running = true; last = root.performance ? root.performance.now() : 0; root.requestAnimationFrame(frame); }
  }
  root.WelcomeFx = { burst: burst };
})(typeof window !== 'undefined' ? window : globalThis);
