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
  // Cards still in column c, the front included.
  G.leftIn = function (gr, g, c) { return Math.max(0, gr.cols[c].length - g[c]); };
  // The key is gone once its column has advanced past its depth.
  G.keyGone = function (gr, g, k) {
    var at = gr.keyAt[k];
    return !at || g[at.col] > at.depth;
  };
  G.locked = function (gr, g, card) { return !!card.lock && !G.keyGone(gr, g, card.lock); };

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