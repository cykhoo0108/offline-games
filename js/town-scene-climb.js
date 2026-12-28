// Home Pip Town card scene 2: the Climb Yard display room (v1.240.0, offline-apps-design/linked-games/town-scenes/
// DESIGN.md). Pure: no DOM. An indoor room (150 x 80, drawn to the window's bottom) with your Pip Climb Mastery pieces:
// a plaque, a bunting of pennants, 6 class banner hooks, a trophy cabinet, and the Climb Tower model on its plinth. Empty slots are
// small dashed outlines, evenly spaced. Light only (the wall and floor are css/town-card.css .sc-climb). Opens with the
// first Mastery piece. Rules: js/link-collect.js (OGLink.itemsOf). Registry: js/town-scenes.js.
(function (root) {
  'use strict';
  var S = root.OGTownScenes || (typeof require === 'function' ? require('./town-scenes.js') : null);
  if (!S) return;
  var K = '#3a3326', G = '#b7ab8e', GOLD = '#e8b931', GOLDK = '#8a6514', WOOD = '#b07a48', DASH = ' stroke-dasharray="2 1.6"';
  var CLS0 = { warrior: '#8a2d1f', archer: '#2f6b3a', mage: '#6a3d9a', guardian: '#4a5b6c', druid: '#6b5418', magician: '#7a2457' };
  var NP = 9, NT = 6;   // pennant and trophy slots

  // { id: item state } for every Mastery piece (not the Echo Tower mode).
  function pieces(ctx) {
    var o = {};
    if (ctx.L && ctx.L.itemsOf) ctx.L.itemsOf(ctx.store, 'dice').forEach(function (x) { if (x.kind !== 'mode') o[x.id] = x; });
    return o;
  }
  // What the room shows, in class order: owned pennants and trophies (class colour), banners per class, the tower.
  function room(ctx) {
    var CL = ctx.L.COLLECT.CLIMB, p = pieces(ctx), out = { flags: [], cups: [], banners: [], tower: false, n: 0, all: 0, gold: 0 };
    Object.keys(p).forEach(function (k) { out.all++; if (p[k].open) out.n++; });
    CL.order.forEach(function (c) {
      CL.cls[c].weapons.forEach(function (w) {
        var a = p['dice.flag.' + w], b = p['dice.trophy.' + w];
        if (a && a.open) out.flags.push(c);
        if (b && b.open) { out.cups.push(c); out.gold++; }
      });
      var bn = p['dice.banner.' + c];
      out.banners.push({ cls: c, on: !!(bn && bn.open) });
    });
    out.tower = !!(p['dice.tower.climb'] && p['dice.tower.climb'].open);
    return out;
  }

  // ---- art
  function col(ctx, c) { return (ctx.M && ctx.M.CLS && ctx.M.CLS[c]) || CLS0[c] || '#777'; }
  function svg(ctx, r) {
    var b = '', i, x, y;
    // the bunting: a sagging string, 9 pennants
    b += '<path d="M2 3Q75 21 148 3" fill="none" stroke="' + K + '" stroke-width=".9"/>';
    for (i = 0; i < NP; i++) {
      x = 11 + i * 16; var t = (x - 2) / 146; y = 3 + 18 * t * (1 - t);
      var c = r.flags[i];
      b += '<path d="M' + (x - 5) + ' ' + y.toFixed(1) + 'h10l-5 ' + 10 + 'z" fill="' + (c ? col(ctx, c) : 'none') + '" stroke="' + (c ? K : G) + '" stroke-width="' + (c ? 1 : .9) + '"' + (c ? '' : DASH) + ' stroke-linejoin="round"/>';
    }
    // the banner rail and 6 class banners
    b += '<path d="M3 21h104" stroke="' + WOOD + '" stroke-width="2" stroke-linecap="round"/>';
    r.banners.forEach(function (bn, j) {
      var bx = 12 + j * 17;
      b += bn.on ? '<path d="M' + (bx - 5.5) + ' 21h11v17l-5.5-4-5.5 4z" fill="' + col(ctx, bn.cls) + '" stroke="' + K + '" stroke-width="1" stroke-linejoin="round"/><circle cx="' + bx + '" cy="28" r="2.2" fill="#f6d978" stroke="' + K + '" stroke-width=".7"/>'
        : '<path d="M' + (bx - 4) + ' 21h8v6l-4-2-4 2z" fill="none" stroke="' + G + '" stroke-width=".9"' + DASH + '/>';
    });
    // the trophy cabinet: 6 spots
    b += '<rect x="3" y="54" width="104" height="10" rx="1" fill="' + WOOD + '" stroke="' + K + '" stroke-width="1.2"/><path d="M3 57h104" stroke="#8d5e33" stroke-width=".8"/>';
    for (i = 0; i < NT; i++) {
      x = 13 + i * 17; var on = i < r.cups.length;
      var cup = 'M' + (x - 5) + ' 42h10c0 5-2 7-5 7s-5-2-5-7zM' + (x - 1) + ' 49h2v3h-2zM' + (x - 4) + ' 52h8v2h-8z';
      b += on ? '<path d="' + cup + '" fill="' + GOLD + '" stroke="' + GOLDK + '" stroke-width=".9" stroke-linejoin="round"/><path d="M' + (x - 3) + ' 43.5c0 2 1 3.5 2 4" fill="none" stroke="#fff8d6" stroke-width=".9" stroke-linecap="round"/>'
        : '<path d="' + cup + '" fill="none" stroke="' + G + '" stroke-width=".8"' + DASH + '/>';
    }
    // the plinth and the Climb Tower model
    b += '<rect x="115" y="54" width="32" height="10" rx="1" fill="#e8dfc9" stroke="' + K + '" stroke-width="1.2"/>';
    var tw = 'M121 54l2-28h16l2 28zM120 26h22v-5h-3v2h-3v-2h-4v2h-3v-2h-3v2h-3v-2h-3z';
    b += r.tower ? '<path d="' + tw + '" fill="#d9cba8" stroke="' + K + '" stroke-width="1.1" stroke-linejoin="round"/><path d="M128 54v-7a3 3 0 0 1 6 0v7z" fill="' + WOOD + '" stroke="' + K + '" stroke-width=".9"/><rect x="129" y="31" width="4" height="5" fill="#ffd25e" stroke="' + K + '" stroke-width=".7"/>' +
      '<path d="M131 21v-9" stroke="' + K + '" stroke-width="1"/><path d="M131 12h8l-2 2.5 2 2.5h-8z" fill="' + GOLD + '" stroke="' + GOLDK + '" stroke-width=".8"/>'
      : '<path d="' + tw + '" fill="none" stroke="' + G + '" stroke-width=".9"' + DASH + ' stroke-linejoin="round"/>';
    // a gold mountain plaque over it all
    var top = '<rect x="41" y="1" width="28" height="13" rx="2" fill="' + WOOD + '" stroke="' + K + '" stroke-width="1.1"/><path d="M45 11.5l5-6 3 3.5 2.5-2.5 4.5 5z" fill="' + GOLD + '" stroke="' + GOLDK + '" stroke-width=".7" stroke-linejoin="round"/><path d="M62 4.5l.7 1.5 1.5.7-1.5.7-.7 1.5-.7-1.5-1.5-.7 1.5-.7z" fill="#fff8d6"/>';
    return '<svg class="twc-room" viewBox="0 0 150 80" aria-hidden="true">' + top + '<g transform="translate(0 16)">' + b + '</g></svg>';
  }

  S.add({
    id: 'climb', name: 'Climb Yard', line: 'Your Pip Climb pennants and trophies, on display', cls: 'sc-climb', href: 'town/#cy',
    open: function (ctx) {
      if (!ctx.L || !ctx.L.itemsOf || !ctx.L.COLLECT || !ctx.L.COLLECT.CLIMB) return { open: false, task: 'Needs Pip Climb' };
      return room(ctx).n ? { open: true } : { open: false, task: 'Win Pip Climb at L3 to open' };
    },
    row: function (ctx) { return svg(ctx, room(ctx)); },
    words: function (ctx) {
      var r = room(ctx);
      return { n: r.n + ' of ' + r.all + ' pieces',
        r: 'Climb Yard \u00b7 ' + (r.tower ? 'the Climb Tower stands' : r.gold ? S.plural(r.gold, 'gold trophy', 'gold trophies') : 'win at L3+5 for gold'),
        label: 'Pip Town, Climb Yard: ' + r.n + ' of ' + r.all + ' pieces' + (r.gold ? ', ' + S.plural(r.gold, 'gold trophy', 'gold trophies') : '') };
    },
    room: room
  });
})(typeof window !== 'undefined' ? window : globalThis);
