// Pip Star Crew art, chapter 2: the Wellspring people. RPGStarArt.npc[id]() is a small front-view sprite for the
// town map (viewBox 0 0 40 48); RPGStarArt.face[id](pose) is the 3/4 story face (CONTRACT.md 2). Owner: story-art job.
(function (root) {
  'use strict';
  var K = root.RPGArt, P = K.P, N = K.N, sh = K.sh, circ = K.circ, line = K.line, rect = K.rect;
  var A = root.RPGStarArt = root.RPGStarArt || { hero: {}, face: {}, foe: {}, place: {}, bg: {} };
  A.npc = A.npc || {};
  // A small person: coat colour, skin, hair colour, a hat or hair shape (extra).
  function npc(coat, skin, hair, extra) {
    return function () {
      return K.wrap('0 0 40 48', sh('M8 46 Q8 30 20 28 Q32 30 32 46z', coat, { ex: 2, w: 2 }) +
        circ(20, 18, 9, skin, { ex: 2, w: 2 }) + sh('M11 16 Q12 6 20 6 Q28 6 29 16 Q20 11 11 16z', hair, { ex: 0, w: 2 }) +
        '<circle cx="17" cy="19" r="1.3" fill="' + N + '"/><circle cx="23" cy="19" r="1.3" fill="' + N + '"/>' + (extra || ''));
    };
  }
  A.npc.nell = npc(P.orange, P.skin2, P.white, sh('M12 10 Q20 0 28 10z', P.white, { ex: 0, w: 1.8 }));
  A.npc.dov = npc(P.lime, P.skin, P.sand2, sh('M8 12 h24 v3 h-24z', P.sand2, { ex: 0, w: 1.8 }));
  A.npc.pia = npc(P.pink, P.skin, N, sh('M28 6 l8 -4 l-2 8z', P.red, { ex: 0, w: 1.6 }));
  A.npc.tavi = npc(P.sky, P.skin2, N, rect(14, 34, 12, 8, P.lemon, { ex: 0, w: 1.6 }));
  A.npc.oll = npc(P.mint, P.skin, P.stone2, '');
  A.npc.kitecrew = npc(P.red, P.skin2, P.lemon, '');
  A.npc.board2 = function () {
    return K.wrap('0 0 40 48', line('M12 46 V24 M28 46 V24', 3) + rect(4, 6, 32, 22, P.cream, { ex: 2, w: 2 }) +
      rect(8, 10, 10, 6, P.white, { ex: 0, w: 1.4 }) + rect(22, 12, 10, 8, P.lemon, { ex: 0, w: 1.4 }) + line('M9 22 h12', 1.4));
  };
  function face(skin, coat, hair) { return function (pose) { return K.wrap('0 0 96 120', K.face(skin, pose, coat) + hair); }; }
  A.face.nell = face(P.skin2, P.orange, sh('M24 40 Q22 10 48 10 Q74 10 72 40 Q60 26 48 26 Q36 26 24 40z', P.white, { tex: 'h', band: [60, 6, 14, 40] }));
  A.face.dov = face(P.skin, P.lime, sh('M14 30 Q48 20 82 30 L80 36 Q48 28 16 36z', P.sand2, { ex: 2 }) + sh('M30 30 Q32 10 48 10 Q64 10 66 30z', P.sand2, { ex: 2 }));
  A.face.pia = face(P.skin, P.pink, sh('M24 40 C20 14 40 8 50 8 C66 8 76 20 72 40 C64 30 56 26 48 26 C38 26 30 30 24 40z', N, {}) + K.tube('M72 30 Q86 34 84 52', N, 7));
  A.face.tavi = face(P.skin2, P.sky, sh('M26 34 Q26 12 48 12 Q70 12 70 34 Q48 24 26 34z', N, {}));
  A.face.oll = face(P.skin, P.mint, sh('M26 30 Q30 14 48 14 Q66 14 70 30 Q48 22 26 30z', P.stone2, {}));
  A.face.kitecrew = face(P.skin2, P.red, sh('M24 36 Q24 12 48 12 Q72 12 72 36 Q48 26 24 36z', P.lemon, { tex: 'h', band: [60, 8, 14, 30] }));
})(typeof window !== 'undefined' ? window : globalThis);
