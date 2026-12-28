// The Passport Collection's Seasonal festivals block (v1.239.0, Linked games Phase 8,
// offline-apps-design/linked-games/phase8/NOTES.md), drawn by js/collect-ui.js under the Festival filter: one row a
// festival (v1.240.0 Chinese New Year; Kite, Rain, Lantern, Snow Week) with its dates and state, then its three pieces (the sticker, the look, the
// Pip item) as Collection tiles. Also the line on a festival piece's sheet: when it comes back, and its shop price.
// Rules: js/link-fest.js; art: js/collect-art8.js; styles: css/collect-fest.css. No rules here.
(function (root) {
  'use strict';
  var MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  // A fixed festival: '1-7 Mar'. A dated one (Chinese New Year): this or next year's days, '6-20 Feb', or 'Dates to come'.
  function dates(x) {
    if (!x.dated) return x.from + '-' + x.to + ' ' + MON[x.m - 1];
    if (!x.start) return 'Dates to come';
    var a = x.start.split('-'), b = x.end.split('-');
    return +a[2] + (a[1] === b[1] ? '' : ' ' + MON[+a[1] - 1]) + '-' + +b[2] + ' ' + MON[+b[1] - 1] + ' ' + b[0];
  }
  function day(d) { var a = d.split('-'); return +a[2] + ' ' + MON[+a[1] - 1] + ' ' + a[0]; }
  // h: { L, st, all (item states), wear (wardrobe list), tile(x, opt), wTile(w), esc, pin, A8 }
  function block(h) {
    var L = h.L, f = L.festSeason(h.st), by = {}, wb = {}, out = '', n = 0;
    h.all.forEach(function (x) { by[x.id] = x; });
    h.wear.forEach(function (w) { wb[w.id] = w; });
    f.list.forEach(function (x) {
      var cur = f.now && f.now.id === x.id ? f.now : null, pieces = x.items.map(function (id) { return by[id]; }).filter(Boolean);
      var got = pieces.some(function (p) { return p.open; }) || (wb[x.wear] && wb[x.wear].own);
      if (got) n++;
      var state = cur && !f.clock ? (cur.done ? 'On now: done this year!' : 'On now: ' + cur.have + ' of ' + cur.need + ' \u00b7 ' + cur.left + (cur.left === 1 ? ' day' : ' days') + ' left') :
        x.year ? 'Done in ' + x.year : nextStart(L, x) ? 'Back on ' + day(nextStart(L, x)) : 'Dates to come';
      var tiles = pieces.map(function (p) { return h.tile(p, { kind: p.kind === 'fest' ? 'festival sticker' : '', task: p.open ? '' : x.what, pin: h.pin === p.id }); });
      if (wb[x.wear]) tiles.push(h.wTile(wb[x.wear]));
      out += '<div class="cf-row" data-fest="' + x.id + '" style="--fsc:' + h.A8.COL[x.id][0] + ';--fsl:' + h.A8.COL[x.id][1] + '"><div class="cf-h"><b>' + h.esc(x.name) + '</b><small>' + dates(x) + ' \u00b7 ' + h.esc(x.what) + (x.pkt ? ' \u00b7 a red packet a day' : '') + '</small><span class="cf-st' + (cur ? ' now' : '') + '">' + h.esc(state) + '</span></div><div class="cl-grid">' + tiles.join('') + '</div></div>';
    });
    return '<section class="cl-blk cf"><h3>Festivals <span>' + n + ' of ' + f.list.length + '</span></h3>' + out +
      '<p class="cl-empty">Missed one? Its look and Pip piece wait in the shop at double price until it comes back. Stickers are never sold.</p></section>';
  }
  // The day festival x next starts after today ('' when the table has no date).
  function nextStart(L, x) {
    var d = L.today(), w = L.festWhen(x.id, d);
    if (w && w.start <= d) w = L.festWhen(x.id, (+d.slice(0, 4) + 1) + '-01-01');
    return w ? w.start : '';
  }
  // The sheet line for a festival piece x (an item state or a wardrobe item with fest).
  function sheetLine(L, st, x) {
    var fe = L.FESTS && L.FESTS[x.fest], f = L.festSeason(st);
    if (!fe) return '';
    if (f.now && f.now.id === fe.id) return fe.name + ' is on now: ' + fe.what + '. Not in the shop while it runs.';
    var ns = nextStart(L, fe);
    return fe.name + (ns ? ' comes back on ' + day(ns) : ': dates to come') + '. Till then: double price in the shop' + (x.price ? ', ' + x.price + ' Pennies' : '') + '.';
  }
  root.OGCollectFest = { block: block, sheetLine: sheetLine };
})(typeof window !== 'undefined' ? window : globalThis);
