// Spider rule probes for tools/spider-sim.js (dev-only, not shipped). Linked games Phase 7.2: the mode ideas side by side.
// alt: a run in ALTERNATING colours moves together and goes home (the shipped Red & Black mode is games/spider/spider-mode.js).
// A board: { ns, ncol, colour, cols, down, stock, home, cells: [card or -1] }.
// colour: a run of one COLOUR (red or black, down in rank) moves together; a run home must still be one suit.
// cells: free cells, one card each. Moves: [from, to, n]; piles 0..ncol-1, cells CELL+i; [STOCK] deals one row.
(function (root) {
  'use strict';
  var SP = root.Spider || (typeof require === 'function' ? require('../games/spider/spider.js') : null);
  var STOCK = 99, CELL = 20;
  var rank = SP.rank, suit = SP.suit;
  function red(c, ns) { return SP.red(c, 4) ? 1 : 0; }   // colour is fixed by the card's 4-suit look

  // opts: { ns, ncol, cells, colour }. Deal: each column gets deal/ncol cards (rest of 54 to the first ones).
  function make(deck, o) {
    var ncol = o.ncol || 10, n0 = o.first || (ncol === 10 ? 54 : ncol * 6);
    var b = { ns: o.ns || 4, ncol: ncol, colour: !!o.colour, alt: !!o.alt, cols: [], down: [], stock: deck.slice(n0), home: [], cells: [] };
    for (var i = 0; i < ncol; i++) { b.cols.push([]); b.down.push(0); }
    for (var k = 0; k < n0; k++) b.cols[k % ncol].push(deck[k]);
    for (i = 0; i < ncol; i++) b.down[i] = b.cols[i].length - 1;
    for (i = 0; i < (o.cells || 0); i++) b.cells.push(-1);
    return b;
  }
  function clone(b) {
    return { ns: b.ns, ncol: b.ncol, colour: b.colour, alt: b.alt, cols: b.cols.map(function (c) { return c.slice(); }), down: b.down.slice(),
      stock: b.stock.slice(), home: b.home.slice(), cells: b.cells.slice() };
  }
  function fits(c, onto) { return rank(onto) === rank(c) + 1; }
  function same(b, x, y) { return b.alt ? red(x) !== red(y) : b.colour ? red(x, b.ns) === red(y, b.ns) : suit(x, b.ns) === suit(y, b.ns); }
  function linked(b, lo, hi) { return fits(lo, hi) && same(b, lo, hi); }
  function runLen(b, i) {
    var col = b.cols[i], n = col.length ? 1 : 0, up = col.length - b.down[i];
    while (n < up && linked(b, col[col.length - n], col[col.length - n - 1])) n++;
    return n;
  }
  function emptyCols(b) { var n = 0; for (var i = 0; i < b.ncol; i++) if (!b.cols[i].length) n++; return n; }
  function isCell(b, x) { return x >= CELL && x < CELL + b.cells.length; }
  function topOf(b, x) {
    if (isCell(b, x)) { var v = b.cells[x - CELL]; return v < 0 ? null : v; }
    var col = b.cols[x]; return col && col.length ? col[col.length - 1] : null;
  }
  function check(b, m) {
    if (!Array.isArray(m)) return 'pick';
    if (m[0] === STOCK) return !b.stock.length ? 'stock' : emptyCols(b) ? 'empty' : '';
    var from = m[0], to = m[1], n = m[2] || 1;
    var okP = function (x) { return (x >= 0 && x < b.ncol) || isCell(b, x); };
    if (!okP(from) || !okP(to) || from === to || !(n >= 1)) return 'pick';
    var c;
    if (isCell(b, from)) { if (n !== 1 || b.cells[from - CELL] < 0) return 'pick'; c = b.cells[from - CELL]; }
    else {
      var src = b.cols[from];
      if (n > src.length) return 'pick';
      if (n > src.length - b.down[from]) return 'down';
      if (n > runLen(b, from)) return 'run';
      c = src[src.length - n];
    }
    if (isCell(b, to)) return n !== 1 ? 'cell1' : b.cells[to - CELL] >= 0 ? 'full' : '';
    var dst = b.cols[to];
    if (dst.length && !fits(c, dst[dst.length - 1])) return 'fit';
    return '';
  }
  // K..A of one suit on top of column i, all face up.
  function fullRun(b, i) {
    var col = b.cols[i], L = col.length;
    if (L < 13 || L - b.down[i] < 13 || rank(col[L - 13]) !== 13) return false;
    for (var k = L - 12; k < L; k++) if (!fits(col[k], col[k - 1]) || (b.alt ? !same(b, col[k], col[k - 1]) : suit(col[k], b.ns) !== suit(col[k - 1], b.ns))) return false;
    return true;
  }
  function apply(b, m) {
    var touched = [], i;
    if (m[0] === STOCK) {
      var row = b.stock.splice(0, b.ncol);
      for (i = 0; i < row.length; i++) { b.cols[i].push(row[i]); touched.push(i); }
    } else {
      var n = m[2] || 1, cards;
      if (isCell(b, m[0])) { cards = [b.cells[m[0] - CELL]]; b.cells[m[0] - CELL] = -1; }
      else cards = b.cols[m[0]].splice(b.cols[m[0]].length - n, n);
      if (isCell(b, m[1])) b.cells[m[1] - CELL] = cards[0];
      else { Array.prototype.push.apply(b.cols[m[1]], cards); touched.push(m[1]); }
      if (!isCell(b, m[0])) touched.push(m[0]);
    }
    var out = { home: [], flip: [] };
    touched.forEach(function (t) {
      if (fullRun(b, t)) { b.home.push(b.cols[t].splice(b.cols[t].length - 13, 13)); out.home.push(t); }
    });
    for (i = 0; i < b.ncol; i++) if (b.cols[i].length && b.down[i] >= b.cols[i].length) { b.down[i] = b.cols[i].length - 1; out.flip.push(i); }
    return out;
  }
  function won(b) { return b.home.length === 8; }
  function moves(b) {
    var out = [], p, t, nc = b.ncol;
    for (p = 0; p < nc; p++) {
      var src = b.cols[p];
      if (!src.length) continue;
      var run = runLen(b, p);
      for (t = 0; t < nc; t++) {
        if (t === p) continue;
        var dst = b.cols[t];
        if (dst.length) {
          var need = rank(dst[dst.length - 1]) - 1;
          for (var n = 1; n <= run; n++) if (rank(src[src.length - n]) === need) { out.push([p, t, n]); break; }
        } else for (var q = run; q >= 1; q--) if (q !== src.length) out.push([p, t, q]);
      }
      var fc = b.cells.indexOf(-1);
      if (fc >= 0) out.push([p, CELL + fc, 1]);
    }
    for (var ci = 0; ci < b.cells.length; ci++) {
      var c = b.cells[ci];
      if (c < 0) continue;
      for (t = 0; t < nc; t++) if (!b.cols[t].length || fits(c, b.cols[t][b.cols[t].length - 1])) out.push([CELL + ci, t, 1]);
    }
    return out;
  }
  // How good a move is for a player, 0 = it gains nothing.
  function worth(b, m) {
    var from = m[0], to = m[1], n = m[2];
    if (isCell(b, from)) {
      var cc = b.cells[from - CELL], d = b.cols[to];
      if (!d.length) return 0;
      var t0 = clone(b), g0 = apply(t0, m);
      if (g0.home.length) return 100;
      return suit(d[d.length - 1], b.ns) === suit(cc, b.ns) ? 48 : same(b, d[d.length - 1], cc) ? 44 : 35;
    }
    var src = b.cols[from], k = src.length - n, c = src[k], below = k > 0 ? src[k - 1] : null;
    var opens = k > 0 && k === b.down[from], clears = k === 0;
    if (isCell(b, to)) return opens ? 42 : clears ? 25 : 0;
    var dst = b.cols[to];
    var sameDst = dst.length && same(b, dst[dst.length - 1], c);
    if (!dst.length) return opens ? 50 : 0;
    var t = clone(b), got = apply(t, m);
    if (got.home.length) return 100;
    if (opens) return 60 + (sameDst ? 5 : 0);
    var inSeq = below != null && k >= b.down[from] && fits(c, below);
    var inSame = inSeq && same(b, below, c), inSuit = inSeq && suit(below, b.ns) === suit(c, b.ns);
    var suitDst = b.colour && dst.length && suit(dst[dst.length - 1], b.ns) === suit(c, b.ns);
    if (clears) return sameDst ? 45 : 40;
    if (suitDst && !inSuit) return 32 + n;          // a colour run split toward one suit
    if (sameDst && !inSame) return 30 + n;
    if (!inSeq) return 15;
    return 0;
  }
  function key(b) {
    return b.stock.length + '|' + b.cells.slice().sort().join(',') + '|' + b.cols.map(function (c, i) { return b.down[i] + ':' + c.join(','); }).join('|');
  }

  var T = { STOCK: STOCK, CELL: CELL, make: make, clone: clone, fits: fits, same: same, linked: linked, runLen: runLen,
    emptyCols: emptyCols, isCell: isCell, topOf: topOf, check: check, fullRun: fullRun, apply: apply, won: won, moves: moves,
    worth: worth, key: key, red: red };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else root.SpiderProbe = T;
})(typeof window !== 'undefined' ? window : globalThis);
