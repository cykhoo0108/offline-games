// Bug Path data: extra maps (v1.268.0, design offline-apps-design/new-ideas/bugpath-maps). Each one sits in a world
// (map.world: that world's look, rules, health x, Crumbs x and must-take towers) but in none of its 5 stages, so world
// stars, the world map, Swarm totals and Challenges are as before. map.after: the map whose win opens it (save.js
// unlocked). tip: one line on its first play (ui/main.js). Not in MAP_IDS: EXTRA_IDS, by world in EXTRA.
(function (root) {
  'use strict';
  var DATA = root.BugPathData = root.BugPathData || {};
  var MAPS = DATA.MAPS, S = DATA.WAVESETS, waves = DATA.wavesOf;
  // Two Doors Down (the user's own map, the 9-wide plan): gates at A1 and A9 meet at A5, hole A5 -> M1, up to G1,
  // hole G1 -> G4, then the stairs H4 H5 I5 I6 J6 J7 K7 K8 K9 and out at the right.
  var STAIRS = [[3, 6], [3, 7], [4, 7], [4, 8], [5, 8], [5, 9], [6, 9], [6, 10], [8, 10], [9, 10]];
  var TOP = [[4, 0], [0, 12], [0, 6]].concat(STAIRS);
  // tunAll: flyers go through the holes too (no straight short cut over the board), so every bug walks one road.
  MAPS[32] = { name: 'Two Doors Down', world: 2, after: 8, extra: 1, hp: 1.25 * 1.045, waves: waves(S.G12, 1.1), cols: 9, rows: 13, tunAll: 1,
    about: 'Two gates meet at a hole. Out at the bottom, up the wall, a second hole, then the stairs.',
    tip: 'Every bug, flyers too, goes down both holes. Build by the top road and the stairs.',
    paths: [[[-1, 0]].concat(TOP), [[9, 0]].concat(TOP)],
    tunnels: [{ a: [4, 0], b: [0, 12], len: 4, look: 'burrow' }, { a: [0, 6], b: [3, 6], len: 3, look: 'pipe' }],
    water: [[2, 0], [6, 0], [0, 9], [5, 9]] };
  // Twin Spiral, the user's 2 modes as 2 maps: In (2 outer gates, 1 store in the middle) and Out (1 gate in the
  // middle, the 2 outer doors as stores; it opens after In).
  var ARM1 = [[-1, 0], [8, 0], [8, 10], [2, 10], [2, 4], [4, 4], [4, 6]], ARM2 = [[9, 12], [0, 12], [0, 2], [6, 2], [6, 8], [4, 8], [4, 6]];
  var TSPLIT = [[3, 5], [3, 6], [3, 7], [5, 4], [5, 5], [5, 6]];
  MAPS[33] = { name: 'Twin Spiral: In', world: 3, after: 13, extra: 1, hp: 1.5 * 0.675, waves: waves(S.K12, 1.1), cols: 9, rows: 13, tiers: { from: 8, per20: [1, 0] },
    about: 'Two gates outside. The arms wind in side by side to a store in the middle.',
    tip: 'A tower in a gap between the arms hits both of them.',
    paths: [ARM1, ARM2], split: TSPLIT };
  MAPS[34] = { name: 'Twin Spiral: Out', world: 3, after: 33, extra: 1, hp: 1.5 * 0.7, waves: waves(S.K12, 1.1), cols: 9, rows: 13, tiers: { from: 8, per20: [1, 0] },
    about: 'The same arms the other way: out of a hole in the middle, to 2 doors outside.',
    tip: 'Bugs start in the middle. Towers by the middle hole hit every bug first.',
    paths: [ARM1.slice().reverse(), ARM2.slice().reverse()], split: TSPLIT };
  // Over and Under: 2 roads cross twice; each bridge [c, r, i] says which road walks under it (out of reach there).
  MAPS[35] = { name: 'Over and Under', world: 4, after: 18, extra: 1, hp: 1.75 * 0.48, waves: waves(S.A12, 1.1), cols: 9, rows: 13, dark: 1, tiers: { from: 7, per20: [2, 0] },
    about: 'Two roads cross twice. At each bridge a different road goes under.',
    tip: 'Under a bridge a bug is out of reach: the best square changes with the road.',
    paths: [[[1, -1], [1, 3], [6, 3], [6, 9], [2, 9], [2, 13]], [[9, 11], [4, 11], [4, -1]]],
    bridges: [[4, 3, 1], [4, 9, 0]], split: [[3, 6], [5, 6]], win: [[8, 6], [0, 10]] };
  // Swap Lanes (the user's change: each hole comes up at the far wall, not the middle).
  MAPS[36] = { name: 'Swap Lanes', world: 5, after: 23, extra: 1, hp: 2 * 0.264, waves: waves(S.X12, 1.1), cols: 9, rows: 13, tunAll: 1, tiers: { from: 6, per20: [2, 1] },
    about: 'Two mirror lanes dive under, cross, and come up at the far wall.',
    tip: 'Each lane ends on the other side. Build for the top and the bottom.',
    paths: [[[1, -1], [1, 2], [3, 2], [3, 5], [8, 7], [8, 10], [6, 10], [6, 13]], [[7, -1], [7, 2], [5, 2], [5, 5], [0, 7], [0, 10], [2, 10], [2, 13]]],
    tunnels: [{ a: [3, 5], b: [8, 7], len: 3, look: 'drain' }, { a: [5, 5], b: [0, 7], len: 3, look: 'flue' }],
    oil: [[2, 2], [6, 2], [8, 9], [0, 9], [6, 11], [2, 11]] };
  DATA.EXTRA_IDS = [32, 33, 34, 35, 36];
  DATA.EXTRA = { 2: [32], 3: [33, 34], 4: [35], 5: [36] };
})(typeof window !== 'undefined' ? window : globalThis);
