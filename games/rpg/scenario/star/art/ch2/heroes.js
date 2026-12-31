// Pip Star Crew art, chapter 2: Bex (brawler) and the guest Captain Mara, seen from behind (fights) and as 3/4
// faces (story). Owner: story-art job. Built with RPGArt (games/rpg/art/kit.js), same look as art/heroes.js.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  function back(fn) { return function () { return K.wrap('-4 -6 98 130', fn()); }; }
  A.hero.bex = back(function () {   // brawler: red high ponytail, red vest, big lemon gauntlets
    return K.backBody(P.red, P.skin2) + K.backHead(P.red, P.skin2) +
      sh('M38 10 Q45 -4 52 10 L50 18 L40 18z', P.red, { ex: 2 }) + tube('M45 6 Q60 -2 62 14', P.red, 6) +
      sh('M30 22 Q45 18 60 22 L60 26 Q45 22 30 26z', P.lemon, { ex: 0, w: 2 }) +
      sh('M4 90 h20 v16 h-20z', P.lemon, { ex: 2, tex: 'h', band: [16, 88, 10, 20] }) + sh('M66 90 h20 v16 h-20z', P.lemon, { ex: 2, tex: 'h', band: [78, 88, 10, 20] }) +
      line('M8 98 h12 M70 98 h12', 2);
  });
  A.hero.mara = back(function () {   // captain: violet long coat, cream wide hat, sky hook wrench
    return K.backBody(P.violet, P.skin) + K.backHead(P.cream, P.skin) +
      sh('M14 24 Q45 14 76 24 Q74 30 45 28 Q16 30 14 24z', P.cream, { ex: 3 }) + sh('M28 22 Q30 2 45 2 Q60 2 62 22z', P.cream, { ex: 2, tex: 'h', band: [54, 0, 10, 24] }) +
      sh('M30 18 h30 v4 h-30z', P.pink, { ex: 0, w: 2 }) +
      tube('M80 110 L74 54', P.sky, 5) + tube('M74 54 Q70 42 80 40 Q88 42 84 50', P.sky, 5);
  });
  A.face.bex = function (pose) {
    var hair = sh('M24 42 C18 16 36 8 50 8 C66 8 78 18 72 42 C68 30 60 24 48 24 C38 24 28 30 24 42z', P.red, { tex: 'h', band: [60, 4, 16, 40] }) +
      tube('M54 10 Q76 0 82 20 Q86 34 78 44', P.red, 8) +
      sh('M25 34 Q48 28 72 34 L72 38 Q48 32 25 38z', P.lemon, { ex: 0, w: 2 });
    return K.wrap('0 0 96 120', K.face(P.skin2, pose, P.red) + hair + sh('M14 104 h18 v14 h-18z', P.lemon, { ex: 2 }));
  };
  A.face.mara = function (pose) {
    var hat = sh('M10 30 Q48 18 86 30 Q84 36 48 34 Q12 36 10 30z', P.cream, { ex: 3 }) +
      sh('M26 28 Q28 4 48 4 Q68 4 70 28z', P.cream, { ex: 2, tex: 'h', band: [60, 0, 12, 30] }) + sh('M27 22 h42 v5 h-42z', P.pink, { ex: 0, w: 2 });
    return K.wrap('0 0 96 120', K.face(P.skin, pose, P.violet) + line('M28 40 q-4 16 2 26 M68 40 q4 16 -2 26', 4, N) + hat);
  };
})(typeof window !== 'undefined' ? window : globalThis);
