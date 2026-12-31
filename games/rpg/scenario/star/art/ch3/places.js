// Pip Star Crew art, chapter 3: story and fight backgrounds for the Salt Sea (the salt flats, the stilt market, the
// library boat, the market rail at dusk, the night salt, the Wreck's keel) and the route-map ground and props
// (polish 3: A.mapBg.saltsea, A.mapDeco). Owner: places-art job. RPGStarArt.bg[id]() -> a full SVG (story:
// 0 0 390 300; fight: 0 0 390 330). Light mode only.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var SLICE = 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"', SALT = '#f4f1ea', SALT2 = '#e4ddd0';
  function suns(x, y) { return circ(x, y, 16, P.lemon, { ex: 3 }) + circ(x + 34, y + 14, 9, P.orange, { ex: 2 }); }
  function flats(y) {
    return sh('M-10 ' + y + ' H400 V320 H-10z', SALT, { ex: 0 }) + sh('M-10 ' + (y + 40) + ' Q120 ' + (y + 28) + ' 260 ' + (y + 40) + ' T400 ' + (y + 36) + ' V320 H-10z', SALT2, { ex: 0, tex: 'd2', band: [0, y + 40, 400, 30] }) +
      line('M30 ' + (y + 20) + ' l30 10 l20 -6 M200 ' + (y + 28) + ' l26 8 l18 -8 M300 ' + (y + 60) + ' l24 6', 1.6);
  }
  function stilts(x, y, w, roof) {
    return line('M' + (x + 8) + ' ' + y + ' V' + (y + 70) + ' M' + (x + w - 8) + ' ' + y + ' V' + (y + 70), 4) +
      rect(x, y - 40, w, 40, P.white, { ex: 3, tex: 'h', band: [x + w - 14, y - 40, 14, 40] }) + sh('M' + (x - 6) + ' ' + (y - 40) + ' L' + (x + w / 2) + ' ' + (y - 64) + ' L' + (x + w + 6) + ' ' + (y - 40) + 'z', roof, { ex: 2 });
  }
  A.bg.saltsea = function () {
    return K.wrap('0 0 390 300', '<rect width="390" height="300" fill="' + P.sky + '"/>' + suns(70, 50) + flats(180) +
      sh('M260 176 l14 -22 l14 22z M300 178 l9 -14 l9 14z', P.white, { ex: 2 }), SLICE);
  };
  A.bg.market = function () {
    return K.wrap('0 0 390 300', '<rect width="390" height="300" fill="' + P.sky + '"/>' + suns(320, 40) + flats(220) +
      stilts(20, 200, 90, P.pink) + stilts(140, 190, 110, P.orange) + stilts(280, 204, 90, P.lime) +
      line('M110 176 Q125 186 140 176 M250 172 Q265 184 280 180', 2) + sh('M60 150 l10 -6 v12z M190 136 l10 -6 v12z', P.lemon, { ex: 0, w: 1.6 }), SLICE);
  };
  A.bg.library = function () {
    var s = '<rect width="390" height="300" fill="#f2c98f"/>';
    for (var x = 10; x < 390; x += 76) {
      s += rect(x, 30, 64, 200, P.orange, { ex: 3 });
      [60, 110, 160, 210].forEach(function (y, i) {
        s += line('M' + x + ' ' + y + ' h64', 2.4);
        for (var b = 0; b < 5; b++) s += rect(x + 5 + b * 11, y - 34, 8, 32, [P.sky, P.pink, P.lime, P.violet, P.lemon][(b + i) % 5], { ex: 0, w: 1.4 });
      });
    }
    s += sh('M0 250 Q195 236 390 250 V300 H0z', P.sand2, { ex: 0, tex: 'h' }) + circ(330, 60, 12, P.lemon, { ex: 2 });
    return K.wrap('0 0 390 300', s, SLICE);
  };
  A.bg.rail = function () {
    var s = '<rect width="390" height="300" fill="' + P.orange + '"/>' + circ(300, 150, 34, P.lemon, { ex: 3 }) + flats(170) +
      rect(-10, 230, 410, 12, P.sand2, { ex: 3 }) + rect(-10, 268, 410, 40, P.sand2, { ex: 0, tex: 'h' });
    for (var x = 10; x < 390; x += 40) s += line('M' + x + ' 242 V268', 3.4);
    return K.wrap('0 0 390 300', s, SLICE);
  };
  A.bg.nightsalt = function () {
    var s = '<rect width="390" height="300" fill="' + P.peri + '"/>';
    [[40, 40], [110, 70], [200, 30], [300, 60], [350, 24], [160, 110], [250, 100], [70, 120]].forEach(function (p) { s += sh('M' + p[0] + ' ' + (p[1] - 6) + ' l2 4 l4 2 l-4 2 l-2 4 l-2 -4 l-4 -2 l4 -2z', P.lemon, { ex: 0, w: 1.4 }); });
    s += circ(320, 110, 20, P.cream, { ex: 3 }) + sh('M-10 190 H400 V320 H-10z', '#d6d2e8', { ex: 0, tex: 'd2', band: [0, 200, 400, 30] });
    return K.wrap('0 0 390 300', s, SLICE);
  };
  A.bg.keel = function () {
    var s = '<rect width="390" height="300" fill="#7d6a8a"/>';
    for (var x = -20; x < 400; x += 60) s += sh('M' + x + ' 0 Q' + (x + 30) + ' 120 ' + (x + 10) + ' 250', 'none', { ex: 0, w: 6 });
    s += sh('M0 240 Q195 210 390 240 V300 H0z', SALT, { ex: 0, tex: 'd2' }) + line('M40 30 l4 20 M120 60 l-3 18 M260 40 l4 22 M340 70 l-3 16', 2, P.white);
    return K.wrap('0 0 390 300', s, SLICE);
  };
  // Fight stages: the route map (map bg 'salt') and the Wreck (dungeon bg 'wreck'). viewBox 0 0 390 330.
  A.bg.fightSalt = function () {
    return K.wrap('0 0 390 330', '<rect width="390" height="330" fill="' + P.sky + '"/>' + suns(290, 40) + flats(170) +
      '<rect y="230" width="390" height="100" fill="' + P.cream + '"/>' + line('M0 230 H390', 2.6), 'aria-hidden="true" preserveAspectRatio="none"');
  };
  A.bg.fightWreck = function () {
    var s = '<rect width="390" height="330" fill="#7d6a8a"/>';
    for (var x = 10; x < 390; x += 56) s += rect(x, 0, 14, 230, '#6a5878', { ex: 0, w: 2 });
    s += line('M0 60 H390 M0 140 H390', 3, P.sand2) + '<rect y="230" width="390" height="100" fill="#e0b98a"/>' + line('M0 230 H390', 2.6);
    return K.wrap('0 0 390 330', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  // Route-map ground (polish 3, ui/route.js): the salt flats at the bottom, the blue stilt market, the shallows
  // and reefs, then the dark sand round the Wreck. Uses A.mapBand from art/places.js when it is there.
  A.mapBg = A.mapBg || {};
  A.mapDeco = A.mapDeco || {};
  A.mapBg.saltsea = function (W, H, y) {
    var band = A.mapBand || function (w, y0, y1, a, fill) { return '<rect x="' + -w + '" y="' + Math.min(y0, y1) + '" width="' + 3 * w + '" height="' + Math.abs(y0 - y1) + '" fill="' + fill + '"/>'; };
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#e6dcc8"/>' +
      band(W, H, y(9.6), 14, '#eef3f0', 1) + band(W, H, y(7.4), 16, '#dff3f5', 1) + band(W, H, y(4.6), 14, '#f4f1ea') + band(W, H, y(2.4), 16, '#e7f5fb') +
      band(W, H, y(1.6), 12, '#f8f6f0') + line('M20 ' + y(1.3) + ' l30 8 l24 -6 M250 ' + y(5.2) + ' l26 6 l20 -6 M60 ' + y(8.4) + ' l24 6', 1.6, '#c9bfae');
  };
  A.mapDeco.saltcone = function () { return sh('M-12 8 L-4 -10 L4 8z', '#ffffff', { ex: 2, w: 2 }) + sh('M2 8 L8 -2 L14 8z', '#f4f1ea', { ex: 2, w: 2 }); };
  A.mapDeco.crack = function () { return line('M-14 0 l8 3 l6 -4 l8 4 l6 -2', 1.6, '#b9a98a'); };
  A.mapDeco.stilt = function () { return line('M-8 4 V14 M8 4 V14', 2.4) + rect(-11, -8, 22, 12, P.white, { ex: 2, w: 2 }) + sh('M-14 -8 L0 -16 L14 -8z', P.pink, { ex: 1, w: 2 }); };
  A.mapDeco.flag = function () { return line('M-4 12 V-12', 2) + sh('M-4 -12 L10 -7 L-4 -2z', P.sky, { ex: 1, w: 1.8 }); };
  A.mapDeco.buoy = function () { return sh('M-8 6 Q0 -14 8 6z', P.red, { ex: 2, w: 2 }) + line('M-8 1 h16', 2, P.white) + line('M-12 8 q6 -3 12 0 t12 0', 1.6, P.sky); };
  A.mapDeco.gull = function () { return line('M-10 0 q5 -6 10 0 q5 -6 10 0', 2.2); };
  A.mapDeco.reef = function () { return sh('M-14 8 L-10 -4 L-4 2 L0 -8 L6 0 L10 -6 L14 8z', '#ff9e8a', { ex: 2, w: 2 }); };
  A.mapDeco.mast = function () { return line('M0 12 V-14 M-8 -8 H8', 2.6) + sh('M0 -12 L10 -2 H0z', P.cream, { ex: 1, w: 1.8 }) + line('M-12 12 L12 6', 2.4, P.sand2); };
})(typeof window !== 'undefined' ? window : globalThis);
