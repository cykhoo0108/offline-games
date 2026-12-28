// Pip Hatchery data: the park maps, attraction shapes, the Cheer track, Mishaps, solo goals, ranks, seasons. Tables only.
(function (root) {
  'use strict';
  var D = root.HatchData = root.HatchData || (typeof require === 'function' ? require('./dice.js') : {});
  D.N = 10;
  // Gate: 2 squares on the bottom edge (it counts as a building). Exits sit just outside an edge square.
  D.GATE = [[4, 9], [5, 9]];
  D.EXITS = [
    { v: 3, x: 0, y: 5, side: 'W' }, { v: 5, x: 9, y: 4, side: 'E' },
    { v: 7, x: 2, y: 0, side: 'N' }, { v: 9, x: 7, y: 0, side: 'N' }
  ];
  D.MAPS = {
    A: { id: 'A', name: 'Sunny Meadow', rocks: [[3, 3], [7, 6], [6, 2]], stream: [], bridges: [] },
    B: { id: 'B', name: 'Fern Stream', rocks: [[8, 7]],
      stream: [[0, 4], [1, 4], [2, 4], [3, 4], [4, 4], [5, 4], [6, 4], [7, 4], [8, 4], [9, 4]], bridges: [[2, 4], [7, 4]] }
  };
  D.ATTR = {
    h: { k: 'h', name: 'Snack Hut', shape: [[0, 0], [1, 0]], pays: '+1 Coin each park day', max: 4 },
    w: { k: 'w', name: 'Whirly', shape: [[0, 0], [1, 0], [0, 1]], pays: '+1 Cheer each park day', max: 4 },
    t: { k: 't', name: 'Trinket Stall', shape: [[0, 0], [0, 1], [0, 2]], pays: '1 free roll each park day', max: 4 }
  };
  D.PURSE = 5; D.PATHS = 5; D.SPARK_CAP = 8;
  // Cheer track: 30 boxes. A mark pays every park day once reached. Row values by full rows.
  D.CHEER_MARKS = { 4: 'C', 8: 'P', 12: 'S', 16: 'C', 20: 'L', 24: 'S', 28: 'X' };
  D.CHEER_ROWS = [0, 5, 10, 16, 22, 30];
  D.CHEER_MAX = 30;
  D.MISHAP_AT = [4, 8, 12];
  D.MISHAPS = [
    { id: 'pen', name: 'Pen broken', text: 'Lose a pen: its beasts run off' },
    { id: 'paths', name: 'Paths washed out', text: 'Lose 3 paths' },
    { id: 'attr', name: 'Ride stuck', text: 'Lose a Snack Hut, Whirly or Trinket Stall' },
    { id: 'sparks', name: 'Eggs rolled off', text: 'Lose 3 sparks' }
  ];
  D.SEASONS = ['Spring', 'Summer', 'Autumn'];
  D.ROUNDS = 2;          // drafts a season
  // Solo goals: 5 dealt, pick 3, +4 each.
  D.GOALS = [
    { id: 'kinds3', text: 'Have 3 kinds of beast' },
    { id: 'exit9', text: 'A tour ends at Exit 9' },
    { id: 'nomish', text: 'No Mishaps' },
    { id: 'keep4', text: 'Hire 4 Keepers' },
    { id: 'attr3', text: 'Build a Snack Hut, a Whirly and a Trinket Stall' },
    { id: 'cheer15', text: 'Reach 15 Cheers' },
    { id: 'stomper', text: 'Hatch a Stomper' },
    { id: 'tour3', text: 'Tour 3 new buildings in one park day' },
    { id: 'beasts8', text: 'Hatch 8 beasts' },
    { id: 'esc2', text: '2 Escapes or fewer' }
  ];
  D.GOAL_PTS = 4;
  D.RANKS = [{ name: 'Sprout Keeper', at: 0 }, { name: 'Park Ranger', at: 40 }, { name: 'Head Keeper', at: 60 }, { name: 'Hatch Legend', at: 80 }];
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
