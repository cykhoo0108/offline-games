// Pip Atlas: the tables. Lands, seasons, shape cards, mole cards, goal cards, ranks. No logic (logic/core.js reads it).
// Cell codes on a map: . empty, w woods, f farm, a water, v homes, m moles, h hill (a landmark on map A).
// Every name, shape and goal here is our own.
(function (root) {
  'use strict';
  var D = {
    N: 11,
    LANDS: {
      w: { name: 'Woods', fill: '#8cc47a', ink: '#3f7d3a' },
      f: { name: 'Farm', fill: '#f5d877', ink: '#b88a1c' },
      a: { name: 'Water', fill: '#9fd3ec', ink: '#2f7fae' },
      v: { name: 'Homes', fill: '#f4ad95', ink: '#b8432f' },
      h: { name: 'Hill', fill: '#ddd2bf', ink: '#7d6c58' },
      m: { name: 'Moles', fill: '#c6b2e0', ink: '#5b3f84' }
    },
    // The 4 lands a player draws (a free square takes any of them).
    DRAW: 'wfav',
    // time: each card's time adds up; the season ends when it reaches this. goals: the 2 goal letters it scores.
    SEASONS: [
      { name: 'Spring', time: 8, goals: 'AB', tint: '#7cbf6a' },
      { name: 'Summer', time: 8, goals: 'BC', tint: '#f0b43c' },
      { name: 'Autumn', time: 7, goals: 'CD', tint: '#d9774a' },
      { name: 'Winter', time: 6, goals: 'DA', tint: '#6fa6d6' }
    ],
    // Shape cards: s = cells [x, y]; lands = the land picks; coin: drawing it pays 1 coin. Shuffled each season.
    CARDS: [
      { id: 'hedge', name: 'Hedge Row', time: 2, s: [[0, 0], [0, 1], [0, 2], [1, 2]], lands: 'wf' },
      { id: 'creek', name: 'Fish Creek', time: 2, s: [[0, 0], [1, 0], [1, 1], [2, 1]], lands: 'af' },
      { id: 'hamlet', name: 'Hamlet', time: 1, s: [[0, 0], [1, 0], [0, 1]], lands: 'v', coin: true },
      { id: 'orchard', name: 'Orchard', time: 1, s: [[0, 0], [1, 0], [2, 0]], lands: 'wf' },
      { id: 'patch', name: 'Wild Patch', time: 0, s: [[0, 0]], lands: 'wfav' },
      { id: 'pond', name: 'Mill Pond', time: 2, s: [[0, 0], [1, 0], [0, 1], [1, 1]], lands: 'av' },
      { id: 'grove', name: 'Grove', time: 2, s: [[0, 0], [1, 0], [2, 0], [1, 1]], lands: 'wv' },
      { id: 'village', name: 'Village', time: 2, s: [[0, 0], [1, 0], [0, 1], [1, 1], [0, 2]], lands: 'vf' },
      { id: 'field', name: 'Small Field', time: 1, s: [[0, 0], [1, 0]], lands: 'f', coin: true },
      { id: 'brook', name: 'Brook', time: 1, s: [[0, 0], [0, 1]], lands: 'a', coin: true },
      { id: 'lake', name: 'Round Lake', time: 2, s: [[1, 0], [0, 1], [1, 1], [2, 1], [1, 2]], lands: 'aw' },
      { id: 'ridge', name: 'Long Ridge', time: 2, s: [[0, 0], [1, 0], [2, 0], [3, 0]], lands: 'wa' }
    ],
    // Mole cards: one joins the deck each season (one not flipped stays for the next). The app digs the shape in
    // for every map the same way: from the corner, walking along dir, the first spot where it fits.
    MOLES: [
      { id: 'mob', name: 'Mole Mob', s: [[0, 0], [1, 0], [0, 1], [0, 2]], from: 'tr', dir: 'down', say: 'top right, then down' },
      { id: 'tunnel', name: 'Mole Tunnel', s: [[0, 0], [1, 0], [1, 1], [2, 1]], from: 'bl', dir: 'across', say: 'bottom left, then across' },
      { id: 'heap', name: 'Mole Heap', s: [[1, 0], [0, 1], [1, 1], [2, 1]], from: 'tl', dir: 'across', say: 'top left, then across' },
      { id: 'dig', name: 'Mole Dig', s: [[0, 0], [1, 1], [2, 2]], from: 'br', dir: 'down', say: 'bottom right, then up' }
    ],
    // Goal cards, 3 a group: A woods, B water / farm, C homes, D the map. The game code deals one of each.
    GOALS: [
      { id: 'rows', g: 'A', name: 'Shady Rows', land: 'w', text: '2 stars for each row with 3 or more woods.' },
      { id: 'deep', g: 'A', name: 'Deep Woods', land: 'w', text: '1 star for each woods square with no empty square next to it.' },
      { id: 'edge', g: 'A', name: 'Edge Woods', land: 'w', text: '1 star for each woods square on the edge of the map.' },
      { id: 'ponds', g: 'B', name: 'Fish Ponds', land: 'a', text: '3 stars for each lake of 2, 3 or 4 water.' },
      { id: 'wet', g: 'B', name: 'Wet Fields', land: 'f', text: '1 star for each farm next to water, and each water next to farm.' },
      { id: 'wide', g: 'B', name: 'Wide Fields', land: 'f', text: '3 stars for each farm patch of 4 or more squares.' },
      { id: 'market', g: 'C', name: 'Market Square', land: 'v', text: '3 stars for each 2 x 2 block of homes.' },
      { id: 'town', g: 'C', name: 'Big Town', land: 'v', text: '1 star for each square of your biggest town.' },
      { id: 'busy', g: 'C', name: 'Busy Streets', land: 'v', text: '1 star for each homes square next to another land.' },
      { id: 'lines', g: 'D', name: 'Full Lines', land: '', text: '4 stars for each full row or column.' },
      { id: 'fair', g: 'D', name: 'Hill Fair', land: '', text: 'Each landmark: 1 star for each land next to it.' },
      { id: 'block', g: 'D', name: 'Big Block', land: '', text: '2 stars for each square on one side of your biggest filled square.' }
    ],
    RANKS: [[0, 'Sketcher'], [40, 'Trail Finder'], [70, 'Map Maker'], [100, 'Grand Atlas']],
    // The two maps. marks: landmarks (hills on A, isle lakes on B, drawn in from the start), stones: old stones.
    MAPS: {
      A: { id: 'A', name: 'Green Vale', mark: 'h', markName: 'hill', marks: [[2, 2], [8, 1], [5, 5], [1, 8], [9, 8]],
        stones: [[5, 1], [1, 4], [9, 4], [3, 7], [7, 7], [5, 9]], sub: '5 hills, 6 old stones', fair: 'Hill Fair' },
      B: { id: 'B', name: 'Misty Isles', mark: 'a', markName: 'isle lake', marks: [[3, 1], [8, 3], [5, 5], [2, 7], [8, 8]],
        stones: [[6, 1], [1, 3], [9, 5], [4, 8], [7, 10], [0, 9]], sub: '5 isle lakes, 6 old stones', fair: 'Isle Fair' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = D;
  else root.AtlasData = D;
})(typeof window !== 'undefined' ? window : globalThis);
