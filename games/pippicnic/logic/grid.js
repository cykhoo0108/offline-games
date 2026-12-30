// Pip Picnic grid tray (v3). Pure logic (no DOM), used by logic/picnic.js, the page and the tests.
// The tray is one grid, row 0 at the top (next to the active slots). level.tray = { w, cells } where cells is a
// space separated list, row by row:
//   '-' no cell (the grid's shape)   '#' rock (never opens)   '.' empty from the start   '+' extra slot (no ants)
//   a tile: colour letter + ants, then marks: '?' mystery (hidden until open), '*' ice (thaws once 2 tiles next to it
//   are taken), 'K1'/'K2' key, 'L1'/'L2' lock (pickable once its key has left the tray), '=' linked with the tile to
//   its right (one tap takes both, needs 2 free slots).
// A tile is open when it sits in row 0, or touches (up, down, left, right) an empty cell that links to row 0 through
// empty cells. Cut cells and rocks are walls.
(function (root) {
  'use strict';
  var G = {};
  var CUT = -1, ROCK = -2;
  G.CUT = CUT; G.ROCK = ROCK;

  // { w, h, cell: [-1 cut | -2 rock | 0 empty | k tile number], tiles: [null, { c, n, i, mys, ice, key, lock, pair, x }],
  //   keyAt: { 1: cell of key 1 } }
  G.parse = function (tray) {
    var tok = String(tray.cells).trim().split(/\s+/), w = tray.w | 0, h = tok.length / w, cell = [], tiles = [null], keyAt = {};
    if (!(w > 0) || h !== Math.floor(h)) throw new Error('tray: ' + tok.length + ' cells is not rows of ' + w);
    tok.forEach(function (t, i) {
      if (t === '-') { cell.push(CUT); return; }
      if (t === '#') { cell.push(ROCK); return; }
      if (t === '.') { cell.push(0); return; }
      if (t === '+') { tiles.push({ c: '', n: 0, i: i, x: true }); cell.push(tiles.length - 1); return; }
      var m = /^([a-zA-Z])(\d+)(.*)$/.exec(t);
      if (!m) throw new Error('tray cell ' + i + ': ' + t);
      var f = m[3], k = /K(\d)/.exec(f), l = /L(\d)/.exec(f);
      var o = { c: m[1], n: +m[2], i: i, mys: f.indexOf('?') >= 0, ice: f.indexOf('*') >= 0, key: k ? +k[1] : 0, lock: l ? +l[1] : 0, link: f.indexOf('=') >= 0, pair: 0 };
      tiles.push(o); cell.push(tiles.length - 1);
      if (o.key) keyAt[o.key] = i;
    });
    tiles.forEach(function (t, k) {
      if (!t || !t.link) return;
      var j = t.i + 1, p = (t.i % w) < w - 1 ? cell[j] : 0;
      if (!(p > 0) || tiles[p].x) throw new Error('tray cell ' + t.i + ': linked with no tile to its right');
      t.pair = p; tiles[p].pair = k;
    });
    return { w: w, h: h, cell: cell, tiles: tiles, keyAt: keyAt };
  };

  // Empty cells that link to row 0 through empty cells: an array of 0/1.
  G.reach = function (gr, g) {
    var w = gr.w, n = g.length, r = new Array(n), q = [];
    for (var i = 0; i < n; i++) r[i] = 0;
    for (i = 0; i < w; i++) if (g[i] === 0) { r[i] = 1; q.push(i); }
    for (var k = 0; k < q.length; k++) {
      var p = q[k], x = p % w;
      if (x < w - 1 && !r[p + 1] && g[p + 1] === 0) { r[p + 1] = 1; q.push(p + 1); }
      if (x > 0 && !r[p - 1] && g[p - 1] === 0) { r[p - 1] = 1; q.push(p - 1); }
      if (p + w < n && !r[p + w] && g[p + w] === 0) { r[p + w] = 1; q.push(p + w); }
      if (p - w >= 0 && !r[p - w] && g[p - w] === 0) { r[p - w] = 1; q.push(p - w); }
    }
    return r;
  };
  function nbrs(w, n, i) {
    var x = i % w, o = [];
    if (x < w - 1) o.push(i + 1); if (x > 0) o.push(i - 1); if (i + w < n) o.push(i + w); if (i - w >= 0) o.push(i - w);
    return o;
  }
  G.nbrs = nbrs;

  // Is the thing in cell i open (row 0, or next to a reached empty cell)?
  G.isOpen = function (gr, g, i, r) {
    if (!(g[i] > 0)) return false;
    if (i < gr.w) return true;
    r = r || G.reach(gr, g);
    var m = nbrs(gr.w, g.length, i);
    for (var k = 0; k < m.length; k++) if (r[m[k]]) return true;
    return false;
  };
  // Tiles taken from the cells next to cell i (cells that held a tile and are empty now).
  G.taken = function (gr, g, i) {
    var m = nbrs(gr.w, g.length, i), n = 0;
    for (var k = 0; k < m.length; k++) if (gr.cell[m[k]] > 0 && g[m[k]] === 0) n++;
    return n;
  };
  // An ice tile thaws once 2 tiles next to it have been taken (one cracks it).
  G.ICE = 2;
  G.thawed = function (gr, g, i) { return G.taken(gr, g, i) >= G.ICE; };
  G.locked = function (gr, g, t) { return !!t.lock && gr.keyAt[t.lock] != null && g[gr.keyAt[t.lock]] !== 0; };

  // What cell i is now: 'none' | 'rock' | 'empty' | 'closed' | 'frozen' | 'locked' | 'open'. ('open' ignores slots.)
  // A linked tile is open when either tile of the pair is open, and frozen/locked when either is.
  G.status = function (gr, g, i, r) {
    var v = g[i];
    if (v === CUT) return 'none';
    if (v === ROCK) return 'rock';
    if (v === 0) return 'empty';
    r = r || G.reach(gr, g);
    var t = gr.tiles[v], cells = t.pair ? [i, gr.tiles[t.pair].i] : [i];
    if (!cells.some(function (j) { return G.isOpen(gr, g, j, r); })) return 'closed';
    for (var k = 0; k < cells.length; k++) {
      var u = gr.tiles[g[cells[k]]];
      if (u.lock && G.locked(gr, g, u)) return 'locked';
      if (u.ice && !G.thawed(gr, g, cells[k])) return 'frozen';
    }
    return 'open';
  };

  // The cells a tap can take now. free: free active slots. An extra slot needs none, a pair needs 2, a tile 1.
  G.moves = function (gr, g, free) {
    var r = G.reach(gr, g), out = [];
    for (var i = 0; i < g.length; i++) {
      if (!(g[i] > 0)) continue;
      var t = gr.tiles[g[i]];
      if (!t.x && free < (t.pair ? 2 : 1)) continue;
      if (G.status(gr, g, i, r) === 'open') out.push(i);
    }
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
  else root.PicnicGrid = G;
})(typeof window !== 'undefined' ? window : globalThis);
