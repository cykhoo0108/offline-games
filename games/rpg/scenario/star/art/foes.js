// Pip Star Crew art: normal foes, front view, angular and not cute. Owner: foes-art job.
// RPGStarArt.foe[id]({ flash, frozen }) -> SVG string. Built with RPGArt (games/rpg/art/kit.js).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, sh = K.sh, circ = K.circ, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  function ice(xs) { return xs.map(function (x) { return sh('M' + x + ' 30 l6 -12 l5 12z', P.white, { ex: 0, w: 2 }); }).join(''); }
  function crab(col, o) {
    o = o || {};
    var s = line('M28 62 L10 80 M34 66 L22 88 M92 62 L110 80 M86 66 L98 88', 3.2) +
      sh('M30 40 L12 26 L6 6 L20 12 L24 2 L34 20 Z', col, { tex: 'h', band: [22, 0, 14, 44] }) +
      sh('M90 40 L108 26 L114 6 L100 12 L96 2 L86 20 Z', col, { tex: 'h', band: [100, 0, 16, 44] }) +
      line('M48 32 L44 16 M72 32 L76 16', 2.4) +
      sh('M40 14 h8 v5 h-8z', P.lemon, { ex: 0, w: 2 }) + sh('M72 14 h8 v5 h-8z', P.lemon, { ex: 0, w: 2 }) +
      sh('M22 50 L36 30 L84 30 L98 50 L86 70 L34 70 Z', o.flash ? P.white : col, { tex: 'h', band: [74, 26, 30, 50] }) +
      sh('M40 36 L58 36 L50 50z', P.white, { ex: 0, w: 1.8 }) + sh('M62 40 L76 40 L70 54z', P.white, { ex: 0, w: 1.8 }) + line('M34 56 L86 56', 1.6);
    if (o.frozen) s += ice([30, 54, 78]);
    return K.wrap('0 -14 124 112', s);
  }
  A.foe.crab = function (o) { return crab(P.aqua, o); };
  A.foe.bigcrab = function (o) { return crab(P.violet, o); };
  A.foe.nibbler = function (o) {
    o = o || {};
    var s = line('M40 78 l-8 12 M60 80 v12 M80 78 l8 12', 3) +
      sh('M20 60 Q22 30 60 28 Q98 30 100 60 Q96 82 60 82 Q24 82 20 60z', o.flash ? P.white : P.sand2, { tex: 'h', band: [80, 24, 24, 62] }) +
      sh('M36 62 l6 10 l6 -10 l6 10 l6 -10 l6 10 l6 -10 l6 10 l6 -10z', P.white, { ex: 0, w: 1.8 }) +
      circ(46, 46, 6, P.lemon, { ex: 0, w: 2 }) + circ(74, 46, 6, P.lemon, { ex: 0, w: 2 }) +
      circ(46, 46, 2, K.N, { ex: 0, w: 1 }) + circ(74, 46, 2, K.N, { ex: 0, w: 1 }) + line('M38 34 l-8 -10 M82 34 l8 -10', 2.4);
    if (o.frozen) s += ice([36, 56, 76]);
    return K.wrap('0 0 120 96', s);
  };
  A.foe.moth = function (o) {
    o = o || {};
    var s = sh('M58 44 L12 10 L6 50 L30 64z', P.peri, { tex: 'd2' }) + sh('M62 44 L108 10 L114 50 L90 64z', P.peri, { tex: 'd2' }) +
      sh('M58 50 L24 70 L36 88 L56 66z', P.pink, { ex: 2 }) + sh('M62 50 L96 70 L84 88 L64 66z', P.pink, { ex: 2 }) +
      sh('M52 30 Q60 18 68 30 L66 80 Q60 88 54 80z', o.flash ? P.white : P.stone, { tex: 'h', band: [62, 20, 10, 70] }) +
      line('M56 24 L48 8 M64 24 L72 8', 2) + circ(48, 8, 3, P.lemon, { ex: 0, w: 1.6 }) + circ(72, 8, 3, P.lemon, { ex: 0, w: 1.6 });
    if (o.frozen) s += ice([40, 60, 80]);
    return K.wrap('0 0 120 96', s);
  };
  A.foe.beetle = function (o) {
    o = o || {};
    var s = line('M30 70 L14 88 M40 74 L32 92 M90 70 L106 88 M80 74 L88 92', 3.2) +
      sh('M18 56 Q20 22 60 20 Q100 22 102 56 Q100 80 60 82 Q20 80 18 56z', o.flash ? P.white : P.orange, { ex: 4, tex: 'h', band: [78, 16, 30, 70] }) +
      line('M60 22 V80', 2.4) + circ(40, 44, 5, K.N, { ex: 0, w: 1 }) + circ(80, 44, 5, K.N, { ex: 0, w: 1 }) +
      sh('M48 20 L44 4 L54 14z', P.stone2, { ex: 0, w: 2 }) + sh('M72 20 L76 4 L66 14z', P.stone2, { ex: 0, w: 2 }) +
      circ(36, 64, 3, K.N, { ex: 0 }) + circ(84, 64, 3, K.N, { ex: 0 });
    if (o.frozen) s += ice([34, 56, 78]);
    return K.wrap('0 0 120 96', s);
  };
  A.foe.steampuff = function (o) {
    o = o || {};
    var s = circ(40, 52, 18, o.flash ? P.lemon : P.white, { ex: 3 }) + circ(62, 40, 22, o.flash ? P.lemon : P.white, { ex: 3 }) +
      circ(84, 54, 16, o.flash ? P.lemon : P.white, { ex: 3 }) + circ(54, 44, 3, K.N, { ex: 0 }) + circ(70, 44, 3, K.N, { ex: 0 }) + line('M56 54 q6 4 12 0', 2);
    if (o.frozen) s += ice([44, 64]);
    return K.wrap('0 0 120 96', s);
  };
})(typeof window !== 'undefined' ? window : globalThis);
