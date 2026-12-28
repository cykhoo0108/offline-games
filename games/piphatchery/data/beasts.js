// Pip Hatchery data: the 6 beasts (round, friendly, made up) and the 5 jobs. Tables only.
(function (root) {
  'use strict';
  var D = root.HatchData = root.HatchData || (typeof require === 'function' ? require('./dice.js') : {});
  D.SIZES = { muncher: 'Muncher', nipper: 'Nipper', stomper: 'Stomper' };
  // need: sparks to hatch one; pen: its shape (w x h); pts, cheer, danger: per beast.
  D.BEASTS = [
    { id: 'mossmoo', name: 'Mossmoo', size: 'muncher', looks: 'a round mossy cow-ball', need: { L: 2 }, pen: [2, 2], pts: 2, cheer: 1, danger: 0, color: '#7fb45a' },
    { id: 'puffhorn', name: 'Puffhorn', size: 'muncher', looks: 'a fluffy puff with one soft horn', need: { L: 3 }, pen: [2, 2], pts: 2, cheer: 1, danger: 0, color: '#e8a7c0' },
    { id: 'zippip', name: 'Zippip', size: 'nipper', looks: 'a quick round bird-pup with a zigzag tail', need: { L: 1, F: 1 }, pen: [3, 2], pts: 3, cheer: 2, danger: 1, color: '#f0b43c' },
    { id: 'snapkin', name: 'Snapkin', size: 'nipper', looks: 'a round lizard-bun with a big grin', need: { F: 2 }, pen: [3, 2], pts: 3, cheer: 2, danger: 1, color: '#5fb3a8' },
    { id: 'rumblo', name: 'Rumblo', size: 'stomper', looks: 'a big round boulder-bear', need: { F: 2, X: 1 }, pen: [3, 3], pts: 5, cheer: 3, danger: 2, color: '#9a7b62' },
    { id: 'boomtuft', name: 'Boomtuft', size: 'stomper', looks: 'a huge fluffy ball with a crest of tufts', need: { F: 3, X: 1 }, pen: [3, 3], pts: 5, cheer: 3, danger: 3, color: '#b07ad6' }
  ];
  D.MAX_KIND = 4;     // beasts of one kind for the whole game
  D.HATCH_MAX = 4;    // beasts one Hatch job may hatch
  D.JOBS = [
    { id: 'hatch', name: 'Hatch', does: 'Hatch up to 4 beasts' },
    { id: 'forage', name: 'Forage', does: '2 Leaf, or 1 Fang' },
    { id: 'stash', name: 'Stash', does: '2 Coins, or 2 Shields' },
    { id: 'craft', name: 'Craft', does: '3 Paths, or 1 Snack Hut, Whirly or Trinket Stall' },
    { id: 'echo', name: 'Echo', does: 'This die\u2019s goods once more (not huts, Whirlies or stalls)' }
  ];
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
})(typeof window !== 'undefined' ? window : globalThis);
