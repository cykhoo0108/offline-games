// Pip Star Crew data: Wellspring, the chapter 2 caravan stop, as a walkable town (CONTRACT.md 1). Owner: towns job.
// Tiles: '#' wall, 'H' house (solid), 'w' well (solid), '.' floor, 'E' exit to the route map. NPCs stand on floor.
(function (root) {
  'use strict';
  var T = {
    file: 'towns/wellspring.js',
    towns: {
      wellspring: { name: 'Wellspring', look: 'town', rooms: [{
        name: 'Caravan Square', start: [5, 8], exit: [5, 9],
        tiles: ['###########', '#HHH...HHH#', '#.........#', '#..w...w..#', '#.........#', '#HH.....HH#', '#.........#', '#.........#', '#.........#', '#####E#####'],
        npcs: {
          shop: { at: [2, 2], who: 'tavi', lines: ['Caravan goods! Fresh from three domes.'], does: 'shop', shop: 'wellspring' },
          inn: { at: [8, 2], who: 'oll', lines: ['Rest here. The wind is loud, the beds are soft.'], does: 'rest' },
          board: { at: [5, 4], who: 'board2', does: 'jobs', lines: ['Jobs from Wellspring folk. Talk to them to start.'] },
          nell: { at: [4, 3], who: 'nell', job: 'water' },
          dov: { at: [8, 6], who: 'dov', job: 'ranch' },
          pia: { at: [2, 6], who: 'pia', job: 'kite' },
          crew: { at: [7, 7], who: 'kitecrew', lines: ['The Red Kite has been stuck for days.', 'Bex never sleeps. She keeps watch.'] }
        } }] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
