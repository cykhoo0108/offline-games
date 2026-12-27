// Pip Rails: Hollowmere Vale B, the night map of Hollowmere Vale (v1.212.0). Tables only; the rest (districts, names, rule) is
// Hollowmere Vale's (data/maps/vale.js). Drafted by tools/piprails-mapb.js (seed 11, draft 6): the landmarks, starts, shapes and flyovers moved.
// v1.222.0 (ver 2): start areas opened up (tools/piprails-starts.js): blue 6,6 -> 5,9, orange 1,1 -> 1,4, purple 2,11 -> 0,8 (the set with the smallest pencil spread in the sim, tools/piprails-startpick.js).
(function (root) {
  'use strict';
  var M = {
    id: 'valeb', base: 'vale', ver: 2, name: 'Hollowmere Vale B', night: true,
    bands: [90, 110, 130, 150, 170],   // v1.222.0: +5 (the new starts lift the bot mean 137 -> 143; A 141)
    shapes: [
      'w-Mdd--k',
      '-kd##wkb',
      'd--##-kM',
      '---wbkb-',
      'wdbbM-k-',
      'Mb....d-',
      '-w....wM',
      '-b....w-',
      'kw-wkMwd',
      'd-k--kb-',
      '--w--Mkb',
      'dbbMd--d'
    ],
    diagonals: [
      'x///xxx',
      'xxx.x\\x',
      'x..x\\x.',
      '..xOx\\/',
      'O\\.x///',
      'xx.xxxx',
      'xx//\\x.',
      '/xx\\/x.',
      'O\\.\\\\..',
      '.x\\.O/.',
      'x.\\x./x'
    ],
    flyPoints: [[5,2],[2,2],[3,9],[1,10]],
    landmarks: [
      { c: 2, r: 0, id: 'startower', name: 'Star Tower' },
      { c: 7, r: 2, id: 'library', name: 'Old Library' },
      { c: 4, r: 4, id: 'hoops', name: 'Skyball Hoops' },
      { c: 0, r: 5, id: 'oak', name: 'Gloam Oak' },
      { c: 7, r: 6, id: 'boathouse', name: 'Boat House' },
      { c: 3, r: 11, id: 'inn', name: 'Kettle Inn' },
      { c: 5, r: 8, id: 'wandshop', name: 'Wand Shop' },
      { c: 5, r: 10, id: 'stones', name: 'Ring Stones' }
    ],
    starts: { blue: [5, 9], green: [6, 2], orange: [1, 4], purple: [0, 8] }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = M;
  else (root.RailsMaps = root.RailsMaps || {})[M.id] = M;
})(typeof window !== 'undefined' ? window : globalThis);
