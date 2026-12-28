// Pip Hatchery rules, part 1: codes, the deal, the dice pool of each round, faces, shapes and the map grid.
// Pure: no DOM, runs in node for tests and sims. Every roll comes from the code, the round and the table size only,
// so every phone with the same code sees the same dice. Design: offline-apps-design/new-ideas/dino/DESIGN.md.
(function (root) {
  'use strict';
  var D = root.HatchData;
  if (typeof module !== 'undefined' && module.exports) {
    D = require('../data/dice.js'); require('../data/beasts.js'); require('../data/keepers.js'); require('../data/maps.js'); require('../data/targets.js');
  }
  var H = { D: D, N: D.N };
  var N = D.N;
  Object.defineProperty(H, '_p', { value: {} });
  H.DIE = {}; D.DICE.forEach(function (d) { H.DIE[d.id] = d; });
  H.BEAST = {}; D.BEASTS.forEach(function (b) { H.BEAST[b.id] = b; });
  H.KEEPER = {}; D.HOME.concat(D.KEEPERS).forEach(function (k) { H.KEEPER[k.id] = k; });
  H.HOME_IDS = D.HOME.map(function (k) { return k.id; });
  H.BUILD = {}; D.BUILDS.forEach(function (b) { H.BUILD[b.id] = b; });
  H.JOB_IDS = D.JOBS.map(function (j) { return j.id; });

  // ---- seeded random (mulberry32) ----
  H.rng = function (a, b, c) {
    var t = ((a >>> 0) * 2654435761 + (b >>> 0) * 40503 + (c >>> 0) * 97 + 29) >>> 0;
    return function () {
      t = (t + 0x6d2b79f5) >>> 0;
      var r = Math.imul(t ^ (t >>> 15), 1 | t);
      r = (r + Math.imul(r ^ (r >>> 7), 61 | r)) ^ r;
      return ((r ^ (r >>> 14)) >>> 0) / 4294967296;
    };
  };
  function shuffle(a, rnd) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  H.shuffle = shuffle;

  // ---- codes: HATCH-1234 ----
  H.codeOk = function (c) { return /^HATCH-[1-9]\d{3}$/.test(String(c || '')); };
  H.cleanCode = function (s) {
    var d = String(s || '').replace(/\D/g, '').slice(-4);
    return d.length === 4 && d[0] !== '0' ? 'HATCH-' + d : null;
  };
  H.randomCode = function (rnd) { return 'HATCH-' + (1000 + Math.floor((rnd || Math.random)() * 9000)); };
  H.seedOf = function (code) { return (+String(code).slice(6) * 2654435761) >>> 0; };
  H.dateKey = function (date) {
    var d = date || new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
  // Today's code: the same on every phone that day (FNV hash, no network). Map A on even days, B on odd.
  H.dailyCode = function (day) {
    var s = (day || H.dateKey()) + 'HATCH', h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return { code: 'HATCH-' + (1000 + h % 9000), map: (+s.slice(8, 10)) % 2 ? 'B' : 'A' };
  };

  // ---- the deal: 3 Keepers, 3 Big Builds, 5 solo goals. starter: the first-game deal. ----
  H.deal = function (code, starter) {
    var rnd = H.rng(H.seedOf(code), 999, 1);
    var keepers = shuffle(D.KEEPERS.map(function (k) { return k.id; }), rnd).slice(0, 3);
    var builds = shuffle(D.BUILDS.map(function (b) { return b.id; }), rnd).slice(0, 3);
    var goals = shuffle(D.GOALS.map(function (g) { return g.id; }), rnd).slice(0, 5);
    if (starter) { keepers = D.STARTER.keepers.slice(); builds = D.STARTER.builds.slice(); }
    return { keepers: keepers, builds: builds, goals: goals };
  };

  // ---- rounds and the pool ----
  H.ROUNDS = D.SEASONS.length * D.ROUNDS;   // 6 drafts
  H.season = function (r) { return Math.floor(r / D.ROUNDS); };
  H.isParkDay = function (r) { return r % D.ROUNDS === D.ROUNDS - 1; };
  H.poolSize = function (size) { return size === 1 ? 6 : 2 * size + 1; };
  // The dice of round r for a table of size players (solo: 6): [{ d: die id, f: face index }].
  H.pool = function (seed, r, size) {
    var rnd = H.rng(seed, r + 1, size), ids = D.DICE.map(function (d) { return d.id; });
    var list;
    if (size === 1) list = shuffle(ids.slice(), rnd);
    else if (size === 2) list = shuffle(ids.slice(), rnd).slice(0, 5);
    else list = shuffle(ids.concat(shuffle(ids.slice(), rnd).slice(0, H.poolSize(size) - 6)), rnd);
    return list.map(function (id) { return { d: id, f: Math.floor(rnd() * 6) }; });
  };
  // Snake draft order of round r: the start seat turns round each round; the start seat picks first and last.
  H.order = function (r, size) {
    var s = r % size, out = [], i;
    for (i = 0; i < size; i++) out.push((s + i) % size);
    for (i = size - 1; i >= 0; i--) out.push((s + i) % size);
    return out;
  };
  // Solo: Pip's card for round r: 2 dice by place and the 2 jobs it sits on.
  H.pipCard = function (seed, r) {
    var rnd = H.rng(seed, r + 1, 77);
    var at = shuffle([0, 1, 2, 3, 4, 5], rnd).slice(0, 2), jobs = shuffle(H.JOB_IDS.slice(), rnd).slice(0, 2);
    return { at: at, jobs: jobs };
  };
  // A Trinket Stall roll: the k-th roll of season si.
  H.stallRoll = function (seed, si, k) {
    var rnd = H.rng(seed, 50 + si, 31 + k);
    return { d: D.DICE[Math.floor(rnd() * 6)].id, f: Math.floor(rnd() * 6) };
  };

  // ---- faces ----
  // 'S1/L1*1' -> { or: [{S:1}, {L:1}], d: 1 }; 'L1C1' -> { g: {L:1, C:1}, d: 0 }.
  var faceCache = {};
  function parseGoods(s) { var g = {}, re = /([A-Za-z])(\d+)/g, m; while ((m = re.exec(s))) g[m[1]] = (g[m[1]] || 0) + (+m[2]); return g; }
  H.parseFace = function (code) {
    if (faceCache[code]) return faceCache[code];
    var parts = code.split('*'), d = parts[1] ? +parts[1] : 0, f;
    if (parts[0].indexOf('/') >= 0) f = { code: code, or: parts[0].split('/').map(parseGoods), d: d };
    else f = { code: code, g: parseGoods(parts[0]), d: d };
    f.any = !!(f.g && f.g.A);
    faceCache[code] = f;
    return f;
  };
  H.face = function (die) { return H.parseFace(H.DIE[die.d].faces[die.f]); };
  H.isAttr = function (k) { return k === 'h' || k === 'w' || k === 't'; };
  // Does a face need a pick (A-or-B, or any 1 thing)?
  H.needsPick = function (f) { return !!(f.or || f.any); };
  // The goods a face gives with a pick: or -> 0 / 1; any -> a good letter (default Star).
  H.goodsOf = function (f, pick) {
    if (f.or) return f.or[pick === 1 ? 1 : 0];
    if (f.any) { var g = {}; g[D.ANY.indexOf(pick) >= 0 ? pick : 'X'] = 1; return g; }
    return f.g;
  };

  // ---- shapes ----
  H.norm = function (cells) {
    var mx = Infinity, my = Infinity;
    cells.forEach(function (p) { mx = Math.min(mx, p[0]); my = Math.min(my, p[1]); });
    return cells.map(function (p) { return [p[0] - mx, p[1] - my]; }).sort(function (a, b) { return a[1] - b[1] || a[0] - b[0]; });
  };
  H.turn = function (cells) { return H.norm(cells.map(function (p) { return [-p[1], p[0]]; })); };
  H.flip = function (cells) { return H.norm(cells.map(function (p) { return [-p[0], p[1]]; })); };
  H.shape = function (cells, rot, flip) { var c = H.norm(cells); if (flip) c = H.flip(c); for (var i = 0; i < (rot & 3); i++) c = H.turn(c); return c; };
  H.orients = function (cells) {
    var seen = {}, out = [];
    [0, 1].forEach(function (f) {
      for (var r = 0; r < 4; r++) {
        var c = H.shape(cells, r, f), k = JSON.stringify(c);
        if (!seen[k]) { seen[k] = 1; out.push({ rot: r, flip: !!f, cells: c }); }
      }
    });
    return out;
  };
  H.size = function (cells) { var w = 0, h = 0; cells.forEach(function (p) { w = Math.max(w, p[0] + 1); h = Math.max(h, p[1] + 1); }); return { w: w, h: h }; };
  H.rect = function (w, h) { var c = []; for (var y = 0; y < h; y++) for (var x = 0; x < w; x++) c.push([x, y]); return c; };
  // The shape of a thing to place: 'pen:mossmoo', 'h', 'w', 't', 'build:shell'.
  H.shapeOf = function (what) {
    if (what.indexOf('pen:') === 0) { var b = H.BEAST[what.slice(4)]; return H.rect(b.pen[0], b.pen[1]); }
    if (what.indexOf('build:') === 0) return H.BUILD[what.slice(6)].shape;
    return D.ATTR[what].shape;
  };
  H.nameOf = function (what) {
    if (what.indexOf('pen:') === 0) return H.BEAST[what.slice(4)].name + ' pen';
    if (what.indexOf('build:') === 0) return H.BUILD[what.slice(6)].name;
    return D.ATTR[what].name;
  };

  // ---- the grid: '.' empty, '#' rock or ruin, '~' stream, '=' bridge, '+' path, a number = building index ----
  H.idx = function (x, y) { return y * N + x; };
  H.xy = function (i) { return [i % N, Math.floor(i / N)]; };
  H.NB4 = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  H.NB8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]];
  H.nbs = function (i, dirs) {
    var x = i % N, y = Math.floor(i / N), out = [];
    (dirs || H.NB4).forEach(function (d) { var nx = x + d[0], ny = y + d[1]; if (nx >= 0 && ny >= 0 && nx < N && ny < N) out.push(ny * N + nx); });
    return out;
  };
  H.newGrid = function (mapId) {
    var M = D.MAPS[mapId] || D.MAPS.A, g = [], i;
    for (i = 0; i < N * N; i++) g.push('.');
    M.rocks.forEach(function (p) { g[H.idx(p[0], p[1])] = '#'; });
    M.stream.forEach(function (p) { g[H.idx(p[0], p[1])] = '~'; });
    M.bridges.forEach(function (p) { g[H.idx(p[0], p[1])] = '='; });
    D.GATE.forEach(function (p) { g[H.idx(p[0], p[1])] = 0; });
    return g;
  };
  H.isBld = function (v) { return typeof v === 'number'; };
  H.exitAt = function (i) { var p = H.xy(i); for (var k = 0; k < D.EXITS.length; k++) if (D.EXITS[k].x === p[0] && D.EXITS[k].y === p[1]) return k; return -1; };
  H.exitIdx = function (k) { return H.idx(D.EXITS[k].x, D.EXITS[k].y); };
  // A building fits: every square empty ground, and no square touches another building, not even at a corner.
  H.fitsAt = function (g, cells, ox, oy) {
    var out = [];
    for (var i = 0; i < cells.length; i++) {
      var x = cells[i][0] + ox, y = cells[i][1] + oy;
      if (x < 0 || y < 0 || x >= N || y >= N) return null;
      var k = H.idx(x, y);
      if (g[k] !== '.') return null;
      var nb = H.nbs(k, H.NB8);
      for (var j = 0; j < nb.length; j++) if (H.isBld(g[nb[j]])) return null;
      out.push(k);
    }
    return out;
  };
  // Every place a shape fits: [{ rot, flip, x, y, cells: [idx] }].
  H.spots = function (g, cells) {
    var out = [];
    H.orients(cells).forEach(function (o) {
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var c = H.fitsAt(g, o.cells, x, y);
        if (c) out.push({ rot: o.rot, flip: o.flip, x: x, y: y, cells: c });
      }
    });
    return out;
  };
  // Links of a path square: the 4 neighbours that are a path or a building.
  H.links = function (g, i) { return H.nbs(i).filter(function (k) { return g[k] === '+' || H.isBld(g[k]); }); };
  // A path may go on empty ground or a bridge, next to a path or a building, and no path square may join more than 2.
  H.canPath = function (g, i) {
    if (g[i] !== '.' && g[i] !== '=') return false;
    var l = H.links(g, i);
    if (!l.length || l.length > 2) return false;
    for (var j = 0; j < l.length; j++) if (g[l[j]] === '+' && H.links(g, l[j]).length >= 2) return false;
    return true;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = H;
  else root.Hatch = H;
})(typeof window !== 'undefined' ? window : globalThis);
