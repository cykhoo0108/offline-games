// Chess puzzles: the puzzle rules. Pure logic (no DOM, no storage), loaded by puzzles.html and by
// tests/logic-chess-puzzles.test.js. Every answer was worked out at build time (tools/chess-puzzles.js), so a move is
// checked against the stored tree; the phone never searches, except "does this move mate now?" (the game's own rules).
// A puzzle: { id, g: 'm1' | 'm2' | 'm3' | 'm45' | 'def', n, k, tier: 'e' | 'm' | 'h', fen, ok, src, pat, part }.
//   Mate: ok = { token: 0 (mates now) | [reply, ok] }, main line first. Stop the mate: ok = { safe move: reply }.
// Tokens are the game's own: 'e2e4', 'e7e8q', 'O-O'. You play the side to move; the page turns the board for Black.
(function (root) {
  'use strict';
  var C = root.Chess || (typeof require === 'function' ? require('./chess.js') : null);
  var CP = {};

  CP.GROUPS = [
    { id: 'm1', name: 'Mate in 1', sub: 'Easy \u00b7 one move mates', glyph: '1' },
    { id: 'm2', name: 'Mate in 2', sub: 'Easy and Medium', glyph: '2' },
    { id: 'm3', name: 'Mate in 3', sub: 'Medium and Hard', glyph: '3' },
    { id: 'm45', name: 'Mate in 4-5', sub: 'Hard \u00b7 long lines', glyph: '4-5' },
    { id: 'def', name: 'Stop the mate', sub: 'Find the one safe move', glyph: 'def' }
  ];
  CP.TIER = { e: 'Easy', m: 'Medium', h: 'Hard' };
  // Mate in 1 kinds (chess-mate.js pattern), shown on the solved card.
  CP.PATTERNS = {
    promo: 'Promotion mate', castle: 'Castling mate', ep: 'En passant mate', double: 'Double check',
    disc: 'Discovered mate', smother: 'Smothered mate', back: 'Back-rank mate', ladder: 'Two heavy pieces',
    bn: 'Bishop and knight', bb: 'Two bishops', qk: 'Queen and king', queen: 'Queen mate', rook: 'Rook mate',
    bishop: 'Bishop mate', knight: 'Knight mate', pawn: 'Pawn mate'
  };

  CP.side = function (pz) { return pz.fen.split(' ')[1] === 'b' ? 'b' : 'w'; };
  CP.SIDE = { w: 'White', b: 'Black' };
  CP.goal = function (pz) {
    var me = CP.SIDE[CP.side(pz)], them = CP.SIDE[CP.side(pz) === 'w' ? 'b' : 'w'];
    if (pz.g === 'def') return them + ' threatens mate' + (pz.k > 1 ? ' in ' + pz.k : '') + '. Find the safe move.';
    return me + ' to move. Mate in ' + pz.n + '.';
  };
  // Your moves in the main line (for Moves left).
  CP.length = function (pz) { return pz.g === 'def' ? 1 : pz.n; };
  // The main line from a node: [your move, their reply, ...] (the first key at each node).
  CP.line = function (pz, node) {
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
  // A token's squares in this game position: { f, t } (0x88), or null. A castle: the king's start and end.
  CP.squares = function (g, tk) {
    var m = C.find(g, tk);
    return m ? { f: C.from(m), t: C.to(m) } : null;
  };

  // ---- one puzzle being played ----
  CP.start = function (pz) {
    return { pz: pz, g: C.create(pz.fen), node: pz.ok, left: CP.length(pz), wrong: 0, hints: 0, shown: false, done: false, me: CP.side(pz) };
  };
  function myTurn(s) { return (s.g.pos.turn ? 'b' : 'w') === s.me; }
  function matesNow(s) { return !!s.g.result && s.g.result.reason === 'checkmate'; }
  // Your move (a token). Returns { ok: false } for an illegal move, else
  //   { good: true, reply: token | null, solved } or { good: false } (a wrong move, played on the board: the page lets
  //   the computer answer, then takes both back with CP.back).
  CP.play = function (s, tk) {
    if (s.done || !myTurn(s) || !C.play(s.g, tk)) return { ok: false };
    var node = s.node, v = node ? node[tk] : undefined;
    if (s.pz.g === 'def') {
      if (v === undefined) return wrong(s);
      s.left = 0;
      return { ok: true, good: true, reply: v, solved: true };
    }
    // Any mate counts, even one the tree does not list (a part tree keeps the main line only).
    if (matesNow(s)) { s.left = 0; s.done = true; return { ok: true, good: true, reply: null, solved: true }; }
    if (v === undefined || v === 0) return wrong(s);
    s.left--;
    s.node = v[1];
    return { ok: true, good: true, reply: v[0], solved: false };
  };
  function wrong(s) { s.wrong++; return { ok: true, good: false }; }
  // Plays their stored reply (after a good move).
  CP.reply = function (s, tk) {
    C.play(s.g, tk);
    if (s.pz.g === 'def') s.done = true;
    return s.g.result;
  };
  // Takes back moves to `count` moves from the start (a wrong move and the computer's answer).
  CP.back = function (s, count) { while (s.g.moves.length > count) C.undo(s.g); };
  // Hint 1: the piece lights up; hint 2: the piece and its square. Each costs a star.
  CP.hint = function (s) {
    var k = s.node && Object.keys(s.node)[0];
    if (!k || s.done) return null;
    s.hints = Math.min(2, s.hints + 1);
    var q = CP.squares(s.g, k);
    return { f: q.f, t: s.hints > 1 ? q.t : -1, level: s.hints, tk: k };
  };
  CP.canShow = function (s) { return s.wrong >= 3 && !s.done; };
  // Show answer: the moves left, from where you stand. The puzzle then counts as solved with 0 stars.
  CP.answer = function (s) { s.shown = true; return CP.line(s.pz, s.node); };
  // Retry: back to the start. Wrong moves and hints already used still count (no farming).
  CP.retry = function (s) {
    var n = CP.start(s.pz);
    n.wrong = s.wrong; n.hints = s.hints; n.shown = s.shown;
    return n;
  };
  // 3 = no wrong move, no hint; -1 for a wrong move (once) and for each hint; at least 1; 0 = Show answer.
  CP.stars = function (s) {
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
  CP.daily = function (list, d) {
    var tier = BY_DAY[d.getDay()], pool = list.filter(function (p) { return p.g !== 'm1' && p.tier === tier; });
    if (!pool.length) pool = list.filter(function (p) { return p.g !== 'm1'; });
    pool = shuffled(pool, 6151 + tier.charCodeAt(0));
    var n = dayNum(d), k = ((n % pool.length) + pool.length) % pool.length;
    return pool[k];
  };
  CP.dayKey = function (d) { var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };

  // ---- the save, og.chess.puzzles: { v: 1, best: { id: stars }, streak, bestStreak, last: day } ----
  CP.clean = function (o, ids) {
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
  CP.solve = function (save, id, stars, daily, yesterday) {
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
  CP.streakNow = function (save, today, yesterday) { return save.last === today || save.last === yesterday ? save.streak : 0; };
  CP.totals = function (save, list) {
    var out = { solved: 0, stars: 0, by: {} };
    CP.GROUPS.forEach(function (g) { out.by[g.id] = { of: 0, done: 0, stars: 0 }; });
    list.forEach(function (p) {
      var b = out.by[p.g], v = save.best[p.id];
      if (!b) return;
      b.of++;
      if (v !== undefined) { b.done++; b.stars += v; out.solved++; out.stars += v; }
    });
    return out;
  };
  // Next in order: the first unsolved puzzle after this one in its group, else the next one.
  CP.next = function (list, pz, save) {
    var g = list.filter(function (p) { return p.g === pz.g; }), i = g.indexOf(pz);
    for (var k = 1; k <= g.length; k++) { var q = g[(i + k) % g.length]; if (save.best[q.id] === undefined) return q; }
    return g[(i + 1) % g.length];
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = CP;
  else root.ChessPuzzle = CP;
})(typeof window !== 'undefined' ? window : globalThis);
