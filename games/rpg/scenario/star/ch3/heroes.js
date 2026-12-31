// Pip Star Crew chapter 3 data: Lumo, the Sage (joins in the library boat scene, c3_reader), and the learnAdd table:
// the techs Kip, Oda and Bex learn in chapter 3's band (REVIEW B3). Owner: heroes job.
// Stats at level L = base + grow * (L - 1). Lumo joins at Lv 12 (or party average - 1 if higher) knowing every tech
// up to that level (SKILLS.md 1). Lumo's base + grow are set here once; later chapters never retune them.
// learnAdd is not a table star.js joins yet: the integrator merges each pair into heroes.<id>.learn (ENGINE NEEDS 1).
// Oda's Mend All (Lv 7) and Kip's Way Back (5), Haste (6) and Mark (8) are known at once by a hero past that level.
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/heroes.js',
    heroes: {
      lumo: { name: 'Lumo', role: 'Sage', color: '#4fe3ec', join: 12,
        base: { hp: 28, atk: 6, def: 3, aim: 10, dodge: 8, will: 4, en: 12 },
        grow: { hp: 4.6, atk: 1.4, def: 0.9, aim: 0.8, dodge: 0.8, will: 0.6, en: 1.8 },
        learn: [[1, 'gust'], [1, 'spark'], [1, 'gust2'], [1, 'spark2'], [1, 'lull'], [13, 'sap'], [16, 'song'],
          [19, 'gust3'], [21, 'spark3'], [25, 'oldwords']],
        gear: { weapon: 'c3_reedstaff', armor: 'c3_robe' } }
    },
    learnAdd: {
      kip: [[5, 'wayback'], [6, 'haste'], [8, 'mark'], [12, 'snap2']],
      oda: [[7, 'mendall'], [10, 'revive'], [14, 'ward2']],
      bex: [[13, 'charge2']]
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
