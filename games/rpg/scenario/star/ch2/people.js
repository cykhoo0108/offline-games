// Pip Star Crew chapter 2 data: the people of Wellspring and the road (names for town and scene bubbles).
// Owner: story job. Art: RPGStarArt.npc[id]() and .face[id](pose) in art/ch2/people.js. CONTRACT.md 2.
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/people.js',
    people: {
      nell: { name: 'Nell', color: '#ffb547' },
      dov: { name: 'Dov', color: '#b9f14d' },
      pia: { name: 'Pia', color: '#ff5fa8' },
      tavi: { name: 'Tavi', color: '#5bb8f7' },
      oll: { name: 'Innkeeper Oll', color: '#34e2c4' },
      board2: { name: 'Job Board', color: '#ffe36e' },
      kitecrew: { name: 'Red Kite crew', color: '#ff6b5a' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
