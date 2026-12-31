// Pip Star Crew art: the Salt Wyrm boss in three layered parts (each its own SVG so they move apart): the Head
// (a long sea-serpent head with lamp eyes and a root humming in its brow), the Tail (left: a coiled fin tail, it
// hits back) and the Salt Crust (right: a white crystal shell plate). Owner: bosses-art job.
// RPGStarArt.foe.c3_wyrmhead / .c3_wyrmtail / .c3_wyrmcrust ({ flash, frozen }).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  function ice(pts) { return pts.map(function (p) { return sh('M' + p[0] + ' ' + p[1] + ' l7 -14 l7 14z', P.white, { ex: 0, w: 2 }); }).join(''); }
  A.foe.c3_wyrmhead = function (o) {   // viewBox 0 -10 210 210
    o = o || {};
    var body = o.flash ? P.white : P.sky;
    var s = tube('M105 200 Q70 160 96 120', N, 40) + tube('M105 200 Q70 160 96 120', body, 32) +
      // neck plates
      line('M80 170 q14 -6 26 0 M84 148 q12 -6 22 0', 2.4) +
      // head: a long wedge
      sh('M50 92 Q50 40 105 30 Q160 40 160 92 Q150 124 105 128 Q60 124 50 92z', body, { ex: 5, tex: 'h', band: [140, 30, 22, 98] }) +
      // jaw and teeth
      sh('M66 104 Q105 136 144 104 Q130 118 105 120 Q80 118 66 104z', P.cream, { ex: 0, w: 2.4 }) +
      line('M78 108 l4 7 l4 -7 M96 112 l4 7 l4 -7 M114 112 l4 7 l4 -7 M130 108 l-4 7', 2) +
      // lamp eyes
      circ(80, 74, 13, P.lemon, { ex: 0, w: 2.4 }) + circ(130, 74, 13, P.lemon, { ex: 0, w: 2.4 }) +
      circ(82, 74, 4, N, { ex: 0 }) + circ(128, 74, 4, N, { ex: 0 }) +
      // salt frill and the humming root in the brow
      sh('M40 70 L24 50 L46 56 L36 30 L60 46 L64 22 L80 40z', P.white, { ex: 3 }) + sh('M170 70 L186 50 L164 56 L174 30 L150 46 L146 22 L130 40z', P.white, { ex: 3 }) +
      tube('M105 46 Q96 30 108 18 Q118 8 110 -4', P.lime, 5) + circ(105, 48, 5, P.pink, { ex: 0, w: 2 });
    if (o.frozen) s += ice([[66, 40], [130, 34], [96, 130]]);
    return K.wrap('0 -10 210 210', s);
  };
  A.foe.c3_wyrmtail = function (o) {   // viewBox 0 0 120 170; the left part
    o = o || {};
    var c = o.flash || o.frozen ? P.white : P.sky;
    var s = tube('M110 150 Q20 150 30 90 Q40 40 80 50 Q100 60 86 80', N, 30) + tube('M110 150 Q20 150 30 90 Q40 40 80 50 Q100 60 86 80', c, 22) +
      line('M60 140 q-4 -10 4 -18 M38 112 q8 -6 14 2 M44 70 q8 2 8 12', 2.2) +
      sh('M84 80 L112 64 L104 96z', P.aqua, { ex: 3, tex: 'h', band: [96, 64, 16, 32] }) + sh('M86 84 L118 100 L94 108z', P.aqua, { ex: 3 });
    if (o.frozen) s += ice([[30, 80], [70, 130]]);
    return K.wrap('0 0 120 170', s);
  };
  A.foe.c3_wyrmcrust = function (o) {   // viewBox 0 0 120 170; the right part: a crystal shell plate
    o = o || {};
    var c = o.flash || o.frozen ? P.white : P.cream;
    var s = sh('M14 150 L10 70 L34 30 L64 14 L96 36 L110 90 L100 152z', c, { ex: 5, tex: 'h', band: [86, 20, 26, 132] }) +
      sh('M30 120 L28 80 L46 52 L58 90z', P.white, { ex: 2, w: 2 }) + sh('M66 130 L70 70 L92 92 L86 132z', '#b8f2f6', { ex: 2, w: 2 }) +
      line('M40 40 L52 66 M80 44 L72 64 M24 100 L40 110', 2) + circ(60, 104, 6, P.pink, { ex: 0, w: 2 });
    if (o.frozen) s += ice([[40, 30], [76, 120]]);
    return K.wrap('0 0 120 170', s);
  };
})(typeof window !== 'undefined' ? window : globalThis);
