// Pip Star Crew art: the heroes, seen from behind (fights) and as 3/4 faces (story). Owner: story-art job.
// Built with RPGArt (games/rpg/art/kit.js). Registers RPGStarArt.hero[id](o) and RPGStarArt.face[id](pose).
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  function back(fn) { return function () { return K.wrap('-4 -6 98 130', fn()); }; }
  A.hero.kip = back(function () {   // scout: short lemon hair, pink goggle strap, orange jacket, sky blaster
    return K.backBody(P.orange, P.skin) + K.backHead(P.lemon, P.skin) +
      line('M36 10 l-3 -5 M45 8 l0 -6 M54 10 l3 -5', 2.4) +
      sh('M27 26 Q45 30 63 26 L63 31 Q45 35 27 31z', P.pink, { ex: 0, w: 2 }) +
      sh('M73 72 l6 -26 l7 2 l-4 26z', P.sky, { tex: 'h', band: [82, 40, 6, 40] }) + sh('M76 90 h10 v8 h-10z', P.violet, { ex: 2 });
  });
  A.hero.oda = back(function () {   // medic: navy curls, mint coat with a white cross, sky wrench
    var curls = '';
    [[34, 14], [45, 10], [56, 14], [31, 26], [59, 26], [36, 36], [54, 36], [45, 24]].forEach(function (c) { curls += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="9" fill="' + N + '"/>'; });
    return K.backBody(P.mint, P.skin) + circ(26, 30, 4, P.skin, { ex: 0 }) + circ(64, 30, 4, P.skin, { ex: 0 }) + curls +
      line('M38 14 q3 -3 6 -2 M50 22 q3 -3 6 -1 M34 32 q3 -2 6 0', 1.4, '#fff') +
      sh('M40 64 h10 v8 h8 v10 h-8 v8 h-10 v-8 h-8 v-10 h8z', P.white, { ex: 2, w: 2 }) +
      tube('M6 112 L13 96', P.sky, 5) + sh('M0 112 a7 7 0 1 0 12 2 l-4 -2 l-2 -4z', P.sky, { ex: 2, w: 2 });
  });
  A.face.kip = function (pose) {
    var hair = sh('M24 40 C20 14 40 6 52 8 C66 8 76 20 72 40 C66 30 58 26 48 26 C38 26 30 30 24 40z', P.lemon, { tex: 'h', band: [60, 4, 16, 40] }) +
      line('M36 10 l-3 -6 M48 8 l0 -7 M60 11 l3 -6', 2.4) +
      sh('M25 33 Q48 39 72 33 L72 38 Q48 44 25 38z', P.pink, { ex: 0, w: 2 });
    return K.wrap('0 0 96 120', K.face(P.skin, pose, P.orange) + hair);
  };
  A.face.oda = function (pose) {
    var curls = '';
    [[30, 22], [42, 13], [55, 13], [67, 22], [26, 36], [71, 36]].forEach(function (c) { curls += '<circle cx="' + c[0] + '" cy="' + c[1] + '" r="10" fill="' + N + '"/>'; });
    return K.wrap('0 0 96 120', K.face(P.skin, pose, P.mint) + curls + line('M36 16 q3 -3 6 -2 M58 14 q3 -2 6 0', 1.4, '#fff') +
      sh('M42 96 h8 v6 h6 v8 h-6 v6 h-8 v-6 h-6 v-8 h6z', P.white, { ex: 0, w: 1.8 }));
  };
})(typeof window !== 'undefined' ? window : globalThis);
