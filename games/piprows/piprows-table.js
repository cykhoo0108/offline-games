// Pip Rows at a table: one phone is the Host (the dice), every person crosses on their own phone. Pure logic (no
// DOM): loaded by the page and by tests/logic-piprows-table.test.js. Design: offline-apps-design/new-ideas/rows/HOSTPLAYER.md.
//   No phone talks to another. PipRows.roll(seed, n) gives turn n's dice from the code and n only, so the host's
//   turn 7 and every player's turn 7 show the same 6 dice. Turn n is seat (n mod size)'s roll: only that phone opens
//   step 2 and only that sheet can take a miss. Locks by other people are told out loud and tapped in (report).
//   A host game: { v, k: 'host', code, seed, names, n, shown, locked, over, why }
//   A table sheet: { v, k: 'table', code, seed, size, seat, names (Host + Play) | null, n, locked, players: [me],
//     turn, over, why }. players[0] has the PipRows player shape, so PipRows.score and the sheet drawing work on it.
(function (root) {
  'use strict';
  var R = root.PipRows || (typeof require === 'function' ? require('./piprows.js') : null);
  var T = {};
  T.MIN = 2; T.MAX = 5;

  function count(a) { return a.reduce(function (s, x) { return s + (x ? 1 : 0); }, 0); }
  T.roller = function (n, size) { return n % size; };

  // ---- the Host only phone ----
  T.newHost = function (code, names) {
    var c = R.parseCode(code) || R.parseCode(R.randomCode());
    names = (names || []).slice(0, T.MAX).map(function (s, i) { return String(s || '').trim().slice(0, 14) || 'Player ' + (i + 1); });
    while (names.length < T.MIN) names.push('Player ' + (names.length + 1));
    return { v: 1, k: 'host', code: c.code, seed: c.seed, names: names, n: 0, shown: false, locked: [0, 0, 0, 0], over: false, why: '' };
  };
  // The dice on the host now (null before the first Roll).
  T.hostDice = function (H) { return H.shown ? R.roll(H.seed, H.n) : null; };
  // Roll (the first time), then Next roll: the next turn and the next roller.
  T.hostNext = function (H) {
    if (H.over) return false;
    if (!H.shown) H.shown = true; else H.n++;
    return true;
  };
  T.hostBack = function (H) {
    if (H.over) return false;
    if (H.n > 0) H.n--; else if (H.shown) H.shown = false; else return false;
    return true;
  };
  // Rolls so far, newest first: [{ n, w (white sum), a (roller seat) }].
  T.hostPast = function (H, max) {
    var out = [];
    if (!H.shown) return out;
    for (var n = H.n; n >= 0 && out.length < (max || 8); n--) {
      var d = R.roll(H.seed, n);
      out.push({ n: n, w: d[0] + d[1], a: T.roller(n, H.names.length) });
    }
    return out;
  };
  // A lock chip on the host: on / off. 2 locked rows end the game (Not over yet takes the last one back).
  T.hostLock = function (H, r) {
    if (r < 0 || r > 3 || (H.over && !H.locked[r])) return false;
    H.locked[r] = H.locked[r] ? 0 : 1;
    if (count(H.locked) >= R.LOCKS_END) { H.over = true; H.why = 'locks'; }
    else if (H.why === 'locks') { H.over = false; H.why = ''; }
    return true;
  };
  T.hostEnd = function (H) { if (H.over) return false; H.over = true; H.why = 'misses'; return true; };
  // Not over yet (a wrong lock tap or Game over): the game goes on; the host taps the wrong lock chip off.
  T.hostResume = function (H) { if (!H.over) return false; H.over = false; H.why = ''; return true; };

  // ---- a sheet at the table (Player, Host + Play) ----
  // opt: { size 2-5, seat 0..size-1, names (Host + Play: the table's names; seat 0 is the host) }
  T.newTable = function (code, opt) {
    var c = R.parseCode(code) || R.parseCode(R.randomCode());
    var names = opt.names ? T.newHost(c.code, opt.names).names : null;
    var size = names ? names.length : Math.max(T.MIN, Math.min(T.MAX, opt.size | 0));
    var seat = Math.max(0, Math.min(size - 1, opt.seat | 0));
    return {
      v: 1, k: 'table', code: c.code, seed: c.seed, size: size, seat: seat, names: names, n: 0,
      locked: [0, 0, 0, 0], over: false, why: '',
      players: [{ name: names ? names[seat] : 'Seat ' + (seat + 1), bot: null, x: [[], [], [], []], lk: [0, 0, 0, 0], miss: 0 }],
      turn: null
    };
  };
  T.me = function (P) { return P.players[0]; };
  T.mine = function (P, n) { return T.roller(n == null ? P.n : n, P.size) === P.seat; };
  T.dice = function (P) { return P.turn && !P.turn.ended ? P.turn.dice : null; };
  // Show the roll: turn n's dice, step 1 for this sheet (it skips by itself when no box takes the white sum).
  T.roll = function (P) {
    if (P.over || (P.turn && !P.turn.ended)) return false;
    var d = R.roll(P.seed, P.n);
    P.turn = { n: P.n, dice: d, w: d[0] + d[1], mine: T.mine(P), step: 'white', white: -1, colour: undefined,
      wl: [0, 0, 0, 0], cl: [0, 0, 0, 0], miss: false, ended: false, auto: false };
    if (!T.whiteRows(P).length) { P.turn.auto = true; afterWhite(P, null); }
    return true;
  };
  T.whiteRows = function (P) {
    var U = P.turn, out = [];
    if (!U || U.step !== 'white') return out;
    for (var r = 0; r < 4; r++) if (R.canCross(T.me(P), r, U.w, P.locked)) out.push(r);
    return out;
  };
  function cross(P, r, v, set) {
    var p = T.me(P), i = R.index(r, v);
    p.x[r].push(i);
    if (i === R.BOXES - 1) { p.lk[r] = 1; set[r] = 1; }
  }
  function afterWhite(P, r) {
    var U = P.turn;
    U.white = r;
    for (var k = 0; k < 4; k++) if (U.wl[k]) P.locked[k] = 1;
    if (U.mine && count(P.locked) < R.LOCKS_END) {
      U.step = 'colour';
      if (!T.colourPicks(P).length) finish(P, null);
    } else finish(P, undefined, !U.mine || count(P.locked) >= R.LOCKS_END);
  }
  // Step 1: a row index, or null (skip).
  T.markWhite = function (P, r) {
    var U = P.turn;
    if (!U || U.step !== 'white') return false;
    if (r === null) { afterWhite(P, null); return true; }
    if (T.whiteRows(P).indexOf(r) < 0) return false;
    cross(P, r, U.w, U.wl);
    afterWhite(P, r);
    return true;
  };
  // Step 2 (the roller only): { r, v, wi, c }, one per row and value.
  T.colourPicks = function (P) {
    var U = P.turn, out = [], seen = {};
    if (!U || U.step !== 'colour') return out;
    for (var r = 0; r < 4; r++) {
      if (P.locked[r]) continue;
      for (var wi = 0; wi < 2; wi++) {
        var v = U.dice[wi] + U.dice[2 + r];
        if (seen[r + ':' + v] || !R.canCross(T.me(P), r, v, P.locked)) continue;
        seen[r + ':' + v] = 1;
        out.push({ r: r, v: v, wi: wi, c: U.dice[2 + r] });
      }
    }
    out.sort(function (a, b) { return a.r - b.r || R.index(a.r, a.v) - R.index(b.r, b.v); });
    return out;
  };
  T.markColour = function (P, pick) {
    var U = P.turn;
    if (!U || U.step !== 'colour') return false;
    if (pick === null) { finish(P, null); return true; }
    if (!T.colourPicks(P).some(function (q) { return q.r === pick.r && q.v === pick.v; })) return false;
    cross(P, pick.r, pick.v, U.cl);
    finish(P, { r: pick.r, v: pick.v });
    return true;
  };
  T.crossed = function (U) { return (typeof U.white === 'number' && U.white >= 0) || !!U.colour; };
  // The turn ends by itself: the roller who crossed nothing takes a miss, colour locks apply, the game may end.
  // noMiss: the game ended in step 1 (as in pass-the-phone play, no miss then).
  function finish(P, colour, noMiss) {
    var U = P.turn;
    U.colour = colour === undefined ? undefined : colour;
    if (U.colour === undefined) delete U.colour;
    if (U.mine && !noMiss && !T.crossed(U)) { T.me(P).miss++; U.miss = true; }
    for (var k = 0; k < 4; k++) if (U.cl[k]) P.locked[k] = 1;
    U.step = 'done'; U.ended = true;
    P.n++;
    var why = T.endReason(P);
    if (why) { P.over = true; P.why = why; }
  }
  // Someone else locked row r: tap to say so, tap again to take it back. Not a row this sheet locked itself.
  T.report = function (P, r) {
    if (r < 0 || r > 3 || T.me(P).lk[r]) return false;
    if (P.over && !P.locked[r]) return false;
    P.locked[r] = P.locked[r] ? 0 : 1;
    var between = !P.turn || P.turn.ended;
    if (P.locked[r] && between && count(P.locked) >= R.LOCKS_END) { P.over = true; P.why = 'locks'; }
    if (!P.locked[r] && P.over && P.why === 'locks' && count(P.locked) < R.LOCKS_END) { P.over = false; P.why = ''; }
    return true;
  };
  // Someone else's 4th miss (or the host says so): the game is over.
  T.callEnd = function (P) {
    if (P.over || (P.turn && !P.turn.ended)) return false;
    P.over = true; P.why = 'called';
    return true;
  };
  T.endReason = function (P) {
    if (count(P.locked) >= R.LOCKS_END) return 'locks';
    if (T.me(P).miss >= R.MAX_MISS) return 'misses';
    return '';
  };
  T.score = function (P) { return R.score(T.me(P)); };
  T.clone = function (X) { return JSON.parse(JSON.stringify(X)); };

  function bits(a) { return Array.isArray(a) && a.length === 4 && a.every(function (x) { return x === 0 || x === 1; }); }
  T.valid = function (X) {
    try {
      if (!X || X.v !== 1 || !R.parseCode(X.code) || !(X.n >= 0) || X.n !== (X.n | 0) || !bits(X.locked)) return false;
      if (X.k === 'host') return Array.isArray(X.names) && X.names.length >= T.MIN && X.names.length <= T.MAX && typeof X.shown === 'boolean';
      if (X.k !== 'table' || !(X.size >= T.MIN && X.size <= T.MAX) || !(X.seat >= 0 && X.seat < X.size)) return false;
      if (X.names !== null && (!Array.isArray(X.names) || X.names.length !== X.size)) return false;
      if (!Array.isArray(X.players) || X.players.length !== 1) return false;
      var p = X.players[0];
      if (!p || !Array.isArray(p.x) || p.x.length !== 4 || !bits(p.lk) || !(p.miss >= 0 && p.miss <= R.MAX_MISS)) return false;
      if (!p.x.every(function (a) { return Array.isArray(a) && a.every(function (i, k) { return i === (i | 0) && i >= 0 && i < R.BOXES && (k === 0 || i > a[k - 1]); }); })) return false;
      var U = X.turn;
      if (U !== null && (!U || !Array.isArray(U.dice) || U.dice.length !== 6 || ['white', 'colour', 'done'].indexOf(U.step) < 0 || !bits(U.wl) || !bits(U.cl))) return false;
      return true;
    } catch (e) { return false; }
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else root.PipRowsTable = T;
})(typeof window !== 'undefined' ? window : globalThis);
