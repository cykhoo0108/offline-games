// Pip Atlas rules, part 3: one game on this phone. Modes: solo, pass (2-4 mappers, one phone), host (flips only),
// player (draws its own map, the host's code). Phases: card (draw it), hand (pass the phone), mole (the app dug
// moles in), season (a season's tally), over. Undo takes back the last draw (or a host's last flip). Pure.
(function (root) {
  'use strict';
  var A = typeof module !== 'undefined' && module.exports ? require('./score.js') : root.Atlas;
  var T = root.AtlasTargets || (typeof require === 'function' ? require('../data/targets.js') : null);
  var D = A.D;
  A.MODES = ['solo', 'pass', 'host', 'player'];
  A.HIST = 30;

  A.newGame = function (o) {
    var mode = A.MODES.indexOf(o.mode) >= 0 ? o.mode : 'solo', map = D.MAPS[o.map] ? o.map : 'A';
    var code = A.codeOk(o.code) ? o.code : A.randomCode();
    var names = mode === 'pass' ? (o.names || []).slice(0, 4) : mode === 'host' ? [] : ['You'];
    if (mode === 'pass' && names.length < 2) names = ['Mapper 1', 'Mapper 2'];
    var deal = A.deal(code), g0 = A.newGrid(map).join('');
    var G = { v: 1, mode: mode, code: code, map: map, names: names, goals: deal.goals, seasons: deal.seasons, si: 0, k: 0, turn: 0,
      phase: 'card', maps: names.map(function () { return { g: g0, cc: 0, sc: [] }; }), hist: [], daily: !!o.daily, start: o.now || 0, recorded: false };
    if (mode === 'solo') G.target = A.target(map, deal.goals);
    enter(G);
    return G;
  };
  A.target = function (map, goals) {
    var t = T && T[map] && T[map][goals.A + '.' + goals.B + '.' + goals.C + '.' + goals.D];
    return typeof t === 'number' ? t : 40;
  };

  A.card = function (G) { return G.seasons[G.si] ? G.seasons[G.si][G.k] : null; };
  A.season = function (G) { return D.SEASONS[Math.min(G.si, 3)]; };
  A.timeUsed = function (G) { return A.timeAt({ seasons: G.seasons }, Math.min(G.si, 3), G.k); };
  A.grid = function (G, p) { return G.maps[p].g.split(''); };
  // The draw on offer for mapper p this card (see A.option).
  A.offer = function (G, p) { var id = A.card(G); return id ? A.option(A.grid(G, p), id) : null; };

  function snap(G) {
    var c = {};
    for (var k in G) if (k !== 'hist') c[k] = G[k];
    G.hist.push(JSON.stringify(c));
    if (G.hist.length > A.HIST) G.hist.shift();
  }
  A.canUndo = function (G) { return G.hist.length > 0 && G.phase !== 'over'; };
  A.undo = function (G) {
    if (!A.canUndo(G)) return false;
    var o = JSON.parse(G.hist.pop());
    for (var k in o) G[k] = o[k];
    return true;
  };

  // On a new card: a mole card digs into every map at once (phase mole); else the mapper (or the phone) draws.
  function enter(G) {
    var id = A.card(G);
    G.turn = 0;
    if (id && A.CARD[id].mole) {
      G.dug = G.maps.map(function (M) { var g = M.g.split(''), cells = A.moleCells(g, id); cells.forEach(function (i) { g[i] = 'm'; }); M.g = g.join(''); return cells; });
      G.phase = 'mole';
    } else {
      G.dug = null;
      G.phase = G.mode === 'pass' ? 'hand' : 'card';
    }
  }
  function nextCard(G) {
    G.k++;
    if (G.k >= G.seasons[G.si].length) {
      G.phase = 'season';
      G.maps.forEach(function (M) { M.sc[G.si] = A.tally(M.g.split(''), G.map, G.goals, G.si, M.cc).total; });
      return;
    }
    enter(G);
  }
  // Draw on mapper p's map: spot = { cells (as turned), x, y, land }. Returns true when drawn.
  A.draw = function (G, p, spot) {
    if (G.phase !== 'card' || G.mode === 'host' || p !== G.turn || !spot) return false;
    var off = A.offer(G, p), g = A.grid(G, p);
    if (!off || off.mole || off.lands.indexOf(spot.land) < 0 || !Array.isArray(spot.cells)) return false;
    var want = JSON.stringify(A.norm(spot.cells));
    if (!A.orients(off.cells).some(function (o) { return JSON.stringify(o.cells) === want; })) return false;
    if (!A.fits(g, spot.cells, spot.x, spot.y)) return false;
    snap(G);
    A.cellsAt(spot.cells, spot.x, spot.y).forEach(function (i) { g[i] = spot.land; });
    var M = G.maps[p];
    M.g = g.join('');
    if (off.coin) M.cc++;
    if (G.mode === 'pass' && G.turn < G.maps.length - 1) { G.turn++; G.phase = 'hand'; return true; }
    nextCard(G);
    return true;
  };
  // Pass the phone: the next mapper has it.
  A.handOk = function (G) { if (G.phase !== 'hand') return false; G.phase = 'card'; return true; };
  // Moles seen: on to the next card.
  A.moleOk = function (G) { if (G.phase !== 'mole') return false; snap(G); nextCard(G); return true; };
  // Host: flip the next card (the host draws nothing).
  A.hostNext = function (G) { if (G.mode !== 'host' || G.phase !== 'card') return false; snap(G); nextCard(G); return true; };
  // Season tally seen: on to the next season, or the end.
  A.seasonOk = function (G) {
    if (G.phase !== 'season') return false;
    G.hist = [];
    G.si++; G.k = 0;
    if (G.si >= 4) { G.phase = 'over'; return true; }
    enter(G);
    return true;
  };
  A.total = function (G, p) { return G.maps[p].sc.reduce(function (s, v) { return s + (v || 0); }, 0); };
  // The end: [{ p, name, total, rank }] best first (ties keep the mapper order).
  A.board = function (G) {
    return G.maps.map(function (M, p) { var t = A.total(G, p); return { p: p, name: G.names[p], total: t, rank: A.rank(t) }; })
      .sort(function (a, b) { return b.total - a.total || a.p - b.p; });
  };

  // A saved game, checked. Returns the game or null.
  A.load = function (G) {
    if (!G || G.v !== 1 || A.MODES.indexOf(G.mode) < 0 || !D.MAPS[G.map] || !A.codeOk(G.code)) return null;
    if (!Array.isArray(G.maps) || !Array.isArray(G.seasons) || G.seasons.length !== 4) return null;
    var deal = A.deal(G.code);
    if (JSON.stringify(deal.seasons) !== JSON.stringify(G.seasons)) return null;   // a deal from another version of the deck
    if (!G.maps.every(function (M) { return M && typeof M.g === 'string' && M.g.length === A.N * A.N && Array.isArray(M.sc); })) return null;
    if (['card', 'hand', 'mole', 'season', 'over'].indexOf(G.phase) < 0) return null;
    if (!Array.isArray(G.hist)) G.hist = [];
    return G;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = A;
})(typeof window !== 'undefined' ? window : globalThis);
