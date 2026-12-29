// Pip Picnic rules. Pure logic (no DOM), loaded by the page and by tests/logic-pippicnic.test.js.
// A level is a picture of rows; '.' is empty, a letter is a pixel of that colour. Tap a colour: its ants come in
// from the picnic cloth around the picture and eat every pixel of that colour they can reach, walking through
// empty cells and their own colour only. Each colour has a set number of swarms (usually 1). A tap that can reach
// nothing is refused and costs no swarm. Win: every pixel eaten. Stuck: pixels are left and no tap can eat any.
(function (root) {
  'use strict';
  var P = {};

  P.parse = function (level) {
    var rows = level.rows, h = rows.length, w = rows[0].length, cells = [];
    for (var y = 0; y < h; y++) {
      if (rows[y].length !== w) throw new Error('row ' + y + ' of ' + (level.id || '?') + ' is ' + rows[y].length + ' wide');
      for (var x = 0; x < w; x++) cells.push(rows[y][x] === '.' ? '' : rows[y][x]);
    }
    return { w: w, h: h, cells: cells };
  };

  // The colours of a level with pixel counts: level.order when given, else the order they first appear.
  P.colours = function (level) {
    var b = P.parse(level), seen = {}, out = [];
    b.cells.forEach(function (c) {
      if (!c) return;
      if (!seen[c]) { seen[c] = { key: c, n: 0 }; out.push(seen[c]); }
      seen[c].n++;
    });
    if (level.order) out.sort(function (a, z) { return level.order.indexOf(a.key) - level.order.indexOf(z.key); });
    return out;
  };

  P.newGame = function (level) {
    var b = P.parse(level), swarms = {};
    P.colours(level).forEach(function (c) { swarms[c.key] = (level.swarms && level.swarms[c.key]) || 1; });
    return { w: b.w, h: b.h, cells: b.cells, swarms: swarms, taps: [], eaten: 0, total: b.cells.filter(Boolean).length };
  };

  P.clone = function (s) {
    var sw = {};
    Object.keys(s.swarms).forEach(function (k) { sw[k] = s.swarms[k]; });
    return { w: s.w, h: s.h, cells: s.cells.slice(), swarms: sw, taps: s.taps.slice(), eaten: s.eaten, total: s.total };
  };

  // Every pixel of colour c the ants can reach now, in the order they reach it: { i: picture cell, d: steps,
  // r: its rim-grid cell }. The list also carries prev (rim-grid parent of each cell, for P.path) and start.
  // The walk starts on the cloth (a 1-cell rim round the picture) at the nest: rim cell `from` (index in the
  // (w+2) x (h+2) rim grid), by default under the middle of the bottom edge.
  P.reach = function (s, c, from) {
    var w = s.w, h = s.h, W = w + 2, H = h + 2, dist = [], prev = [], q = [], out = [];
    for (var z = 0; z < W * H; z++) { dist.push(-1); prev.push(-1); }
    function open(X, Y) {
      if (X < 0 || Y < 0 || X >= W || Y >= H) return false;
      if (X === 0 || Y === 0 || X === W - 1 || Y === H - 1) return true;
      var v = s.cells[(Y - 1) * w + (X - 1)];
      return v === '' || v === c;
    }
    var start = from == null ? (H - 1) * W + Math.floor(W / 2) : from;
    dist[start] = 0; q.push(start);
    for (var i = 0; i < q.length; i++) {
      var p = q[i], X = p % W, Y = (p - X) / W, d = dist[p];
      if (X > 0 && Y > 0 && X < W - 1 && Y < H - 1) {
        var k = (Y - 1) * w + (X - 1);
        if (s.cells[k] === c) out.push({ i: k, d: d, r: p });
      }
      var nb = [X + 1, Y, X - 1, Y, X, Y + 1, X, Y - 1];
      for (var j = 0; j < 8; j += 2) {
        var nx = nb[j], ny = nb[j + 1];
        if (open(nx, ny) && dist[ny * W + nx] < 0) { dist[ny * W + nx] = d + 1; prev[ny * W + nx] = p; q.push(ny * W + nx); }
      }
    }
    out.prev = prev; out.start = start;
    return out;
  };

  // The walk from the nest to rim-grid cell r: a list of rim-grid cells, nest first (prev from P.reach).
  P.path = function (prev, r) {
    var out = [];
    for (var p = r; p >= 0; p = prev[p]) out.push(p);
    return out.reverse();
  };

  // The rim cell index for nest n of count, spread along the bottom edge (the nests sit under the picture).
  P.nestCell = function (s, n, count) {
    var W = s.w + 2, H = s.h + 2, x = Math.round((n + 0.5) * W / count - 0.5);
    return (H - 1) * W + Math.max(0, Math.min(W - 1, x));
  };

  P.left = function (s, c) {
    var n = 0;
    for (var i = 0; i < s.cells.length; i++) if (s.cells[i] === c) n++;
    return n;
  };

  // Can colour c be tapped now? 'ok', 'gone' (no pixel left), 'none' (no swarm left) or 'blocked' (none in reach).
  P.canTap = function (s, c) {
    if (!(c in s.swarms)) return 'none';
    if (!P.left(s, c)) return 'gone';
    if (s.swarms[c] <= 0) return 'none';
    return P.reach(s, c).length ? 'ok' : 'blocked';
  };

  // Tap colour c. Returns { ok, why, eaten: [{i, d}], left (pixels of c still there), state }. Never changes s.
  P.tap = function (s, c, from) {
    var why = P.canTap(s, c);
    if (why !== 'ok') return { ok: false, why: why, eaten: [], left: P.left(s, c), state: s };
    var n = P.clone(s), eaten = P.reach(s, c, from);
    eaten.forEach(function (e) { n.cells[e.i] = ''; });
    n.swarms[c]--; n.taps.push(c); n.eaten += eaten.length;
    return { ok: true, why: 'ok', eaten: eaten, left: P.left(n, c), state: n };
  };

  P.won = function (s) { return s.eaten === s.total; };
  P.moves = function (s) { return Object.keys(s.swarms).filter(function (c) { return P.canTap(s, c) === 'ok'; }); };
  P.stuck = function (s) { return !P.won(s) && P.moves(s).length === 0; };
  // Lost: the board can never be cleared (crumbs are stranded, or no tap can eat anything).
  P.lost = function (s) { return !P.won(s) && (P.stranded(s).length > 0 || P.moves(s).length === 0); };
  // Colours with pixels left and no swarm: the crumbs that can never be eaten.
  P.stranded = function (s) {
    return Object.keys(s.swarms).filter(function (c) { return s.swarms[c] <= 0 && P.left(s, c) > 0; });
  };

  // Solver: every tap order (refused taps are not moves), stopping at a loss. Returns { wins, losses } (tap orders).
  P.solve = function (level, cap) {
    var wins = [], losses = [], max = cap || 20000;
    (function go(s) {
      if (wins.length + losses.length >= max) return;
      if (P.won(s)) { wins.push(s.taps.slice()); return; }
      if (P.lost(s)) { losses.push(s.taps.slice()); return; }
      P.moves(s).forEach(function (c) { go(P.tap(s, c).state); });
    })(P.newGame(level));
    return { wins: wins, losses: losses };
  };

  // The first tap of a winning order from s, or null when none wins.
  P.hint = function (s) {
    function wins(t) {
      if (P.won(t)) return true;
      if (P.lost(t)) return false;
      return P.moves(t).some(function (c) { return wins(P.tap(t, c).state); });
    }
    var m = P.moves(s);
    for (var i = 0; i < m.length; i++) if (wins(P.tap(s, m[i]).state)) return m[i];
    return null;
  };

  // A casual player: taps any colour that is not refused, at random. Share of n seeded games won.
  P.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  P.randomWinRate = function (level, n, seed) {
    var r = P.rng(seed || 1), won = 0;
    for (var k = 0; k < n; k++) {
      var s = P.newGame(level);
      while (!P.won(s) && !P.lost(s)) { var m = P.moves(s); s = P.tap(s, m[Math.floor(r() * m.length)]).state; }
      if (P.won(s)) won++;
    }
    return won / n;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.Picnic = P;
})(typeof window !== 'undefined' ? window : globalThis);
