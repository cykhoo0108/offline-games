// Pip Atlas rules, part 2: the 12 goal scorers, coins, the moles' cost and a season's tally. Pure.
// Each scorer takes (g, mapId) and returns { stars, cells } (cells: what it counted, for the map's outline).
(function (root) {
  'use strict';
  var A = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Atlas;
  var D = A.D, N = A.N, LANDS4 = D.DRAW;

  // Groups of touching squares of one land: [[index]].
  function groups(g, land) {
    var seen = {}, out = [];
    for (var i = 0; i < g.length; i++) {
      if (g[i] !== land || seen[i]) continue;
      var st = [i], grp = []; seen[i] = 1;
      while (st.length) {
        var c = st.pop(); grp.push(c);
        A.nbs(c).forEach(function (j) { if (g[j] === land && !seen[j]) { seen[j] = 1; st.push(j); } });
      }
      out.push(grp);
    }
    return out;
  }
  A.groups = groups;
  function filled(g, i) { return g[i] !== '.'; }
  function isEdge(i) { var x = i % N, y = Math.floor(i / N); return x === 0 || y === 0 || x === N - 1 || y === N - 1; }

  A.SCORE = {
    rows: function (g) {
      var s = 0, cells = [];
      for (var y = 0; y < N; y++) {
        var row = [];
        for (var x = 0; x < N; x++) if (g[y * N + x] === 'w') row.push(y * N + x);
        if (row.length >= 3) { s += 2; cells = cells.concat(row); }
      }
      return { stars: s, cells: cells };
    },
    deep: function (g) {
      var cells = [];
      g.forEach(function (t, i) { if (t === 'w' && A.nbs(i).every(function (j) { return filled(g, j); })) cells.push(i); });
      return { stars: cells.length, cells: cells };
    },
    edge: function (g) {
      var cells = [];
      g.forEach(function (t, i) { if (t === 'w' && isEdge(i)) cells.push(i); });
      return { stars: cells.length, cells: cells };
    },
    ponds: function (g) {
      var s = 0, cells = [];
      groups(g, 'a').forEach(function (grp) { if (grp.length >= 2 && grp.length <= 4) { s += 3; cells = cells.concat(grp); } });
      return { stars: s, cells: cells };
    },
    wet: function (g) {
      var cells = [];
      g.forEach(function (t, i) {
        var o = t === 'f' ? 'a' : t === 'a' ? 'f' : '';
        if (o && A.nbs(i).some(function (j) { return g[j] === o; })) cells.push(i);
      });
      return { stars: cells.length, cells: cells };
    },
    wide: function (g) {
      var s = 0, cells = [];
      groups(g, 'f').forEach(function (grp) { if (grp.length >= 4) { s += 3; cells = cells.concat(grp); } });
      return { stars: s, cells: cells };
    },
    market: function (g) {
      var s = 0, cells = [], used = {};
      for (var y = 0; y < N - 1; y++) for (var x = 0; x < N - 1; x++) {
        var q = [y * N + x, y * N + x + 1, (y + 1) * N + x, (y + 1) * N + x + 1];
        if (q.every(function (i) { return g[i] === 'v' && !used[i]; })) { s += 3; q.forEach(function (i) { used[i] = 1; }); cells = cells.concat(q); }
      }
      return { stars: s, cells: cells };
    },
    town: function (g) {
      var best = [];
      groups(g, 'v').forEach(function (grp) { if (grp.length > best.length) best = grp; });
      return { stars: best.length, cells: best };
    },
    busy: function (g) {
      var cells = [];
      g.forEach(function (t, i) {
        if (t !== 'v') return;
        var has = {};
        A.nbs(i).forEach(function (j) { if (LANDS4.indexOf(g[j]) >= 0 && g[j] !== 'v') has[g[j]] = 1; });
        if (Object.keys(has).length) cells.push(i);
      });
      return { stars: cells.length, cells: cells };
    },
    lines: function (g) {
      var s = 0, seen = {}, cells = [];
      for (var k = 0; k < N; k++) {
        var row = [], col = [];
        for (var j = 0; j < N; j++) { row.push(k * N + j); col.push(j * N + k); }
        [row, col].forEach(function (L) {
          if (L.every(function (i) { return filled(g, i); })) { s += 4; L.forEach(function (i) { if (!seen[i]) { seen[i] = 1; cells.push(i); } }); }
        });
      }
      return { stars: s, cells: cells };
    },
    fair: function (g, mapId) {
      var s = 0, cells = [];
      D.MAPS[mapId].marks.forEach(function (p) {
        var i = A.idx(p[0], p[1]), has = {};
        A.nbs(i).forEach(function (j) { var t = g[j]; if (LANDS4.indexOf(t) >= 0) has[t] = 1; });
        var n = Object.keys(has).length;
        if (n) { s += n; cells.push(i); }
      });
      return { stars: s, cells: cells };
    },
    block: function (g) {
      // the biggest k x k block with no empty square (largest square in a 0/1 grid)
      var dp = [], best = 0, bx = 0, by = 0;
      for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) {
        var i = y * N + x, v = 0;
        if (filled(g, i)) v = x && y ? 1 + Math.min(dp[i - 1], dp[i - N], dp[i - N - 1]) : 1;
        dp[i] = v;
        if (v > best) { best = v; bx = x; by = y; }
      }
      var cells = [];
      for (var yy = by - best + 1; yy <= by; yy++) for (var xx = bx - best + 1; xx <= bx; xx++) cells.push(yy * N + xx);
      return { stars: best >= 2 ? best * 2 : 0, cells: best >= 2 ? cells : [] };
    }
  };
  // The goal's name on this map (Hill Fair is Isle Fair on Misty Isles).
  A.goalName = function (id, mapId) { return id === 'fair' ? D.MAPS[mapId].fair : A.GOAL[id].name; };
  A.goalText = function (id, mapId) { return id === 'fair' ? 'Each ' + D.MAPS[mapId].markName + ': 1 star for each land next to it.' : A.GOAL[id].text; };

  // Coins on a map: old stones covered, landmarks with all 4 sides filled (the map's edge counts), plus card coins.
  A.coinParts = function (g, mapId, cardCoins) {
    var stones = A.stoneIdx(mapId).filter(function (i) { return filled(g, i); });
    var marks = D.MAPS[mapId].marks.map(function (p) { return A.idx(p[0], p[1]); }).filter(function (i) { return A.nbs(i).every(function (j) { return filled(g, j); }); });
    return { stones: stones, marks: marks, cards: cardCoins || 0, total: stones.length + marks.length + (cardCoins || 0) };
  };
  // The empty squares next to a mole: each costs 1 star a season.
  A.moleCost = function (g) {
    var hit = {};
    g.forEach(function (t, i) { if (t === 'm') A.nbs(i).forEach(function (j) { if (g[j] === '.') hit[j] = 1; }); });
    return Object.keys(hit).map(Number);
  };
  // A season's tally for one map: { goals: [{ k, id, stars, cells }, x2], coins, moles, total }.
  A.tally = function (g, mapId, goals, si, cardCoins) {
    var S = D.SEASONS[si], out = { goals: [], coins: A.coinParts(g, mapId, cardCoins).total, moles: A.moleCost(g).length };
    S.goals.split('').forEach(function (k) { var r = A.SCORE[goals[k]](g, mapId); out.goals.push({ k: k, id: goals[k], stars: r.stars, cells: r.cells }); });
    out.total = out.goals[0].stars + out.goals[1].stars + out.coins - out.moles;
    return out;
  };
  A.rank = function (total) { var r = D.RANKS[0][1]; D.RANKS.forEach(function (x) { if (total >= x[0]) r = x[1]; }); return r; };
  A.nextRank = function (total) { for (var i = 0; i < D.RANKS.length; i++) if (total < D.RANKS[i][0]) return D.RANKS[i]; return null; };

  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
