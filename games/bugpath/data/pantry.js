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
    name: 'Pantry Raid', world: 3, endless: 1, freeKit: 1, cols: 9, rows: 13, hp: 1.1, waves: [],
    about: 'The pantry shelves. Waves never stop and get harder. How far can you go?',
    paths: [[[-1, 1], [6, 1], [6, 4], [2, 4], [2, 7], [6, 7], [6, 10], [3, 10], [3, 13]]],
    split: [[4, 5], [4, 6], [1, 8], [7, 5], [5, 2], [1, 2]],
    shelf: [[4, 2], [4, 9], [8, 6]],
    ring: [[4, 4], [4, 7]]
  };
  // freeKit (v1.255.0): the Kitchen's look and rules, but not its must-take towers (Tack and Pepper): you pick all 6.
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
  // v1.255.0 Pantry challenges (offline-apps-design/new-ideas/pantry-raid/DESIGN.md): a Raid run with one twist, easy
  // first. goal: waves to hold for its jar (a look on the Pantry card, once; no power). One rule each:
  // cap: towers on the board at once. purse: the part of all gold a run loses (bugs, waves, Call early). sp: bug speed x.
  // kit: towers you take. boss: a boss every n waves (escorts as usual).
  // Goals (casual bot, full tree, 100 runs; DESIGN.md section 4): Rush 91%, Shelf 85%, Purse 72%, One Jar 43%, Boss 20%.
  DATA.PANTRY_CH = [
    { id: 'rush', name: 'Rush Hour', rule: 'Bugs walk 30% faster', sp: 1.3, goal: 14, jar: '#d9534f' },
    { id: 'shelf', name: 'Small Shelf', rule: 'Max 7 towers on the board', cap: 7, goal: 14, jar: '#e3b23c' },
    { id: 'purse', name: 'Thin Purse', rule: 'Bugs and waves pay half gold', purse: 0.5, goal: 13, jar: '#4f8a5b' },
    { id: 'one', name: 'One Jar', rule: 'Take only 1 kind of tower', kit: 1, goal: 9, jar: '#6d8fc9' },
    { id: 'boss', name: 'Boss Rush', rule: 'A boss every 2 waves', boss: 2, goal: 14, jar: '#8a5bb5' }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
