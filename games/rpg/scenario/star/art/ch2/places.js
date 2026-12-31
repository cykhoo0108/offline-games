// Pip Star Crew art, chapter 2: story and fight backgrounds for the Wind Road (dunes, the stuck wagon, the night
// fire, the Moth Cave). Owner: places-art job. RPGStarArt.bg[id]() -> a full SVG (story: 0 0 390 300; fight: 0 0 390 330).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var SLICE = 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"';
  function suns(x, y) { return circ(x, y, 16, P.lemon, { ex: 3 }) + circ(x + 34, y + 14, 9, P.orange, { ex: 2 }); }
  function dunes(y, c1, c2) { return sh('M-10 ' + y + ' Q100 ' + (y - 40) + ' 210 ' + y + ' T400 ' + (y - 10) + ' V320 H-10z', c1, { ex: 0 }) + sh('M-10 ' + (y + 40) + ' Q120 ' + y + ' 260 ' + (y + 36) + ' T400 ' + (y + 30) + ' V320 H-10z', c2, { ex: 0, tex: 'd2', band: [0, y + 40, 400, 30] }); }
  function wind(y) { return line('M20 ' + y + ' q30 -10 60 0 t60 0 M220 ' + (y + 20) + ' q30 -10 60 0 t60 0', 2.4, P.white); }
  function wagon(x, y) {
    return sh('M' + x + ' ' + y + ' h150 v-60 q-75 -40 -150 0z', P.red, { ex: 4, tex: 'h', band: [x + 120, y - 90, 40, 90] }) +
      sh('M' + (x - 10) + ' ' + y + ' h170 v12 h-170z', P.orange, { ex: 2 }) +
      circ(x + 30, y + 22, 18, P.cream, { ex: 3 }) + circ(x + 120, y + 22, 18, P.cream, { ex: 3 }) +
      circ(x + 30, y + 22, 5, N, { ex: 0 }) + circ(x + 120, y + 22, 5, N, { ex: 0 }) +
      sh('M' + (x + 60) + ' ' + (y - 70) + ' l20 -24 l10 16z', P.lemon, { ex: 2, w: 2 }) + line('M' + (x + 80) + ' ' + (y - 94) + ' q10 30 -6 50', 1.8);
  }
  A.bg.dunes = function () {
    return K.wrap('0 0 390 300', '<rect width="390" height="300" fill="' + P.sky + '"/>' + suns(60, 50) + wind(110) +
      dunes(190, P.sand, P.sand2) + line('M150 300 Q190 240 230 210 Q260 190 300 186', 6, P.cream) + line('M150 300 Q190 240 230 210 Q260 190 300 186', 1.6), SLICE);
  };
  A.bg.wagon = function () {
    return K.wrap('0 0 390 300', '<rect width="390" height="300" fill="' + P.orange + '"/>' + suns(300, 44) + dunes(200, P.sand, P.sand2) +
      wagon(120, 236) + sh('M100 262 Q190 238 290 262 V300 H100z', P.sand2, { ex: 0, tex: 'd2' }), SLICE);
  };
  A.bg.nightfire = function () {
    var s = '<rect width="390" height="300" fill="' + P.peri + '"/>';
    [[40, 40], [110, 70], [200, 30], [300, 60], [350, 24], [160, 110]].forEach(function (p) { s += sh('M' + p[0] + ' ' + (p[1] - 6) + ' l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2 l4 -2z', P.lemon, { ex: 0, w: 1.4 }); });
    s += circ(320, 110, 22, P.cream, { ex: 3 }) + dunes(200, P.stone, P.stone2) +
      sh('M150 270 l40 -14 l40 14z', P.stone2, { ex: 3 }) + sh('M162 258 Q172 200 190 170 Q208 200 218 258z', P.orange, { ex: 3 }) +
      sh('M174 258 Q182 218 190 200 Q198 218 206 258z', P.lemon, { ex: 0, w: 2 });
    return K.wrap('0 0 390 300', s, SLICE);
  };
  A.bg.cave = function () {
    var s = '<rect width="390" height="300" fill="' + P.violet + '"/>' +
      sh('M0 0 H390 V60 Q340 90 300 60 Q250 100 200 60 Q150 96 100 60 Q50 90 0 60z', P.peri, { ex: 0, tex: 'h', band: [0, 40, 390, 40] });
    [[60, 150], [320, 130], [200, 110]].forEach(function (p) { s += sh('M' + p[0] + ' ' + p[1] + ' l14 -30 l14 30z', P.aqua, { ex: 3 }); });
    s += sh('M0 250 Q195 220 390 250 V300 H0z', P.stone2, { ex: 0, tex: 'd2' }) + line('M250 80 V250 M262 80 V250', 3, P.sand) + line('M256 80 V250', 2, P.cream);
    return K.wrap('0 0 390 300', s, SLICE);
  };
  // Fight stage for the Moth Cave (ui hook: ch2/ENGINE-NEEDS.md, fight background from the dungeon's bg).
  A.bg.fightCave = function () {
    var s = '<rect width="390" height="330" fill="' + P.violet + '"/>' +
      sh('M0 0 H390 V50 Q340 80 300 50 Q250 90 200 50 Q150 86 100 50 Q50 80 0 50z', P.peri, { ex: 0, tex: 'h', band: [0, 30, 390, 40] });
    [[40, 200], [330, 190]].forEach(function (p) { s += sh('M' + p[0] + ' ' + p[1] + ' l12 -26 l12 26z', P.aqua, { ex: 3 }); });
    s += '<rect y="230" width="390" height="100" fill="' + P.cream + '"/>' + line('M0 230 H390', 2.6);
    return K.wrap('0 0 390 330', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  // Route-map ground for the Wind Road (same helpers as art/places.js): the gate's sand, wind dunes, the green
  // Wellspring oasis, caravan sand, the Kite cliffs, then the stone round the Moth Cave.
  A.mapBg.windroad = function (W, H, y) {
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#ddd0b8"/>' +
      A.mapBand(W, H, y(8.8), 14, '#ecd6b0', 1) + A.mapBand(W, H, y(6.6), 16, '#fbdc9c', 1) + A.mapBand(W, H, y(3.9), 14, '#fde7b6') +
      A.mapBand(W, H, y(1.6), 16, '#fff0cf') +
      '<ellipse cx="' + W / 2 + '" cy="' + (y(3) - 4) + '" rx="' + W * 0.36 + '" ry="30" fill="#d8f3d2" stroke="#9ad56b" stroke-width="2" stroke-dasharray="6 5"/>' +
      line('M10 ' + y(0.9) + ' q30 -8 60 0 t60 0 M230 ' + y(2.2) + ' q30 -8 60 0 t60 0 M20 ' + y(5.4) + ' q30 -8 60 0 M250 ' + y(6.2) + ' q30 -8 60 0', 2, '#ffffff');
  };
  A.mapDeco.palm = function () {
    return K.tube('M0 12 Q-2 0 2 -8', '#c68660', 4) + sh('M2 -8 Q-10 -14 -16 -6 Q-8 -10 2 -8 Q10 -16 16 -8 Q8 -10 2 -8 Q2 -18 -4 -18 Q4 -14 2 -8z', '#7cbf59', { ex: 1, w: 1.8 });
  };
  A.mapDeco.kite = function () { return line('M-8 12 L4 -4', 1.6) + sh('M4 -14 L12 -4 L4 6 L-4 -4z', P.pink, { ex: 2, w: 2 }) + line('M4 -14 V6 M-4 -4 H12', 1.2); };
  A.mapDeco.wheel = function () { return circ(0, 0, 11, P.cream, { ex: 2, w: 2 }) + circ(0, 0, 3, N, { ex: 0 }) + line('M0 -11 V11 M-11 0 H11 M-8 -8 L8 8 M8 -8 L-8 8', 1.2); };
  A.mapDeco.cliff = function () { return sh('M-16 10 L-12 -6 L-4 -12 L6 -10 L14 -2 L16 10z', '#d9b98a', { ex: 3, w: 2, tex: 'h', band: [6, -14, 12, 26] }) + line('M-8 -4 l4 8 M4 -6 l-2 10', 1.4); };
  A.mapDeco.streak = function () { return line('M-14 -3 q7 -5 14 0 t14 0 M-8 5 q6 -4 12 0', 2.2, '#ffffff') + line('M-14 -3 q7 -5 14 0 t14 0', 0.8, '#e2c58c'); };
  A.mapDeco.crystal = function () { return sh('M-8 10 l2 -14 l5 -4 l3 18z', '#4fe3ec', { ex: 2, w: 1.8 }) + sh('M2 10 l3 -10 l5 4 l-1 6z', '#b8f2f6', { ex: 2, w: 1.8 }); };
})(typeof window !== 'undefined' ? window : globalThis);
