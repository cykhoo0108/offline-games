// Pip Star Crew data: the chapter 2 dungeon, the Moth Cave. 1 floor, 4 rooms. Owner: dungeons job.
// Tiles: '#' wall, '.' floor, 'D' door, 'E' exit, 'G' gate (opens with the room's switch), 'X' cracked wall
// (here: a thin sand fall; press A next to it). Secret: the pocket behind the sand fall holds the Moth Cloak.
// foes: a fixed route, one step per party step; sight = how near they see you. bg: fight background (ENGINE-NEEDS).
(function (root) {
  'use strict';
  function row(y, x0, x1) { var out = []; for (var x = x0; x <= x1; x++) out.push([x, y]); for (x = x1 - 1; x > x0; x--) out.push([x, y]); return out; }
  var T = {
    file: 'dungeons/mothcave.js',
    dungeons: {
      mothcave: { name: 'Moth Cave', bg: 'cave', rooms: [
        { name: 'Cave Mouth', start: [4, 9], exit: [4, 10],
          tiles: ['####D####', '#.......#', '#.##.##.#', '#.......#', '#.......#', '##.....##', '#.......#', '#..#.#..#', '#.......#', '#.......#', '####E####'],
          doors: [{ at: [4, 0], to: 1, toAt: [4, 9] }],
          foes: [{ id: 'm1', group: 'g2_cavehop', route: row(6, 1, 7), sight: 1 },
            { id: 'm2', group: 'g2_scorpwisp', route: row(3, 1, 7), sight: 1 },
            { id: 'm7', group: 'g2_mothhop', route: row(1, 1, 7), sight: 1 }],
          chests: { k1: { at: [7, 8], items: ['cookgel', 'grease'], gold: 40 } } },
        { name: 'Sand Falls', start: [4, 9],
          tiles: ['####D####', '#.......#', '#.......#', '###GGG###', '#.......#', '#X#.....#', '#.#.....#', '###.....#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 0, toAt: [4, 1] }, { at: [4, 0], to: 2, toAt: [4, 9] }],
          sw: { at: [7, 8], text: 'The sand stops. The gate slides open.' },
          pad: [1, 9],
          foes: [{ id: 'm3', group: 'g2_grubmoth', route: row(5, 3, 7), sight: 1 },
            { id: 'm4', group: 'g2_cave3', route: row(1, 1, 7), sight: 1 }],
          chests: { k2: { at: [7, 1], items: ['pipewrench'], gold: 0 },
            k3: { at: [1, 6], items: ['mothcloak'], gold: 0, secret: true } } },
        { name: 'Wing Gallery', start: [4, 9],
          tiles: ['####D####', '#.......#', '#.#...#.#', '#.......#', '#.......#', '#.##.##.#', '#.......#', '#.......#', '#..#.#..#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 1, toAt: [4, 1] }, { at: [4, 0], to: 3, toAt: [4, 9] }],
          foes: [{ id: 'm5', group: 'g2_grubscorp', route: row(3, 1, 7), sight: 1 },
            { id: 'm6', group: 'g2_kitecave', route: [[2, 6], [3, 6], [4, 6], [5, 6], [6, 6], [6, 7], [5, 7], [4, 7], [3, 7], [2, 7]], sight: 1 }],
          chests: { k4: { at: [7, 9], items: ['cookgel', 'cookgel'], gold: 80 } } },
        { name: "Queen's Nest", start: [4, 9],
          tiles: ['#########', '#.......#', '#.......#', '#.......#', '#.......#', '##.....##', '#.......#', '#.......#', '#.......#', '#.......#', '####D####'],
          doors: [{ at: [4, 10], to: 2, toAt: [4, 1] }],
          camp: [2, 7],
          foes: [{ id: 'm8', group: 'g2_cave3', route: row(6, 3, 7), sight: 1 },
            { id: 'm9', group: 'g2_grubscorp', route: row(3, 1, 7), sight: 1 }],
          boss: { at: [4, 1], group: 'g2_queen', scene: 'queen', after: 'horn' } }
      ] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
