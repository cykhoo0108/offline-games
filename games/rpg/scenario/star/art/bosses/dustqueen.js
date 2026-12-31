// Pip Star Crew art: the Dust Queen boss in three layered parts (each its own SVG so they move apart):
// the Queen (a big moth with a lemon crown), the Storm Wing (left, sky, a spiral: it makes Sand Spiral) and the
// Veil Wing (right, pink, dust dots). Owner: bosses-art job. RPGStarArt.foe.queen / .stormwing / .veilwing
// ({ flash, frozen }). Mock: offline-apps-design/new-ideas/star-rpg/ch2/queen-mock.html.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  function ice(pts) { return pts.map(function (p) { return sh('M' + p[0] + ' ' + p[1] + ' l7 -14 l7 14z', P.white, { ex: 0, w: 2 }); }).join(''); }
  A.foe.queen = function (o) {   // viewBox 0 -10 210 210
    o = o || {};
    var body = o.flash ? P.white : P.violet;
    var s = tube('M86 46 Q70 10 50 6', N, 3) + tube('M124 46 Q140 10 160 6', N, 3) +
      circ(48, 8, 7, P.lemon, { ex: 2 }) + circ(162, 8, 7, P.lemon, { ex: 2 }) +
      // abdomen: three stacked segments, darkest at the bottom
      sh('M74 120 Q70 186 105 196 Q140 186 136 120z', body, { ex: 5, tex: 'h', band: [120, 120, 30, 80] }) +
      line('M76 140 Q105 152 134 140 M80 162 Q105 174 130 162', 2.2) +
      // fuzzy collar
      sh('M56 108 Q60 84 80 82 L130 82 Q150 84 154 108 Q150 126 130 128 L80 128 Q60 126 56 108z', P.cream, { ex: 4, tex: 'd', band: [56, 80, 100, 50] }) +
      // head
      sh('M70 70 Q70 34 105 32 Q140 34 140 70 Q138 96 105 98 Q72 96 70 70z', body, { ex: 4, tex: 'h', band: [124, 28, 20, 72] }) +
      circ(88, 64, 11, P.pink, { ex: 0, w: 2.2 }) + circ(122, 64, 11, P.pink, { ex: 0, w: 2.2 }) +
      circ(91, 61, 3.4, P.white, { ex: 0, w: 1 }) + circ(125, 61, 3.4, P.white, { ex: 0, w: 1 }) +
      line('M96 86 q9 5 18 0', 2.4) +
      // crown
      sh('M80 36 L84 14 L94 28 L105 8 L116 28 L126 14 L130 36z', P.lemon, { ex: 3 }) +
      circ(105, 26, 4, P.pink, { ex: 0, w: 2 }) +
      // little legs
      line('M74 116 l-14 14 M136 116 l14 14 M78 126 l-10 20 M132 126 l10 20', 3);
    if (o.frozen) s += ice([[66, 40], [126, 30], [92, 120]]);
    return K.wrap('0 -10 210 210', s);
  };
  // Absolute M/Q/L paths only: flip x (0..120) so the right wing mirrors the left and still shades down-right.
  function flip(d) { return d.replace(/(-?\d+(?:\.\d+)?) (-?\d+(?:\.\d+)?)/g, function (m, x, y) { return (120 - x) + ' ' + y; }); }
  var FORE = 'M114 44 Q76 2 16 16 Q0 48 26 76 Q70 92 114 72z', HIND = 'M114 80 Q74 92 46 120 Q38 158 74 162 Q106 150 114 104z';
  function wing(fill, left, deco, o) {   // viewBox 0 0 120 170; the wing joins the body at its inner edge
    o = o || {};
    var f = o.flash || o.frozen ? P.white : fill, fw = left ? FORE : flip(FORE), hw = left ? HIND : flip(HIND);
    var s = sh(hw, f, { ex: 4, tex: 'h', band: [0, 120, 120, 50] }) + sh(fw, f, { ex: 4, tex: 'h', band: [0, 60, 120, 40] }) + deco;
    if (o.frozen) s += ice(left ? [[30, 40], [60, 128]] : [[76, 40], [46, 128]]);
    return K.wrap('0 0 120 170', s);
  }
  A.foe.stormwing = function (o) {   // the left wing: a sand spiral on it (it makes Sand Spiral)
    return wing(P.sky, true, line('M54 44 m-5 0 a5 5 0 1 1 5 5 a10 10 0 1 1 -10 -10 a17 17 0 1 1 19 19', 3) +
      circ(76, 132, 8, P.lemon, { ex: 0, w: 2 }) + line('M110 60 Q80 56 60 66 M108 96 Q84 110 70 130', 2), o);
  };
  A.foe.veilwing = function (o) {   // the right wing: dust dots (it throws Daze dust)
    return wing(P.pink, false, '<path d="' + flip('M100 40 Q70 14 24 22 Q12 46 32 68 Q70 80 100 62z') + '" fill="url(#d)" opacity=".9"/>' +
      circ(66, 44, 10, P.cream, { ex: 0, w: 2.2 }) + circ(44, 132, 8, P.lemon, { ex: 0, w: 2 }) + line(flip('M110 60 Q80 56 60 66 M108 96 Q84 110 70 130'), 2), o);
  };
})(typeof window !== 'undefined' ? window : globalThis);
