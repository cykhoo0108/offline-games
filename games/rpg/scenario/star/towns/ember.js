// Pip Star Crew data: Ember Dome, the chapter 1 town, walkable like a dungeon room. Owner: towns job.
// Tiles: '#' wall, 'H' house (solid), 'w' well (solid), '.' floor, 'E' exit to the route map.
// npcs: { at, who (people id), lines (talk, under 12 words a bubble), does: shop | rest | jobs, shop, job }.
// The people who teach the basics: Bo (fights), Wren (combos), Tess (gear), Nan (EN and rest).
// The riddle answers are in town talk: Nan (two suns), Bo (techs never miss), Moll (the pipes).
(function (root) {
  'use strict';
  var T = {
    file: 'towns/ember.js',
    towns: {
      ember: { name: 'Ember Dome', look: 'town', rooms: [
        { name: 'Market Ring', start: [5, 8], exit: [5, 9],
          tiles: ['###########', '#HHH.H.HHH#', '#HHH...HHH#', '#.........#', '#..w......#', '#.........#', '#.........#', '#.........#', '#.........#', '#####E#####'],
          npcs: {
            tess: { at: [2, 3], who: 'tess', does: 'shop', shop: 'ember',
              lines: ['Gear makes you strong. Tap Gear on the map.', 'On the Gear page, tap a skill to read it.', 'Want to see my stock?'] },
            nan: { at: [8, 3], who: 'nan', does: 'rest',
              lines: ['Techs use EN. That is the blue bar.', 'Rest here or at camp for full HP and EN.', 'Each win gives +2 EN. Grease gives more.', 'Two small suns keep us warm. Rest now?'] },
            board: { at: [5, 2], who: 'board', does: 'jobs', lines: ['Jobs from town folk. Talk to them to start.'] },
            bo: { at: [1, 6], who: 'bo',
              lines: ['I am Coach Bo. Fights, step one!', 'Pick a move for each hero, then GO.', 'Hits can miss or crit. Techs never miss.', 'Guard takes half damage. Use it before a big hit.', 'Read the fight log to see what foes did.'] },
            wren: { at: [9, 6], who: 'wren',
              lines: ['Two techs side by side can make a combo.', 'Order matters. The strip shows who goes first.', 'Frost and Ward, next to each other... try it!', 'Each combo you find goes in your Book.'] },
            pell: { at: [4, 5], who: 'pell', job: 'lostgoggles', lines: ['Hi! I am Pell from the wind farm.'] },
            moll: { at: [6, 7], who: 'moll', job: 'nightlights', lines: ['All the pipes lead to the Old Pump Works.'] },
            tam: { at: [8, 8], who: 'tam', job: 'tamcrate', lines: ['My cart tipped over on the loose sand.'] },
            fenn: { at: [2, 8], who: 'fenn', job: 'riddle', lines: ['Hm. Young ones! Do you listen well?'] }
          } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
