// Spot the Difference: the themed backgrounds on the puzzle cards in the Pictures list. Each card shows a
// strip of its own theme: the theme's backdrop (SpotDiffArt.BG) and two of its own things, drawn in a light
// new look (the card's look when it is one, else Flat), so the art stays light in dark mode too. The card's
// words sit on a pale band (spotdiff.css .thb.bg), so they read on any picture. Made in the page, cached.
(function (root) {
  'use strict';
  var S = root.SpotDiff, A = root.SpotDiffArt, LK = root.SpotDiffLooks, cache = {};
  // The look a card is drawn in: a new look as itself; Ink Sketch and Halftone (CSS colours) as Flat.
  function lookFor(look) { return LK.LOOKS[look] ? look : 'fl'; }
  // Two things of the theme: the first kind of its middle row and of its last row.
  function props(theme) {
    var z = S.THEMES[theme].zones, mid = z[Math.min(1, z.length - 1)], last = z[z.length - 1];
    return [mid.kinds[0], last.kinds[0] === mid.kinds[0] ? last.kinds[1] : last.kinds[0]];
  }
  // The inline SVG for a card (a 400 x 300 picture cut to its lower band; the things sit at the right).
  function svg(theme, look) {
    var lk = lookFor(look), key = theme + ' ' + lk;
    if (cache[key]) return cache[key];
    var L = LK.LOOKS[lk], pal = L.palette, h = S.fnv(key), th = S.THEMES[theme];
    var items = props(theme).map(function (kind, i) {
      var d = S.K[kind], s = Math.min(1.7, 90 / Math.max(d.w, d.h));
      return { id: i, kind: kind, x: i ? 352 : 262, y: 296, s: s, flip: !!(d.asym && i), seed: 1 + (h + i * 7919) % 99991,
        col: d.col ? pal[(h + i * 3) % pal.length] : null };
    });
    var art = '<rect width="400" height="300" fill="' + L.hex.wall + '"/>' + A.bgSVG(theme, lk) +
      items.map(function (it) { return A.itemSVG(lk, it); }).join('');
    return (cache[key] = '<svg class="thbg" viewBox="0 120 400 180" preserveAspectRatio="xMaxYMax slice" aria-hidden="true" focusable="false">' +
      art + '</svg>');
  }
  root.SpotDiffCardBg = { svg: svg, props: props, lookFor: lookFor };
})(this);
