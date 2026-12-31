// Pip Star Crew art: route-map place icons, story and fight backgrounds, dungeon tile colours. Owner: places-art job.
// RPGStarArt.place[kind]() -> inner SVG for a 60x60 badge; RPGStarArt.bg[id]() -> a full SVG (viewBox 0 0 390 300).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  A.placeFill = { town: P.lemon, scene: P.pink, fight: P.cream, chest: P.orange, trader: P.lemon, camp: P.mint, trap: P.stone,
    spot: P.sky, dungeon: P.peri, boss: P.white, unknown: P.white, replay: P.lime, event: P.violet };
  A.place.town = function () { return sh('M18 30 Q30 12 42 30z', P.sky, { ex: 2 }) + rect(18, 30, 24, 14, P.white, { ex: 2 }) + rect(27, 34, 6, 10, P.pink, { ex: 0, w: 2 }); };
  A.place.scene = function () { return sh('M16 20 h28 v16 h-14 l-6 6 v-6 h-8z', P.white, { ex: 2 }) + line('M21 26 h18 M21 31 h12', 2); };
  A.place.fight = function () { return sh('M20 42 L38 18 l4 2 L24 44z', P.white, { ex: 2 }) + sh('M18 38 l6 6 l-4 2 l-4 -4z', P.orange, { ex: 0, w: 2 }); };
  A.place.chest = function () { return rect(17, 26, 26, 16, P.orange, { ex: 2 }) + sh('M17 26 Q30 14 43 26z', P.orange, { ex: 0 }) + rect(27, 28, 6, 6, P.lemon, { ex: 0, w: 2 }); };
  A.place.trader = function () { return rect(18, 26, 24, 18, P.white, { ex: 2 }) + sh('M15 26 h30 l-3 -8 h-24z', P.pink, { ex: 0 }) + rect(26, 32, 8, 12, P.sky, { ex: 0, w: 2 }); };
  A.place.camp = function () { return sh('M16 42 L30 18 L44 42z', P.orange, { ex: 2 }) + sh('M26 42 L30 32 L34 42z', N, { ex: 0 }); };
  A.place.trap = function () { return sh('M16 42 L22 30 L28 38 L34 26 L44 42z', P.sand2, { ex: 2 }) + line('M20 22 l4 4 M38 18 l-2 5', 2.2); };
  A.place.spot = function () { return circ(30, 30, 9, P.lemon, { ex: 2 }) + line('M30 14 v-4 M30 50 v-4 M14 30 h-4 M50 30 h-4', 2.4); };
  A.place.dungeon = function () { return sh('M16 44 L16 30 Q30 10 44 30 L44 44z', P.peri, { ex: 2 }) + sh('M24 44 L24 34 Q30 26 36 34 L36 44z', N, { ex: 0 }); };
  A.place.boss = function () { return sh('M16 40 L18 20 L25 28 L30 16 L35 28 L42 20 L44 40z', P.pink, { ex: 2 }) + circ(25, 34, 2.4, N, { ex: 0 }) + circ(35, 34, 2.4, N, { ex: 0 }); };
  A.place.replay = function () { return circ(30, 30, 12, P.lime, { ex: 2 }) + line('M24 28 a7 7 0 0 1 12 -3 M36 32 a7 7 0 0 1 -12 3', 2.4) + sh('M34 20 l4 5 l-6 1z', N, { ex: 0, w: 1 }); };
  A.place.unknown = function () { return ''; };
  A.place.event = function () { return sh('M14 22 h20 v14 h-10 l-5 5 v-5 h-5z', P.white, { ex: 2 }) + sh('M30 16 h16 v12 h-4 v4 l-4 -4 h-8z', P.lemon, { ex: 2 }) + line('M37 20 v4 M37 26.5 v.5', 2.4); };

  function suns(x, y) { return circ(x, y, 16, P.lemon, { ex: 3 }) + circ(x + 34, y + 14, 9, P.orange, { ex: 2 }); }
  function dunes(y, c1, c2) { return sh('M-10 ' + y + ' Q100 ' + (y - 40) + ' 210 ' + y + ' T400 ' + (y - 10) + ' V320 H-10z', c1, { ex: 0 }) + sh('M-10 ' + (y + 40) + ' Q120 ' + y + ' 260 ' + (y + 36) + ' T400 ' + (y + 30) + ' V320 H-10z', c2, { ex: 0, tex: 'd2', band: [0, y + 40, 400, 30] }); }
  A.bg.dome = function () {
    return K.wrap('0 0 390 300', '<rect width="390" height="300" fill="' + P.sky + '"/>' + suns(300, 50) + dunes(200, P.sand, P.sand2) +
      sh('M60 210 Q60 110 160 110 Q260 110 260 210z', '#dff6ff', { ex: 4, tex: 'h', band: [210, 100, 60, 110] }) + line('M90 210 Q100 140 160 120 M160 110 V210 M230 210 Q220 140 160 120', 2) +
      line('M310 210 V120 M296 120 l14 -14 l14 14 M310 120 l-4 -18 M310 120 l18 -6', 3), 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"');
  };
  A.bg.well = function () {
    return K.wrap('0 0 390 300', '<rect width="390" height="300" fill="' + P.orange + '"/>' + suns(60, 46) + dunes(190, P.sand, P.sand2) +
      sh('M150 240 V180 h90 v60z', P.stone, { ex: 4, tex: 'h', band: [220, 170, 30, 80] }) + sh('M140 180 h110 v-10 h-110z', P.stone2, { ex: 2 }) +
      line('M160 170 V110 M230 170 V110', 4) + sh('M150 110 h90 v-12 h-90z', P.pink, { ex: 2 }), 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"');
  };
  A.bg.pumps = function () {
    var s = '<rect width="390" height="300" fill="' + P.peri + '"/>';
    for (var x = 30; x < 390; x += 60) s += rect(x, 0, 14, 300, P.violet, { ex: 0, w: 2 });
    s += K.tube('M0 90 H390', P.sky, 12) + K.tube('M0 200 H160 Q190 200 190 170 V0', P.lemon, 10) + K.tube('M390 150 H300 V0', P.orange, 10) +
      sh('M0 260 H390 V300 H0z', P.stone2, { ex: 0, tex: 'h' }) + line('M40 250 q20 -20 40 0 q20 20 40 0 M250 254 q20 -16 40 0', 3, P.lime);
    return K.wrap('0 0 390 300', s, 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"');
  };
  // Event backgrounds: the loose sand dunes and the windmill shade.
  A.bg.dunes = function () {
    return K.wrap('0 0 390 300', '<rect width="390" height="300" fill="' + P.lemon + '"/>' + suns(250, 92) + dunes(150, P.sand2, P.sand) + dunes(210, P.sand, P.sand2) +
      sh('M200 232 l40 -8 l6 20 l-40 8z', P.orange, { ex: 3 }) + line('M210 236 l28 -6', 2) + line('M40 120 q30 -10 60 0 M300 110 q24 -8 48 0', 2.2, P.white), 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"');
  };
  A.bg.shade = function () {
    var s = '<rect width="390" height="300" fill="' + P.sky + '"/>' + suns(40, 40) + dunes(200, P.sand, P.sand2);
    [[110, 90], [230, 70], [330, 100]].forEach(function (w) {
      s += sh('M' + (w[0] - 5) + ' 220 L' + (w[0] - 2) + ' ' + w[1] + ' h4 L' + (w[0] + 5) + ' 220z', P.white, { ex: 2 });
      s += sh('M' + w[0] + ' ' + w[1] + ' l-30 -10 l2 -6 z', P.pink, { ex: 0, w: 2 }) + sh('M' + w[0] + ' ' + w[1] + ' l26 -18 l4 5 z', P.pink, { ex: 0, w: 2 }) + sh('M' + w[0] + ' ' + w[1] + ' l6 32 l-6 1 z', P.pink, { ex: 0, w: 2 }) + circ(w[0], w[1], 4, P.lemon, { ex: 0, w: 2 });
    });
    s += circ(190, 246, 7, P.white, { ex: 2 }) + line('M182 238 l-6 -6 M198 238 l6 -6 M190 234 v-8', 2.2, P.white);
    return K.wrap('0 0 390 300', s, 'aria-hidden="true" preserveAspectRatio="xMidYMid slice"');
  };
  // Fight stage backgrounds: the route (sand) or a dungeon (pipes). viewBox 0 0 390 330.
  A.bg.fightSand = function () {
    return K.wrap('0 0 390 330', '<rect width="390" height="330" fill="' + P.sky + '"/>' + suns(290, 40) + dunes(170, P.sand, P.sand2) +
      '<rect y="230" width="390" height="100" fill="' + P.cream + '"/>' + line('M0 230 H390', 2.6), 'aria-hidden="true" preserveAspectRatio="none"');
  };
  A.bg.fightPumps = function () {
    var s = '<rect width="390" height="330" fill="' + P.peri + '"/>';
    for (var x = 20; x < 390; x += 70) s += rect(x, 0, 16, 230, P.violet, { ex: 0, w: 2 });
    s += K.tube('M0 70 H390', P.sky, 12) + K.tube('M0 160 H120 V0', P.lemon, 9) + '<rect y="230" width="390" height="100" fill="' + P.cream + '"/>' + line('M0 230 H390', 2.6);
    return K.wrap('0 0 390 330', s, 'aria-hidden="true" preserveAspectRatio="none"');
  };
  // Route-map ground and props (ui/route.js). A.mapBg[look](W, H, y) -> ground shapes for a W x H map, y(row) = the
  // map's y for a row. A.mapDeco[kind]() -> one small prop drawn round (0, 0), about 30 px. Soft colours, so the
  // places stay the loudest thing on the map. Chapter 1: Ember Dome's sand, dunes, then the stony Pump Works ruins.
  A.mapBg = A.mapBg || {};
  A.mapDeco = A.mapDeco || {};
  // A ground band from y0 up to a wavy edge at y1 (amplitude a), filled flat.
  // dots: a row of navy dots just inside the wavy edge (the Outline Pop texture).
  A.mapBand = function (W, y0, y1, a, fill, dots) {
    // drawn from -W to 2W: a map shorter than its box shows side strips, and they get the same ground
    var edge = 'M' + -W + ' ' + y1 + ' Q' + (-W + W / 6) + ' ' + (y1 - a) + ' ' + (-W + W / 3) + ' ' + y1;
    for (var k = 2; k <= 9; k++) edge += ' T' + Math.round(-W + k * W / 3) + ' ' + y1;
    return '<path d="' + edge + ' V' + y0 + ' H' + -W + 'z" fill="' + fill + '"/>' + line(edge, 1.6, '#e2c58c') +
      (dots ? '<path d="' + edge + '" fill="none" stroke="url(#d2)" stroke-width="8" transform="translate(0 ' + (y0 > y1 ? 6 : -6) + ')" opacity=".35"/>' : '');
  };
  A.mapBg.desert = function (W, H, y) {
    // bands from the bottom up to each wavy edge, the highest first: ruins (top), sand, dunes, the dome's sand
    return '<rect x="' + -W + '" width="' + 3 * W + '" height="' + H + '" fill="#e9dcc0"/>' +
      A.mapBand(W, H, y(6.7), 14, '#fde7b6', 1) + A.mapBand(W, H, y(5.5), 18, '#fbdc9c', 1) + A.mapBand(W, H, y(1.7), 16, '#fff0cf') +
      line('M0 ' + y(2.9) + ' q40 -8 80 0 M260 ' + y(3.9) + ' q40 -8 80 0 M40 ' + y(5.4) + ' q30 -6 60 0', 2, '#e8b96a');
  };
  var ST = '#cdbf9f';
  A.mapDeco.rock = function () { return sh('M-13 8 L-9 -4 L-1 -9 L9 -6 L13 8z', ST, { ex: 2, w: 2, tex: 'h', band: [4, -10, 10, 20] }) + line('M-3 -6 l2 6', 1.4); };
  A.mapDeco.dune = function () { return sh('M-16 8 Q-4 -8 16 8z', '#f6cf86', { ex: 2, w: 2 }) + line('M-6 2 q4 -4 9 -2', 1.4); };
  A.mapDeco.tuft = function () { return line('M-6 8 q-2 -10 -6 -14 M0 8 q0 -12 2 -16 M6 8 q2 -10 7 -12', 2.4, '#7cbf59') + line('M-10 8 h20', 2); };
  A.mapDeco.plant = function () { return sh('M-3 10 V-4 Q-3 -12 3 -12 Q9 -12 9 -4 V10z', '#9ad56b', { ex: 2, w: 2 }) + sh('M-3 2 H-9 V-6', 'none', { ex: 0, w: 2 }) + line('M3 -9 v12', 1.2); };
  A.mapDeco.dome = function () { return sh('M-16 8 Q-16 -12 0 -12 Q16 -12 16 8z', '#dff6ff', { ex: 2, w: 2, tex: 'h', band: [6, -14, 12, 24] }) + line('M0 -12 V8 M-9 8 Q-8 -6 0 -11', 1.4); };
  A.mapDeco.mill = function () { return line('M0 12 V-6', 2.6) + line('M0 -6 l-10 -6 M0 -6 l10 -5 M0 -6 l1 12', 2.4) + circ(0, -6, 2.5, P.white, { ex: 0, w: 1.6 }); };
  A.mapDeco.glass = function () { return sh('M-10 6 l4 -12 l4 12z', '#c9f3f7', { ex: 1, w: 1.8 }) + sh('M2 6 l5 -9 l4 9z', '#c9f3f7', { ex: 1, w: 1.8 }); };
  A.mapDeco.pipe = function () { return K.tube('M-14 8 H0 Q6 8 6 2 V-10', '#b9a98a', 6) + rect(2, -13, 8, 4, ST, { ex: 0, w: 1.6 }); };
  A.mapDeco.ruin = function () { return rect(-12, -8, 8, 18, ST, { ex: 2, w: 2 }) + sh('M2 10 V-2 L6 -6 L10 -1 V10z', ST, { ex: 2, w: 2 }) + line('M-12 -2 h8 M-12 4 h8', 1.2); };
  // Fight effect colours by element (ui/fight-anim.js).
  A.elColors = { frost: P.aqua, snap: P.lemon, fire: P.orange };
  // Dungeon tile colours (the ui draws the tiles).
  A.tiles = { floor: P.stone, floor2: '#e6dcc4', wall: P.peri, wallTop: P.violet, gate: P.orange, crack: P.stone2, exit: P.lime, door: P.lemon };
})(typeof window !== 'undefined' ? window : globalThis);
