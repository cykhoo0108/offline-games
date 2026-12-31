// Pip Star Crew data: the chapter 2 route map, Wind Road (Ember Dome gate to the Moth Cave). Owner: maps job.
// Fixed and hand-made. row 0 = bottom (start); x 0..1 across. Town, dungeon and boss always shown; the rest are
// white circles until visited. main: the main story scenes every path passes, in order.
// Chapter fields (ch2/ENGINE-NEEDS.md): chapter, from (the map before), open (scene on arrival), bg (fight
// background on this map), end (the end-of-chapter words).
(function (root) {
  'use strict';
  var T = {
    file: 'maps/ch2.js',
    maps: {
      ch2: { name: 'Wind Road', leg: 'Ember Dome gate to the Moth Cave', start: 'q0', boss: 'q18', main: ['wagon', 'sayit'],
        chapter: 2, from: 'ch1', open: 'ch2intro', bg: 'sand',
        scenery: { look: 'windroad', deco: [['tuft', 0.2, -0.4], ['streak', 0.8, -0.4], ['rock', 0.1, 0.1], ['kite', 0.85, 0.1], ['tuft', 0.0, 1.1],
          ['dune', 0.5, 1.1], ['dune', 0.95, 1.6], ['rock', 0.1, 2.6], ['streak', 0.9, 2.6], ['palm', 0.3, 3.1], ['palm', 0.7, 3.1],
          ['streak', 0.0, 4.1], ['rock', 1.0, 4.1], ['tuft', 0.0, 5.6], ['tuft', 1.0, 5.6], ['wheel', 0.2, 6.1], ['rock', 0.8, 6.1],
          ['streak', 0.55, 6.6], ['cliff', -0.05, 7.3], ['cliff', 1.0, 7.6], ['cliff', 0.15, 8.1], ['rock', 0.6, 8.1], ['cliff', 0.15, 9.1],
          ['cliff', 0.85, 9.4], ['crystal', 0.3, 10.1], ['crystal', 0.75, 10.1]] },
        end: { title: 'Chapter 2 cleared!', text: 'The Red Kite rolls home. More chapters are coming.' },
        places: {
          q0: { row: 0, x: 0.5, kind: 'camp', name: 'Ember Dome gate' },
          q1: { row: 1, x: 0.28, kind: 'fight', name: 'Wind Road', group: 'g2_hop3' },
          q2: { row: 1, x: 0.72, kind: 'fight', name: 'Dune ridge', group: 'g2_mothhop' },
          q3: { row: 2, x: 0.5, kind: 'scene', name: 'The stuck wagon', scene: 'wagon' },
          q4: { row: 3, x: 0.5, kind: 'town', name: 'Wellspring', town: 'wellspring' },
          q5: { row: 4, x: 0.15, kind: 'fight', name: 'Caravan track', group: 'g2_scorp2' },
          q6: { row: 4, x: 0.5, kind: 'spot', name: 'Old well', flag: 'waterjug', item: 'waterjug', job: 'water',
            text: 'Cool water, deep down! You fill three jugs.', none: 'The old well drips. The jugs are full.' },
          q7: { row: 4, x: 0.85, kind: 'fight', name: 'Kite dune', group: 'g2_kitejob', job: 'kite' },
          q8: { row: 5, x: 0.12, kind: 'trader', name: 'Rudd the tinker', shop: 'tinker2' },
          q9: { row: 5, x: 0.5, kind: 'fight', name: 'Glass wash', group: 'g2_wisp2scorp' },
          q10: { row: 5, x: 0.88, kind: 'chest', name: 'Lost cargo', chest: { items: ['dunemail', 'cookgel'], gold: 60 } },
          q11: { row: 6, x: 0.5, kind: 'scene', name: 'Night fire', scene: 'sayit' },
          q12: { row: 7, x: 0.1, kind: 'fight', name: 'Ranch pen', group: 'g2_burrower', job: 'ranch' },
          q13: { row: 7, x: 0.42, kind: 'fight', name: 'Kite cliffs', group: 'g2_kite2' },
          q14: { row: 7, x: 0.8, kind: 'event', name: 'Sand slide', scene: 'sandslide' },
          q15: { row: 8, x: 0.4, kind: 'camp', name: 'Cliff camp' },
          q16: { row: 8, x: 0.85, kind: 'chest', name: 'Kite cache', chest: { items: ['grease', 'cookgel'], gold: 50 } },
          q17: { row: 9, x: 0.5, kind: 'fight', name: 'Cave mouth', group: 'g2_mothguard' },
          q18: { row: 10, x: 0.5, kind: 'dungeon', name: 'Moth Cave', dungeon: 'mothcave' }
        },
        links: [['q0', 'q1'], ['q0', 'q2'], ['q1', 'q3'], ['q2', 'q3'], ['q3', 'q4'], ['q4', 'q5'], ['q4', 'q6'], ['q4', 'q7'],
          ['q5', 'q8'], ['q5', 'q9'], ['q6', 'q9'], ['q7', 'q9'], ['q7', 'q10'], ['q8', 'q11'], ['q9', 'q11'], ['q10', 'q11'],
          ['q11', 'q12'], ['q11', 'q13'], ['q11', 'q14'], ['q13', 'q15'], ['q14', 'q15'], ['q14', 'q16'], ['q15', 'q17'], ['q16', 'q17'],
          ['q17', 'q18']] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
