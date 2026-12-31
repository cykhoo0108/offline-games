// Pip Star Crew art: the Pump Golem boss in two layered parts (each its own SVG so they move apart).
// Owner: bosses-art job. RPGStarArt.foe.golembody / .valvearm ({ flash, frozen }).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  A.foe.golembody = function (o) {   // viewBox 0 -10 210 210
    o = o || {};
    var b = sh('M40 190 L52 150 L148 150 L160 190z', P.peri, { tex: 'h', band: [130, 140, 40, 60] }) +
      sh('M46 60 Q46 30 100 28 Q154 30 154 60 L156 156 L44 156z', o.flash ? P.white : P.orange, { ex: 5, tex: 'h', band: [124, 20, 40, 140] }) +
      sh('M44 96 h112 v12 h-112z', P.lemon, { ex: 0, w: 2 }) +
      sh('M64 64 h28 v12 h-28z', P.lemon, { ex: 0, w: 2.2 }) + sh('M108 64 h28 v12 h-28z', P.lemon, { ex: 0, w: 2.2 }) +
      sh('M70 66 h10 v8 h-10z', N, { ex: 0 }) + sh('M120 66 h10 v8 h-10z', N, { ex: 0 }) +
      sh('M76 120 h48 v20 h-48z', N, { ex: 0 }) + line('M84 120 v20 M92 120 v20 M100 120 v20 M108 120 v20 M116 120 v20', 2, P.orange) +
      tube('M60 30 Q50 6 30 10', P.sky, 8) + circ(28, 10, 7, P.white, { ex: 2 }) +
      circ(56, 140, 3, N, { ex: 0 }) + circ(144, 140, 3, N, { ex: 0 }) + circ(56, 84, 3, N, { ex: 0 }) + circ(144, 84, 3, N, { ex: 0 });
    if (o.frozen) b += sh('M40 60 l10 -20 l10 20z', P.white, { ex: 0, w: 2 }) + sh('M140 60 l10 -20 l10 20z', P.white, { ex: 0, w: 2 });
    return K.wrap('0 -10 210 210', b);
  };
  A.foe.valvearm = function (o) {   // viewBox 0 0 120 170
    o = o || {};
    var a = tube('M20 20 L60 70', P.sky, 18) + tube('M60 70 L70 120', P.sky, 16) +
      circ(70, 130, 26, o.frozen ? P.white : o.flash ? P.white : P.lemon, { ex: 4, tex: 'h', band: [80, 100, 20, 60] }) +
      line('M70 108 v44 M48 130 h44 M54 114 l32 32 M86 114 l-32 32', 3) + circ(70, 130, 7, P.pink, { ex: 0, w: 2 });
    if (o.frozen) a += sh('M40 100 l8 -16 l8 16z', P.white, { ex: 0, w: 2 }) + sh('M84 96 l8 -16 l8 16z', P.white, { ex: 0, w: 2 }) + sh('M60 150 l8 -14 l8 14z', P.white, { ex: 0, w: 2 });
    return K.wrap('0 0 120 170', a);
  };
})(typeof window !== 'undefined' ? window : globalThis);
