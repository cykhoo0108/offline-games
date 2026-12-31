// Pip Picnic rules (v4). Pure logic (no DOM), loaded by the page and by tests/logic-pippicnic.test.js.
// A level is a picture of blocks ('.' empty, a letter a block of that colour), a queue tray of 3-5 columns
// (logic/grid.js: only each column's front card can be tapped) and a number of active slots. A card is a colour and a
// number of ants, a linked pair (one card, two tiles, two slots) or an extra slot. A tapped card takes free slot(s).
// Then the ants run: every active tile, slot by slot, round after round, sends one ant to eat its colour's open block
// nearest the ant hill (a block is open when it touches the cloth rim or an eaten cell). The board is checked again
// after every single eat, so a tile whose blocks were walled in starts the moment one opens. A tile at 0 leaves its
// slot. Per colour, the tile numbers add up to the block count exactly. Tray parts: ice (melts once 2 tiles have been
// taken anywhere), lock + key (the key card must leave its column first), linked pair, extra slot. No Undo.
// Win: no blocks left. Lost: blocks left and no tap can be made (slots full, or every front frozen/locked).
(function (root) {
  'use strict';
  var P = {};
  var G = root.PicnicGrid || (typeof require === 'function' ? require('./grid.js') : null);
  P.MAX_SLOTS = 6;

  P.parse = function (level) {
    var rows = level.rows, h = rows.length, w = rows[0].length, cells = [];
    for (var y = 0; y < h; y++) {
      if (rows[y].length !== w) throw new Error('row ' + y + ' of ' + (level.id || '?') + ' is ' + rows[y].length + ' wide');
      for (var x = 0; x < w; x++) cells.push(rows[y][x] === '.' ? '' : rows[y][x]);
    }
    return { w: w, h: h, cells: cells };
  };

  // Level data problems (empty when fine): exact counts per colour, every colour in the palette, a sane slot count,
  // keys for every lock, at most 2 extra slots and never more than 6 slots in all.
  P.check = function (level) {
    var b = P.parse(level), need = {}, have = {}, bad = [], keys = {}, gr;
    try { gr = G.parse(level.tray); } catch (e) { return [e.message]; }
    b.cells.forEach(function (c) { if (c) { need[c] = (need[c] || 0) + 1; keys[c] = 1; } });
    var extra = 0;
    gr.cards.forEach(function (t) {
      if (!t) return;
      if (t.x) { extra++; return; }
      t.tiles.forEach(function (u) {
        have[u.c] = (have[u.c] || 0) + u.n; keys[u.c] = 1;
        if (!(u.n > 0)) bad.push('tile ' + u.c + u.n);
      });
      if (t.lock && gr.keyAt[t.lock] == null) bad.push('lock ' + t.lock + ' has no key');
    });
    Object.keys(keys).forEach(function (c) {
      if ((need[c] || 0) !== (have[c] || 0)) bad.push(c + ': ' + (need[c] || 0) + ' blocks, tiles hold ' + (have[c] || 0));
      if (level.pal && !level.pal[c]) bad.push(c + ': not in the palette');
    });
    if (!(level.slots >= 1 && level.slots <= 6)) bad.push('slots ' + level.slots);
    if (extra > 2 || level.slots + extra > P.MAX_SLOTS) bad.push('extra slots ' + extra);
    return bad;
  };

  P.newGame = function (level) {
    var b = P.parse(level), gr = G.parse(level.tray);
    var s = { w: b.w, h: b.h, cells: b.cells, total: 0, left: 0, grid: gr, g: gr.heads.slice(), slots: [], cap: level.slots,
      moves: [], next: 1, took: 0 };
    s.total = s.left = b.cells.filter(Boolean).length;
    return s;
  };

  P.clone = function (s) {
    return { w: s.w, h: s.h, cells: s.cells.slice(), total: s.total, left: s.left, grid: s.grid, g: s.g.slice(),
      slots: s.slots.map(function (t) { return { c: t.c, n: t.n, total: t.total == null ? t.n : t.total, id: t.id }; }),
      cap: s.cap, moves: s.moves.slice(), next: s.next, took: s.took || 0 };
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


  // ---- the tray ----
  // The front card of column c, or null.
  P.tileAt = function (s, c) { return G.front(s.grid, s.g, c); };
  // 'none' | 'empty' | 'frozen' | 'locked' | 'open' per column (the front card only).
  P.status = function (s) { return s.g.map(function (h, c) { return G.status(s.grid, s.g, c, s.took); }); };
  // Columns a tap can take now (an extra slot needs no free slot, a linked pair needs 2).
  P.canPick = function (s) { return G.moves(s.grid, s.g, s.cap - s.slots.length, s.took); };
  P.tilesLeft = function (s) {
    var n = 0;
    for (var c = 0; c < s.grid.w; c++) for (var d = s.g[c]; d < s.grid.cols[c].length; d++) if (!s.grid.cols[c][d].x) n++;
    return n;
  };
  P.extrasLeft = function (s) {
    var n = 0;
    for (var c = 0; c < s.grid.w; c++) for (var d = s.g[c]; d < s.grid.cols[c].length; d++) if (s.grid.cols[c][d].x) n++;
    return n;
  };
  // Cards left in column c, front included; face-down cards behind the front are one less.
  P.leftIn = function (s, c) { return G.leftIn(s.grid, s.g, c); };

  // Tap column c's front card. Returns { ok, why, tile, tiles, log, state }. why: 'ok' | 'empty' | 'frozen' |
  // 'locked' | 'full' | 'pair'. tile: the tapped card's first tile ({ x: true } for an extra slot); tiles: every tile
  // that took a slot (a pair gives two). Never changes s. An extra slot is always takeable when the slots are full.
  P.pick = function (s, c) {
    var t = P.tileAt(s, c), fail = function (why) { return { ok: false, why: why, log: [], state: s }; };
    if (!t) return fail('empty');
    var st = G.status(s.grid, s.g, c, s.took);
    if (st !== 'open') return fail(st);
    var free = s.cap - s.slots.length, n = P.clone(s);
    n.moves.push(c);
    n.g[c]++;
    if (t.x) {
      n.cap = Math.min(P.MAX_SLOTS, n.cap + 1);
      return { ok: true, why: 'ok', tile: { x: true, i: c }, tiles: [], log: P.settle(n), state: n };
    }
    if (free < t.tiles.length) return fail(t.tiles.length > 1 && free > 0 ? 'pair' : 'full');
    var placed = t.tiles.map(function (u) {
      var p = { c: u.c, n: u.n, total: u.n, id: n.next++ };
      n.slots.push(p);
      return { c: p.c, n: p.n, total: p.total, id: p.id, i: c };
    });
    n.took += t.tiles.length;
    var log = P.settle(n);
    return { ok: true, why: 'ok', tile: placed[0], tiles: placed, log: log, state: n };
  };

  P.won = function (s) { return s.left === 0; };
  P.lost = function (s) { return !P.won(s) && P.canPick(s).length === 0; };
  // Slot tiles with no open block of their colour (after a settle every slot tile waits).
  P.waiting = function (s) { var d = P.walk(s); return s.slots.filter(function (t) { return P.nearest(s, t.c, d) < 0; }); };
  // Colours with an open block now: { c: true }.
  P.eatable = function (s) {
    var o = P.open(s), out = {};
    Object.keys(o).forEach(function (i) { out[s.cells[i]] = true; });
    return out;
  };

  // A fresh game, with any ants that can eat before the first tap already run (none in a real level).
  P.start = function (level) { var s = P.newGame(level); P.settle(s); return s; };
  // Replay column taps; refused ones are skipped.
  P.replay = function (level, moves) {
    var s = P.start(level);
    (moves || []).forEach(function (k) { var r = P.pick(s, k); if (r.ok) s = r.state; });
    return s;
  };

  function key(s) {
    return s.cells.join(',') + '|' + s.g.join(',') + '|' + s.took + '|' + s.cap + '|' + s.slots.map(function (t) { return t.c + t.n; }).sort().join(',');
  }
  // Taps worth trying first: extra slots, then tiles whose colour can eat now, then the rest.
  function ordered(s) {
    var m = P.canPick(s), e = P.eatable(s), a = [], b = [], c = [];
    m.forEach(function (i) {
      var t = P.tileAt(s, i), eats = !t.x && t.tiles.some(function (u) { return e[u.c]; });
      (t.x ? a : eats ? b : c).push(i);
    });
    return a.concat(b, c);
  }

  // Find a winning tap order from a level (or a state): depth first, memo on board + tray + slots, at most `budget`
  // states (default 200000). { wins: 1 | 0, states, line, gaveUp }.
  P.solve = function (from, budget) {
    var s0 = from.rows ? P.start(from) : from, memo = {}, states = 0, max = budget || 200000, line = [], gave = false;
    function go(s) {
      if (P.won(s)) return true;
      var kk = key(s); if (memo[kk]) return false;
      if (++states > max) { gave = true; throw P; }
      memo[kk] = 1;
      var m = ordered(s);
      for (var j = 0; j < m.length; j++) { line.push(m[j]); if (go(P.pick(s, m[j]).state)) return true; line.pop(); }
      return false;
    }
    var ok = false;
    try { ok = go(s0); } catch (e) { if (e !== P) throw e; }
    return { wins: ok ? 1 : 0, states: states, line: ok ? line : [], gaveUp: gave };
  };

  // The next column of a winning line from s, or null when nothing wins from here. line: the level's own win line
  // (the answer while the player's taps follow it). budget: states to look at (default 6000) before it gives up and
  // names a tap whose colour can eat now (so a tap never freezes the page).
  P.hint = function (s, budget, line) {
    if (line && s.moves.length < line.length && s.moves.every(function (k, j) { return line[j] === k; })) return line[s.moves.length];
    var m = ordered(s);
    if (!m.length) return null;
    var r = P.solve(s, budget || 6000);
    if (r.wins) return r.line[0];
    return r.gaveUp ? m[0] : null;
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
  // random: any takeable front. casual (human-like): sees only the fronts; takes an open extra slot half the time;
  // else 80% of the time taps a front whose colour can eat now, else any. careful: casual plus a 1-tap look-ahead that
  // skips a tap that jams at once, with 10% slips.
  P.bot = function (level, kind, r) {
    var s = P.start(level);
    while (!P.won(s) && !P.lost(s)) {
      var m = P.canPick(s), e = P.eatable(s), choice;
      var xs = m.filter(function (i) { return P.tileAt(s, i).x; });
      var now = m.filter(function (i) { var t = P.tileAt(s, i); return !t.x && t.tiles.some(function (u) { return e[u.c]; }); });
      if (kind === 'random') choice = m;
      else if (xs.length && r() < 0.5) choice = xs;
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