// Pip Climb Mastery art (v1.231.0, offline-apps-design/linked-games/mastery/DESIGN.md): inline SVG only, no rules.
// A pennant (Tier 1: an L3 win with a weapon), a gold trophy (Tier 2: an L3+5 win), a class banner, the Climb Tower,
// a Climb Yard post (pennant on a pole, trophy on a plinth) and a mark for each of the 22 weapons. Light only (Pip Town
// and Pip Climb are art-led pages). Used by js/collect-art.js (Collection tiles), js/town-climb.js (Pip Town) and
// games/dice/ui/mastery.js (the Mastery panel). Not won yet: a dashed grey outline (opts.off).
(function (root) {
  'use strict';
  var K = '#3a3326', G = '#b7ab8e', GOLD = '#e8b931', GOLD2 = '#f6d978', GOLDK = '#8a6514';
  // Pip Climb's own class colours (games/dice/css/classes.css --cls-*).
  var CLS = { warrior: '#8a2d1f', archer: '#2f6b3a', mage: '#6a3d9a', guardian: '#4a5b6c', druid: '#6b5418', magician: '#7a2457' };
  // Weapon marks, drawn in a 24 x 24 box as strokes. '@x,y' adds a filled dot (paws, eyes).
  var MARK = {
    sword: 'M12 2v14M8 16h8M12 16v5',
    dual: 'M6 3l11 14M18 3L7 17M4 15l4 3M20 15l-4 3',
    long: 'M12 1v16M7 17h10M12 17v5',
    fire: 'M12 8v9M9 17h6M12 17v4M12 2c3 2 3 4 0 6-3-2-3-4 0-6z',
    short: 'M8 4c6 3 6 13 0 16M8 4v16M8 12h11M16 9.5l3 2.5-3 2.5',
    longbow: 'M7 1c9 4 9 18 0 22M7 1v22M7 12h8',
    cross: 'M3 9h18M12 4v17M3 9c3 5 15 5 18 0',
    acid: 'M7 4c6 3 6 13 0 16M7 4v16M17 8c2.5 3.5 2.5 6 0 6s-2.5-2.5 0-6z',
    oak: 'M5 19c0-9 6-14 14-14 0 9-5 14-14 14zM5 19l8-8',
    firestaff: 'M12 2c4 4 6 7 6 11a6 6 0 0 1-12 0c0-3 2-4 3-7 1.5 1.5 2.5 3 3 5',
    rune: 'M12 2l7 10-7 10-7-10zM12 7v10M9 12h6',
    storm: 'M14 1L5 13h6l-2 10 10-13h-6z',
    tower: 'M5 3h14v10c0 5-7 9-7 9s-7-4-7-9zM12 3v19M5 10h14',
    spiked: 'M7 8h10v5c0 4-5 7-5 7s-5-3-5-7zM12 2v4M3 9h3M18 9h3M5 4l2 2M19 4l-2 2',
    mace: 'M12 11v12M12 3.5a3.8 3.8 0 1 0 0 7.6 3.8 3.8 0 0 0 0-7.6zM12 1v2M6.5 5L5 4M17.5 5L19 4M6 9H4M18 9h2',
    bash: 'M3 5h10v8c0 4-5 6-5 6s-5-2-5-6zM15 11h7M19 8l3 3-3 3',
    bear: 'M6.5 16c0-3.5 2.5-5.5 5.5-5.5s5.5 2 5.5 5.5-2.5 4.5-5.5 4.5-5.5-1-5.5-4.5z@5.5,9@9.5,5.5@14.5,5.5@18.5,9',
    wolf: 'M4 3l5 6h6l5-6v10l-8 9-8-9z@9,13@15,13',
    wyvern: 'M2 19C6 9 12 4 22 3c-2 4-3 6-7 8 2 1 2 3 0 5-5 0-9 1-13 3z',
    owl: 'M5 5l3 3h8l3-3v10a7 7 0 0 1-14 0zM10 18l2 2 2-2@9.5,12.5@14.5,12.5',
    hands: 'M3 7l8-2.5 3.5 13-8 2.5zM12 4.5l8 1.5-2 13',
    arms: 'M3 3h8v8H3zM13 3h8v8h-8zM3 13h8v8H3zM13 13h8v8h-8z',
    secret: 'M8 8a4 4 0 1 1 6 3.5c-1.5 1-2 2-2 3.5@12,19.5'   // a weapon Pip Climb keeps secret (the Armsmaster until it opens)
  };
  // A class's crest on its banner.
  var CREST = { warrior: 'sword', archer: 'short', mage: 'storm', guardian: 'tower', druid: 'bear', magician: 'hands' };
  function clsOf(w) {
    var C = root.OGCollectData && root.OGCollectData.CLIMB, k;
    if (C) for (k in C.cls) if (C.cls[k].weapons.indexOf(w) >= 0) return k;
    return 'warrior';
  }
  // The mark at (x, y), size s (24 = 1:1), in colour c.
  function mark(w, x, y, s, c, sw) {
    var src = MARK[w] || MARK.sword, parts = src.split('@'), k = s / 24, out = '<g transform="translate(' + x + ' ' + y + ') scale(' + k + ')">';
    out += '<path d="' + parts[0] + '" fill="none" stroke="' + c + '" stroke-width="' + ((sw || 2) / Math.sqrt(k)).toFixed(2) + '" stroke-linecap="round" stroke-linejoin="round"/>';
    parts.slice(1).forEach(function (p) { var a = p.split(','); out += '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="1.9" fill="' + c + '"/>'; });
    return out + '</g>';
  }
  function svg(vb, body, cls) { return '<svg viewBox="' + vb + '" aria-hidden="true" class="' + (cls || 'ca') + '">' + body + '</svg>'; }
  var DASH = ' stroke-dasharray="3 2.4"';

  // ---- pieces, as 64 x 64 tiles
  // A swallowtail pennant on a pole, in the class colour, the weapon's mark in white.
  function pennantBody(w, off, x, y, k) {
    var c = CLS[clsOf(w)], t = 'translate(' + x + ' ' + y + ') scale(' + k + ')';
    if (off) return '<g transform="' + t + '"><path d="M10 4v56" stroke="' + G + '" stroke-width="2.4" stroke-linecap="round"/><path d="M11 8h40l-9 12 9 12H11z" fill="#fbf6ea" stroke="' + G + '" stroke-width="1.8"' + DASH + '/>' + mark(w, 18, 9, 21, G, 2) + '</g>';
    return '<g transform="' + t + '"><path d="M10 4v56" stroke="' + K + '" stroke-width="2.6" stroke-linecap="round"/><circle cx="10" cy="4" r="2.6" fill="' + GOLD + '" stroke="' + K + '" stroke-width="1.2"/>' +
      '<path d="M11 8h40l-9 12 9 12H11z" fill="' + c + '" stroke="' + K + '" stroke-width="1.8" stroke-linejoin="round"/><path d="M11 11h36" stroke="#fff" stroke-opacity=".25" stroke-width="2"/>' + mark(w, 18, 9, 21, '#fff', 2) + '</g>';
  }
  function pennant(w, o) { o = o || {}; return svg('0 0 64 64', pennantBody(w, o.off, 3, 0, 1)); }
  // A gold cup on a dark plinth with the weapon's mark on it.
  function trophyBody(w, off, x, y, k) {
    var t = 'translate(' + x + ' ' + y + ') scale(' + k + ')', s = off ? G : K, f = off ? '#fbf6ea' : GOLD, d = off ? DASH : '';
    return '<g transform="' + t + '">' +
      '<path d="M21 15h-6c0 7 3 10 8 10M43 15h6c0 7-3 10-8 10" fill="none" stroke="' + s + '" stroke-width="2.2"' + d + '/>' +
      '<path d="M20 9h24v10a12 12 0 0 1-24 0z" fill="' + f + '" stroke="' + s + '" stroke-width="2"' + d + '/>' +
      (off ? '' : '<path d="M24 12v7a8 8 0 0 0 3 6" fill="none" stroke="' + GOLD2 + '" stroke-width="2.4" stroke-linecap="round"/>') +
      '<path d="M29 31h6v8h-6zM23 39h18v5H23z" fill="' + f + '" stroke="' + s + '" stroke-width="1.8"' + d + '/>' +
      '<path d="M18 44h28v12H18z" fill="' + (off ? '#f3ecd9' : '#5a4a32') + '" stroke="' + s + '" stroke-width="1.8"' + d + '/>' +
      mark(w, 25.5, 11, 13, off ? G : GOLDK, 2.6) + '</g>';
  }
  function trophy(w, o) { o = o || {}; return svg('0 0 64 64', trophyBody(w, o.off, 0, 2, 1) + (o.off ? '' : '<path d="M50 6l1.4 3 3 1.4-3 1.4-1.4 3-1.4-3-3-1.4 3-1.4z" fill="#fff8d6" stroke="' + GOLDK + '" stroke-width=".8"/>')); }
  // A tall class banner hanging from a gold rod.
  function bannerBody(cls, off, x, y, k) {
    var c = CLS[cls] || CLS.warrior, t = 'translate(' + x + ' ' + y + ') scale(' + k + ')';
    if (off) return '<g transform="' + t + '"><path d="M12 7h40" stroke="' + G + '" stroke-width="2.6" stroke-linecap="round"/><path d="M17 8h30v46l-15-9-15 9z" fill="#fbf6ea" stroke="' + G + '" stroke-width="1.8"' + DASH + '/>' + mark(CREST[cls], 21, 16, 22, G, 2) + '</g>';
    return '<g transform="' + t + '"><path d="M12 7h40" stroke="' + GOLDK + '" stroke-width="3" stroke-linecap="round"/><circle cx="12" cy="7" r="2.6" fill="' + GOLD + '" stroke="' + K + '" stroke-width="1"/><circle cx="52" cy="7" r="2.6" fill="' + GOLD + '" stroke="' + K + '" stroke-width="1"/>' +
      '<path d="M17 8h30v46l-15-9-15 9z" fill="' + c + '" stroke="' + K + '" stroke-width="1.8" stroke-linejoin="round"/><path d="M20 11h24v38l-12-7-12 7z" fill="none" stroke="' + GOLD + '" stroke-width="1.4"/>' +
      mark(CREST[cls], 21, 16, 22, '#fff', 2) + '</g>';
  }
  function banner(cls, o) { o = o || {}; return svg('0 0 64 64', bannerBody(cls, o.off, 0, 0, 1)); }
  // The Climb Tower on its hill, with a gold flag on top.
  function towerBody(off, x, y, k) {
    var t = 'translate(' + x + ' ' + y + ') scale(' + k + ')', s = off ? G : K, f = off ? '#fbf6ea' : '#e2dccd', d = off ? DASH : '';
    return '<g transform="' + t + '">' +
      '<path d="M0 58c14-8 50-8 64 0v6H0z" fill="' + (off ? '#efe8d4' : '#bcd59a') + '" stroke="' + s + '" stroke-width="1.6"' + d + '/>' +
      '<path d="M24 20h16v39H24z" fill="' + f + '" stroke="' + s + '" stroke-width="1.8"' + d + '/>' +
      '<path d="M21 13h22v8H21zM21 13v-3h4v3M30 13v-3h4v3M39 13v-3h4v3" fill="' + f + '" stroke="' + s + '" stroke-width="1.6" stroke-linejoin="round"' + d + '/>' +
      '<path d="M29 59V50a3 3 0 0 1 6 0v9" fill="' + (off ? 'none' : '#6b4a2a') + '" stroke="' + s + '" stroke-width="1.6"' + d + '/>' +
      '<path d="M30 27h4v6h-4zM26 38h3v4h-3zM35 38h3v4h-3z" fill="' + (off ? 'none' : '#f6d978') + '" stroke="' + s + '" stroke-width="1.2"/>' +
      '<path d="M32 10V1" stroke="' + s + '" stroke-width="1.8"/><path d="M32 1h11l-3 3.5 3 3.5H32z" fill="' + (off ? 'none' : GOLD) + '" stroke="' + s + '" stroke-width="1.4"' + d + '/>' +
      (off ? '' : '<path d="M26 24v32" stroke="#fff" stroke-opacity=".45" stroke-width="2"/>') + '</g>';
  }
  function tower(o) { o = o || {}; return svg('0 0 64 64', towerBody(o.off, 0, 0, 1)); }

  // ---- Pip Town: a Climb Yard post (40 x 84): pennant on its pole, trophy on its plinth. t1, t2: tiers won.
  function post(w, t1, t2, o) {
    o = o || {};
    return svg('0 0 40 84', '<ellipse cx="20" cy="80" rx="17" ry="3" fill="#000" opacity=".08"/>' + pennantBody(w, !t1, -2, 0, 0.62) + trophyBody(w, !t2, 4, 42, 0.5) +
      (o.ready ? '<circle cx="34" cy="6" r="4" fill="#2e7d4f" stroke="#fff" stroke-width="1.2"/>' : ''), 'cy-post');
  }
  // The Yard's hill (320 x 116): far peaks, a path up, the Climb Tower (dashed until won) and 6 small class flags on the path.
  function hill(towerOn, flags) {
    var b = '<path d="M0 78L44 30l26 24 40-42 34 30 34-26 48 46 38-28 56 44v38H0z" fill="#dfe8ee"/><path d="M110 12l10 9-6-1-4 4-4-4-6 1z" fill="#fff"/><path d="M178 16l9 7-5 0-4 3-4-3-5 0z" fill="#fff"/>' +
      '<path d="M0 92c50-18 110-26 160-26s110 8 160 26v24H0z" fill="#cfe0b0" stroke="' + K + '" stroke-width="1.6"/>' +
      '<path d="M18 112c40-10 70-12 96-22s32-18 46-20" fill="none" stroke="#e9dcb4" stroke-width="7" stroke-linecap="round"/>';
    var spots = [[28, 104], [58, 99], [86, 94], [234, 94], [262, 99], [292, 104]];
    var order = ['warrior', 'archer', 'mage', 'guardian', 'druid', 'magician'];
    order.forEach(function (c, i) {
      var p = spots[i], on = flags && flags[c];
      b += '<path d="M' + p[0] + ' ' + p[1] + 'v-20" stroke="' + (on ? K : G) + '" stroke-width="1.6"/><path d="M' + (p[0] + 1) + ' ' + (p[1] - 20) + 'h12l-3 4 3 4h-12z" fill="' + (on ? CLS[c] : '#fbf6ea') + '" stroke="' + (on ? K : G) + '" stroke-width="1.2"' + (on ? '' : DASH) + '/>';
    });
    b += towerBody(!towerOn, 122, 10, 1.18);
    return svg('0 0 320 116', b, 'cy-hill');
  }
  // A Collection tile by item id (js/collect-art.js asks), or '' when the id is not a Mastery piece.
  function of(id) {
    var m = /^dice\.(flag|trophy|banner|tower)\.([a-z]+)$/.exec(id);
    if (!m) return '';
    if (m[1] === 'flag') return pennant(m[2]);
    if (m[1] === 'trophy') return trophy(m[2]);
    if (m[1] === 'banner') return banner(m[2]);
    return tower();
  }
  var Art = { pennant: pennant, trophy: trophy, banner: banner, tower: tower, post: post, hill: hill, of: of, mark: mark, CLS: CLS, MARK: MARK };
  if (typeof module !== 'undefined' && module.exports) module.exports = Art;
  else root.OGMasteryArt = Art;
})(typeof window !== 'undefined' ? window : globalThis);
