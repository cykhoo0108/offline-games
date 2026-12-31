// Pip Star Crew art, chapter 3: Salt Sea foes, front view, angular and not cute. Owner: foes-art job.
// RPGStarArt.foe[id]({ flash, frozen }) -> SVG string, viewBox 0 0 120 96. Built with RPGArt (games/rpg/art/kit.js).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, tube = K.tube;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  function ice(xs, y) { return xs.map(function (x) { return sh('M' + x + ' ' + (y || 30) + ' l6 -12 l5 12z', P.white, { ex: 0, w: 2 }); }).join(''); }
  function eyes(x1, x2, y, col) { return sh('M' + (x1 - 7) + ' ' + y + ' l14 -4 l-3 8z', col || P.lemon, { ex: 0, w: 2 }) + sh('M' + (x2 + 7) + ' ' + y + ' l-14 -4 l3 8z', col || P.lemon, { ex: 0, w: 2 }); }
  function f(o, col) { return o && o.flash ? P.white : col; }
  function out(o, s, xs) { if (o && o.frozen) s += ice(xs || [36, 58, 80]); return K.wrap('0 0 120 96', s); }
  A.foe.c3_imp = function (o) {   // a salt imp: a pink salt-crystal body, horn tips, long arms
    return out(o, line('M36 56 L14 72 M84 56 L106 72', 3.2) + sh('M60 14 L88 40 L80 84 L40 84 L32 40z', f(o, P.pink), { tex: 'h', band: [74, 14, 20, 72] }) +
      sh('M42 26 L36 8 L50 20z M78 26 L84 8 L70 20z', P.white, { ex: 0, w: 2 }) + eyes(50, 70, 46) + line('M50 66 l5 -4 l5 4 l5 -4 l5 4', 2.2));
  };
  function crab(o, shell, big) {
    var s = line('M30 70 L12 84 M30 62 L8 70 M90 70 L108 84 M90 62 L112 70', 3) +
      sh('M8 34 Q4 14 22 16 L30 30 L18 40z', f(o, shell), { ex: 2 }) + sh('M112 34 Q116 14 98 16 L90 30 L102 40z', f(o, shell), { ex: 2 }) +
      sh('M26 46 Q60 18 94 46 L86 76 L34 76z', f(o, shell), { tex: 'h', band: [80, 30, 20, 50] }) + eyes(48, 72, 50, P.white);
    if (big) s += tube('M60 30 V8', N, 4) + sh('M48 8 h24 l-4 10 h-16z', P.stone2, { ex: 2 }) + circ(60, 4, 4, 'none', { ex: 0, w: 2.6 });
    return out(o, s);
  }
  A.foe.c3_crab = function (o) { return crab(o, P.red); };
  A.foe.c3_anchorcrab = function (o) { return crab(o, P.orange, true); };
  A.foe.c3_jelly = function (o) {   // a spray jelly: a dome, hanging strings
    return out(o, line('M42 60 q-4 14 2 28 M54 62 q4 12 -2 26 M66 62 q-4 12 2 26 M78 60 q4 14 -2 28', 2.4) +
      sh('M30 62 Q30 20 60 18 Q90 20 90 62z', f(o, P.aqua), { tex: 'd2', band: [30, 18, 60, 44] }) + eyes(50, 70, 44, P.white));
  };
  A.foe.c3_gull = function (o) {   // a gale gull: wide hooked wings
    return out(o, sh('M56 40 L8 22 L18 50 L52 56z', f(o, P.white), { ex: 2, tex: 'h', band: [8, 40, 44, 16] }) + sh('M64 40 L112 22 L102 50 L68 56z', f(o, P.white), { ex: 2, tex: 'h', band: [68, 40, 44, 16] }) +
      sh('M48 34 L72 34 L70 76 L50 76z', f(o, P.stone), { ex: 3 }) + sh('M56 50 L64 50 L60 62z', P.orange, { ex: 0, w: 2 }) + eyes(52, 68, 42, P.lemon));
  };
  A.foe.c3_eel = function (o) {   // a reef eel: an S body, a fin, a spark at the jaw
    return out(o, tube('M20 84 Q20 50 54 56 Q92 62 88 26', N, 20) + tube('M20 84 Q20 50 54 56 Q92 62 88 26', f(o, P.sky), 14) +
      sh('M78 14 L100 22 L90 36 L74 30z', f(o, P.sky), { ex: 2 }) + eyes(82, 92, 24, P.lemon) + line('M100 30 l8 -4 l-4 8 l8 -2', 2.4, P.lemon));
  };
  A.foe.c3_snail = function (o) {   // a crust snail: a spiral salt shell on a low body
    return out(o, sh('M10 80 Q30 64 70 70 L110 82 L10 86z', f(o, P.lime), { ex: 2 }) + sh('M30 72 Q20 22 60 18 Q98 22 92 58 Q88 76 60 74z', f(o, P.cream), { tex: 'h', band: [76, 20, 20, 56] }) +
      line('M62 46 m-6 0 a6 6 0 1 1 6 6 a12 12 0 1 1 -12 -12 a20 20 0 1 1 22 22', 2.6) + line('M100 74 l6 -16 M108 76 l8 -12', 2.4) + eyes(104, 112, 60, P.white));
  };
  A.foe.c3_rat = function (o) {   // a bilge rat: a wedge snout, big ears, a long tail
    return out(o, line('M90 72 Q112 70 112 50', 3) + sh('M28 40 L20 20 L40 30z M92 40 L100 20 L80 30z', f(o, P.pink), { ex: 2 }) +
      sh('M26 40 L94 40 L84 80 L36 80z', f(o, P.stone2), { tex: 'h', band: [74, 40, 20, 40] }) + sh('M50 62 L70 62 L60 82z', f(o, P.stone), { ex: 2 }) +
      eyes(46, 74, 52, P.red) + line('M44 74 h-14 M76 74 h14', 1.6));
  };
  A.foe.c3_barnacle = function (o) {   // an elite: a hulk crusted with barnacle cones
    var s = sh('M20 86 L28 30 Q60 6 92 30 L100 86z', f(o, P.peri), { tex: 'h', band: [80, 20, 20, 66] }) + eyes(46, 74, 48, P.lemon) + line('M46 68 h28', 3);
    [[34, 40], [82, 38], [30, 70], [88, 68], [60, 22]].forEach(function (p) { s += sh('M' + (p[0] - 7) + ' ' + p[1] + ' l7 -12 l7 12z', P.cream, { ex: 2, w: 2 }); });
    return out(o, s);
  };
  // Element colours for the new elements (ui/fight-anim.js), and Chill's colour.
  A.elColors = A.elColors || {};
  A.elColors.gust = P.mint; A.elColors.spark = P.orange; A.elColors.chill = '#b8f2f6';
})(typeof window !== 'undefined' ? window : globalThis);
