// Pip Rows rules (our own roll-and-cross dice game). Pure logic (no DOM): loaded by the page, by
// tests/logic-piprows.test.js and by tools/piprows-sim.js. Design: offline-apps-design/new-ideas/rows/NOTES.md.
//   6 dice: 2 white + Berry, Sun, Leaf, Sky. Berry and Sun run 2-12, Leaf and Sky 12-2. Cross left to right only.
//   Step 1: anyone may cross the white sum in one row. Step 2: the roller only, one white + one colour die in that
//   colour's row. The roller who crosses nothing takes a miss (-5). The last box (12 or 2) needs 5 crosses in the row
//   first; it locks the row (+1 cross, the die leaves, nobody crosses the row again). Ends at 2 locked rows or 4 misses.
// A game is plain JSON (saved as is; no undefined in it). The dice of turn n come from the seed and n only: same code, same dice.
(function (root) {
  'use strict';
  var R = {};
  R.ROWS = [
    { k: 'berry', name: 'Berry', up: true }, { k: 'sun', name: 'Sun', up: true },
    { k: 'leaf', name: 'Leaf', up: false }, { k: 'sky', name: 'Sky', up: false }
  ];
  R.BOXES = 11;           // numbers in a row; index 10 is the last box (12 or 2)
  R.LOCK_NEED = 5;        // crosses in the row before the last box may be crossed
  R.MISS = 5;             // points a miss costs
  R.MAX_MISS = 4;
  R.LOCKS_END = 2;
  R.MAX_SEED = 100000;
  R.SKILLS = ['easy', 'fair', 'sharp'];

  // ---- numbers ----
  R.value = function (r, i) { return R.ROWS[r].up ? i + 2 : 12 - i; };
  R.index = function (r, v) { return R.ROWS[r].up ? v - 2 : 12 - v; };
  R.points = function (n) { return n * (n + 1) / 2; };

  // ---- seeds, codes, daily ----
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  R.rng = function (a, b, c) { return mulberry32(((a >>> 0) * 2654435761 + (b >>> 0) * 40503 + (c >>> 0) * 97 + 29) >>> 0); };
  R.formatCode = function (seed) { var s = String(seed); while (s.length < 5) s = '0' + s; return 'R-' + s; };
  R.parseCode = function (text) {
    var m = /^\s*(?:R\s*[-\s#]?|#)?\s*(\d{1,5})\s*$/i.exec(String(text == null ? '' : text));
    if (!m) return null;
    var seed = parseInt(m[1], 10);
    return { seed: seed, code: R.formatCode(seed) };
  };
  R.randomCode = function (rnd) { return R.formatCode(Math.floor((rnd || Math.random)() * R.MAX_SEED)); };
  R.dateKey = function (date) {
    var d = date || new Date(), p = function (n) { return (n < 10 ? '0' : '') + n; };
    return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate());
  };
  // Same for everyone on that local date, no network (FNV hash).
  R.dailyCode = function (date) {
    var s = R.dateKey(date) + 'ROWS', h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return R.formatCode(h % R.MAX_SEED);
  };
  // The 6 dice of turn n: [white, white, berry, sun, leaf, sky].
  R.roll = function (seed, n) {
    var rnd = R.rng(seed, n, 7), d = [];
    for (var i = 0; i < 6; i++) d.push(1 + Math.floor(rnd() * 6));
    return d;
  };

  // ---- a game ----
  // players: [{ name, bot: null | 'easy' | 'fair' | 'sharp' }]
  R.newGame = function (code, players) {
    var c = R.parseCode(code) || R.parseCode(R.randomCode());
    return {
      v: 1, code: c.code, seed: c.seed, n: 0, over: false,
      locked: [0, 0, 0, 0],   // 1 once a row is locked (for everyone)
      players: players.map(function (p) {
        return { name: String(p.name || 'Player').slice(0, 14), bot: p.bot || null, x: [[], [], [], []], lk: [0, 0, 0, 0], miss: 0 };
      }),
      a: 0, turn: null
    };
  };
  function last(p, r) { var x = p.x[r]; return x.length ? x[x.length - 1] : -1; }
  R.last = last;
  R.crosses = function (p, r) { return p.x[r].length + (p.lk[r] ? 1 : 0); };
  // Can player p cross number v in row r? blocked: rows nobody may cross now.
  function canCross(p, r, v, blocked) {
    if (v < 2 || v > 12 || blocked[r]) return false;
    var i = R.index(r, v);
    if (i <= last(p, r)) return false;
    if (i === R.BOXES - 1 && p.x[r].length < R.LOCK_NEED) return false;
    return true;
  }
  R.canCross = canCross;
  function cross(G, pi, r, v, lockSet) {
    var p = G.players[pi], i = R.index(r, v);
    p.x[r].push(i);
    if (i === R.BOXES - 1) { p.lk[r] = 1; lockSet[r] = 1; }
  }
  function or(a, b) { return a.map(function (x, i) { return x || b[i] ? 1 : 0; }); }

  // Start the next turn: roll, and open step 1 for everyone.
  R.startTurn = function (G) {
    var d = R.roll(G.seed, G.n);
    G.turn = { n: G.n, a: G.a, dice: d, step: 'white', w: d[0] + d[1], white: G.players.map(function () { return -1; }),
      colour: undefined, wl: [0, 0, 0, 0], cl: [0, 0, 0, 0], miss: false, ended: false };
    // Sheets with no valid white box skip on their own.
    G.players.forEach(function (p, i) { if (!R.whiteRows(G, i).length) G.turn.white[i] = null; });
    return G.turn;
  };
  // Rows where player pi may cross the white sum (step 1).
  R.whiteRows = function (G, pi) {
    var T = G.turn, p = G.players[pi], out = [];
    if (!T || T.step !== 'white') return out;
    for (var r = 0; r < 4; r++) if (canCross(p, r, T.w, G.locked)) out.push(r);
    return out;
  };
  // Who still has to answer step 1, in the order the phone goes round: after the roller, the roller last.
  R.whiteOrder = function (G) {
    var n = G.players.length, out = [];
    for (var k = 1; k <= n; k++) out.push((G.a + k) % n);
    return out;
  };
  R.whiteWaiting = function (G) {
    var T = G.turn;
    return R.whiteOrder(G).filter(function (i) { return T.white[i] === -1; });
  };
  // Player pi answers step 1: a row index, or null (skip). Returns false for a bad pick.
  R.markWhite = function (G, pi, r) {
    var T = G.turn;
    if (!T || T.step !== 'white' || T.white[pi] !== -1) return false;
    if (r === null) { T.white[pi] = null; return true; }
    if (R.whiteRows(G, pi).indexOf(r) < 0) return false;
    cross(G, pi, r, T.w, T.wl);
    T.white[pi] = r;
    return true;
  };
  // After everyone answered step 1: white locks apply, then step 2 for the roller (or the game ends).
  R.closeWhite = function (G) {
    var T = G.turn;
    if (!T || T.step !== 'white' || R.whiteWaiting(G).length) return false;
    G.locked = or(G.locked, T.wl);
    if (R.endReason(G)) { T.step = 'done'; T.ended = true; G.over = true; return true; }
    T.step = 'colour';
    if (!R.colourPicks(G).length) T.colour = null;
    return true;
  };
  // Step 2 picks for the roller: { r, v, wi (white die 0/1), c (colour die value) }, one per row and value.
  R.colourPicks = function (G) {
    var T = G.turn, out = [], seen = {};
    if (!T || T.step !== 'colour') return out;
    var p = G.players[T.a];
    for (var r = 0; r < 4; r++) {
      if (G.locked[r]) continue;
      for (var wi = 0; wi < 2; wi++) {
        var v = T.dice[wi] + T.dice[2 + r];
        if (seen[r + ':' + v] || !canCross(p, r, v, G.locked)) continue;
        seen[r + ':' + v] = 1;
        out.push({ r: r, v: v, wi: wi, c: T.dice[2 + r] });
      }
    }
    out.sort(function (a, b) { return a.r - b.r || R.index(a.r, a.v) - R.index(b.r, b.v); });
    return out;
  };
  // The roller's step 2: { r, v } or null (no colour cross).
  R.markColour = function (G, pick) {
    var T = G.turn;
    if (!T || T.step !== 'colour' || T.colour !== undefined) return false;
    if (pick === null) { T.colour = null; return true; }
    var ok = R.colourPicks(G).some(function (q) { return q.r === pick.r && q.v === pick.v; });
    if (!ok) return false;
    cross(G, T.a, pick.r, pick.v, T.cl);
    T.colour = { r: pick.r, v: pick.v };
    return true;
  };
  // Did seat i cross the white sum this turn? (white[i]: -1 waiting, null skipped, else the row)
  R.tookWhite = function (T, i) { return typeof T.white[i] === 'number' && T.white[i] >= 0; };
  // Would the roller take a miss if the turn ended now?
  R.rollerCrossed = function (G) {
    var T = G.turn;
    return R.tookWhite(T, T.a) || !!T.colour;
  };
  // End the turn: a miss for a roller who crossed nothing, colour locks apply, the game may end, the next roller.
  R.endTurn = function (G) {
    var T = G.turn;
    if (!T || T.ended) return false;
    if (T.step === 'white') return false;
    if (T.step === 'colour' && T.colour === undefined) return false;
    if (!R.rollerCrossed(G)) { G.players[T.a].miss++; T.miss = true; }
    G.locked = or(G.locked, T.cl);
    T.step = 'done'; T.ended = true;
    if (R.endReason(G)) G.over = true;
    else { G.n++; G.a = (G.a + 1) % G.players.length; }
    return true;
  };
  // '' while the game goes on; 'locks' (2 rows locked) or 'misses' (a sheet has 4).
  R.endReason = function (G) {
    var n = G.locked.reduce(function (s, x) { return s + x; }, 0);
    if (n >= R.LOCKS_END) return 'locks';
    if (G.players.some(function (p) { return p.miss >= R.MAX_MISS; })) return 'misses';
    return '';
  };

  // ---- scores ----
  R.rowPoints = function (p, r) { return R.points(R.crosses(p, r)); };
  R.score = function (p) {
    var s = 0;
    for (var r = 0; r < 4; r++) s += R.rowPoints(p, r);
    return s - R.MISS * p.miss;
  };
  // Seats in finishing order. A tie on points goes to fewer misses, then shares the place.
  R.ranking = function (G) {
    var list = G.players.map(function (p, i) { return { i: i, score: R.score(p), miss: p.miss }; });
    list.sort(function (a, b) { return b.score - a.score || a.miss - b.miss || a.i - b.i; });
    var place = 0;
    list.forEach(function (e, k) {
      if (k === 0 || e.score !== list[k - 1].score || e.miss !== list[k - 1].miss) place = k + 1;
      e.place = place;
    });
    return list;
  };
  R.winners = function (G) { return R.ranking(G).filter(function (e) { return e.place === 1; }).map(function (e) { return e.i; }); };

  R.clone = function (G) { return JSON.parse(JSON.stringify(G)); };
  // A saved game read back strictly: anything odd reads as no game.
  R.valid = function (G) {
    try {
      if (!G || G.v !== 1 || !R.parseCode(G.code) || !Array.isArray(G.players) || G.players.length < 2 || G.players.length > 5) return false;
      if (!Array.isArray(G.locked) || G.locked.length !== 4 || !(G.n >= 0) || !(G.a >= 0 && G.a < G.players.length)) return false;
      var T = G.turn;
      if (T !== null && (!T || !Array.isArray(T.dice) || T.dice.length !== 6 || !Array.isArray(T.white) || T.white.length !== G.players.length ||
        ['white', 'colour', 'done'].indexOf(T.step) < 0 || !Array.isArray(T.wl) || !Array.isArray(T.cl))) return false;
      return G.players.every(function (p) {
        return p && Array.isArray(p.x) && p.x.length === 4 && p.x.every(function (a, r) {
          return Array.isArray(a) && a.every(function (i, k) { return i === (i | 0) && i >= 0 && i < R.BOXES && (k === 0 || i > a[k - 1]); });
        }) && Array.isArray(p.lk) && p.miss >= 0 && p.miss <= R.MAX_MISS && (p.bot === null || R.SKILLS.indexOf(p.bot) >= 0);
      });
    } catch (e) { return false; }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
  else root.PipRows = R;
})(typeof window !== 'undefined' ? window : globalThis);
