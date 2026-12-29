// Sea Battle computer player: no DOM, so tests/logic-seabattle-bot.test.js and tools/seabattle-sim.js load it in Node.
// It plays Classic shots only (one square a shot), for every turn rule, and sees only what a person
// would see: its own shots (miss, hit, sunk) and the ships it sank. It never reads the hidden fleet.
// Three levels, each a casual player with habits, not a solver:
//   easy  - shoots at random; after a hit it tries a square next to it only some of the time,
//           and it often fires next to ships it already sank.
//   fair  - hunts after a hit (the 4 squares round it, then along the line); now and then it
//           forgets and shoots somewhere random; a careful-ish search.
//   sharp - hunts, searches on a checkerboard and counts where ships still fit; it still picks
//           among its good squares a little loosely, and has the odd lapse.
// HUMAN: the casual person the sim plays against (tools/seabattle-sim.js); not a level in the game.
(function (root) {
  'use strict';
  var SB = root.SeaBattle || (typeof require === 'function' ? require('./seabattle.js') : null);
  var LEVELS = ['easy', 'fair', 'sharp'];
  // How each level plays. hunt: chance it follows up a hit; line: chance it goes along a line of
  // hits; skipSunk: chance it skips water next to a sunk ship (no-touch rule); parity: chance its
  // search keeps to a checkerboard; dens: chance its search counts where ships still fit (its hunt
  // always does when dens > 0); top: how loosely it picks
  // among its best squares (higher = looser); lapse: chance of a random shot anyway.
  var STYLE = {
    easy: { hunt: 0.65, line: 0.2, skipSunk: 0.3, parity: 0, dens: 0, top: 0, lapse: 0.2 },
    fair: { hunt: 0.87, line: 0.75, skipSunk: 0.65, parity: 0.45, dens: 0, top: 0, lapse: 0.07 },
    sharp: { hunt: 0.9, line: 0.9, skipSunk: 0.8, parity: 0.5, dens: 0.35, top: 6, lapse: 0.12 },
    human: { hunt: 0.85, line: 0.75, skipSunk: 0.7, parity: 0.45, dens: 0, top: 0, lapse: 0.08 }
  };
  // A short think before each shot, in ms: [least, most].
  var THINK = { easy: [650, 1100], fair: [750, 1300], sharp: [850, 1500] };

  // What player p knows of the other sea: k[i] = 0 not fired at, 1 miss, 2 hit (not sunk yet), 3 sunk.
  // near[i]: water next to a sunk ship. left: lengths of ships still afloat. extra: cells to treat
  // as fired at (earlier picks of the same salvo).
  function know(st, p, extra) {
    var n = st.cfg.size, o = 1 - p, k = new Array(n * n), near = {}, i;
    for (i = 0; i < n * n; i++) k[i] = 0;
    st.shots[p].forEach(function (c) { var s = SB.seen(st, p, c); k[c] = s === 'miss' ? 1 : s === 'hit' ? 2 : 3; });
    (extra || []).forEach(function (c) { if (!k[c]) k[c] = 1; });
    var sunk = SB.sunkShips(st, o), sunkIds = sunk.map(function (s) { return s.id; });
    sunk.forEach(function (s) {
      SB.cells(s, n).forEach(function (c) {
        nbrs(c, n, true).forEach(function (j) { if (!k[j]) near[j] = 1; });
      });
    });
    var left = SB.shipsOf(st.cfg).filter(function (d) { return sunkIds.indexOf(d.id) < 0; }).map(function (d) { return d.len; });
    return { n: n, k: k, near: near, left: left, touch: st.cfg.touch };
  }
  function nbrs(c, n, diag) {
    var r = Math.floor(c / n), cc = c % n, out = [];
    for (var dr = -1; dr <= 1; dr++) for (var dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      if (!diag && dr && dc) continue;
      var rr = r + dr, c2 = cc + dc;
      if (rr >= 0 && c2 >= 0 && rr < n && c2 < n) out.push(rr * n + c2);
    }
    return out;
  }
  function any(list, rand) { return list.length ? list[Math.floor(rand() * list.length)] : -1; }
  // Squares worth trying next to the hits not sunk yet: ends (past each end of a line of 2+ hits)
  // and round (the 4 squares round each hit).
  function huntCells(K) {
    var n = K.n, hits = [], i, ends = [], round = [];
    for (i = 0; i < K.k.length; i++) if (K.k[i] === 2) hits.push(i);
    if (!hits.length) return null;
    hits.forEach(function (h) {
      var r = Math.floor(h / n), c = h % n;
      [[0, 1], [1, 0]].forEach(function (d) {
        var a = (r + d[0]) * n + c + d[1];
        if (r + d[0] >= n || c + d[1] >= n || K.k[a] !== 2) return;
        // A line of hits: walk to both ends and take the first open square past each.
        [-1, 1].forEach(function (s) {
          var rr = r, cc = c;
          while (rr >= 0 && cc >= 0 && rr < n && cc < n && K.k[rr * n + cc] === 2) { rr += s * d[0]; cc += s * d[1]; }
          if (rr >= 0 && cc >= 0 && rr < n && cc < n && !K.k[rr * n + cc]) ends.push(rr * n + cc);
        });
      });
      nbrs(h, n, false).forEach(function (j) { if (!K.k[j]) round.push(j); });
    });
    return { ends: uniq(ends), round: uniq(round), hits: hits };
  }
  function uniq(a) { return a.filter(function (x, i) { return a.indexOf(x) === i; }); }
  // How many ways the ships still afloat fit over each open square (sunk water skipped when ships
  // may not touch). Placements over hits count much more (the hunt).
  function density(K) {
    var n = K.n, w = new Array(n * n), i;
    for (i = 0; i < n * n; i++) w[i] = 0;
    K.left.forEach(function (len) {
      for (var v = 0; v < 2; v++) for (var r = 0; r < n; r++) for (var c = 0; c < n; c++) {
        var cs = [], ok = true, hit = 0;
        for (var t = 0; t < len && ok; t++) {
          var rr = r + (v ? t : 0), cc = c + (v ? 0 : t);
          if (rr >= n || cc >= n) { ok = false; break; }
          var j = rr * n + cc, s = K.k[j];
          if (s === 1 || s === 3 || (!K.touch && K.near[j])) ok = false;
          else { if (s === 2) hit++; cs.push(j); }
        }
        if (!ok) continue;
        var add = hit ? 1 + 30 * hit : 1;
        cs.forEach(function (j) { if (!K.k[j]) w[j] += add; });
      }
    });
    return w;
  }
  // One shot for player p: the square to fire at, or -1 when none is left.
  function pickOne(st, p, style, rand, extra) {
    var K = know(st, p, extra), y = STYLE[style] || STYLE.fair, n = K.n, open = [], i;
    for (i = 0; i < n * n; i++) if (!K.k[i]) open.push(i);
    if (!open.length) return -1;
    // Water next to a sunk ship: a careful player skips it when ships may not touch.
    var skip = !K.touch && rand() < y.skipSunk;
    var good = skip ? open.filter(function (j) { return !K.near[j]; }) : open;
    if (!good.length) good = open;
    if (rand() < y.lapse) return any(good, rand);
    var h = huntCells(K);
    if (h && rand() < y.hunt) {
      var hb = y.dens ? best(density(K), h.ends.concat(h.round), y.top, rand, K, skip) : -1;
      if (hb >= 0) return hb;
      var ends = h.ends.filter(function (j) { return !skip || !K.near[j]; }), round = h.round.filter(function (j) { return !skip || !K.near[j]; });
      if (y.dens) ends = round = [];   // nothing open next to the hits (a salvo took it): search instead
      if (ends.length && rand() < y.line) return any(ends, rand);
      if (round.length) return any(round, rand);
      if (ends.length) return any(ends, rand);
    }
    // Search: a checkerboard spaced for the smallest ship afloat, if this player keeps to one.
    var min = Math.min.apply(null, K.left.length ? K.left : [2]);
    if (rand() < y.dens) {
      var pool = rand() < y.parity ? good.filter(function (j) { return (Math.floor(j / n) + j % n) % min === 0; }) : good;
      var sb = best(density(K), pool.length ? pool : good, y.top, rand, K, skip);
      return sb >= 0 ? sb : any(good, rand);
    }
    if (rand() < y.parity) {
      var par = good.filter(function (j) { return (Math.floor(j / n) + j % n) % 2 === 0; });
      if (par.length) return any(par, rand);
    }
    return any(good, rand);
  }
  // A loose best: one of the `top` highest-weight squares in `pool`, at random.
  function best(w, pool, top, rand, K, skip) {
    var list = pool.filter(function (j) { return !K.k[j] && (!skip || !K.near[j]); });
    if (!list.length) list = pool.filter(function (j) { return !K.k[j]; });
    if (!list.length) return -1;
    list.sort(function (a, b) { return w[b] - w[a]; });
    var m = w[list[0]], keep = list.filter(function (j) { return w[j] >= m * 0.75; });
    keep = keep.slice(0, Math.max(1, top));
    return any(keep, rand);
  }
  // The whole action for the computer's turn: [{ w: 'shot', at }] (Salvo: one per ship afloat).
  function pick(st, p, level, rand) {
    rand = rand || Math.random;
    var n = SB.perTurn(st), out = [], taken = [];
    for (var k = 0; k < n; k++) {
      var at = pickOne(st, p, level, rand, taken);
      if (at < 0) break;
      taken.push(at);
      out.push({ w: 'shot', at: at });
    }
    return out;
  }
  // The think delay before the computer's next action, in ms.
  function think(level, rand) {
    var t = THINK[level] || THINK.fair;
    return Math.round(t[0] + (rand || Math.random)() * (t[1] - t[0]));
  }

  var Bot = { LEVELS: LEVELS, STYLE: STYLE, THINK: THINK, know: know, huntCells: huntCells, density: density, pickOne: pickOne, pick: pick, think: think };
  if (typeof module !== 'undefined' && module.exports) module.exports = Bot;
  else root.SeaBattleBot = Bot;
})(typeof window !== 'undefined' ? window : globalThis);
