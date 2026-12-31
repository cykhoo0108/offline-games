// Pip Star Crew data: Wellspring, the chapter 2 caravan stop: four walkable rooms joined by doors. Owner: towns job.
// Caravan Square (the way in and out) has a door to Tavi's Stall, one to Oll's Inn, and the west gate to Ranch Road.
// Tiles as in towns/ember.js ('f' fence, solid). NPCs stand on floor.
(function (root) {
  'use strict';
  var T = {
    file: 'towns/wellspring.js',
    towns: {
      wellspring: { name: 'Wellspring', look: 'town', rooms: [
        { name: 'Caravan Square', start: [5, 8], exit: [5, 9],
          tiles: ['###########', '#HHH...HHH#', '#HDH...HDH#', '#.........#', '#..w...w..#', 'D.........#', '#.........#', '#.........#', '#.........#', '#####E#####'],
          doors: [{ at: [2, 2], to: 1, toAt: [4, 4] }, { at: [8, 2], to: 2, toAt: [4, 4] }, { at: [0, 5], to: 3, toAt: [9, 5] }],
          npcs: {
            board: { at: [5, 2], who: 'board2', does: 'jobs', lines: ['Jobs from Wellspring folk. Talk to them to start.'] },
            nell: { at: [4, 4], who: 'nell', job: 'water' },
            crew: { at: [7, 7], who: 'kitecrew', lines: ['The Red Kite has been stuck for days.', 'Bex never sleeps. She keeps watch.'] }
          } },
        { name: "Tavi's Stall", look: 'inside',
          tiles: ['#########', '#sss.sss#', '#.......#', '#.c...c.#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [2, 3] }],
          npcs: { shop: { at: [4, 2], who: 'tavi', lines: ['Caravan goods! Fresh from three domes.'], does: 'shop', shop: 'wellspring' } } },
        { name: "Oll's Inn", look: 'inside',
          tiles: ['#########', '#bb...bb#', '#.......#', '#..c.c..#', '#.......#', '####D####'],
          doors: [{ at: [4, 5], to: 0, toAt: [8, 3] }],
          npcs: { inn: { at: [4, 1], who: 'oll', lines: ['Rest here. The wind is loud, the beds are soft.'], does: 'rest' } } },
        { name: 'Ranch Road',
          tiles: ['###########', '#.........#', '#.fff.....#', '#.f.f..HH.#', '#.fff..HH.#', '#.........D', '#.........#', '#.........#', '#.........#', '###########'],
          doors: [{ at: [10, 5], to: 0, toAt: [1, 5] }],
          npcs: {
            dov: { at: [5, 3], who: 'dov', job: 'ranch' },
            pia: { at: [3, 7], who: 'pia', job: 'kite' }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
