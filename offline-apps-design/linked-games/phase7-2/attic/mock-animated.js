// Attic Trunk animated mock (design only): a 4 x 4 corner of the board on a plain canvas. A red line clears under the
// red trunk: its lid flies up and fades with a gold ring, and a button drops into the square. Then a yellow line clears
// by the blue trunk: it shakes and stays shut. Time-based loop (dt capped at 1/30 s); reduced motion shows one still
// frame. ?t=<seconds> pins a frame (for the PNGs).
(function () {
  'use strict';
  var A = PSArt, T = PSAtticUI, cv = document.getElementById('cv'), g = cv.getContext('2d'), say = document.getElementById('say');
  var s = 180, LOOP = 6, t = 0, last = 0, mq = matchMedia('(prefers-reduced-motion: reduce)'), pin = +new URLSearchParams(location.search).get('t');
  // kinds; -1 the red trunk, -3 the blue trunk. Row 2 cols 0-2 make the red line (under the red trunk at 1,1);
  // row 3 cols 1-3 the yellow line (under the blue trunk at 1,3? no: next to it via 2,3) - the mock keeps it simple.
  var base = [[1, 2, 4, 5], [5, -1, 2, -3], [0, 0, 0, 1], [2, 4, 1, 1]];
  function ease(p) { p = Math.max(0, Math.min(1, p)); return 1 - Math.pow(1 - p, 3); }
  function draw(T0) {
    g.clearRect(0, 0, 720, 720);
    var r, c;
    for (r = 0; r < 4; r++) for (c = 0; c < 4; c++) { g.fillStyle = (r + c) % 2 ? '#f3ead8' : '#efe4cf'; g.fillRect(c * s, r * s, s, s); }
    var pop = (T0 - 0.4) / 0.5, p1 = (T0 - 0.6) / 0.5, p2 = (T0 - 3.2) / 0.5, pop2 = (T0 - 3.0) / 0.5;
    for (r = 0; r < 4; r++) for (c = 0; c < 4; c++) {
      var k = base[r][c], x = c * s + s / 2, y = r * s + s / 2;
      if (k === -1) {
        if (T0 < 1.1) T.trunk(g, x, y, s, 0, p1 > 0 ? { open: ease(p1), lift: ease(p1), a: 1 - Math.max(0, p1) * p1 } : {});
        else A.button(g, 3, x, y - (1 - ease((T0 - 1.1) / 0.4)) * s, s, {});
        if (p1 > 0.2 && p1 < 1.2) { g.save(); g.globalAlpha = Math.sin((p1 - 0.2) * Math.PI); g.strokeStyle = '#d9a21b'; g.lineWidth = 6; g.beginPath(); g.arc(x, y, s * (0.4 + 0.3 * (p1 - 0.2)), 0, 7); g.stroke(); g.restore(); }
        continue;
      }
      if (k === -3) { var sh = p2 > 0 && p2 < 1 ? Math.sin(p2 * 30) * 8 * (1 - p2) : 0; T.trunk(g, x + sh, y, s, 3); continue; }
      if (r === 2 && c <= 2) {   // the red line: swell and pop, then new buttons drop in
        if (pop > 0 && pop < 1) A.button(g, 0, x, y, s * (1 + 0.3 * pop), { a: 1 - pop });
        else if (pop >= 1) A.button(g, [4, 2, 5][c], x, y - (1 - ease((T0 - 0.9) / 0.4)) * s, s, {});
        else A.button(g, 0, x, y, s, {});
        continue;
      }
      if (r === 3 && c >= 1) {   // the yellow line by... the blue trunk's column: it pops, the trunk stays shut
        var kk = c === 1 ? 4 : 1;
        if (pop2 > 0 && pop2 < 1 && kk === 1) A.button(g, 1, x, y, s * (1 + 0.3 * pop2), { a: 1 - pop2 });
        else if (pop2 >= 1 && kk === 1) A.button(g, [0, 0, 5, 3][c], x, y - (1 - ease((T0 - 3.5) / 0.4)) * s, s, {});
        else A.button(g, kk, x, y, s, {});
        continue;
      }
      if (r === 2 && c === 3) { if (pop2 > 0 && pop2 < 1) A.button(g, 1, x, y, s * (1 + 0.3 * pop2), { a: 1 - pop2 }); else if (pop2 >= 1) A.button(g, 2, x, y - (1 - ease((T0 - 3.5) / 0.4)) * s, s, {}); else A.button(g, 1, x, y, s, {}); continue; }
      A.button(g, k, x, y, s, {});
    }
    say.textContent = T0 < 0.6 ? 'A red line next to the red trunk...' : T0 < 2.8 ? 'Red matches red: the trunk opens!' : T0 < 4.6 ? 'Yellow next to the blue trunk: it stays shut.' : 'Match its own colour next to it, or blast it.';
  }
  function frame(now) {
    var dt = Math.min(1 / 30, (now - last) / 1000 || 0); last = now;
    if (pin) { draw(pin); return; }
    if (mq.matches) { draw(2); return; }
    t = (t + dt) % LOOP; draw(t);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
})();
