// Gomoku Renju rules: the points Black may not play. Pure logic (no DOM), loaded by the page, the
// worker, gomoku.js and tests/logic-renju.test.js. Board: 15 x 15 cells, 0 empty, 1 black, 2 white.
// Renju limits Black only (White may make any line, and White's six in a row wins):
//   five first:   a stone that makes exactly five always wins, even if it is also a double three.
//   'long':       six or more black stones in a row (an overline).
//   'four':       two fours at once (a four: one more stone makes exactly five). Two in one line counts.
//   'three':      two threes at once (a three: one more stone makes a straight four, _XXXX_, and that
//                 stone is itself allowed). A "false three" (blocked, or its only finishing point is
//                 forbidden or makes six) does not count. A four plus a three (4-3) is allowed.
// Renju.forbidden(board, i) -> null or the reason. The board is changed during the check and put back.
(function (root) {
  'use strict';
  var R = {}, N = 15, DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]], DEPTH = 6;
  R.REASON = {
    long: 'Black may not make six in a row.',
    four: 'Black may not make two fours at once.',
    three: 'Black may not make two open threes at once.'
  };

  function cell(b, r, c) { return r < 0 || r >= N || c < 0 || c >= N ? -1 : b[r * N + c]; }
  // Length of the black run through (r, c) along d, and its two ends as [len, r1, c1, r2, c2].
  function run(b, r, c, d) {
    var n = 1, a = 1, z = 1;
    while (cell(b, r - d[0] * a, c - d[1] * a) === 1) { a++; n++; }
    while (cell(b, r + d[0] * z, c + d[1] * z) === 1) { z++; n++; }
    return [n, r - d[0] * (a - 1), c - d[1] * (a - 1), r + d[0] * (z - 1), c + d[1] * (z - 1)];
  }
  // Does a black stone on empty (r, c) make exactly five along d?
  function fiveAt(b, r, c, d) {
    if (cell(b, r, c) !== 0) return false;
    b[r * N + c] = 1;
    var ok = run(b, r, c, d)[0] === 5;
    b[r * N + c] = 0;
    return ok;
  }
  // Fours along d made by the black stone already on (r, c): the points that then make exactly five
  // with it. A straight four (two such points 5 apart, the four stones between) counts once.
  function fours(b, r, c, d) {
    var pts = [];
    for (var k = -4; k <= 4; k++) {
      if (!k) continue;
      var rr = r + d[0] * k, cc = c + d[1] * k;
      if (cell(b, rr, cc) !== 0) continue;
      b[rr * N + cc] = 1;
      var x = run(b, rr, cc, d);
      b[rr * N + cc] = 0;
      // The five must hold (r, c): it does when (r, c) lies between its ends.
      if (x[0] === 5 && within(r, c, x, d)) pts.push(k);
    }
    if (pts.length === 2 && pts[1] - pts[0] === 5) return 1;
    return pts.length;
  }
  function within(r, c, x, d) {
    var t = d[0] ? (r - x[1]) / d[0] : (c - x[2]) / d[1], len = x[0];
    var rr = x[1] + d[0] * t, cc = x[2] + d[1] * t;
    return t >= 0 && t < len && rr === r && cc === c;
  }
  // Is there a three along d through the black stone on (r, c)? A point e (allowed for Black) that
  // makes a straight four holding (r, c): exactly four in a row, both ends empty and each makes five.
  function three(b, r, c, d, depth) {
    for (var k = -3; k <= 3; k++) {
      if (!k) continue;
      var rr = r + d[0] * k, cc = c + d[1] * k;
      if (cell(b, rr, cc) !== 0) continue;
      b[rr * N + cc] = 1;
      var x = run(b, rr, cc, d), ok = false;
      if (x[0] === 4 && within(r, c, x, d)) {
        var ar = x[1] - d[0], ac = x[2] - d[1], zr = x[3] + d[0], zc = x[4] + d[1];
        ok = fiveAt(b, ar, ac, d) && fiveAt(b, zr, zc, d);
      }
      b[rr * N + cc] = 0;
      if (ok && !check(b, rr * N + cc, depth + 1)) return true;
    }
    return false;
  }
  function check(b, i, depth) {
    if (b[i] !== 0) return null;
    if (depth > DEPTH) return null;   // shortcut: very deep false-three chains count as allowed; real games never get near 6
    var r = Math.floor(i / N), c = i % N, k, out = null;
    b[i] = 1;
    var lens = DIRS.map(function (d) { return run(b, r, c, d)[0]; });
    if (lens.indexOf(5) >= 0) out = null;
    else if (lens.some(function (n) { return n > 5; })) out = 'long';
    else {
      var nf = 0, f = [];
      for (k = 0; k < 4; k++) { f[k] = fours(b, r, c, DIRS[k]); nf += f[k]; }
      if (nf >= 2) out = 'four';
      else {
        var nt = 0;
        for (k = 0; k < 4 && nt < 2; k++) if (!f[k] && three(b, r, c, DIRS[k], depth)) nt++;
        if (nt >= 2) out = 'three';
      }
    }
    b[i] = 0;
    return out;
  }
  R.forbidden = function (board, i) { return check(board, i, 0); };
  // Every forbidden point for Black on this board: { point: reason }.
  R.all = function (board) {
    var out = {};
    for (var i = 0; i < N * N; i++) {
      if (board[i]) continue;
      // Only a point next to two black stones (within 2) can be forbidden: skip the rest quickly.
      var r = Math.floor(i / N), c = i % N, n = 0;
      for (var dr = -2; dr <= 2 && n < 2; dr++) for (var dc = -2; dc <= 2 && n < 2; dc++) if (cell(board, r + dr, c + dc) === 1) n++;
      if (n < 2) continue;
      var w = check(board, i, 0);
      if (w) out[i] = w;
    }
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
  else root.Renju = R;
})(typeof window !== 'undefined' ? window : globalThis);
