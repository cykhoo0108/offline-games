// Pip Star Crew chapter 3 data: the people of Saltmarket and the Salt Sea (names for town and scene bubbles).
// Owner: story job. Art: RPGStarArt.npc[id]() and .face[id](pose) in art/ch3/people.js. CONTRACT.md 2.
// Old Orla, Lumo's teacher, passed away years ago (peacefully); she is only in notes and a drawing, never a person.
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/people.js',
    people: {
      c3_tibb: { name: 'Guard Tibb', color: '#5bb8f7' },
      c3_marn: { name: 'Keeper Marn', color: '#8f5cff' },
      c3_squawk: { name: 'Squawk', color: '#b9f14d' },
      c3_neri: { name: 'Neri', color: '#ff5fa8' },
      c3_hob: { name: 'Innkeeper Hob', color: '#34e2c4' },
      c3_dot: { name: 'Dot', color: '#ffb547' },
      c3_gill: { name: 'Gill the tinker', color: '#ffe36e' },
      c3_board: { name: 'Job Board', color: '#ffe36e' },
      c3_shelf: { name: 'Old Shelf', color: '#b9a98a' },
      c3_dock: { name: 'Skiff Dock', color: '#5bb8f7' },
      c3_wade: { name: 'Wade the salvager', color: '#ff9f43' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
