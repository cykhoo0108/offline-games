// Pip Rows bots: Pip bot Easy / Fair / Sharp, plus 'casual' (a human-like player the sims measure them against).
// Pure logic, no DOM. Human-like on purpose: a bot sees a cross as worth some boxes skipped (cv), fears a miss
// (mc, in boxes), overlooks a pick now and then (slip) and judges by eye (noise). Easy skips too much and fears
// misses; Sharp plans both steps of its own roll and plays tighter. tools/piprows-sim.js checks the levels.
(function (root) {
  'use strict';
  var R = root.PipRows || (typeof require === 'function' ? require('./piprows.js') : null);
  var B = {};
  // cv: a cross is worth this many skipped boxes; late: more once the end is near; mc: a miss costs this many;
  // slip: chance to overlook a pick; noise: how far a guess of the gap can be off; plan: weigh both steps together.
  B.SKILL = {
    easy: { cv: 3.4, late: 0.6, mc: 9, slip: 0.15, noise: 1.4, plan: false, lock: 1 },
    fair: { cv: 1.4, late: 1.0, mc: 4, slip: 0.06, noise: 0.7, plan: false, lock: 1 },
    sharp: { cv: 1.3, late: 1.6, mc: 4, slip: 0.02, noise: 0.2, plan: true, lock: 2, odds: true },
    casual: { cv: 1.5, late: 0.9, mc: 3.5, slip: 0.05, noise: 0.8, plan: false, lock: 1 }
  };
  var WAYS = [0, 0, 1, 2, 3, 4, 5, 6, 5, 4, 3, 2, 1];   // ways to roll each sum with 2 dice
  function near(G) {
    var locks = G.locked.reduce(function (s, x) { return s + x; }, 0), m = 0;
    G.players.forEach(function (p) { m = Math.max(m, p.miss); });
    return locks >= 1 || m >= 3 || G.n >= 36;
  }
  // Net worth of crossing number v in row r on sheet p (bigger is better), as this bot sees it.
  function worth(G, p, r, v, k, rnd) {
    var i = R.index(r, v), gap = 0;
    for (var j = R.last(p, r) + 1; j < i; j++) gap += k.odds ? WAYS[R.value(r, j)] / 3.3 : 1;
    var w = k.cv + (near(G) ? k.late : 0) + 0.08 * p.x[r].length - gap;
    if (i === R.BOXES - 1) w += k.lock;          // the lock is an extra cross
    return w + (rnd() * 2 - 1) * k.noise;
  }
  function seen(k, rnd) { return rnd() >= k.slip; }
  function copy(p) { return { x: p.x.map(function (a) { return a.slice(); }), lk: p.lk.slice(), miss: p.miss }; }

  // Step 1 for a player who is not the roller: the row to cross the white sum in, or null.
  B.white = function (G, pi, skill, rnd) {
    var k = B.SKILL[skill] || B.SKILL.fair, T = G.turn, p = G.players[pi], best = null, bw = 0;
    if (pi === T.a) return B.plan(G, skill, rnd).white;
    R.whiteRows(G, pi).forEach(function (r) {
      if (!seen(k, rnd)) return;
      var w = worth(G, p, r, T.w, k, rnd);
      if (w > bw) { bw = w; best = r; }
    });
    return best;
  };
  // The roller's own choice for both steps: { white: row | null, colour: { r, v } | null }.
  // Without plan the bot takes step 1 on its own, then looks at step 2 (and grabs anything to dodge a miss).
  B.plan = function (G, skill, rnd) {
    var k = B.SKILL[skill] || B.SKILL.fair, T = G.turn, p = G.players[T.a];
    var wRows = R.whiteRows(G, T.a).filter(function () { return seen(k, rnd); });
    function colourList(sheet, wr) {
      var out = [], blocked = G.locked.slice();
      if (wr !== null && R.index(wr, T.w) === R.BOXES - 1) blocked[wr] = 1;
      for (var r = 0; r < 4; r++) for (var wi = 0; wi < 2; wi++) {
        var v = T.dice[wi] + T.dice[2 + r];
        if (R.canCross(sheet, r, v, blocked) && seen(k, rnd)) out.push({ r: r, v: v });
      }
      return out;
    }
    function after(wr) {
      var s = copy(p);
      if (wr !== null) s.x[wr].push(R.index(wr, T.w));
      return s;
    }
    var opts = [];
    [null].concat(wRows).forEach(function (wr) {
      var s = after(wr), ww = wr === null ? 0 : worth(G, p, wr, T.w, k, rnd);
      opts.push({ white: wr, colour: null, ww: ww, cw: 0, s: s });
      colourList(s, wr).forEach(function (c) { opts.push({ white: wr, colour: c, ww: ww, cw: worth(G, s, c.r, c.v, k, rnd), s: s }); });
    });
    function total(o) {
      var t = (o.white !== null ? o.ww : 0) + (o.colour ? o.cw : 0);
      if (o.white === null && !o.colour) t -= k.mc;
      return t;
    }
    if (k.plan) {
      var best = opts[0];
      opts.forEach(function (o) {
        // a cross with negative worth is only taken to dodge a miss
        if ((o.white !== null && o.ww < 0 && o.colour) || (o.colour && o.cw < 0 && o.white !== null)) return;
        if (total(o) > total(best)) best = o;
      });
      return { white: best.white, colour: best.colour };
    }
    // One step at a time, like most people.
    var wBest = null, wv = 0;
    opts.forEach(function (o) { if (o.white !== null && !o.colour && o.ww > wv) { wv = o.ww; wBest = o.white; } });
    var cBest = null, cv = 0, fallback = null, fv = -1e9;
    opts.forEach(function (o) {
      if (o.white !== wBest || !o.colour) return;
      if (o.cw > cv) { cv = o.cw; cBest = o.colour; }
      if (o.cw > fv) { fv = o.cw; fallback = o.colour; }
    });
    if (wBest === null && !cBest && fallback && fv > -k.mc) cBest = fallback;   // fear of a miss
    if (wBest === null && !cBest) {
      // nothing in step 2 either: take a poor white rather than a miss
      opts.forEach(function (o) { if (o.white !== null && !o.colour && o.ww > -k.mc && o.ww > fv) { fv = o.ww; wBest = o.white; } });
    }
    return { white: wBest, colour: cBest };
  };
  // Step 2 for the roller once step 1 is closed: the pick from colourPicks, or null.
  B.colour = function (G, skill, rnd, planned) {
    var picks = R.colourPicks(G), want = planned && planned.colour;
    if (want) {
      var hit = picks.filter(function (q) { return q.r === want.r && q.v === want.v; })[0];
      if (hit) return { r: hit.r, v: hit.v };
    }
    if (planned) return null;
    var k = B.SKILL[skill] || B.SKILL.fair, T = G.turn, p = G.players[T.a], best = null, bw = 0;
    var none = !R.rollerCrossed(G);
    picks.forEach(function (q) {
      var w = worth(G, p, q.r, q.v, k, rnd) + (none ? k.mc : 0);
      if (w > bw) { bw = w; best = { r: q.r, v: q.v }; }
    });
    return best;
  };

  // Play a whole turn for every bot (and, for sims, every seat): step 1, close, step 2, end. who(i) gives the skill
  // of seat i; rndOf(i) its random source. Seats that are people must have answered step 1 already.
  B.autoTurn = function (G, who, rndOf) {
    var T = G.turn || R.startTurn(G), plans = {};
    R.whiteWaiting(G).forEach(function (i) {
      var sk = who(i);
      if (!sk) return;
      if (i === T.a) { plans[i] = B.plan(G, sk, rndOf(i)); R.markWhite(G, i, plans[i].white); }
      else R.markWhite(G, i, B.white(G, i, sk, rndOf(i)));
    });
    if (R.whiteWaiting(G).length) return false;
    R.closeWhite(G);
    if (G.over) return true;
    if (T.colour === undefined) {
      var sk = who(T.a);
      if (!sk) return false;
      R.markColour(G, B.colour(G, sk, rndOf(T.a), plans[T.a]));
    }
    return R.endTurn(G);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = B;
  else root.PipRowsBot = B;
})(typeof window !== 'undefined' ? window : globalThis);
