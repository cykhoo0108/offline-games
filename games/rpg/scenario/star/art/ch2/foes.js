// Pip Star Crew art, chapter 2: Wind Road foes, front view, angular and not cute. Owner: foes-art job.
// RPGStarArt.foe[id]({ flash, frozen }) -> SVG string. Built with RPGArt (games/rpg/art/kit.js).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  function ice(xs, y) { return xs.map(function (x) { return sh('M' + x + ' ' + (y || 30) + ' l6 -12 l5 12z', P.white, { ex: 0, w: 2 }); }).join(''); }
  function eyes(x1, x2, y, col) { return sh('M' + (x1 - 7) + ' ' + y + ' l14 -4 l-3 8z', col || P.lemon, { ex: 0, w: 2 }) + sh('M' + (x2 + 7) + ' ' + y + ' l-14 -4 l3 8z', col || P.lemon, { ex: 0, w: 2 }); }
  function f(o, col) { return o && o.flash ? P.white : col; }
  A.foe.hopper = function (o) {   // a sand hopper: long bent legs, wedge head
    o = o || {};
    var s = line('M34 60 L16 40 L8 88 M86 60 L104 40 L112 88', 3.4) +
      sh('M24 64 L40 34 L80 34 L96 64 L80 80 L40 80z', f(o, P.sand2), { tex: 'h', band: [76, 30, 24, 54] }) + eyes(48, 72, 50) +
      line('M48 70 h24', 2.4) + line('M44 34 L36 14 M76 34 L84 14', 2.4);
    if (o.frozen) s += ice([38, 58, 78], 34);
    return K.wrap('0 0 120 96', s);
  };
  function moth(col, wing, o) {
    o = o || {};
    var s = sh('M58 44 L14 18 L6 52 L50 62z', f(o, wing), { tex: 'd2', band: [6, 18, 50, 46] }) + sh('M62 44 L106 18 L114 52 L70 62z', f(o, wing), { tex: 'd2', band: [64, 18, 50, 46] }) +
      sh('M50 62 L26 82 L46 86z', f(o, wing), { ex: 2 }) + sh('M70 62 L94 82 L74 86z', f(o, wing), { ex: 2 }) +
      sh('M50 30 L70 30 L66 84 L54 84z', f(o, col), { tex: 'h', band: [62, 28, 10, 60] }) + eyes(54, 66, 40, P.pink) +
      line('M54 30 L44 12 M66 30 L76 12', 2.2);
    if (o.frozen) s += ice([24, 54, 84], 26);
    return K.wrap('0 0 120 96', s);
  }
  A.foe.gustmoth = function (o) { return moth(P.peri, P.sky, o); };
  A.foe.cavemoth = function (o) { return moth(P.violet, P.lime, o); };
  A.foe.mothguard = function (o) {   // an elite moth in a shell helmet
    o = o || {};
    var s = sh('M60 46 L8 10 L0 60 L48 72z', f(o, P.orange), { tex: 'd', band: [0, 10, 50, 62] }) + sh('M60 46 L112 10 L120 60 L72 72z', f(o, P.orange), { tex: 'd', band: [70, 10, 50, 62] }) +
      sh('M46 26 L74 26 L70 92 L50 92z', f(o, P.violet), { tex: 'h', band: [66, 24, 10, 70] }) +
      sh('M42 32 Q60 6 78 32z', P.stone, { ex: 2 }) + eyes(52, 68, 42, P.pink) + line('M50 56 h20 M50 66 h20 M52 76 h16', 2);
    if (o.frozen) s += ice([20, 54, 90], 24);
    return K.wrap('0 -4 120 100', s);
  };
  A.foe.scorp = function (o) {   // a glass scorpion: tail curls over, glass sting
    o = o || {};
    var s = line('M30 66 L12 80 M36 70 L22 90 M90 66 L108 80 M84 70 L98 90', 3) +
      K.tube('M74 54 Q104 40 98 14 Q92 2 80 8', f(o, P.aqua), 9) + sh('M76 4 L88 10 L78 18z', P.white, { ex: 2, w: 2 }) +
      sh('M28 52 L14 40 L22 30 L34 42z', f(o, P.aqua), { ex: 2 }) + sh('M92 52 L106 40 L98 30 L86 42z', f(o, P.aqua), { ex: 2 }) +
      sh('M30 56 L44 40 L76 40 L90 56 L76 74 L44 74z', f(o, P.aqua), { tex: 'h', band: [72, 36, 22, 40] }) + eyes(50, 70, 52) + line('M44 66 h32', 1.8);
    if (o.frozen) s += ice([40, 60, 80], 42);
    return K.wrap('0 0 120 96', s);
  };
  A.foe.wisp = function (o) {   // a dust wisp: a spiky swirl with a face
    o = o || {};
    var s = sh('M60 8 L72 28 L96 22 L86 44 L108 56 L84 64 L90 88 L66 76 L54 94 L46 72 L22 82 L32 60 L10 48 L34 40 L26 16 L48 26z', f(o, P.cream), { tex: 'd2', band: [60, 0, 60, 96] }) +
      line('M60 50 m-4 0 a4 4 0 1 1 4 4 a9 9 0 1 1 -9 -9', 2.4) + eyes(48, 72, 40, P.pink);
    if (o.frozen) s += ice([36, 60, 80], 24);
    return K.wrap('0 0 120 100', s);
  };
  A.foe.kitehawk = function (o) {   // a sand kite: a diamond-winged bird
    o = o || {};
    var s = sh('M60 20 L4 44 L60 58 L116 44z', f(o, P.red), { tex: 'h', band: [60, 20, 60, 40] }) +
      sh('M48 40 L60 16 L72 40 L66 84 L54 84z', f(o, P.orange), { ex: 3 }) + sh('M56 20 L60 8 L64 20z', P.lemon, { ex: 0, w: 2 }) +
      sh('M54 84 L60 96 L66 84z', P.lemon, { ex: 0, w: 2 }) + eyes(54, 66, 32);
    if (o.frozen) s += ice([24, 56, 90], 40);
    return K.wrap('0 0 120 100', s);
  };
  A.foe.grub = function (o) {   // a rock grub: thick plates, small jaws
    o = o || {};
    var c = f(o, P.stone2), s = '';
    [[20, 40], [42, 30], [64, 30], [86, 40]].forEach(function (p) { s += sh('M' + p[0] + ' ' + (p[1] + 44) + ' L' + p[0] + ' ' + p[1] + ' L' + (p[0] + 22) + ' ' + (p[1] - 6) + ' L' + (p[0] + 22) + ' ' + (p[1] + 50) + 'z', c, { tex: 'h', band: [p[0] + 12, 20, 10, 80] }); });
    s += sh('M8 60 L20 46 L20 80z', P.sand2, { ex: 2 }) + eyes(14, 30, 58, P.pink) + line('M4 72 l8 4 M4 80 l8 -2', 2.4);
    if (o.frozen) s += ice([30, 58, 86], 26);
    return K.wrap('0 0 120 96', s);
  };
  A.foe.burrower = function (o) {   // the job boss: a big dune burrower bursting out of the sand
    o = o || {};
    var s = sh('M0 84 Q60 64 120 84 V96 H0z', P.sand, { ex: 0, tex: 'd2' }) +
      sh('M24 86 L30 30 Q60 4 90 30 L96 86z', f(o, P.orange), { ex: 4, tex: 'h', band: [76, 10, 24, 80] }) +
      sh('M38 40 L60 26 L82 40 L60 52z', P.cream, { ex: 0, w: 2 }) + eyes(48, 72, 40, P.pink) +
      sh('M40 60 L48 74 L56 60 L64 74 L72 60 L80 74z', P.white, { ex: 0, w: 2 }) + line('M30 56 h60', 2);
    if (o.frozen) s += ice([34, 58, 82], 28);
    return K.wrap('0 0 120 100', s);
  };
})(typeof window !== 'undefined' ? window : globalThis);
