// Pip Star Crew chapter 2 data: Bex (joins in the wagon scene) and the guest Captain Mara (leaves at the chapter end).
// Owner: heroes job. Stats at level L = base + grow * (L - 1). Bex joins at Lv 6 (or party average - 1 if higher).
// join: the level a hero joins at. guest: fixed gear, no combo, no EXP. Mara's grow is all 0, so even if the
// engine gives her EXP her stats stay her Lv 9 stats (see ch2/ENGINE-NEEDS.md).
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/heroes.js',
    heroes: {
      bex: { name: 'Bex', role: 'Brawler', color: '#ff6b5a', join: 6,
        base: { hp: 40, atk: 10, def: 5, aim: 10, dodge: 6, will: 2, en: 6 },
        grow: { hp: 6.5, atk: 2.2, def: 1.3, aim: 0.8, dodge: 0.6, will: 0.3, en: 0.8 },
        learn: [[1, 'charge'], [1, 'wildswing'], [1, 'roar'], [9, 'stepin']],
        gear: { weapon: 'knuckles', armor: 'ridervest' } },
      mara: { name: 'Captain Mara', role: 'Caravan Captain', color: '#8f5cff', join: 9, guest: true,
        base: { hp: 92, atk: 23, def: 12, aim: 15, dodge: 9, will: 4, en: 10 },
        grow: { hp: 0, atk: 0, def: 0, aim: 0, dodge: 0, will: 0, en: 0 },
        learn: [[1, 'rally'], [1, 'towline']],
        gear: { weapon: 'hookwrench', armor: 'captaincoat' } }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
