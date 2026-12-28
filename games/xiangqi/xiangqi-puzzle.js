// Chinese Chess puzzles: the puzzle rules. Pure logic (no DOM, no storage), loaded by puzzles.html and by
// tests/logic-xiangqi-puzzles.test.js. Every answer was worked out at build time (tools/xiangqi-puzzles.js), so a
// move is checked against the stored tree; the phone never searches, except "does this move mate now?".
// A puzzle: { id, g: 'm1' | 'm2' | 'm3' | 'm45' | 'def' | 'old', n, tier: 'e' | 'm' | 'h', fen, ok, src, ... }.
//   Mate: ok = { move: 0 (mates now) | [reply, ok] }, main line first. Defend: ok = { move: reply }, k = threat depth.
// You are always Red, at the bottom: the tool turns a Black-to-move puzzle round.
(function (root) {
  'use strict';
  var X = root.Xiangqi || (typeof require === 'function' ? require('./xiangqi.js') : null);
  var FILES = 'abcdefghi';
  var XP = {};

  XP.GROUPS = [
    { id: 'm1', name: 'Mate in 1', sub: 'Easy \u00b7 one move mates', glyph: '1' },
    { id: 'm2', name: 'Mate in 2', sub: 'Easy and Medium', glyph: '2' },
    { id: 'm3', name: 'Mate in 3', sub: 'Medium and Hard', glyph: '3' },
    { id: 'm45', name: 'Mate in 4-5', sub: 'Hard \u00b7 long checks', glyph: '4-5' },
    { id: 'def', name: 'Defend', sub: 'Stop their mate', glyph: 'def' },
    { id: 'old', name: 'Old books', sub: 'Classic mates, 1570 on', glyph: 'book' }
  ];
  XP.TIER = { e: 'Easy', m: 'Medium', h: 'Hard' };

  // 'h2' <-> board index (row 0 = Black's back rank, rank 0 = Red's).
  function idx(s) { return (9 - +s[1]) * 9 + FILES.indexOf(s[0]); }
  function sq(i) { return FILES[i % 9] + (9 - Math.floor(i / 9)); }
  XP.idx = idx; XP.sq = sq;
  XP.mv = function (s) { return [idx(s.slice(0, 2)), idx(s.slice(2, 4))]; };
  XP.str = function (f, t) { return sq(f) + sq(t); };

  // Is this a position a real game can have? Generals in their palaces and not facing, advisors and elephants on
  // their own points, soldiers never behind their start, the side not to move not in check.
  XP.valid = function (board, turn) {
    var n = { K: 0, k: 0 }, ok = true;
    board.forEach(function (p, i) {
      if (!p) return;
      var r = Math.floor(i / 9), c = i % 9, red = p === p.toUpperCase(), t = p.toLowerCase(), rr = red ? 9 - r : r;   // rr: rows from its own edge
      if (t === 'k') { n[p]++; if (c < 3 || c > 5 || rr > 2) ok = false; }
      if (t === 'a' && !((rr === 0 || rr === 2) && (c === 3 || c === 5) || rr === 1 && c === 4)) ok = false;
      if (t === 'b' && !((rr === 0 || rr === 4) && (c === 2 || c === 6) || rr === 2 && (c === 0 || c === 4 || c === 8))) ok = false;
      if (t === 'p' && (rr < 3 || rr < 5 && c % 2)) ok = false;
    });
    if (n.K !== 1 || n.k !== 1) return false;
    if (!ok || X.generalsFace(board)) return false;
    return !X.inCheck(board, turn === 'r' ? 'b' : 'r');
  };
  // Black to move: turn the board round and swap the colours, so Red is to move at the bottom.
  XP.turnRound = function (board) {
    var out = [];
    for (var i = 0; i < 90; i++) {
      var p = board[89 - i];
      out.push(p ? (p === p.toUpperCase() ? p.toLowerCase() : p.toUpperCase()) : '');
    }
    return out;
  };

  XP.goal = function (pz) {
    if (pz.g === 'def') return 'Black threatens mate' + (pz.k > 1 ? ' in ' + pz.k : '') + '. Find the safe move.';
    return 'Red to move. Mate in ' + pz.n + '.';
  };
  // Your moves in the main line (for Moves left).
  XP.length = function (pz) { return pz.g === 'def' ? 1 : pz.n; };
  // The main line from a node: [your move, their reply, ...] (the first key at each node).
  XP.line = function (pz, node) {
    var out = [];
    node = node || pz.ok;
    if (pz.g === 'def') { var k0 = Object.keys(node)[0]; return [k0, node[k0]]; }
    while (node) {
      var k = Object.keys(node)[0];
      if (!k) break;
      out.push(k);
      var v = node[k];
      if (!v) break;
      out.push(v[0]);
      node = v[1];
    }
    return out;
  };

  // ---- one puzzle being played ----
  XP.start = function (pz) {
    return { pz: pz, st: X.create(pz.fen), node: pz.ok, left: XP.length(pz), wrong: 0, hints: 0, shown: false, done: false };
  };
  function matesNow(st) { return !!st.result && st.result.winner === 'r'; }
  // Your move f -> t. Returns { ok: false } for an illegal move, else
  //   { good: true, reply: [f, t] | null, solved } or { good: false } (a wrong move, played on the board: the page
  //   lets the computer answer, then takes both back with XP.back).
  XP.play = function (s, f, t) {
    if (s.done || s.st.turn !== 'r' || !X.move(s.st, f, t)) return { ok: false };
    var ms = XP.str(f, t), node = s.node, v = node ? node[ms] : undefined;
    if (s.pz.g === 'def') {
      if (v === undefined) return wrong(s);
      s.left = 0;
      var rp = XP.mv(v);
      return { ok: true, good: true, reply: rp, solved: true };
    }
    if (matesNow(s.st)) { s.left = 0; s.done = true; return { ok: true, good: true, reply: null, solved: true }; }
    if (v === undefined || v === 0) return wrong(s);   // 0 would have mated: not reached
    s.left--;
    s.node = v[1];
    return { ok: true, good: true, reply: XP.mv(v[0]), solved: false };
  };
  function wrong(s) { s.wrong++; return { ok: true, good: false }; }
  // Plays their stored reply (after a good move).
  XP.reply = function (s, m) {
    X.move(s.st, m[0], m[1]);
    if (s.pz.g === 'def') s.done = true;
    return s.st.result;
  };
  // Takes back moves to `count` moves from the start (a wrong move and the computer's answer).
  XP.back = function (s, count) { while (s.st.moves.length > count) X.undo(s.st); };
  // Hint 1: the piece; hint 2: the piece and its point. Each costs a star.
  XP.hint = function (s) {
    var k = s.node && Object.keys(s.node)[0];
    if (!k || s.done) return null;
    s.hints = Math.min(2, s.hints + 1);
    var m = XP.mv(k);
    return { f: m[0], t: s.hints > 1 ? m[1] : -1, level: s.hints };
  };
  XP.canShow = function (s) { return s.wrong >= 3 && !s.done; };
  // Show answer: the moves left, from where you stand. The puzzle then counts as solved with 0 stars.
  XP.answer = function (s) { s.shown = true; return XP.line(s.pz, s.node); };
  // Retry: back to the start. Wrong moves and hints already used still count (no farming).
  XP.retry = function (s) {
    var keep = { wrong: s.wrong, hints: s.hints, shown: s.shown };
    var n = XP.start(s.pz);
    n.wrong = keep.wrong; n.hints = keep.hints; n.shown = keep.shown;
    return n;
  };
  // 3 = no wrong move, no hint; 2 = one wrong move or one hint; 1 = any other way; 0 = Show answer.
  XP.stars = function (s) {
    if (s.shown) return 0;
    return Math.max(1, 3 - (s.wrong ? 1 : 0) - s.hints);
  };

  // ---- the daily puzzle: same on every phone, no network ----
  // Day number since 2027-01-01 (local date); the tier by weekday (Monday easier, the weekend harder), then that
  // tier's own fixed shuffled order (seeded), never a Mate in 1.
  var DAY0 = Date.UTC(2027, 0, 1), BY_DAY = ['h', 'e', 'e', 'm', 'm', 'm', 'h'];
  function dayNum(d) { return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - DAY0) / 864e5); }
  function shuffled(list, seed) {
    var a = list.slice(), h = seed >>> 0;
    for (var i = a.length - 1; i > 0; i--) {
      h = (Math.imul(h ^ (h >>> 15), 2246822507) + 0x9e3779b9) >>> 0;
      var j = h % (i + 1), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  XP.daily = function (list, d) {
    var tier = BY_DAY[d.getDay()], pool = list.filter(function (p) { return p.g !== 'm1' && p.tier === tier; });
    if (!pool.length) pool = list.filter(function (p) { return p.g !== 'm1'; });
    pool = shuffled(pool, 7919 + tier.charCodeAt(0));
    var n = dayNum(d), k = ((n % pool.length) + pool.length) % pool.length;
    return pool[k];
  };
  XP.dayKey = function (d) { var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };

  // ---- the save, og.xiangqi.puzzles: { v: 1, best: { id: stars }, streak, bestStreak, last: day, days: { day: id } } ----
  XP.clean = function (o, ids) {
    var s = { v: 1, best: {}, streak: 0, bestStreak: 0, last: '' };
    if (!o || typeof o !== 'object') return s;
    var b = o.best && typeof o.best === 'object' ? o.best : {};
    Object.keys(b).forEach(function (k) {
      var v = Math.floor(+b[k]);
      if ((!ids || ids[k]) && v >= 0 && v <= 3) s.best[k] = v;
    });
    s.streak = Math.max(0, Math.min(9999, Math.floor(+o.streak) || 0));
    s.bestStreak = Math.max(s.streak, Math.min(9999, Math.floor(+o.bestStreak) || 0));
    s.last = /^\d{4}-\d\d-\d\d$/.test(o.last) ? o.last : '';
    return s;
  };
  // A puzzle is solved: keep the best stars. daily: today's key when it was the daily puzzle (the streak).
  XP.solve = function (save, id, stars, daily, yesterday) {
    var had = save.best[id];
    if (had === undefined || stars > had) save.best[id] = stars;
    if (daily && save.last !== daily) {
      save.streak = save.last === yesterday ? save.streak + 1 : 1;
      save.last = daily;
      if (save.streak > save.bestStreak) save.bestStreak = save.streak;
    }
    return save;
  };
  // The streak shown today: still alive if the last daily was today or yesterday.
  XP.streakNow = function (save, today, yesterday) { return save.last === today || save.last === yesterday ? save.streak : 0; };
  XP.totals = function (save, list) {
    var out = { solved: 0, stars: 0, by: {} };
    XP.GROUPS.forEach(function (g) { out.by[g.id] = { of: 0, done: 0, stars: 0 }; });
    list.forEach(function (p) {
      var b = out.by[p.g], v = save.best[p.id];
      if (!b) return;
      b.of++;
      if (v !== undefined) { b.done++; b.stars += v; out.solved++; out.stars += v; }
    });
    return out;
  };
  // Next in order: the first unsolved puzzle after this one in its group, else the next one.
  XP.next = function (list, pz, save) {
    var g = list.filter(function (p) { return p.g === pz.g; }), i = g.indexOf(pz);
    for (var k = 1; k <= g.length; k++) { var q = g[(i + k) % g.length]; if (save.best[q.id] === undefined) return q; }
    return g[(i + 1) % g.length];
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = XP;
  else root.XiangqiPuzzle = XP;
})(typeof window !== 'undefined' ? window : globalThis);
