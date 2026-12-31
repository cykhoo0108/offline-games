// Pip Star Crew data: the chapter 1 dungeon, the Old Pump Works. 1 floor, 3 rooms. Owner: dungeons job.
// Tiles: '#' wall, '.' floor, 'D' door, 'E' exit to the route map, 'G' gate (opens with the room's switch),
// 'X' cracked wall (press A next to it). Things (solid): chests, sw (switch), camp, pad (refill once a visit), boss.
// foes: a fixed route, one step per party step; sight = how near (in tiles, any way) they see you.
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/pumpworks.js',
    dungeons: {
      pumpworks: { name: 'Old Pump Works', bg: 'pumps', rooms: [
        { name: 'Intake Hall', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.......#', '#..#.#..#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'f1', group: 'g_mothnib', route: row(4, 1, 7), sight: 1 },
            { id: 'f2', group: 'g_crab2', route: row(1, 1, 7), sight: 1 }],
          chests: { c1: { at: [1, 8], items: ['mendgel', 'mendgel'], gold: 30 } },
          // a boss hint at the way in
          npcs: { gus: { at: [6, 9], who: 'gus', lines: ['I ran these pumps for years. Listen up!', 'The Golem\'s Steam Burst? Break its Valve Arm first.', 'Frost slows it. Freeze Lock stops it cold.', 'Steam Puffs fall fast, but they come back.', 'They puff out while the Body is under half.'] } } },
        { name: 'Valve Room', start: [4, 9],
          tiles: ['####D####', '#.......#', '###GGG###', '#.......#', '#.......#', '#.#...#.#', '#.......#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }],
          sw: { at: [7, 9], text: 'The gate grinds open.' },
          pad: [1, 9],
          foes: [{ id: 'f3', group: 'g_beetmoth', route: row(4, 1, 7), sight: 1 },
            { id: 'f4', group: 'g_crab2nib', route: [[3, 7], [4, 7], [5, 7], [5, 6], [4, 6], [3, 6]], sight: 1 }],
          chests: { c2: { at: [1, 1], items: ['coil'], gold: 0 } } },
        { name: 'Boss Hall', start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '##.....##', '#.X.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }],
          camp: [3, 5],
          boss: { at: [4, 1], group: 'g_golem', scene: 'roots', after: 'hush' },
          chests: { c3: { at: [1, 6], items: ['frostlens'], gold: 0, secret: true } } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
