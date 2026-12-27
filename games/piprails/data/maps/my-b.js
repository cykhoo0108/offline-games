// Pip Rails: Malaysia B, the night map of Malaysia (v1.212.0). Tables only; the rest (districts, names, rule) is
// Malaysia's (data/maps/my.js). Drafted by tools/piprails-mapb.js (seed 11, draft 17): the landmarks, starts, shapes and flyovers moved.
// v1.220.0 (ver 2): 4 shape swaps spread each shape over both halves (Bunga Raya was 10 of 11 in the east, Wau 8 in the west).
// v1.222.0 (ver 3): start areas opened up (tools/piprails-startfix.js): blue start 9,5 -> 5,7.
(function (root) {
  'use strict';
  var M = {
    id: 'myb', base: 'my', ver: 3, name: 'Malaysia B', night: true,
    bands: [100, 120, 140, 160, 180],   // the Paris bands, as Malaysia A: bot mean 155 (A 154)
    shapes: [
      'b-b-w-wk-w',
      '-k-Mddk-dM',
      'dd-w-M-wb.',
      '.-M-b-k-b.',
      '.k-w##-db.',
      'M-b-##wd-w',
      '.bw-M-kM-d',
      '.-w-wd--k-',
      'dk-k-kM-bb',
      'd-..k-..-b'
    ],
    diagonals: [
      'xxxx/\\\\xx',
      '.x/\\.//O.',
      './/x/\\x/.',
      '.\\x...x..',
      '/x....//\\',
      '\\/x...//x',
      '.Ox\\\\/xOx',
      '/xxxxOx/x',
      'x...//.\\x'
    ],
    flyPoints: [[5,3],[2,4],[4,8],[7,3]],
    landmarks: [
      { c: 5, r: 2, id: 'castle', name: 'Kellie\'s Castle' },
      { c: 9, r: 1, id: 'mosque', name: 'Crystal Mosque' },
      { c: 3, r: 1, id: 'hill', name: 'Penang Hill' },
      { c: 2, r: 3, id: 'caves', name: 'Batu Caves' },
      { c: 0, r: 5, id: 'towers', name: 'Twin Towers' },
      { c: 7, r: 6, id: 'forest', name: 'Taman Negara' },
      { c: 4, r: 6, id: 'fort', name: 'A Famosa' },
      { c: 6, r: 8, id: 'peak', name: 'Gunung Ledang' }
    ],
    starts: { blue: [5, 7], green: [7, 2], orange: [1, 6], purple: [2, 0] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
