// Pip Picnic tray (v4): a queue of 3-5 columns, front tile first. Pure logic (no DOM), used by logic/picnic.js,
// the page and the tests. level.tray = { cols: [[token, ...], ...] }: cols[c][0] is the front of column c and the
// only tile of that column that can be taken; the cards behind it are face-down. Taking the front promotes the next
// card of the same column at once. An empty column stays empty.
//   token: a tile colour letter + ants, then marks: '*' ice (frozen until 2 tiles have been taken anywhere),
//   'K1'/'K2' key, 'L1'/'L2' lock (takeable once its key card has left its column); 'a1=b2' a linked pair (one
//   double card: one tap takes both tiles and needs 2 free slots); '+' extra slot (no ants, one more active slot,
//   costs none). Mystery tiles are gone: the face-down queue is the hidden information now.
(function (root) {
  'use strict';
  var G = {};
  var ICE_AFTER = 2;   // tiles taken anywhere before ice melts
  G.ICE_AFTER = ICE_AFTER;

  function tile(spec, where) {
    var m = /^([a-zA-Z])(\d+)$/.exec(spec);
    if (!m) throw new Error('tray ' + where + ': ' + spec);
    return { c: m[1], n: +m[2] };
  }
  // { w, cols: [[card, ...]], cards: [null, card...], keyAt: { 1: { col, depth } }, heads: initial heads }.
  // A card is { tiles: [{ c, n }, ...], x, ice, key, lock, i, col, depth }; a normal tile has one entry in tiles,
  // a linked pair two, an extra slot none.
  G.parse = function (tray) {
    var raw = tray && tray.cols;
    if (!Array.isArray(raw) || !raw.length || raw.length > 8) throw new Error('tray needs 1-8 columns');
    var cols = [], cards = [null], keyAt = {};
    raw.forEach(function (col, c) {
      if (typeof col === 'string') col = col.trim() ? col.trim().split(/\s+/) : [];
      if (!Array.isArray(col)) throw new Error('column ' + c + ' is not a list');
      var list = [];
      col.forEach(function (tok, depth) {
        tok = String(tok);
        var o = { tiles: [], x: false, ice: false, key: 0, lock: 0, i: cards.length, col: c, depth: depth };
        if (tok === '+') o.x = true;
        else if (tok.indexOf('=') >= 0) {
          var both = tok.split('=');
          if (both.length !== 2) throw new Error('tray ' + c + '/' + depth + ': ' + tok);
          o.tiles = [tile(both[0], c + '/' + depth), tile(both[1], c + '/' + depth)];
        } else {
          var m = /^([a-zA-Z]\d+)(.*)$/.exec(tok);
          if (!m) throw new Error('tray ' + c + '/' + depth + ': ' + tok);
          o.tiles = [tile(m[1], c + '/' + depth)];
          var f = m[2], k = /K(\d)/.exec(f), l = /L(\d)/.exec(f);
          o.ice = f.indexOf('*') >= 0;
          o.key = k ? +k[1] : 0;
          o.lock = l ? +l[1] : 0;
        }
        if (o.key) keyAt[o.key] = { col: c, depth: depth };
        cards.push(o); list.push(o);
      });
      cols.push(list);
    });
    return { w: cols.length, cols: cols, cards: cards, keyAt: keyAt, heads: cols.map(function () { return 0; }) };
  };
  // The front card of column c, or null when the column is empty (head === cols[c].length).
  G.front = function (gr, g, c) {
    var col = gr.cols[c];
    if (!col) return null;
    var h = g[c];
    return h < col.length ? col[h] : null;
  };
  // The column's front card, the next `ahead` cards (shown as small look-ahead tiles) and how many stay hidden.
  // `ahead` defaults to 2. Returns { front, peek: [card, ...], hidden }. An empty column has none.
  G.look = function (gr, g, c, ahead) {
    var col = gr.cols[c] || [], h = g[c], n = ahead == null ? 2 : Math.max(0, ahead), peek = [];
    for (var d = h + 1; d < col.length && peek.length < n; d++) peek.push(col[d]);
    return { front: G.front(gr, g, c), peek: peek, hidden: Math.max(0, col.length - h - 1 - peek.length) };
  };
  G.leftIn = function (gr, g, c) { return Math.max(0, gr.cols[c].length - g[c]); };
  // The key is gone once its column has advanced past its depth.
  G.keyGone = function (gr, g, k) {
    var at = gr.keyAt[k];
    return !at || g[at.col] > at.depth;
  };
  G.locked = function (gr, g, card) { return !!card.lock && !G.keyGone(gr, g, card.lock); };
  // The number of columns for a level with this many slots: one more visible choice than slots, within 3-5.
  G.columns = function (slots) { return Math.max(3, Math.min(5, slots + 1)); };

  // The column dealer, shared with tools/pippicnic-levels.js and the random/daily generator. seq is a winning
  // tap order: [{ x: true } | { t: [[colour, ants], ...] }], front taps in the order they must be taken. It deals
  // those cards into the columns in that order, then puts locks on fronts whose keys were dealt earlier and ice on
  // fronts seen after 2 tiles have been taken. Every column keeps the winning order, so the returned line wins by
  // construction. r is a seeded random function; null when this deal cannot hold the requested parts.
  G.deal = function (cfg, seq, r) {
    var ncols = G.columns(cfg.slots), cols = [], c;
    for (c = 0; c < ncols; c++) cols.push([]);
    var parts = cfg.parts || {}, used = {}, marks = {};
    var before = [], took = 0, k;
    for (k = 0; k < seq.length; k++) { before.push(took); if (seq[k].t) took += seq[k].t.length; }
    // Random assignment, not round-robin: the later cards of a column stay in winning order, while a front can
    // hide the colour a slot needs. All columns must get a card, or the level has fewer visible choices.
    var colOf = [], seen = {};
    for (k = 0; k < seq.length; k++) colOf.push(Math.floor(r() * ncols));
    for (c = 0; c < ncols; c++) if (colOf.indexOf(c) < 0) return null;
    var depthOf = [];
    colOf.forEach(function (col, j) { depthOf[j] = seen[col] || 0; seen[col] = depthOf[j] + 1; });
    var singles = [];
    seq.forEach(function (m, j) { if (m.t && m.t.length === 1) singles.push(j); });
    function take(pool, n) {
      var out = [];
      for (var q = 0; q < n && pool.length; q++) {
        var j = Math.floor(r() * pool.length), v = pool.splice(j, 1)[0];
        if (used[v]) { q--; continue; }
        used[v] = true; out.push(v);
      }
      return out;
    }
    // Locks sit on a front, with their key earlier in the winning order (and preferably in another column).
    var lockPool = singles.filter(function (j) { return j > 2 && depthOf[j] === 0 && !used[j]; });
    for (var q = 0; q < (parts.lock || 0); q++) {
      if (!lockPool.length) return null;
      var i = lockPool.splice(Math.floor(r() * lockPool.length), 1)[0];
      var deep = singles.filter(function (j) { return j < i && !used[j] && colOf[j] !== colOf[i] && depthOf[j] >= 1; });
      var earlier = singles.filter(function (j) { return j < i && !used[j] && colOf[j] !== colOf[i]; });
      var any = deep.length ? deep : earlier.length ? earlier : singles.filter(function (j) { return j < i && !used[j]; });
      if (!any.length) return null;
      var j2 = any[Math.floor(r() * any.length)], id = q + 1;
      used[i] = true; used[j2] = true;
      marks[i] = Object.assign(marks[i] || {}, { lock: id });
      marks[j2] = Object.assign(marks[j2] || {}, { key: id });
    }
    // Ice goes to a front whose tap comes after 2 tiles, so it is visibly frozen from the start.
    var icePool = singles.filter(function (j) { return before[j] >= ICE_AFTER && j > 1 && depthOf[j] === 0 && !used[j]; });
    take(icePool, parts.ice || 0, r).forEach(function (j) { marks[j] = Object.assign(marks[j] || {}, { ice: true }); });
    var ice = Object.keys(marks).filter(function (j) { return marks[j].ice; }).length;
    if (ice !== (parts.ice || 0)) return null;
    seq.forEach(function (m, j) {
      var mk = marks[j] || {}, tok;
      if (m.x) tok = '+';
      else if (m.t.length === 2) tok = m.t[0][0] + m.t[0][1] + '=' + m.t[1][0] + m.t[1][1];
      else tok = m.t[0][0] + m.t[0][1] + (mk.ice ? '*' : '') + (mk.key ? 'K' + mk.key : '') + (mk.lock ? 'L' + mk.lock : '');
      cols[colOf[j]].push(tok);
    });
    return { cols: cols.map(function (col) { return col.join(' '); }), line: seq.map(function (m, j) { return colOf[j]; }) };
  };

  // 'none' (no such column) | 'empty' | 'frozen' | 'locked' | 'open'. ('open' ignores slots.)
  G.status = function (gr, g, c, took) {
    var t = G.front(gr, g, c);
    if (!t) return gr.cols[c] ? 'empty' : 'none';
    if (t.lock && G.locked(gr, g, t)) return 'locked';
    if (t.ice && !(took >= ICE_AFTER)) return 'frozen';
    return 'open';
  };
  // The columns a tap can take now. free: free active slots. An extra slot needs none, a pair needs 2, a tile 1.
  G.moves = function (gr, g, free, took) {
    var out = [];
    for (var c = 0; c < gr.w; c++) {
      var t = G.front(gr, g, c);
      if (!t) continue;
      var need = t.x ? 0 : t.tiles.length;
      if (free < need) continue;
      if (G.status(gr, g, c, took) === 'open') out.push(c);
    }
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = G;
  else root.PicnicGrid = G;
})(typeof window !== 'undefined' ? window : globalThis);