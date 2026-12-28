// Chess mate solver and mate patterns. Pure logic, no DOM. Used by the puzzle build tool (tools/chess-puzzles.js)
// and the puzzle tests (tests/logic-chess-puzzles.test.js), never by the page while you play.
// Plain exhaustive search: no null move, no noise, no time limit, no draw rules. The attacker must checkmate
// within n of its own moves; every defender move must still lose. A side with no legal move is mated only when it is
// in check: stalemate is a draw, so it never counts as a win. Moves are Chess tokens: 'e2e4', 'e7e8q', 'O-O'.
(function (root) {
  'use strict';
  var C = root.Chess || (typeof require === 'function' ? require('./chess.js') : null);
  var make = C.make, unmake = C.unmake, legal = C.legal, inCheck = C.inCheck, token = C.token, attacked = C.attacked;
  var CM = {};

  function key(p) { return p.lo + ':' + p.hi; }
  // Does the move m (side to move) give check? Made and taken back.
  function gives(p, m) { make(p, m); var c = inCheck(p); unmake(p); return c; }
  function mated(p) { return inCheck(p) && !legal(p).length; }

  // One search: a table of proved results per position, killers for the defender, a node cap.
  function Search(opts) {
    opts = opts || {};
    this.max = opts.maxNodes || 0; this.nodes = 0; this.tt = new Map(); this.kill = [];
    this.first = opts.first || null;   // token -> try first (a known answer line), by depth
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
    var list = legal(p), checks = [], rest = [], i, m, ok = false;
    for (i = 0; i < list.length; i++) {
      m = list[i];
      make(p, m);
      if (inCheck(p)) checks.push(m); else if (n > 1) rest.push(m);
      unmake(p);
    }
    // Checks first (the only moves that can mate now), captures and promotions next, quiet moves last.
    var b = p.b;
    rest.sort(function (x, y) { return ((b[(y >> 7) & 127] & 7) + ((y >> 14) & 7)) - ((b[(x >> 7) & 127] & 7) + ((x >> 14) & 7)); });
    var all = checks.concat(rest);
    if (this.first) {
      var f = this.first[key(p)];
      if (f) { var j = all.indexOf(f); if (j > 0) { all.splice(j, 1); all.unshift(f); } }
    }
    for (i = 0; i < all.length && !ok; i++) {
      make(p, all[i]);
      ok = this.lost(p, n - 1);
      unmake(p);
    }
    e = this.tt.get(k) || { w: 99, f: 0 };
    if (ok) e.w = Math.min(e.w, n); else e.f = Math.max(e.f, n);
    this.tt.set(k, e);
    return ok;
  };
  // Defender to move: does every move lose within k more attacker moves? No legal move: lost only when in check.
  Search.prototype.lost = function (p, k) {
    var list = legal(p);
    if (!list.length) return inCheck(p);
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
  // The shortest mate within n for the side to move, or 0.
  Search.prototype.len = function (p, n) {
    for (var k = 1; k <= n; k++) if (this.attack(p, k)) return k;
    return 0;
  };
  // Moves of the side to move that mate within n.
  Search.prototype.keys = function (p, n) {
    var out = [], list = legal(p);
    for (var i = 0; i < list.length; i++) {
      var m = list[i];
      if (n === 1 && !gives(p, m)) continue;
      make(p, m);
      if (this.lost(p, n - 1)) out.push(m);
      unmake(p);
    }
    return out;
  };
  // Defender to move, lost within k: the reply that holds out longest (ties: the first in move order) and how long.
  Search.prototype.hold = function (p, k) {
    var list = legal(p), best = null, bl = -1;
    for (var i = 0; i < list.length; i++) {
      make(p, list[i]);
      var l = this.len(p, k);
      unmake(p);
      if (!l) return { m: list[i], len: 0 };   // not lost at all: the caller's claim was wrong
      if (l > bl) { bl = l; best = list[i]; }
    }
    return { m: best, len: bl };
  };
  // Accepted-move tree, attacker to move with r moves left: { token: 0 (mates now) | [reply, subtree] }.
  // Main line first. full: keep every accepted branch; else (below the key move) only the main line plus moves
  // that mate at once. The key moves are always all kept.
  Search.prototype.tree = function (p, r, full, below) {
    var ks = this.keys(p, r), out = {}, self = this, first = true;
    var lens = ks.map(function (m) { make(p, m); var l = mated(p) ? 0 : 1 + self.hold(p, r - 1).len; unmake(p); return l; });
    var ord = ks.map(function (m, i) { return i; }).sort(function (a, b) { return lens[a] - lens[b] || a - b; });
    ord.forEach(function (i) {
      var m = ks[i];
      make(p, m);
      if (!lens[i]) out[token(m)] = 0;
      else if (first || full || !below) {
        var h = self.hold(p, r - 1);
        make(p, h.m);
        out[token(m)] = [token(h.m), self.tree(p, r - 1, full, true)];
        unmake(p);
      }
      unmake(p);
      if (lens[i]) first = false;
    });
    return out;
  };

  function find(p, tk) {
    var list = legal(p);
    for (var i = 0; i < list.length; i++) if (token(list[i]) === tk) return list[i];
    return 0;
  }
  // A known line (tokens from fen) as "try this first" hints for the search: position key -> move.
  function hints(fen, line) {
    var p = C.parse(fen), out = {};
    for (var i = 0; i < line.length; i++) {
      var m = find(p, line[i]);
      if (!m) break;
      if (i % 2 === 0) out[key(p)] = m;
      make(p, m);
    }
    return out;
  }
  function S(opts, fen) {
    opts = opts || {};
    if (opts.line && fen) opts = Object.assign({}, opts, { first: hints(fen, opts.line) });
    return new Search(opts);
  }
  // mateIn(fen, n, opts): { n: shortest mate (0 = none within n), keys: tokens that mate in that many }.
  CM.mateIn = function (fen, n, opts) {
    var s = S(opts, fen), p = C.parse(fen), l = s.len(p, n);
    return { n: l, keys: l ? s.keys(p, l).map(token) : [], nodes: s.nodes };
  };
  // mateTree(fen, n, opts): the accepted-move tree for a mate in exactly n (opts.full: every branch).
  CM.mateTree = function (fen, n, opts) { return S(opts, fen).tree(C.parse(fen), n, !!(opts && opts.full)); };
  // Is the side to move lost within k (it moves first)?
  CM.lostIn = function (fen, k, opts) { return S(opts, fen).lost(C.parse(fen), k); };
  // The same position with the other side to move (no en passant), or null when that is not a legal position
  // (the side that would wait is in check).
  CM.pass = function (fen) {
    var f = fen.split(' ');
    var out = f[0] + ' ' + (f[1] === 'b' ? 'w' : 'b') + ' ' + (f[2] || '-') + ' - ' + (f[4] || 0) + ' ' + (f[5] || 1);
    var p = C.parse(out);
    return attacked(p.b, p.king[(p.turn ^ 8) >> 3], p.turn) ? null : out;
  };
  // After the side to move passes: the shortest mate the other side has within k (the threat), or 0.
  CM.threat = function (fen, k, opts) {
    var q = CM.pass(fen);
    return q ? S(opts).len(C.parse(q), k) : 0;
  };
  // Plays tokens from a FEN; returns the new FEN. Throws on an illegal move.
  CM.play = function (fen, moves) {
    var p = C.parse(fen);
    moves.forEach(function (tk) {
      var m = find(p, tk);
      if (!m) throw new Error('illegal move ' + tk + ' in ' + fen);
      make(p, m);
    });
    return C.fen(p);
  };
  // A long-algebraic move (e1g1 for castling, as in most databases) -> our token in this position.
  CM.tokenOf = function (fen, uci) {
    var p = C.parse(fen), list = legal(p), from = C.sqOf(uci.slice(0, 2)), to = C.sqOf(uci.slice(2, 4));
    var pr = uci[4] ? ' nbrq'.indexOf(uci[4]) + 1 : 0;
    for (var i = 0; i < list.length; i++) {
      var m = list[i], fl = m >> 18;
      if ((m & 127) !== from) continue;
      if (fl >= 3) {
        var rf = p.castle[(p.turn ? 2 : 0) + (fl === 4 ? 1 : 0)];
        if (((m >> 7) & 127) === to || rf === to) return token(m);
      } else if (((m >> 7) & 127) === to && ((m >> 14) & 7) === pr) return token(m);
    }
    return null;
  };
  CM.mated = function (fen) { return mated(C.parse(fen)); };

  // ---- mate patterns (for a mix of Mate in 1 puzzles) ----
  // pattern(fen, tk): the kind of the mate this move gives, from the board after it. One id, first match wins.
  // Ids: promo castle ep double disc smother back ladder bn bb qk queen rook bishop knight pawn (names: chess-puzzle.js).
  var K_D = [-17, -16, -15, -1, 1, 15, 16, 17], TYPE = ['', 'pawn', 'knight', 'bishop', 'rook', 'queen', 'king'];
  // Pieces of side `by` that attack square sq on board b (their squares).
  function attackers(b, sq, by) {
    var out = [], wall = 1 | (by ^ 8);   // other pieces of `by` become plain blockers (a pawn of the other side)
    for (var s = 0; s < 128; s++) {
      if (s & 0x88) { s += 7; continue; }
      var pc = b[s];
      if (!pc || (pc & 8) !== by) continue;
      var t = new Int8Array(128);
      for (var x = 0; x < 128; x++) if (!(x & 0x88) && b[x]) t[x] = x === s || (b[x] & 8) !== by ? b[x] : wall;
      if (attacked(t, sq, by)) out.push(s);
    }
    return out;
  }
  CM.pattern = function (fen, tk) {
    var p = C.parse(fen), m = find(p, tk);
    if (!m) return null;
    var us = p.turn, them = us ^ 8, from = m & 127, to = (m >> 7) & 127, pr = (m >> 14) & 7, fl = m >> 18;
    var mover = p.b[from] & 7;
    make(p, m);
    var b = p.b, ks = p.king[them >> 3];
    if (!mated(p)) { unmake(p); return null; }
    var checkers = attackers(b, ks, us), end = fl >= 3 ? -1 : to;
    // The squares round their king, and which of our pieces cover them (or the king).
    var ring = K_D.map(function (d) { return ks + d; }).filter(function (s) { return !(s & 0x88); });
    var helpers = {};
    checkers.forEach(function (s) { helpers[s] = 1; });
    ring.forEach(function (s) { if (!b[s] || (b[s] & 8) === us) attackers(b, s, us).forEach(function (a) { helpers[a] = 1; }); });
    var kinds = Object.keys(helpers).map(function (s) { return b[+s] & 7; }).filter(function (t) { return t !== 6 && t !== 1; }).sort();
    var own = ring.filter(function (s) { return b[s] && (b[s] & 8) === them; }).length;
    var edgeRow = them ? 0 : 0x70, onEdge = (ks & 0x70) === edgeRow;
    var res;
    if (pr) res = 'promo';
    else if (fl === 3 || fl === 4) res = 'castle';
    else if (fl === 2) res = 'ep';
    else if (checkers.length > 1) res = 'double';
    else if (checkers[0] !== end) res = 'disc';
    else if (mover === 2 && own === ring.length) res = 'smother';
    else if ((mover === 4 || mover === 5) && onEdge && (end & 0x70) === edgeRow && own >= 2 &&
      ring.filter(function (s) { return (s & 0x70) !== edgeRow; }).every(function (s) { return b[s] && (b[s] & 8) === them; })) res = 'back';
    else if ((mover === 4 || mover === 5) && kinds.filter(function (t) { return t === 4 || t === 5; }).length >= 2 && kinds.every(function (t) { return t === 4 || t === 5; })) res = 'ladder';
    else if ((mover === 2 || mover === 3) && kinds.join() === '2,3') res = 'bn';
    else if (mover === 3 && kinds.join() === '3,3') res = 'bb';
    else if (mover === 5 && ring.indexOf(to) >= 0 && attackers(b, to, us).some(function (s) { return (b[s] & 7) === 6; }) &&
      kinds.join() === '5') res = 'qk';
    else res = TYPE[mover] || 'queen';
    unmake(p);
    return res;
  };

  CM.MateSearch = Search;
  CM.find = function (fen, tk) { return find(C.parse(fen), tk); };
  if (typeof module !== 'undefined' && module.exports) module.exports = CM;
  else root.ChessMate = CM;
})(typeof self !== 'undefined' ? self : typeof window !== 'undefined' ? window : globalThis);
