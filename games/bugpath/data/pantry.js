// Bug Path data, Linked games Phase 7.2: Pantry Raid (offline-apps-design/linked-games/phase7-2/pantry/NOTES.md).
// One special stage after The Roof: map 31, a Kitchen pantry (its look and rules are the Kitchen's: split tiles, high
// shelves, Tack and Pepper always come). Not in MAP_IDS and in no world's stages, so no star, Crumb or stage rule sees
// it. Its waves never end: logic/pantry.js makes wave w from the run's seed with the numbers below.
(function (root) {
  'use strict';
  var DATA = root.BugPathData = root.BugPathData || {};
  var MAPS = DATA.MAPS;
  DATA.PANTRY_MAP = 31;
  MAPS[31] = {
    name: 'Pantry Raid', world: 3, endless: 1, cols: 9, rows: 13, hp: 1.1, waves: [],
    about: 'The pantry shelves. Waves never stop and get harder. How far can you go?',
    paths: [[[-1, 1], [6, 1], [6, 4], [2, 4], [2, 7], [6, 7], [6, 10], [3, 10], [3, 13]]],
    split: [[4, 5], [4, 6], [1, 8], [7, 5], [5, 2], [1, 2]],
    shelf: [[4, 2], [4, 9], [8, 6]],
    ring: [[4, 4], [4, 7]]
  };
  // The wave maker's numbers. pool: [bug, first wave]. bosses: one every `bossEvery` waves, in this order, round and
  // round. budget: a wave's plain bugs, in health points (an Ant is 2), b0 + b1 x wave. hp: health grows HP_STEP (5%) a
  // wave as everywhere, and from wave hpFrom also x hpK a wave (so every run ends). tiers: Elites and Leaders per 20.
  // trouble: from wave troubleFrom, every troubleEvery waves a small group of one trouble bug.
  DATA.PANTRY = {
    pool: [['ant', 1], ['mite', 1], ['silver', 1], ['beetle', 2], ['roach', 3], ['weevil', 3], ['moth', 4], ['shade', 4],
      ['hopper', 5], ['leaf', 5], ['grub', 6], ['nurse', 7], ['strider', 8], ['wasp', 9], ['pill', 10], ['hfly', 11],
      ['snail', 12], ['crane', 13], ['spider', 14]],
    bosses: ['queen', 'stag', 'mother', 'king', 'mole', 'rhino', 'smother', 'hornet'],
    bossEvery: 5,
    budget: [36, 9],
    hpFrom: 10, hpK: 1.06,
    tiers: [[8, [1, 0]], [14, [2, 1]], [22, [3, 2]], [30, [4, 3]]],
    trouble: ['stink', 'click', 'termite', 'bomb'], troubleFrom: 6, troubleEvery: 3
  };
})(typeof window !== 'undefined' ? window : globalThis);
