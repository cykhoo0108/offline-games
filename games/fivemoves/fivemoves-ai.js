// Five Moves computer player. Pure logic (no DOM, no timers), loaded by the page after fivemoves.js
// and by tests/logic-fivemoves-ai.test.js and tools/fivemoves-ai-sim.js.
//   FiveMovesAI.pick(st, level, rnd) -> { slot, f, t } (a move) or { slot, pass: true } (no piece can move),
//   or null when the game is over. level: 'easy' | 'normal' | 'human' (the casual-player test bot, not in the game).
// Search: negamax with alpha-beta on a light copy (FiveMoves.move / undo). The score is from the side to move:
// pawns, the leader's road home, pieces forward, and squares the other side's cards can hit.
(function (root) {
  'use strict';
  var F = root.FiveMoves || (typeof require === 'function' ? require('./fivemoves.js') : null);
  var WIN = 10000;
  // depth: plies; miss: chance to look 1 ply only (forgets the reply); slip: chance of a loose pick among
  // moves that do not lose at once; noise: score jitter.
  var LEVELS = {
    easy: { depth: 2, miss: 0.55, slip: 0.4, noise: 30 },
    human: { depth: 2, miss: 0.3, slip: 0.2, noise: 15 },
    normal: { depth: 3, miss: 0.35, slip: 0.25, noise: 10 }
  };

  function copy(st) {
    return { board: st.board.slice(), hands: { 1: st.hands[1].slice(), 2: st.hands[2].slice() }, spare: st.spare,
      turn: st.turn, first: st.first, moves: [], result: null };
  }
  function row(i) { return Math.floor(i / 5); }
  // Squares side s can hit next with its two cards.
  function hits(st, s) {
    var h = {};
    for (var i = 0; i < 25; i++) {
      if (F.owner(st.board[i]) !== s) continue;
      for (var k = 0; k < 2; k++) F.reach(st.board, i, st.hands[s][k]).forEach(function (t) { h[t] = 1; });
    }
    return h;
  }
  function evalFor(st, p) {
    var o = F.other(p), sc = 0, hp = hits(st, p), ho = hits(st, o);
    for (var i = 0; i < 25; i++) {
      var x = st.board[i], s = F.owner(x);
      if (!s) continue;
      var fwd = s === 1 ? 4 - row(i) : row(i), sign = s === p ? 1 : -1;
      if (F.isMaster(x)) {
        // The leader: closer to the other home square is better; standing where it can be hit is bad.
        var home = F.TEMPLE[F.other(s)], d = Math.max(Math.abs(row(i) - row(home)), Math.abs(i % 5 - home % 5));
        sc += sign * (4 - d) * 3;
        if (s === p ? ho[i] : hp[i]) sc -= sign * 40;
      } else {
        sc += sign * (100 + fwd * 2 + (2 - Math.abs(i % 5 - 2)));
        if (s === p ? ho[i] : hp[i]) sc -= sign * 12;
      }
    }
    return sc;
  }
  function terminal(st, ply) {
    var w = st.result.winner;
    return w ? (w === st.turn ? 1 : -1) * (WIN - ply) : 0;
  }
  function moves(st) {
    var ms = F.legal(st);
    return ms.length ? ms : [{ slot: 0, pass: true }, { slot: 1, pass: true }];
  }
  function apply(st, m) { return m.pass ? F.pass(st, m.slot) : F.move(st, m.slot, m.f, m.t); }
  function negamax(st, depth, a, b, ply) {
    if (st.result) return terminal(st, ply);
    if (!depth) return evalFor(st, st.turn);
    var ms = moves(st), best = -Infinity;
    // Takes first: they cut the search sooner.
    ms.sort(function (x, y) { return (st.board[y.t] ? 1 : 0) - (st.board[x.t] ? 1 : 0); });
    for (var i = 0; i < ms.length; i++) {
      apply(st, ms[i]);
      var v = -negamax(st, depth - 1, -b, -a, ply + 1);
      F.undo(st);
      if (v > best) best = v;
      if (v > a) a = v;
      if (a >= b) break;
    }
    return best;
  }
  function pick(st, level, rnd) {
    rnd = rnd || Math.random;
    if (st.result) return null;
    var L = LEVELS[level] || LEVELS.normal, c = copy(st);
    var depth = rnd() < L.miss ? 1 : L.depth;
    var list = moves(c).map(function (m) {
      apply(c, m);
      var v = -negamax(c, depth - 1, -Infinity, Infinity, 1);
      F.undo(c);
      return { m: m, v: v };
    });
    var wins = list.filter(function (x) { return x.v >= WIN - 2; });
    if (wins.length) return wins[Math.floor(rnd() * wins.length)].m;
    list.forEach(function (x) { x.r = x.v + (rnd() * 2 - 1) * L.noise; });
    list.sort(function (x, y) { return y.r - x.r; });
    if (rnd() < L.slip) {
      var ok = list.filter(function (x) { return x.v > -WIN + 2; });
      if (ok.length) return ok[Math.floor(rnd() * ok.length)].m;
    }
    return list[0].m;
  }

  var AI = { LEVELS: LEVELS, pick: pick, evalFor: evalFor, apply: apply };
  if (typeof module !== 'undefined' && module.exports) module.exports = AI;
  else root.FiveMovesAI = AI;
})(typeof window !== 'undefined' ? window : globalThis);
