// Pip Delve solver: can this deal be won at all? Pure (no DOM), loaded after logic/core.js by the page, the tests
// and tools/pipdelve-sim.js. A depth-first search over every move (runs too), best-looking moves first, that keeps
// the states it has seen lose. A "yes" is a proof: it returns the winning moves. A "no" within the cap only means
// not found. The daily deal (D.dailyCode) steps to the next code until this says yes.
(function (root) {
  'use strict';
  var D = root.Delve || (typeof module !== 'undefined' && require('./core.js'));

  // No way to win from here: even the best weapon on every monster costs more than health plus every potion.
  function hopeless(s) {
    var w = s.weapon >= 0 ? D.val(s.weapon) : 0, heal = 0, dmg = 0, i, c, all = s.room.concat(s.deck);
    for (i = 0; i < all.length; i++) { c = all[i]; if (c >= 0 && D.kind(c) === 'weapon' && D.val(c) > w) w = D.val(c); }
    for (i = 0; i < all.length; i++) {
      c = all[i];
      if (c < 0) continue;
      if (D.kind(c) === 'potion') heal += D.val(c);
      else if (D.kind(c) === 'monster') dmg += Math.max(0, D.val(c) - w);
    }
    return s.hp + heal - dmg <= 0;
  }
  // The room's order does not change what can happen next, so the key sorts it. Health is not in the key: more
  // health is never worse, so a state that lost with health h also loses with less (lost keeps the most).
  function key(s) {
    var room = s.room.filter(function (c) { return c >= 0; }).sort(function (a, b) { return a - b; });
    return s.weapon + (s.potion ? 'p' : '') + s.picks + ':' +
      String.fromCharCode.apply(null, room) + '|' + String.fromCharCode.apply(null, s.deck);
  }
  // Rough worth of a state, to try the best-looking moves first: health, and what the weapon can still take off.
  // Weapon-heavy found Normal wins soonest of the weights tried (v1.276.0: 1:3 beat 4:3, 2:3, 1:6 and chain worth).
  function rank(s) {
    if (s.over) return s.won ? 1e6 : -1e6;
    var w = s.weapon >= 0 ? D.val(s.weapon) : 0;
    return s.hp + Math.min(w, D.limit(s) - 1) * 3 + (s.potion ? 0 : 1);
  }

  // Search deal `code` in `mode` ('easy' or 'normal'). cap: most states to look at (default 20000).
  // Returns { won: true, moves } when a win was found, { won: false, full } when not (full: the whole tree was
  // searched, so the deal cannot be won), and nodes: states looked at.
  D.solve = function (code, mode, cap) {
    var s0 = D.newGame(code, mode);
    if (!s0) return null;
    var max = cap || 20000, nodes = 0, cut = false, lost = new Map(), path = null;
    function go(s) {
      if (s.won) { path = s.moves.slice(); return true; }
      if (s.over || hopeless(s)) return false;
      if (++nodes > max) { cut = true; return false; }
      var k = key(s), L = lost.get(k), lim = D.limit(s), run = s.ran ? 0 : 1, j;
      if (L) for (j = 0; j < L.length; j += 3) if (L[j] >= s.hp && L[j + 1] >= lim && L[j + 2] >= run) return false;
      var kids = D.moves(s).map(function (m) { var t = D.clone(s); D.apply(t, m); return { t: t, r: rank(t) }; });
      kids.sort(function (a, b) { return b.r - a.r; });
      for (var i = 0; i < kids.length; i++) {
        if (go(kids[i].t)) return true;
        if (cut) return false;
      }
      if (L) L.push(s.hp, lim, run); else lost.set(k, [s.hp, lim, run]);
      return false;
    }
    var won = go(s0);
    return won ? { won: true, moves: path, nodes: nodes } : { won: false, full: !cut, nodes: nodes };
  };

  // ---- the daily deal ----
  // Same for everyone on that local date, no network: hash the date, 'DELVE' and a step n (n = 0 is the old daily
  // code), and take the first step whose deal the solver wins in that mode within TRY states (a short Normal try
  // finds a winnable deal soonest; a long Easy try keeps hard-but-fair Easy deals in). After STEPS steps it keeps
  // step 0 (never in 365 dates: tests/logic-pipdelve.test.js). mode: 'easy' (the Daily) or 'normal' (Hard Daily).
  D.DAILY = { easy: 20000, normal: 2000, steps: 1000 };
  // One step: { code, won }. The page runs the steps a few at a time so the screen never stops.
  D.dailyTry = function (date, mode, n) {
    var m = mode === 'normal' ? 'normal' : 'easy', c = D.dailyHash(date, n);
    return { code: c, won: D.solve(c, m, D.DAILY[m]).won };
  };
  var memo = {};
  function daily(date, mode) {
    var k = D.dateKey(date) + mode, n, r;
    if (memo[k]) return memo[k];
    for (n = 0; n < D.DAILY.steps; n++) if ((r = D.dailyTry(date, mode, n)).won) break;
    memo[k] = n < D.DAILY.steps ? { code: r.code, step: n } : { code: D.dailyHash(date, 0), step: n };
    return memo[k];
  }
  D.dailyCode = function (date, mode) { return daily(date, mode === 'normal' ? 'normal' : 'easy').code; };
  D.dailyStep = function (date, mode) { return daily(date, mode === 'normal' ? 'normal' : 'easy').step; };

  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
