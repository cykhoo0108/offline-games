// Pantry Raid animated mock: the pantry board, ants marching the road, towers popping them, the wave counter climbing
// and the "Best" line easing up when a wave beats it. Plain canvas, one loop, dt from the rAF clock (capped 1/30 s),
// reduced motion = one still frame. window.mockAt(t) draws the frame at time t (for the frame PNGs).
(function () {
  'use strict';
  var cv = document.getElementById('cv'), g = cv.getContext('2d'), COLS = 9, ROWS = 13;
  var ROAD = [[-1, 1], [6, 1], [6, 4], [2, 4], [2, 7], [6, 7], [6, 10], [3, 10], [3, 13]];
  var TOWERS = [[4, 2, 'pin'], [4, 5, 'ink'], [1, 8, 'tack'], [7, 6, 'pin'], [4, 9, 'lamp']];
  var mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  var segs = [], LEN = 0;
  for (var i = 1; i < ROAD.length; i++) { var a = ROAD[i - 1], b = ROAD[i], l = Math.abs(b[0] - a[0]) + Math.abs(b[1] - a[1]); segs.push([a, b, LEN, l]); LEN += l; }
  function at(d) { for (var i = 0; i < segs.length; i++) { var s = segs[i]; if (d <= s[2] + s[3]) { var f = (d - s[2]) / s[3]; return [s[0][0] + (s[1][0] - s[0][0]) * f + 0.5, s[0][1] + (s[1][1] - s[0][1]) * f + 0.5]; } } return [3.5, 13.5]; }
  function fit() { var w = Math.min(360, cv.parentNode.clientWidth), dpr = Math.min(2, window.devicePixelRatio || 1); cv.style.width = w + 'px'; cv.style.height = w * ROWS / COLS + 'px'; cv.width = w * dpr; cv.height = w * ROWS / COLS * dpr; return { z: w / COLS, dpr: dpr }; }
  var V = fit();
  function damp(p) { var k = 6; return p >= 1 ? 1 : 1 - (1 + k * p) * Math.exp(-k * p); }
  function draw(t) {
    var z = V.z; g.setTransform(V.dpr, 0, 0, V.dpr, 0, 0);
    for (var c = 0; c < COLS; c++) for (var r = 0; r < ROWS; r++) { g.fillStyle = (c + r) % 2 ? '#f3efe6' : '#ece6d8'; g.fillRect(c * z, r * z, z, z); g.strokeStyle = '#d8cfbd'; g.strokeRect(c * z + 0.5, r * z + 0.5, z - 1, z - 1); }
    [[4, 2], [4, 9], [8, 6]].forEach(function (q) { g.fillStyle = '#b98a55'; g.fillRect(q[0] * z + 4, q[1] * z + z * 0.55, z - 8, 5); });
    g.strokeStyle = '#a9b4c4'; g.lineWidth = z * 0.8; g.lineJoin = 'round'; g.beginPath();
    ROAD.forEach(function (p, i) { var x = (p[0] + 0.5) * z, y = (p[1] + 0.5) * z; if (i) g.lineTo(x, y); else g.moveTo(x, y); }); g.stroke();
    g.strokeStyle = '#cfd6e0'; g.lineWidth = z * 0.6; g.stroke();
    TOWERS.forEach(function (T) { var x = (T[0] + 0.5) * z, y = (T[1] + 0.5) * z; g.fillStyle = { pin: '#e3b23c', ink: '#4d6fa8', tack: '#8a8f99', lamp: '#f6d27a' }[T[2]]; g.beginPath(); g.arc(x, y, z * 0.32, 0, 7); g.fill(); g.strokeStyle = '#333'; g.lineWidth = 1.5; g.stroke(); });
    // the wave: 12 s each; ants walk, the ones in a tower's reach pop (a short envelope)
    var W = 12, wave = 11 + Math.floor(t / W), wt = t % W, n = 8 + wave;
    for (var k = 0; k < n; k++) {
      var d = (wt - k * 0.55) * 1.6; if (d < 0) continue;
      var dead = d > 6 + (k % 5) * 4.3; if (dead) { var age = (d - 6 - (k % 5) * 4.3) / 1.6; if (age < 0.35) { var p = at(6 + (k % 5) * 4.3), e = Math.sin(Math.min(1, age / 0.35) * Math.PI); g.strokeStyle = 'rgba(214,80,60,' + e + ')'; g.lineWidth = 2; g.beginPath(); g.arc(p[0] * z, p[1] * z, z * (0.2 + age), 0, 7); g.stroke(); } continue; }
      var q = at(d); g.fillStyle = '#3a2a1a'; [-0.14, 0, 0.13].forEach(function (o, j) { g.beginPath(); g.arc(q[0] * z + o * z, q[1] * z, z * (j === 0 ? 0.11 : 0.08), 0, 7); g.fill(); });
    }
    // the HUD strip: Wave n and Best (eases up once the wave beats it)
    var best = 13, over = wave > best, bp = over ? damp(Math.min(1, wt / 1.2)) : 0;
    g.fillStyle = 'rgba(255,255,255,.92)'; g.fillRect(6, 6, 150, 46); g.strokeStyle = '#111'; g.lineWidth = 1.5; g.strokeRect(6.5, 6.5, 149, 45);
    g.fillStyle = '#111'; g.font = '700 18px ui-monospace, monospace'; g.fillText('Wave ' + wave, 16, 27);
    g.font = '13px system-ui, sans-serif'; g.fillStyle = over ? 'rgb(' + Math.round(106 + 100 * bp) + ',67,32)' : '#555';
    g.fillText('Best ' + (over ? wave : best) + (over ? '  new!' : ''), 16, 44);
  }
  var t = 0, last = 0, frozen = false;
  function loop(now) { var dt = last ? Math.min(1 / 30, (now - last) / 1000) : 0; last = now; t += dt; draw(t); if (!mq.matches && !frozen) requestAnimationFrame(loop); }
  window.mockAt = function (tt) { frozen = true; draw(tt); };
  if (mq.matches) draw(30); else requestAnimationFrame(loop);
  window.addEventListener('resize', function () { V = fit(); draw(t); });
})();
