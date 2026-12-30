// Cup Cover computer player. Pure logic (no DOM, no timers), loaded by the page after stacktac.js
// and by tests/logic-stacktac-ai.test.js and tools/stacktac-ai-sim.js.
//   StackTacAI.pick(st, level, rnd) -> a legal move { f, t, s } for the player to move, or null.
//   level: 'easy' | 'normal' | 'human' ('human' is the casual-player test bot, never shown in the game).
// Search: negamax with alpha-beta on a light copy of the state (the repetition count is not copied:
// the search ignores the 3-times draw). The score is from the side to move: lines held, big cups in hand.
// Each level mixes in its own mistakes, so Easy leaves rows open and Normal sometimes misses a deep trap.
(function (root) {
  'use strict';
  var T = root.StackTac || (typeof require === 'function' ? require('./stacktac.js') : null);
  var WIN = 10000;
  // depth: plies searched; miss: chance to forget the other player's next row (looks 1 ply only);
  // slip: chance of a loose pick among the moves that do not lose at once; noise: score jitter.
  var LEVELS = {
    easy: { depth: 2, miss: 0.4, slip: 0.3, noise: 25 },
    human: { depth: 2, miss: 0.25, slip: 0.2, noise: 15 },
    normal: { depth: 3, miss: 0.15, slip: 0.17, noise: 10 }
  };

  function copy(st) {
    return { n: st.n, count: st.count, board: st.board.map(function (s) { return s.slice(); }),
      reserve: { 1: st.reserve[1].slice(), 2: st.reserve[2].slice() }, turn: st.turn, moves: [], result: null, seen: {} };
  }
  // The score of a position for player p (no result yet).
  function evalFor(st, p) {
    var o = T.other(p), sc = 0, L = T.lines(st.n), W = st.n === 4 ? [0, 1, 4, 16, 0] : [0, 2, 12, 0];
    for (var k = 0; k < L.length; k++) {
      var mine = 0, theirs = 0;
      for (var j = 0; j < L[k].length; j++) {
        var tp = T.top(st, L[k][j]);
        if (tp) { if (tp.p === p) mine++; else theirs++; }
      }
      if (!theirs) sc += W[mine];
      if (!mine) sc -= W[theirs] * 1.2;
    }
    // A large cup in hand can cover anything: worth keeping a little.
    sc += (st.reserve[p][2] - st.reserve[o][2]) * 2 + (st.reserve[p][1] - st.reserve[o][1]);
    // Cups on top of the other player's cups (they cannot show again while covered).
    st.board.forEach(function (s) {
      if (s.length > 1) { var a = s[s.length - 1], b = s[s.length - 2]; if (a.p !== b.p) sc += a.p === p ? 2 : -2; }
    });
    return sc;
  }
  function terminal(st, ply) {
    var w = st.result.winner;
    if (!w) return 0;
    return (w === st.turn ? 1 : -1) * (WIN - ply);
  }
  function negamax(st, depth, a, b, ply) {
    if (st.result) return terminal(st, ply);
    if (!depth) return evalFor(st, st.turn);
    var ms = T.allMoves(st), best = -Infinity;
    for (var i = 0; i < ms.length; i++) {
      var c = copy(st);
      T.move(c, ms[i].f, ms[i].t, ms[i].s);
      var v = -negamax(c, depth - 1, -b, -a, ply + 1);
      if (v > best) best = v;
      if (v > a) a = v;
      if (a >= b) break;
    }
    return best;
  }
  // Every legal move with its score at `depth` plies (from the mover's side).
  function scored(st, depth) {
    return T.allMoves(st).map(function (m) {
      var c = copy(st);
      T.move(c, m.f, m.t, m.s);
      return { m: m, v: -negamax(c, depth - 1, -Infinity, Infinity, 1) };
    });
  }
  function pick(st, level, rnd) {
    rnd = rnd || Math.random;
    if (st.result) return null;
    var L = LEVELS[level] || LEVELS.normal, ms = T.allMoves(st);
    if (!ms.length) return null;
    var depth = L.depth;
    if (st.n === 4 && depth > 2) depth = 2;  // 4 x 4: more moves, so look less far
    if (rnd() < L.miss) depth = 1;            // forgets what the other player can do next
    var list = scored(st, depth);
    // A win now is always taken.
    var wins = list.filter(function (x) { return x.v >= WIN - 2; });
    if (wins.length) return wins[Math.floor(rnd() * wins.length)].m;
    list.forEach(function (x) { x.r = x.v + (rnd() * 2 - 1) * L.noise; });
    list.sort(function (x, y) { return y.r - x.r; });
    if (rnd() < L.slip) {
      // A loose move: any one that does not lose on the spot (as far as this look went).
      var ok = list.filter(function (x) { return x.v > -WIN + 2; });
      if (ok.length) return ok[Math.floor(rnd() * ok.length)].m;
    }
    return list[0].m;
  }

  var AI = { LEVELS: LEVELS, pick: pick, evalFor: evalFor, copy: copy };
  if (typeof module !== 'undefined' && module.exports) module.exports = AI;
  else root.StackTacAI = AI;
})(typeof window !== 'undefined' ? window : globalThis);
