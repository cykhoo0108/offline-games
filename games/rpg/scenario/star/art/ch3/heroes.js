// Pip Star Crew art, chapter 3: Lumo (the Sage) seen from behind (fights), walking (polish 3 A.walk[id](dir):
// up = back, down = front, right / left = side) and as a 3/4 face (story). Built with RPGArt (games/rpg/art/kit.js),
// same look as art/ch2/heroes.js: aqua robe, a violet sash, long navy hair in a low tail, a reed staff with a lemon
// bulb. The walk views need the polish 3 kit (frontBody, sideBody...); without it the back view is used.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, tube = K.tube, line = K.line;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  var VB = '-4 -6 98 130';
  function staff(x) { return tube('M' + x + ' 116 L' + (x - 4) + ' 40', P.sand2, 5) + circ(x - 4, 34, 7, P.lemon, { ex: 2 }) + line('M' + (x - 10) + ' 26 l-4 -6 M' + (x + 2) + ' 26 l4 -6', 2); }
  function robe() { return sh('M22 70 L68 70 L74 118 L16 118z', P.aqua, { ex: 3, tex: 'h', band: [58, 70, 16, 50] }) + sh('M26 66 h38 v6 h-38z', P.violet, { ex: 0, w: 2 }); }
  A.hero.lumo = function () {
    return K.wrap(VB, K.backBody(P.aqua, P.skin) + K.backHead(N, P.skin) + robe() +
      tube('M45 30 Q46 52 42 64', N, 7) + circ(42, 66, 4, P.violet, { ex: 0, w: 2 }) + staff(84));
  };
  A.walk = A.walk || {};
  A.walk.lumo = function (dir) {
    if (!K.frontBody || dir === 'up' || !dir) return A.hero.lumo();
    if (dir === 'down') {
      return K.wrap(VB, K.frontBody(P.aqua, P.skin) + K.frontHead(N, P.skin, 'smile') + robe() +
        line('M33 28 h8 M49 28 h8', 2) + circ(37, 30, 5, 'none', { ex: 0, w: 1.6 }) + circ(53, 30, 5, 'none', { ex: 0, w: 1.6 }) + staff(12));
    }
    var side = K.sideBody(P.aqua, P.skin) + K.sideHead(N, P.skin) + tube('M32 20 Q24 40 30 58', N, 6) + robe() + staff(70);
    return K.wrap(VB, dir === 'left' ? K.faceLeft(side) : side);
  };
  A.face.lumo = function (pose) {
    var hair = sh('M22 44 C16 14 34 6 50 6 C68 6 80 16 74 44 C70 28 60 22 48 22 C36 22 28 28 22 44z', N, {}) +
      tube('M72 30 Q84 50 78 78', N, 8);
    var specs = circ(38, 58, 9, 'none', { ex: 0, w: 2.2 }) + circ(60, 58, 9, 'none', { ex: 0, w: 2.2 }) + line('M47 58 h4', 2.2);
    return K.wrap('0 0 96 120', K.face(P.skin, pose, P.aqua) + hair + specs + sh('M14 104 h68 v6 h-68z', P.violet, { ex: 0, w: 2 }));
  };
})(typeof window !== 'undefined' ? window : globalThis);
