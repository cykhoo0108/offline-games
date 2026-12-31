// Pip Star Crew data: the chapter 3 dungeon, the Wreck of the Gull (an old salt ship run aground). 1 floor, 4 rooms.
// Owner: dungeons job. Tiles: '#' wall, '.' floor, 'D' door, 'E' exit, 'G' gate (opens with the room's switch).
// Cargo Hold: a switch opens the crate gate (Heat Hammer scroll, Orla's second note). Captain's Deck: the secret,
// press A on the ship's wheel (the room's switch) and the hatch below opens: the captain's chest (Brine Boots,
// 500 gold). Old Orla's three notes (Books Overboard) are in the Hull Breach, the Cargo Hold and the Captain's Deck.
// foes: a fixed route, one step per party step; sight = how near they see you. look: art.tileSets.wreck.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/wreck.js',
    dungeons: {
      c3_wreck: { name: 'Wreck of the Gull', bg: 'wreck', look: 'wreck', rooms: [
        { name: 'Hull Breach', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.##.##.#', '#.......#', '#.......#', '##.....##', '#.......#', '#..#.#..#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'w1', group: 'c3_g_jellyeel', route: row(6, 1, 7), sight: 1 },
            { id: 'w2', group: 'c3_g_rat3', route: row(3, 1, 7), sight: 1 },
            { id: 'w9', group: 'c3_g_gull2', route: row(1, 1, 7), sight: 1 }],
          chests: { n1: { at: [7, 8], items: ['c3_note1', 'c3_seagel'], gold: 60 } },
          // a boss hint at the way in
          npcs: { wade: { at: [6, 9], who: 'c3_wade', lines: ['A Salt Wyrm sleeps in the keel. I ran!', 'Its crust shrugs off Hits. Use techs on it.', 'Its tail hits back when you Hit it.', 'It hates Frost, and Gust hurts it too.', 'Hurt it low and it dives. A big wave follows!', 'Guard, Ward II or Mend All for the Brine Wave.'] } } },
        { name: 'Cargo Hold', start: [4, 9],
          tiles: ['####D####', '#.......#', '#.......#', '###GGG###', '#.......#', '#.......#', '#.#...#.#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }],
          sw: { at: [7, 8], text: 'Crates slide apart. The way up is open.' },
          pad: [1, 9],
          foes: [{ id: 'w3', group: 'c3_g_ratsnail', route: row(5, 1, 7), sight: 1 },
            { id: 'w4', group: 'c3_g_snail2', route: row(2, 2, 6), sight: 1 }],
          chests: { h1: { at: [1, 1], items: ['c3_hammerscroll'], gold: 0 },
            n2: { at: [7, 1], items: ['c3_note2', 'c3_tonic'], gold: 80 } } },
        { name: "Captain's Deck", start: [4, 9],
          tiles: ['####D####', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......#', '#.......#', '##G#....#', '#..#....#', '#..#....#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }, { at: [4, 0], to: 3, toAt: [4, 9] }],
          sw: { at: [6, 3], text: "You turn the ship's wheel. A hatch creaks open below." },
          foes: [{ id: 'w5', group: 'c3_g_deck', route: row(5, 1, 7), sight: 1 },
            { id: 'w6', group: 'c3_g_jellyeel', route: row(8, 4, 7), sight: 1 },
            { id: 'w10', group: 'c3_g_rat3', route: row(1, 1, 6), sight: 1 }],
          chests: { n3: { at: [7, 1], items: ['c3_note3', 'c3_pearlcharm'], gold: 0 },
            cap: { at: [1, 9], items: ['c3_brineboots'], gold: 500, secret: true } } },
        { name: 'Brine Keel', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '#.......#', '##.....##', '#.......#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 2, toAt: [4, 1] }],
          camp: [2, 8],
          foes: [{ id: 'w7', group: 'c3_g_barnacle', route: row(6, 3, 7), sight: 1 },
            { id: 'w8', group: 'c3_g_snail2', route: row(3, 1, 7), sight: 1 },
            { id: 'w11', group: 'c3_g_deck', route: row(8, 4, 7), sight: 1 }],
          boss: { at: [4, 1], group: 'c3_g_wyrm', scene: 'c3_wyrm', after: 'c3_iknew' } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
