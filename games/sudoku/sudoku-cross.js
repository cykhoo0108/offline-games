// Sudoku Cross (v1.233.0, Linked games Phase 7, offline-apps-design/linked-games/phase7/NOTES.md P2): rows, columns,
// boxes and both long diagonals each hold 1-9. A gated mode: no daily, no Challenge. Pure logic, no DOM: the page reads
// window.SudokuCross, node require()s it. Its own solver and generator, so sudoku.js (generate, solve, the lists and every
// old code) never changes. Codes: C-12345, a seed. Do not change mulberry32 use, shuffle, solveX or generate here:
// shared C codes would build other puzzles (tests/logic-link7.test.js pins some).
(function (root) {
  'use strict';
  var Su = root.Sudoku || (typeof require === 'function' ? require('./sudoku.js') : null);
  var GIVENS = 28, MAX_SEED = 100000;
  var D1 = [], D2 = [], PEERS = [], UNITS = [];
  for (var k = 0; k < 9; k++) { D1.push(k * 10); D2.push(k * 8 + 8); }
  (function () {
    var i, j, r, c;
    for (r = 0; r < 9; r++) { var row = [], col = []; for (c = 0; c < 9; c++) { row.push(r * 9 + c); col.push(c * 9 + r); } UNITS.push(row, col); }
    for (var b = 0; b < 9; b++) { var box = []; for (j = 0; j < 9; j++) box.push((Math.floor(b / 3) * 3 + Math.floor(j / 3)) * 9 + (b % 3) * 3 + (j % 3)); UNITS.push(box); }
    UNITS.push(D1, D2);
    for (i = 0; i < 81; i++) {
      var set = {};
      UNITS.forEach(function (u) { if (u.indexOf(i) >= 0) u.forEach(function (x) { if (x !== i) set[x] = 1; }); });
      PEERS.push(Object.keys(set).map(Number));
    }
  })();
  function onDiag(i) { return D1.indexOf(i) >= 0 || D2.indexOf(i) >= 0; }
  function shuffle(a, rng) { for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rng() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  // Backtracking with the fewest-choices cell first. opts.limit: stop after this many solutions; opts.rng: random digit order
  // (to build a full grid). Returns { count, solution }.
  function solveX(grid, opts) {
    opts = opts || {};
    var g = grid.slice(), limit = opts.limit || 1, rng = opts.rng, count = 0, solution = null;
    for (var i = 0; i < 81; i++) if (g[i]) { for (var q = 0; q < PEERS[i].length; q++) if (g[PEERS[i][q]] === g[i]) return { count: 0, solution: null }; }
    function cand(i) { var m = 0x3FE, p = PEERS[i]; for (var q = 0; q < p.length; q++) m &= ~(1 << g[p[q]]); return m; }
    function search() {
      var best = -1, bm = 0, bn = 10;
      for (var i = 0; i < 81; i++) {
        if (g[i]) continue;
        var m = cand(i), n = 0;
        for (var x = m; x; x &= x - 1) n++;
        if (n === 0) return false;
        if (n < bn) { bn = n; best = i; bm = m; if (n === 1) break; }
      }
      if (best < 0) { count++; if (!solution) solution = g.slice(); return count >= limit; }
      var ds = [];
      for (var d = 1; d <= 9; d++) if (bm & (1 << d)) ds.push(d);
      if (rng) shuffle(ds, rng);
      for (var t = 0; t < ds.length; t++) { g[best] = ds[t]; if (search()) return true; }
      g[best] = 0;
      return false;
    }
    search();
    return { count: count, solution: solution };
  }
  function countX(grid, limit) { return solveX(grid, { limit: limit || 2 }).count; }
  // A full Cross grid from the seed, then cells taken out in a seeded order while the puzzle keeps one answer.
  function generate(seed) {
    var rng = Su.mulberry32((seed * 4 + 5) >>> 0);
    var full = solveX(new Array(81).fill(0), { rng: rng }).solution, puzzle = full.slice(), clues = 81;
    var order = shuffle(Array.from({ length: 81 }, function (_, i) { return i; }), rng);
    for (var k = 0; k < 81 && clues > GIVENS; k++) {
      var i = order[k], keep = puzzle[i];
      puzzle[i] = 0;
      if (countX(puzzle, 2) !== 1) puzzle[i] = keep; else clues--;
    }
    return { puzzle: puzzle, solution: full, difficulty: 'cross', clues: clues, seed: seed };
  }
  function pad(n) { var s = String(n); while (s.length < 5) s = '0' + s; return s; }
  function formatCode(seed) { return 'C-' + pad(seed); }
  // "C-48213", "c 48213", "C48213". null if not a Cross code.
  function parseCode(text) {
    var m = /^\s*C\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var seed = parseInt(m[1], 10);
    return { difficulty: 'cross', seed: seed, code: formatCode(seed) };
  }
  function fromCode(text) {
    var c = parseCode(text);
    if (!c) return null;
    var g = generate(c.seed); g.code = c.code;
    return g;
  }
  function randomCode(rnd) { return formatCode(Math.floor((rnd || Math.random)() * MAX_SEED)); }
  function isValidSolution(grid) {
    if (!grid || grid.length !== 81) return false;
    return UNITS.every(function (u) { var m = 0; u.forEach(function (i) { m |= 1 << grid[i]; }); return m === 0x3FE; });
  }
  // The units through cell i that are now right (row, column, box, and a diagonal when i is on one).
  function done(values, solution, cells) { for (var q = 0; q < cells.length; q++) if (values[cells[q]] !== solution[cells[q]]) return false; return true; }
  function completedUnits(values, solution, i) {
    var out = Su.completedUnits(values, solution, i);
    if (D1.indexOf(i) >= 0 && done(values, solution, D1)) out.push({ kind: 'diag', cells: D1 });
    if (D2.indexOf(i) >= 0 && done(values, solution, D2)) out.push({ kind: 'diag', cells: D2 });
    return out;
  }
  // Assist shading with the diagonals as units too (Sudoku.assistShade's rules).
  function assistShade(values, solution, d) {
    var sh = Su.assistShade(values, solution, d);
    [D1, D2].forEach(function (cells) {
      if (done(values, solution, cells)) cells.forEach(function (j) { sh.done[j] = true; });
      if (d && cells.some(function (j) { return values[j] === d; })) cells.forEach(function (j) { sh.zone[j] = true; });
    });
    return sh;
  }
  var X = { ID: 'sudoku.mode.cross', LABEL: 'Cross', GIVENS: GIVENS, D1: D1, D2: D2, UNITS: UNITS, onDiag: onDiag, solveX: solveX, countX: countX,
    generate: generate, formatCode: formatCode, parseCode: parseCode, fromCode: fromCode, randomCode: randomCode, isValidSolution: isValidSolution,
    completedUnits: completedUnits, assistShade: assistShade };
  if (typeof module === 'object' && module.exports) module.exports = X;
  else root.SudokuCross = X;
})(typeof window !== 'undefined' ? window : globalThis);
