// Spider "Red & Black" mode rules, no DOM (Linked games Phase 7.2, item spider.mode.two,
// offline-apps-design/linked-games/phase7-2/spider/NOTES.md). Same deal as Spider at 4 suits (104 cards, 10 columns,
// 5 deals), one rule changed: a run moves together, and goes home, when its colours ALTERNATE (red on black, black on
// red, down in rank), like Klondike. A card still goes on any card one rank higher. Codes: SPR-01234. No daily.
// The API matches spider.js (check, apply, replay, hint, bestMove, ...), so the page swaps one for the other.
(function (root) {
  'use strict';
  var SP = root.Spider || (typeof require === 'function' ? require('./spider.js') : null);
  var NCOL = SP.NCOL, STOCK = SP.STOCK, NS = 4, LEVEL = 'two', PREFIX = 'SPR';
  var rank = SP.rank, fits = SP.fits, clone = SP.clone;
  function red(c) { return SP.red(c, NS); }
  function suit(c) { return SP.suit(c, NS); }
  // b sits on a and they move together: one rank lower, the other colour.
  function linked(b, a) { return fits(b, a) && red(a) !== red(b); }
  function runLen(b, i) {
    var col = b.cols[i], n = col.length ? 1 : 0, up = col.length - b.down[i];
    while (n < up && linked(col[col.length - n], col[col.length - n - 1])) n++;
    return n;
  }
  function check(b, m) {
    if (!Array.isArray(m)) return 'pick';
    if (m[0] === STOCK) return !b.stock.length ? 'stock' : SP.emptyCols(b) ? 'empty' : '';
    var from = m[0], to = m[1], n = m[2] || 1;
    if (!(from >= 0 && from < NCOL) || !(to >= 0 && to < NCOL) || from === to || !(n >= 1)) return 'pick';
    var src = b.cols[from];
    if (n > src.length) return 'pick';
    if (n > src.length - b.down[from]) return 'down';
    if (n > runLen(b, from)) return 'run';
    var dst = b.cols[to];
    if (dst.length && !fits(src[src.length - n], dst[dst.length - 1])) return 'fit';
    return '';
  }
  // A full K..A in alternating colours on top of column i.
  function fullRun(b, i) {
    var col = b.cols[i], L = col.length;
    return L >= 13 && L - b.down[i] >= 13 && rank(col[L - 13]) === 13 && runLen(b, i) >= 13;
  }
  function apply(b, m) {
    var touched = [], i;
    if (m[0] === STOCK) {
      var row = b.stock.splice(0, NCOL);
      for (i = 0; i < row.length; i++) { b.cols[i].push(row[i]); touched.push(i); }
    } else {
      var n = m[2] || 1, cards = b.cols[m[0]].splice(b.cols[m[0]].length - n, n);
      Array.prototype.push.apply(b.cols[m[1]], cards);
      touched = [m[1], m[0]];
    }
    var out = { home: [], flip: [] };
    touched.forEach(function (t) {
      if (fullRun(b, t)) { b.home.push(b.cols[t].splice(b.cols[t].length - 13, 13)); out.home.push(t); }
    });
    for (i = 0; i < NCOL; i++) if (b.cols[i].length && b.down[i] >= b.cols[i].length) { b.down[i] = b.cols[i].length - 1; out.flip.push(i); }
    return out;
  }
  function won(b) { return b.home.length === 8; }
  function moves(b) {
    var out = [];
    for (var p = 0; p < NCOL; p++) {
      var src = b.cols[p];
      if (!src.length) continue;
      var run = runLen(b, p);
      for (var t = 0; t < NCOL; t++) {
        if (t === p) continue;
        var dst = b.cols[t];
        if (dst.length) {
          var need = rank(dst[dst.length - 1]) - 1;
          for (var n = 1; n <= run; n++) if (rank(src[src.length - n]) === need) { out.push([p, t, n]); break; }
        } else for (var q = run; q >= 1; q--) if (q !== src.length) out.push([p, t, q]);
      }
    }
    return out;
  }
  // How good move m is, 0 = it gains nothing (the hint). Like spider.js, with "links up" meaning the other colour.
  function worth(b, m) {
    var from = m[0], to = m[1], n = m[2], src = b.cols[from], dst = b.cols[to];
    var k = src.length - n, c = src[k], below = k > 0 ? src[k - 1] : null;
    var opens = k > 0 && k === b.down[from], clears = k === 0;
    if (!dst.length) return opens ? 50 : 0;
    var joins = linked(c, dst[dst.length - 1]);
    var t = clone(b), got = apply(t, m);
    if (got.home.length) return 100;
    if (opens) return 60 + (joins ? 5 : 0);
    var inSeq = below != null && k >= b.down[from] && fits(c, below), inRun = inSeq && linked(c, below);
    if (clears) return joins ? 45 : 40;
    if (joins && !inRun) return 30 + n;
    if (!inSeq) return 15;
    return 0;
  }
  function hint(b) {
    var list = moves(b), best = null, bw = 0;
    for (var i = 0; i < list.length; i++) { var w = worth(b, list[i]); if (w > bw) { bw = w; best = list[i]; } }
    if (best) return best;
    return check(b, [STOCK]) ? null : [STOCK];
  }
  // Where a tapped card goes: onto the other colour one rank higher (the longest run there first), then any
  // card one rank higher, then an empty column (not a whole column with nothing face down).
  function bestMove(b, p, k) {
    var src = b.cols[p];
    if (!(p >= 0 && p < NCOL) || k < 0 || k >= src.length) return null;
    var n = src.length - k, c = src[k], t, best = null, score = -1;
    if (k < b.down[p] || n > runLen(b, p)) return null;
    for (t = 0; t < NCOL; t++) {
      if (t === p || !b.cols[t].length || check(b, [p, t, n])) continue;
      var top = b.cols[t][b.cols[t].length - 1], s = (linked(c, top) ? 100 : 0) + runLen(b, t);
      if (s > score) { score = s; best = t; }
    }
    if (best != null) return [p, best, n];
    if (k > 0) for (t = 0; t < NCOL; t++) if (t !== p && !b.cols[t].length) return [p, t, n];
    return null;
  }
  function stuck(b) { return !won(b) && !moves(b).length && check(b, [STOCK]) !== ''; }

  // ---- codes: SPR-01234 (also "R-1234", "spr 7"); a bare number counts as this mode's code ----
  function formatCode(seed) { var s = String(seed); while (s.length < 5) s = '0' + s; return PREFIX + '-' + s; }
  function parseCode(text) {
    var m = /^\s*(?:SP\s*R|R)\s*[-\s#]?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text)) ||
      /^\s*#?(\d{1,5})\s*$/.exec(String(text == null ? '' : text));
    if (!m) return null;
    var seed = parseInt(m[1], 10);
    return { ns: NS, mode: LEVEL, seed: seed, code: formatCode(seed) };
  }
  function isCode(text) { return /^\s*(?:SP\s*R|R)\s*[-\s#]?\s*\d{1,5}\s*$/i.test(String(text == null ? '' : text)); }
  function dealFor(seed) { return SP.deal(SP.shuffle(SP.mulberry32((seed * 2654435761 + 104729) >>> 0)), NS); }
  function fromCode(text) {
    var c = parseCode(text);
    return c ? { code: c.code, ns: NS, mode: LEVEL, seed: c.seed, board: dealFor(c.seed) } : null;
  }
  function randomCode(rnd) { return formatCode(Math.floor((rnd || Math.random)() * SP.MAX_SEED)); }
  function replay(d, list) {
    var b = clone(d.board), ok = 0, auto = [];
    for (var k = 0; k < (list || []).length; k++) {
      if (check(b, list[k])) break;
      auto.push(apply(b, list[k]));
      ok++;
    }
    return { board: b, ok: ok, auto: auto, won: won(b) };
  }

  var M = {
    NCOL: NCOL, STOCK: STOCK, NS: NS, LEVEL: LEVEL, PREFIX: PREFIX, RANKS: SP.RANKS, SUITS: SP.SUITS,
    rank: rank, suit: suit, red: red, fits: fits, linked: linked, runLen: runLen, emptyCols: SP.emptyCols, check: check,
    fullRun: fullRun, apply: apply, won: won, moves: moves, worth: worth, hint: hint, bestMove: bestMove, stuck: stuck,
    formatCode: formatCode, parseCode: parseCode, isCode: isCode, dealFor: dealFor, fromCode: fromCode,
    randomCode: randomCode, points: SP.points, replay: replay, clone: clone
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else root.SpiderMode = M;
})(typeof window !== 'undefined' ? window : globalThis);
