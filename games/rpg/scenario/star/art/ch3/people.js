// Pip Star Crew art, chapter 3: the Saltmarket people. RPGStarArt.npc[id]() is a small front-view sprite for the
// town map (viewBox 0 0 40 48); RPGStarArt.face[id](pose) is the 3/4 story face (CONTRACT.md 2). Squawk is a lime
// parrot; the shelf, board and dock are things, not people. Owner: story-art job. Also the Wreck's tile colours.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  A.npc = A.npc || {};
  function npc(coat, skin, hair, extra) {
    return function () {
      return K.wrap('0 0 40 48', sh('M8 46 Q8 30 20 28 Q32 30 32 46z', coat, { ex: 2, w: 2 }) +
        circ(20, 18, 9, skin, { ex: 2, w: 2 }) + sh('M11 16 Q12 6 20 6 Q28 6 29 16 Q20 11 11 16z', hair, { ex: 0, w: 2 }) +
        '<circle cx="17" cy="19" r="1.3" fill="' + N + '"/><circle cx="23" cy="19" r="1.3" fill="' + N + '"/>' + (extra || ''));
    };
  }
  function parrot(s) {   // a lime parrot on a perch; s = scale box
    return sh('M14 40 Q10 22 20 14 Q30 12 30 26 Q30 38 22 42z', P.lime, { ex: 2, w: 2 }) + sh('M28 18 l8 3 l-7 4z', P.orange, { ex: 0, w: 1.8 }) +
      sh('M14 30 Q6 38 10 46 L18 40z', P.sky, { ex: 0, w: 1.8 }) + circ(25, 19, 2, P.white, { ex: 0, w: 1.4 }) + line('M8 44 h24', 3, P.sand2);
  }
  A.npc.c3_tibb = npc(P.sky, P.skin2, N, sh('M10 12 Q20 2 30 12z', P.sky, { ex: 0, w: 1.8 }));
  A.npc.c3_marn = npc(P.violet, P.skin, P.white, rect(14, 34, 12, 8, P.cream, { ex: 0, w: 1.6 }));
  A.npc.c3_neri = npc(P.pink, P.skin2, P.red, '');
  A.npc.c3_hob = npc(P.mint, P.skin, P.stone2, '');
  A.npc.c3_dot = npc(P.orange, P.skin, N, sh('M28 6 l7 -3 l-1 8z', P.lemon, { ex: 0, w: 1.6 }));
  A.npc.c3_gill = npc(P.lemon, P.skin2, P.sand2, line('M12 36 l16 6', 2.4, N));
  A.npc.c3_squawk = function () { return K.wrap('0 0 40 48', parrot()); };
  A.npc.c3_board = function () {
    return K.wrap('0 0 40 48', line('M12 46 V24 M28 46 V24', 3) + rect(4, 6, 32, 22, P.cream, { ex: 2, w: 2 }) +
      rect(8, 10, 10, 6, P.white, { ex: 0, w: 1.4 }) + rect(22, 12, 10, 8, P.sky, { ex: 0, w: 1.4 }) + line('M9 22 h12', 1.4));
  };
  A.npc.c3_shelf = function () {
    return K.wrap('0 0 40 48', rect(4, 4, 32, 40, P.orange, { ex: 2, w: 2 }) + line('M4 18 h32 M4 31 h32', 2) +
      rect(8, 8, 4, 10, P.sky, { ex: 0, w: 1.2 }) + rect(14, 9, 4, 9, P.pink, { ex: 0, w: 1.2 }) + rect(10, 21, 5, 10, P.lime, { ex: 0, w: 1.2 }) + rect(24, 22, 4, 9, P.violet, { ex: 0, w: 1.2 }));
  };
  A.npc.c3_dock = function () {
    return K.wrap('0 0 40 48', sh('M4 30 Q20 44 36 30z', P.sand2, { ex: 2, w: 2 }) + line('M20 30 V8', 2.4) + sh('M20 10 L32 26 H20z', P.white, { ex: 0, w: 1.8 }) + line('M0 44 q10 -4 20 0 t20 0', 2, P.sky));
  };
  function face(skin, coat, hair) { return function (pose) { return K.wrap('0 0 96 120', K.face(skin, pose, coat) + hair); }; }
  A.face.c3_tibb = face(P.skin2, P.sky, sh('M18 34 Q48 6 78 34 L76 40 Q48 24 20 40z', P.sky, { ex: 2 }));
  A.face.c3_marn = face(P.skin, P.violet, sh('M24 40 Q22 10 48 10 Q74 10 72 40 Q60 26 48 26 Q36 26 24 40z', P.white, { tex: 'h', band: [60, 6, 14, 40] }));
  A.face.c3_neri = face(P.skin2, P.pink, sh('M22 44 C18 12 40 6 50 8 C68 10 78 22 72 44 C64 30 56 26 48 26 C38 26 28 32 22 44z', P.red, {}));
  A.face.c3_hob = face(P.skin, P.mint, sh('M26 30 Q30 14 48 14 Q66 14 70 30 Q48 22 26 30z', P.stone2, {}));
  A.face.c3_dot = face(P.skin, P.orange, sh('M24 38 Q24 12 48 12 Q72 12 72 38 Q48 26 24 38z', N, {}) + sh('M70 14 l14 -6 l-2 16z', P.lemon, { ex: 0, w: 2 }));
  A.face.c3_gill = face(P.skin2, P.lemon, sh('M14 30 Q48 18 82 30 L80 36 Q48 26 16 36z', P.sand2, { ex: 2 }));
  A.face.c3_squawk = function () { return K.wrap('0 0 96 120', '<g transform="translate(8 8) scale(2)">' + parrot() + '</g>'); };
  A.face.c3_board = function () { return K.wrap('0 0 96 120', '<g transform="translate(8 12) scale(2)">' + A.npc.c3_board().replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>'); };
  A.face.c3_shelf = function () { return K.wrap('0 0 96 120', '<g transform="translate(8 12) scale(2)">' + A.npc.c3_shelf().replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>'); };
  A.face.c3_dock = function () { return K.wrap('0 0 96 120', '<g transform="translate(8 12) scale(2)">' + A.npc.c3_dock().replace(/^<svg[^>]*>|<\/svg>$/g, '') + '</g>'); };
  // The Wreck of the Gull's tiles (dungeon look 'wreck'): old planks, tarred walls, a crate gate.
  A.tileSets = A.tileSets || {};
  A.tileSets.wreck = { floor: '#e0b98a', floor2: '#d3a874', wall: '#7d6a8a', wallTop: P.violet, gate: P.orange, crack: P.stone2, exit: P.lime, door: P.lemon,
    house: '#ffffff', roof: P.pink, well: P.sky, shelf: P.orange, bed: P.sky, sheet: P.white, table: P.sand2, pipe: P.stone2, fence: P.sand2 };
})(typeof window !== 'undefined' ? window : globalThis);
