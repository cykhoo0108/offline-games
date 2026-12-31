// Pip Star Crew data: normal foes and their fixed groups. Owner: foes job.
// moves: a fixed pattern, one a round in order (round 1 = first). target: front | lowest | last | all.
// fast: N = a red pin after the Nth hero in the order strip. el: element table (1.5 weak, 0.5 resist).
// EXP comes from the level (EXP-CURVE.md) unless `exp` is set. drop: fixed, every time.
(function (root) {
  'use strict';
  var T = {
    file: 'foes.js',
    foes: {
      nibbler: { name: 'Grit Nibbler', lv: 1, hp: 18, atk: 6, def: 2, aim: 8, dodge: 6, will: 0, gold: 3, drop: ['grit'],
        moves: [{ name: 'Nibble', power: 1, target: 'front' }] },
      moth: { name: 'Dust Moth', lv: 2, hp: 16, atk: 6, def: 1, aim: 10, dodge: 11, will: 1, fast: 1, gold: 5, drop: ['dust'],
        el: { frost: 1.5 },
        moves: [{ name: 'Flutter', power: 1, target: 'front' }, { name: 'Dust Cloud', power: 0.6, target: 'lowest', status: 'daze', base: 50 }] },
      crab: { name: 'Glass Crab', lv: 3, hp: 34, atk: 9, def: 6, aim: 10, dodge: 8, will: 1, gold: 6, drop: ['shard'],
        el: { snap: 1.5 },
        moves: [{ name: 'Pinch', power: 1, target: 'front' }, { name: 'Big Pinch', power: 1.4, target: 'lowest' }] },
      beetle: { name: 'Rust Beetle', lv: 4, hp: 44, atk: 10, def: 8, aim: 11, dodge: 7, will: 2, gold: 9, drop: ['scrap'],
        el: { snap: 1.5, frost: 0.5 },
        moves: [{ name: 'Ram', power: 1, target: 'front' }, { name: 'Ram', power: 1, target: 'last' }] },
      bigcrab: { name: 'Big Glass Crab', lv: 4, hp: 72, atk: 11, def: 7, aim: 11, dodge: 7, will: 2, gold: 20, exp: 150, elite: true,
        drop: ['shard', 'shard', 'mendgel'], el: { snap: 1.5 },
        moves: [{ name: 'Pinch', power: 1, target: 'front' }, { name: 'Big Pinch', power: 1.4, target: 'lowest' }, { name: 'Shell Up', wait: true }] }
    },
    groups: {
      g_nib2: { foes: ['nibbler', 'nibbler'] },
      g_moth2: { foes: ['moth', 'moth'] },
      g_moth3: { foes: ['moth', 'moth', 'moth'] },
      g_crabnib: { foes: ['crab', 'nibbler'] },
      g_beetcrab: { foes: ['beetle', 'crab'] },
      g_bigcrab: { foes: ['bigcrab'] },
      g_mothnib: { foes: ['moth', 'nibbler'] },
      g_crab2: { foes: ['crab', 'crab'] },
      g_beetmoth: { foes: ['beetle', 'moth'] },
      g_crab2nib: { foes: ['crab', 'nibbler', 'crab'] }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
