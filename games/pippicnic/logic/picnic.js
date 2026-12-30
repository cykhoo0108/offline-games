// Pip Picnic rules (v2). Pure logic (no DOM), loaded by the page and by tests/logic-pippicnic.test.js.
// A level is a picture of blocks ('.' empty, a letter a block of that colour), a tray of tiles in columns, and a
// number of active slots. A tile is a colour and a number of ants ('r5'). Tap the front tile of a column while a
// slot is free: it takes the slot. Then the ants run: every active tile, slot by slot, round after round, sends one
// ant to eat its colour's open block nearest the ant hill (a block is open when it touches the cloth rim or an eaten
// cell). The board is checked again after every single eat, so a tile whose blocks were walled in starts the moment
// one opens. A tile at 0 leaves its slot. Per colour, the tile numbers add up to the block count exactly.
// Win: no blocks left. Lost: blocks left, no ant can eat, and no tile can be placed (slots full or tray empty).
(function (root) {
  'use strict';
  var P = {};

  P.parse = function (level) {
    var rows = level.rows, h = rows.length, w = rows[0].length, cells = [];
    for (var y = 0; y < h; y++) {
      if (rows[y].length !== w) throw new Error('row ' + y + ' of ' + (level.id || '?') + ' is ' + rows[y].length + ' wide');
      for (var x = 0; x < w; x++) cells.push(rows[y][x] === '.' ? '' : rows[y][x]);
    }
    return { w: w, h: h, cells: cells };
  };

  // The tray as columns of { c, n }.
  P.tiles = function (level) {
    return level.cols.map(function (col) { return col.map(function (t) { return { c: t[0], n: +t.slice(1) }; }); });
  };

  // Level data problems (empty when fine): exact counts per colour, every colour in the palette, a sane slot count.
  P.check = function (level) {
    var b = P.parse(level), need = {}, have = {}, bad = [], keys = {};
    b.cells.forEach(function (c) { if (c) { need[c] = (need[c] || 0) + 1; keys[c] = 1; } });
    P.tiles(level).forEach(function (col) { col.forEach(function (t) { have[t.c] = (have[t.c] || 0) + t.n; keys[t.c] = 1; if (!(t.n > 0)) bad.push('tile ' + t.c + t.n); }); });
    Object.keys(keys).forEach(function (c) {
      if ((need[c] || 0) !== (have[c] || 0)) bad.push(c + ': ' + (need[c] || 0) + ' blocks, tiles hold ' + (have[c] || 0));
      if (level.pal && !level.pal[c]) bad.push(c + ': not in the palette');
    });
    if (!(level.slots >= 1 && level.slots <= 6)) bad.push('slots ' + level.slots);
    return bad;
  };

  P.newGame = function (level) {
    var b = P.parse(level), s = { w: b.w, h: b.h, cells: b.cells, total: 0, left: 0, tray: P.tiles(level),
      at: level.cols.map(function () { return 0; }), slots: [], cap: level.slots, moves: [], next: 1 };
    s.total = s.left = b.cells.filter(Boolean).length;
    return s;
  };

  P.clone = function (s) {
    return { w: s.w, h: s.h, cells: s.cells.slice(), total: s.total, left: s.left, tray: s.tray, at: s.at.slice(),
      slots: s.slots.map(function (t) { return { c: t.c, n: t.n, id: t.id }; }), cap: s.cap, moves: s.moves.slice(), next: s.next };
  };

  // Walk steps from the ant hill (the bottom middle of the cloth rim) over open cells: the rim and eaten cells.
  // An array on the (w+2) x (h+2) rim grid; -1 = not reached.
  P.walk = function (s) {
    var W = s.w + 2, H = s.h + 2, n = W * H, dist = [], q = [], start = (H - 1) * W + (W >> 1);
    for (var z = 0; z < n; z++) dist.push(-1);
    function open(X, Y) { return X === 0 || Y === 0 || X === W - 1 || Y === H - 1 || s.cells[(Y - 1) * s.w + X - 1] === ''; }
    dist[start] = 0; q.push(start);
    for (var k = 0; k < q.length; k++) {
      var p = q[k], X = p % W, Y = (p - X) / W, d = dist[p];
      if (X < W - 1 && dist[p + 1] < 0 && open(X + 1, Y)) { dist[p + 1] = d + 1; q.push(p + 1); }
      if (X > 0 && dist[p - 1] < 0 && open(X - 1, Y)) { dist[p - 1] = d + 1; q.push(p - 1); }
      if (Y < H - 1 && dist[p + W] < 0 && open(X, Y + 1)) { dist[p + W] = d + 1; q.push(p + W); }
      if (Y > 0 && dist[p - W] < 0 && open(X, Y - 1)) { dist[p - W] = d + 1; q.push(p - W); }
    }
    return dist;
  };

  function near(s, i, dist) {
    var W = s.w + 2, x = i % s.w, y = (i - x) / s.w, p = (y + 1) * W + x + 1, d = 1e9, v;
    v = dist[p + 1]; if (v >= 0 && v < d) d = v;
    v = dist[p - 1]; if (v >= 0 && v < d) d = v;
    v = dist[p + W]; if (v >= 0 && v < d) d = v;
    v = dist[p - W]; if (v >= 0 && v < d) d = v;
    return d;
  }

  // The open block of colour c nearest the hill (ties: first in reading order), or -1.
  P.nearest = function (s, c, dist) {
    dist = dist || P.walk(s);
    var best = -1, bd = 1e9;
    for (var i = 0; i < s.cells.length; i++) {
      if (s.cells[i] !== c) continue;
      var d = near(s, i, dist);
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  };

  // Every open block: { index: true }.
  P.open = function (s) {
    var dist = P.walk(s), out = {};
    for (var i = 0; i < s.cells.length; i++) if (s.cells[i] && near(s, i, dist) < 1e9) out[i] = true;
    return out;
  };

  P.left = function (s, c) { var n = 0; for (var i = 0; i < s.cells.length; i++) if (s.cells[i] === c) n++; return n; };

  // Run the ants until nothing can eat. Changes s. Returns the eats in order: [{ c, i, id }] (id: the slot tile's).
  // Same result as P.nearest after every eat, but fast on big boards: the walk is built once and then mended after
  // each eat (an eaten cell joins the open ground and can only make walks shorter), and each colour keeps a list of
  // its blocks in reading order.
  P.settle = function (s) {
    var log = [], dist = null, list = {}, W = s.w + 2;
    // an empty cell the walk has not reached yet (a gap inside the picture)
    function hole(m) { var X = m % W, Y = (m - X) / W; return X > 0 && Y > 0 && X < W - 1 && Y <= s.h && s.cells[(Y - 1) * s.w + X - 1] === ''; }
    function eat(i) {
      var x = i % s.w, p = ((i - x) / s.w + 1) * W + x + 1, d = 1e9, q = [p], nb = [1, -1, W, -W];
      for (var j = 0; j < 4; j++) if (dist[p + nb[j]] >= 0 && dist[p + nb[j]] < d) d = dist[p + nb[j]];
      dist[p] = d + 1;
      for (var k = 0; k < q.length; k++) {
        var a = q[k], da = dist[a] + 1, ax = a % W;
        for (j = 0; j < 4; j++) {
          if ((j === 0 && ax === W - 1) || (j === 1 && ax === 0)) continue;
          var m = a + nb[j]; if (m < 0 || m >= dist.length) continue;
          if (dist[m] > da || (dist[m] < 0 && hole(m))) { dist[m] = da; q.push(m); }
        }
      }
    }
    function best(c) {
      var L = list[c], bi = -1, bd = 1e9;
      if (!L) { L = list[c] = []; for (var i = 0; i < s.cells.length; i++) if (s.cells[i] === c) L.push(i); }
      for (var k = 0; k < L.length; k++) {
        var b = L[k]; if (s.cells[b] !== c) { L.splice(k--, 1); continue; }
        var x = b % s.w, p = ((b - x) / s.w + 1) * W + x + 1, d = 1e9, v;
        v = dist[p + 1]; if (v >= 0 && v < d) d = v;
        v = dist[p - 1]; if (v >= 0 && v < d) d = v;
        v = dist[p + W]; if (v >= 0 && v < d) d = v;
        v = dist[p - W]; if (v >= 0 && v < d) d = v;
        if (d < bd) { bd = d; bi = b; }
      }
      return bi;
    }
    for (;;) {
      var ate = false;
      for (var k = 0; k < s.slots.length; k++) {
        var t = s.slots[k]; if (t.n <= 0) continue;
        if (!dist) dist = P.walk(s);
        var i = best(t.c);
        if (i < 0) continue;
        s.cells[i] = ''; s.left--; t.n--; ate = true; log.push({ c: t.c, i: i, id: t.id });
        eat(i);
      }
      s.slots = s.slots.filter(function (x) { return x.n > 0; });
      if (!ate) return log;
    }
  };

  // Columns whose front tile can be placed now (empty when the slots are full).
  P.canPick = function (s) {
    var out = [];
    if (s.slots.length >= s.cap) return out;
    for (var k = 0; k < s.tray.length; k++) if (s.at[k] < s.tray[k].length) out.push(k);
    return out;
  };
  P.front = function (s, k) { return s.at[k] < s.tray[k].length ? s.tray[k][s.at[k]] : null; };

  // Place the front tile of column k. Returns { ok, why ('full' | 'empty'), tile, log, state }. Never changes s.
  P.pick = function (s, k) {
    var t = s.tray[k] && P.front(s, k);
    if (!t) return { ok: false, why: 'empty', log: [], state: s };
    if (s.slots.length >= s.cap) return { ok: false, why: 'full', log: [], state: s };
    var n = P.clone(s), id = n.next++;
    n.at[k]++; n.slots.push({ c: t.c, n: t.n, id: id }); n.moves.push(k);
    var log = P.settle(n);
    return { ok: true, why: 'ok', tile: { c: t.c, n: t.n, id: id }, log: log, state: n };
  };

  P.won = function (s) { return s.left === 0; };
  P.lost = function (s) { return !P.won(s) && P.canPick(s).length === 0; };
  // Slot tiles with no open block of their colour (after a settle every slot tile waits).
  P.waiting = function (s) { var d = P.walk(s); return s.slots.filter(function (t) { return P.nearest(s, t.c, d) < 0; }); };

  // A fresh game, with any ants that can eat before the first tap already run (none in a real level).
  P.start = function (level) { var s = P.newGame(level); P.settle(s); return s; };
  // Replay column taps; refused ones are skipped.
  P.replay = function (level, moves) {
    var s = P.start(level);
    (moves || []).forEach(function (k) { var r = P.pick(s, k); if (r.ok) s = r.state; });
    return s;
  };

  function key(s) {
    return s.cells.join(',') + '|' + s.at.join(',') + '|' + s.slots.map(function (t) { return t.c + t.n; }).sort().join(',');
  }

  // Find a winning tap order from a level (or a state). Memo on board + tray + slots. cap: how many winning orders
  // to count before it stops (default 1: big boards have far too many to count them all).
  P.solve = function (from, cap) {
    var s0 = from.rows ? P.start(from) : from, memo = {}, states = 0, max = cap || 1;
    function go(s) {
      if (P.won(s)) return 1;
      var kk = key(s); if (kk in memo) return memo[kk];
      states++;
      var w = 0, m = P.canPick(s);
      for (var j = 0; j < m.length && w < max; j++) w += go(P.pick(s, m[j]).state);
      memo[kk] = w;
      return w;
    }
    var wins = go(s0), line = [], s = s0;
    while (!P.won(s)) {
      var m = P.canPick(s).filter(function (k) { return go(P.pick(s, k).state) > 0; });
      if (!m.length) break;
      line.push(m[0]); s = P.pick(s, m[0]).state;
    }
    return { wins: wins, states: states, line: line };
  };

  // The first column of a winning line from s, or null when nothing wins from here. budget: states to look at
  // (default 6000) before it gives up and names a column whose colour can eat now (so a tap never freezes the page).
  P.hint = function (s, budget) {
    var memo = {}, left = budget || 6000;
    function wins(t) {
      if (P.won(t)) return true;
      var kk = key(t); if (kk in memo) return memo[kk];
      if (--left < 0) throw P;
      memo[kk] = false;
      var m = P.canPick(t);
      for (var j = 0; j < m.length; j++) if (wins(P.pick(t, m[j]).state)) { memo[kk] = true; break; }
      return memo[kk];
    }
    var m = P.canPick(s);
    try {
      for (var j = 0; j < m.length; j++) if (wins(P.pick(s, m[j]).state)) return m[j];
    } catch (e) {
      if (e !== P) throw e;
      var d = P.walk(s), now = m.filter(function (k) { return P.nearest(s, P.front(s, k).c, d) >= 0; });
      return now.length ? now[0] : m[0];
    }
    return null;
  };

  // ---- bots for tuning (tools/pippicnic-sim.js and the tests) ----
  P.rng = function (seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  // random: any front tile. casual (human-like): looks only at the front tiles; 80% of the time taps one whose
  // colour has an open block now, else any. careful: casual plus a 1-tap look-ahead that skips a tap that jams at once.
  P.bot = function (level, kind, r) {
    var s = P.start(level);
    while (!P.won(s) && !P.lost(s)) {
      var m = P.canPick(s), d = P.walk(s), choice;
      var now = m.filter(function (k) { return P.nearest(s, P.front(s, k).c, d) >= 0; });
      if (kind === 'random') choice = m;
      else if (kind === 'casual') choice = now.length && r() < 0.8 ? now : m;
      else {
        var safe = m.filter(function (k) { return !P.lost(P.pick(s, k).state); });
        var good = now.filter(function (k) { return safe.indexOf(k) >= 0; });
        choice = r() < 0.1 ? m : good.length ? good : safe.length ? safe : m;
      }
      s = P.pick(s, choice[Math.floor(r() * choice.length)]).state;
    }
    return P.won(s);
  };
  P.winRate = function (level, kind, n, seed) {
    var r = P.rng(seed || 7), w = 0;
    for (var i = 0; i < n; i++) if (P.bot(level, kind, r)) w++;
    return w / n;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.Picnic = P;
})(typeof window !== 'undefined' ? window : globalThis);
