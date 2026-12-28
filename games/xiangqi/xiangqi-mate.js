// Chinese Chess mate solver: a later part of the Xiangqi namespace (reads the fast board through X._p).
// Pure logic, no DOM. Used by the puzzle build tool (tools/xiangqi-puzzles.js) and the puzzle test, never by the
// page while you play. Plain exhaustive search: no null move, no noise, no time limit, no draw by repeat.
// The attacker must mate within n of its own moves; every defender move must still lose. A side with no legal
// move loses, in check or not (our rules). Moves are 'h2e2' strings: file a-i, rank 0-9 from Red's side.
(function (root) {
  'use strict';
  var X = root.Xiangqi || (typeof require === 'function' ? require('./xiangqi.js') : null);
  var P = X._p, position = P.position, make = P.make, unmake = P.unmake, gen = P.gen, checked = P.checked, legalList = P.legalList;
  var FILES = 'abcdefghi';

  function sq(i) { return FILES[i % 9] + (9 - Math.floor(i / 9)); }
  function str(m) { return sq(m & 127) + sq(m >> 7); }
  function idx(s) { return (9 - +s[1]) * 9 + FILES.indexOf(s[0]); }
  function num(s) { return idx(s.slice(0, 2)) | idx(s.slice(2, 4)) << 7; }

  // One search: a table of proved results per position, killers for the defender, a node cap.
  function Search(opts) {
    opts = opts || {};
    this.co = !!opts.checksOnly; this.max = opts.maxNodes || 0; this.nodes = 0; this.tt = new Map(); this.kill = [];
  }
  function key(p) { return p.lo + ':' + p.hi; }
  function hasLegal(p) {
    var list = gen(p, [], false), us = p.turn;
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      var ok = !checked(p, us);
      unmake(p);
      if (ok) return true;
    }
    return false;
  }
  Search.prototype.tick = function () {
    if (this.max && ++this.nodes > this.max) throw new Error('node cap');
  };
  // Attacker to move: can it mate within n of its moves?
  Search.prototype.attack = function (p, n) {
    if (n <= 0) return false;
    this.tick();
    var k = key(p), e = this.tt.get(k);
    if (e) { if (e.w <= n) return true; if (e.f >= n) return false; }
    var list = legalList(p), quiet = [], i, m, ok = false;
    // Checks first; quiet moves after (none with checksOnly).
    for (i = 0; i < list.length && !ok; i++) {
      m = list[i];
      make(p, m);
      if (checked(p, p.turn)) ok = this.lost(p, n - 1);
      else if (!this.co) quiet.push(m);
      unmake(p);
    }
    for (i = 0; i < quiet.length && !ok; i++) {
      make(p, quiet[i]);
      ok = n === 1 ? !hasLegal(p) : this.lost(p, n - 1);
      unmake(p);
    }
    e = this.tt.get(k) || { w: 99, f: 0 };
    if (ok) e.w = Math.min(e.w, n); else e.f = Math.max(e.f, n);
    this.tt.set(k, e);
    return ok;
  };
  // Defender to move: does every move lose within k more attacker moves? No legal move = lost now.
  Search.prototype.lost = function (p, k) {
    var list = legalList(p);
    if (!list.length) return true;
    if (k <= 0) return false;
    var kl = this.kill[k], j = kl ? list.indexOf(kl) : -1;
    if (j > 0) { list[j] = list[0]; list[0] = kl; }
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      var r = this.attack(p, k);
      unmake(p);
      if (!r) { this.kill[k] = list[i]; return false; }
    }
    return true;
  };
  // The shortest mate within n for the side to move (attacker), or 0.
  Search.prototype.len = function (p, n) {
    for (var k = 1; k <= n; k++) if (this.attack(p, k)) return k;
    return 0;
  };
  // Moves of the side to move that mate within n.
  Search.prototype.keys = function (p, n) {
    var out = [], list = legalList(p);
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      make(p, m);
      if (!this.co || checked(p, p.turn)) { if (n === 1 ? !hasLegal(p) : this.lost(p, n - 1)) out.push(m); }
      unmake(p);
    }
    return out;
  };
  // Defender to move, lost within k: the reply that holds out longest (ties: the first in move order) and how long.
  Search.prototype.hold = function (p, k) {
    var list = legalList(p), best = null, bl = -1;
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      var l = this.len(p, k);
      unmake(p);
      if (!l) return { m: list[i], len: 0 };   // not lost at all: the caller's claim was wrong
      if (l > bl) { bl = l; best = list[i]; }
    }
    return { m: best, len: bl };
  };
  // Accepted-move tree, attacker to move with r moves left: { move: 0 (mates now) | [reply, subtree] }.
  // Main line first. full: keep every accepted branch; else (below the key move) only the main line plus moves
  // that mate at once. The key moves are always all kept.
  Search.prototype.tree = function (p, r, full, below) {
    var ks = this.keys(p, r), out = {}, self = this, first = true;
    // Main line: the move that mates fastest, then move order.
    var lens = ks.map(function (m) { make(p, m); var l = hasLegal(p) ? 1 + self.hold(p, r - 1).len : 0; unmake(p); return l; });
    var ord = ks.map(function (m, i) { return i; }).sort(function (a, b) { return lens[a] - lens[b] || a - b; });
    ord.forEach(function (i) {
      var m = ks[i];
      make(p, m);
      if (!lens[i]) out[str(m)] = 0;
      else if (first || full || !below) {
        var h = self.hold(p, r - 1);
        make(p, h.m);
        out[str(m)] = [str(h.m), self.tree(p, r - 1, full, true)];
        unmake(p);
      }
      unmake(p);
      if (lens[i]) first = false;
    });
    return out;
  };

  function fromFen(fen) { var g = X.parse(fen); return position(g.board, g.turn); }
  // mateIn(fen, n, opts): { n: shortest mate (0 = none within n), keys: ['h2e2', ...] that mate in that many }.
  function mateIn(fen, n, opts) {
    var S = new Search(opts), p = fromFen(fen), l = S.len(p, n);
    return { n: l, keys: l ? S.keys(p, l).map(str) : [], nodes: S.nodes };
  }
  // mateTree(fen, n, opts): the accepted-move tree for a mate in exactly n (opts.full: every branch).
  function mateTree(fen, n, opts) {
    var S = new Search(opts), p = fromFen(fen);
    return S.tree(p, n, !!(opts && opts.full));
  }
  // Is the side to move lost within k (it moves first)? For the tests and the defend puzzles.
  function lostIn(fen, k, opts) { var S = new Search(opts); return S.lost(fromFen(fen), k); }
  // After the side to move passes: can the other side mate within k? (the threat in a defend puzzle)
  function threat(fen, k, opts) {
    var g = X.parse(fen), S = new Search(opts);
    return S.len(position(g.board, g.turn === 'r' ? 'b' : 'r'), k);
  }
  // Plays 'h2e2' moves from a FEN; returns the new FEN (for the tests and the tool).
  function play(fen, moves) {
    var st = X.create(fen);
    moves.forEach(function (s) {
      var m = num(s);
      if (!X.move(st, m & 127, m >> 7)) throw new Error('illegal move ' + s + ' in ' + fen);
    });
    return toFen(st.board, st.turn);
  }
  function toFen(board, turn) {
    var rows = [];
    for (var r = 0; r < 10; r++) {
      var s = '', e = 0;
      for (var c = 0; c < 9; c++) {
        var q = board[r * 9 + c];
        if (!q) { e++; continue; }
        if (e) { s += e; e = 0; }
        s += q;
      }
      rows.push(s + (e ? e : ''));
    }
    return rows.join('/') + ' ' + (turn === 'b' ? 'b' : 'w');
  }

  // The kind of mate a mating move gives, so a puzzle set can mix them: 'R-file', 'R-rank', 'C-file', 'C-rank',
  // 'N-jump', 'P-up', 'P-side', plus '-disc' when another piece gives the check (a discovered check) and '-double'
  // when two pieces do. fen: Red to move; m: 'h2e2'.
  function matePattern(fen, m) {
    var st = X.create(fen), f = idx(m.slice(0, 2)), t = idx(m.slice(2, 4)), pc = st.board[f].toUpperCase();
    if (!X.move(st, f, t)) throw new Error('illegal move ' + m + ' in ' + fen);
    var ch = X.checkers(st.board, st.turn), own = ch.some(function (c) { return c.f === t; });
    var file = f % 9 === t % 9;
    var shape = pc === 'N' ? 'jump' : pc === 'P' ? (file ? 'up' : 'side') : file ? 'file' : 'rank';
    return pc + '-' + shape + (ch.length > 1 ? '-double' : own ? '' : '-disc');
  }

  X.matePattern = matePattern;
  X.mateIn = mateIn; X.mateTree = mateTree; X.lostIn = lostIn; X.mateThreat = threat; X.playMoves = play; X.toFen = toFen;
  X.sqName = sq; X.sqIndex = idx; X.MateSearch = Search;
  if (typeof module !== 'undefined' && module.exports) module.exports = X;
  else root.Xiangqi = X;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
