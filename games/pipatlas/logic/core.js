// Pip Atlas rules, part 1: the game code, the deal (goals and every season's cards, the same on every phone),
// shapes (turn, flip, fit, draw) and the moles the app digs in. Pure: no DOM, runs in node for tests and sims.
(function (root) {
  'use strict';
  var D = root.AtlasData || (typeof require === 'function' ? require('../data/cards.js') : null);
  var A = { D: D, N: D.N };
  var N = D.N;
  A.CARD = {}; D.CARDS.forEach(function (c) { A.CARD[c.id] = c; });
  D.MOLES.forEach(function (c) { A.CARD[c.id] = c; c.mole = true; c.time = 0; c.lands = 'm'; });
  A.GOAL = {}; D.GOALS.forEach(function (g) { A.GOAL[g.id] = g; });

  // ---- seeded random (mulberry32) ----
  A.rng = function (seed) {
    var t = seed >>> 0;
    return function () {
      t = (t + 0x6d2b79f5) >>> 0;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  };
  function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  A.shuffle = shuffle;

  // ---- game codes: ATL-1234 (4 digits, 1000-9999) ----
  A.codeOk = function (c) { return /^ATL-[1-9]\d{3}$/.test(String(c || '')); };
  A.cleanCode = function (s) {
    var d = String(s || '').replace(/\D/g, '').slice(-4);
    return d.length === 4 && d[0] !== '0' ? 'ATL-' + d : null;
  };
  A.randomCode = function (rnd) { return 'ATL-' + (1000 + Math.floor((rnd || Math.random)() * 9000)); };
  // Today's code (a daily): the same for every phone on a day, from 'YYYY-MM-DD'. Map A on even days, B on odd.
  A.dailyCode = function (day) {
    var h = 2166136261;
    for (var i = 0; i < day.length; i++) { h ^= day.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return { code: 'ATL-' + (1000 + h % 9000), map: (+day.slice(-2)) % 2 ? 'B' : 'A' };
  };
  A.seedOf = function (code) { var n = +String(code).slice(4); return (n * 2654435761) >>> 0; };

  // The deal from a code: { goals: { A: id, B: id, C: id, D: id }, seasons: [[card ids], x4] }.
  // A season's deck: the 12 shape cards, the season's new mole card and any mole card not flipped before.
  // Cards flip until their time reaches the season's time. Players' draws never change the deal.
  A.deal = function (code) {
    var rnd = A.rng(A.seedOf(code)), goals = {};
    'ABCD'.split('').forEach(function (g) {
      var list = D.GOALS.filter(function (x) { return x.g === g; });
      goals[g] = list[Math.floor(rnd() * list.length)].id;
    });
    var moles = shuffle(D.MOLES.map(function (m) { return m.id; }), rnd), wait = [], seasons = [];
    D.SEASONS.forEach(function (S, si) {
      wait.push(moles[si]);
      var deck = shuffle(D.CARDS.map(function (c) { return c.id; }).concat(wait), rnd), out = [], t = 0;
      for (var i = 0; i < deck.length && t < S.time; i++) { out.push(deck[i]); t += A.CARD[deck[i]].time; }
      wait = wait.filter(function (id) { return out.indexOf(id) < 0; });
      seasons.push(out);
    });
    return { goals: goals, seasons: seasons };
  };
  // Time used in season si after its first k cards.
  A.timeAt = function (deal, si, k) { var t = 0; for (var i = 0; i < k; i++) t += A.CARD[deal.seasons[si][i]].time; return t; };

  // ---- maps ----
  A.idx = function (x, y) { return y * N + x; };
  A.at = function (g, x, y) { return x < 0 || y < 0 || x >= N || y >= N ? null : g[y * N + x]; };
  A.newGrid = function (mapId) {
    var M = D.MAPS[mapId], g = [];
    for (var i = 0; i < N * N; i++) g.push('.');
    M.marks.forEach(function (p) { g[A.idx(p[0], p[1])] = M.mark; });
    return g;
  };
  A.isMark = function (mapId, i) { return D.MAPS[mapId].marks.some(function (p) { return A.idx(p[0], p[1]) === i; }); };
  A.stoneIdx = function (mapId) { return D.MAPS[mapId].stones.map(function (p) { return A.idx(p[0], p[1]); }); };
  A.NB = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  A.nbs = function (i) {
    var x = i % N, y = Math.floor(i / N), out = [];
    A.NB.forEach(function (d) { var nx = x + d[0], ny = y + d[1]; if (nx >= 0 && ny >= 0 && nx < N && ny < N) out.push(ny * N + nx); });
    return out;
  };

  // ---- shapes ----
  // norm: moved so the smallest x and y are 0, sorted (so two shapes compare as text).
  A.norm = function (cells) {
    var mx = Infinity, my = Infinity;
    cells.forEach(function (p) { mx = Math.min(mx, p[0]); my = Math.min(my, p[1]); });
    return cells.map(function (p) { return [p[0] - mx, p[1] - my]; }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  };
  A.turn = function (cells) { return A.norm(cells.map(function (p) { return [-p[1], p[0]]; })); };   // a quarter turn clockwise
  A.flip = function (cells) { return A.norm(cells.map(function (p) { return [-p[0], p[1]]; })); };   // mirror left-right
  // rot 0-3 quarter turns after an optional flip.
  A.shape = function (cells, rot, flip) { var c = A.norm(cells); if (flip) c = A.flip(c); for (var i = 0; i < (rot & 3); i++) c = A.turn(c); return c; };
  // The distinct ways a shape can lie (1 to 8), each { rot, flip, cells }.
  A.orients = function (cells) {
    var seen = {}, out = [];
    [0, 1].forEach(function (f) {
      for (var r = 0; r < 4; r++) {
        var c = A.shape(cells, r, f), k = JSON.stringify(c);
        if (!seen[k]) { seen[k] = 1; out.push({ rot: r, flip: !!f, cells: c }); }
      }
    });
    return out;
  };
  A.size = function (cells) { var w = 0, h = 0; cells.forEach(function (p) { w = Math.max(w, p[0] + 1); h = Math.max(h, p[1] + 1); }); return { w: w, h: h }; };
  // The cell a finger holds: the one nearest the middle of the shape.
  A.hold = function (cells) {
    var s = A.size(cells), cx = (s.w - 1) / 2, cy = (s.h - 1) / 2, best = cells[0], bd = Infinity;
    cells.forEach(function (p) { var d = Math.abs(p[0] - cx) + Math.abs(p[1] - cy); if (d < bd - 1e-9) { bd = d; best = p; } });
    return best;
  };
  // Where a shape lands when the finger is on (x, y): its hold cell there, then pushed back inside the map.
  A.anchorAt = function (cells, x, y) {
    var h = A.hold(cells), s = A.size(cells);
    return { x: Math.max(0, Math.min(N - s.w, x - h[0])), y: Math.max(0, Math.min(N - s.h, y - h[1])) };
  };
  A.cellsAt = function (cells, ox, oy) { return cells.map(function (p) { return A.idx(p[0] + ox, p[1] + oy); }); };
  // Fits: every square on the map and empty.
  A.fits = function (g, cells, ox, oy) {
    for (var i = 0; i < cells.length; i++) {
      var x = cells[i][0] + ox, y = cells[i][1] + oy;
      if (x < 0 || y < 0 || x >= N || y >= N || g[y * N + x] !== '.') return false;
    }
    return true;
  };
  // Every legal spot for a shape: [{ rot, flip, cells, x, y }].
  A.spots = function (g, cells) {
    var out = [];
    A.orients(cells).forEach(function (o) {
      var s = A.size(o.cells);
      for (var y = 0; y <= N - s.h; y++) for (var x = 0; x <= N - s.w; x++) if (A.fits(g, o.cells, x, y)) out.push({ rot: o.rot, flip: o.flip, cells: o.cells, x: x, y: y });
    });
    return out;
  };
  A.anyFit = function (g, cells) {
    return A.orients(cells).some(function (o) {
      var s = A.size(o.cells);
      for (var y = 0; y <= N - s.h; y++) for (var x = 0; x <= N - s.w; x++) if (A.fits(g, o.cells, x, y)) return true;
      return false;
    });
  };
  // What a card lets you draw on this map: its shape and lands, or (no room anywhere) 1 square of any land.
  A.option = function (g, id) {
    var c = A.CARD[id];
    if (c.mole) return { mole: true, cells: c.s, lands: 'm' };
    if (A.anyFit(g, c.s)) return { cells: c.s, lands: c.lands, coin: !!c.coin, free: false };
    return { cells: [[0, 0]], lands: D.DRAW, coin: false, free: true };
  };

  // ---- moles: the app digs them in ----
  // Walk from the card's corner: 'down' goes along each column (nearest column first), 'across' along each row.
  A.moleOrder = function (from, dir) {
    var xs = [], ys = [], out = [];
    for (var i = 0; i < N; i++) { xs.push(from[1] === 'r' ? N - 1 - i : i); ys.push(from[0] === 'b' ? N - 1 - i : i); }
    if (dir === 'down') xs.forEach(function (x) { ys.forEach(function (y) { out.push([x, y]); }); });
    else ys.forEach(function (y) { xs.forEach(function (x) { out.push([x, y]); }); });
    return out;
  };
  // Where the moles go on map g: the first spot in the walk where the shape (as printed, else turned, else flipped)
  // fits, its corner nearest the card's corner on that square. No room: 1 mole on the first empty square. None: [].
  A.moleCells = function (g, id) {
    var c = A.CARD[id], walk = A.moleOrder(c.from, c.dir), ors = A.orients(c.s);
    for (var k = 0; k < walk.length; k++) {
      for (var o = 0; o < ors.length; o++) {
        var s = A.size(ors[o].cells), ox = c.from[1] === 'r' ? walk[k][0] - s.w + 1 : walk[k][0], oy = c.from[0] === 'b' ? walk[k][1] - s.h + 1 : walk[k][1];
        if (A.fits(g, ors[o].cells, ox, oy)) return A.cellsAt(ors[o].cells, ox, oy);
      }
    }
    for (var j = 0; j < walk.length; j++) { var i = A.idx(walk[j][0], walk[j][1]); if (g[i] === '.') return [i]; }
    return [];
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.Atlas = A;
})(typeof window !== 'undefined' ? window : globalThis);
