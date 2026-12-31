// Pip Star Crew data: heroes (stat curve, techs by level, starting gear) and the new-game start.
// Owner: heroes job. Stats at level L = base + grow * (L - 1), rounded down.
(function (root) {
  'use strict';
  var T = {
    file: 'heroes.js',
    heroes: {
      kip: { name: 'Kip', role: 'Scout', color: '#ffb547',
        base: { hp: 30, atk: 9, def: 3, aim: 12, dodge: 9, will: 2, en: 8 },
        grow: { hp: 5, atk: 2, def: 1, aim: 1, dodge: 1, will: 0.3, en: 1 },
        learn: [[1, 'frost'], [1, 'qshot'], [3, 'snap'], [9, 'frost2']],
        gear: { weapon: 'pea', armor: 'vest' } },
      oda: { name: 'Oda', role: 'Medic', color: '#34e2c4',
        base: { hp: 34, atk: 7, def: 4, aim: 10, dodge: 8, will: 3, en: 10 },
        grow: { hp: 5.5, atk: 1.5, def: 1.2, aim: 0.7, dodge: 0.7, will: 0.5, en: 1.5 },
        learn: [[1, 'mend'], [1, 'ward'], [2, 'clang'], [4, 'clear']],
        gear: { weapon: 'wrench', armor: 'coat' } }
    },
    start: { chapter: 1, map: 'ch1', party: ['kip', 'oda'], level: 1, gold: 50, items: { mendgel: 2 }, scene: 'intro' }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
