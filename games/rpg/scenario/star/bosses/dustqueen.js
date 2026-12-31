// Pip Star Crew data: the chapter 2 boss, Dust Queen (DESIGN 5.2 boss sheet: Queen + 2 Wings, Lv 9). One file a boss.
// The Queen is the core part. The Storm Wing makes the big move, Sand Spiral (round 6, then every 5: all heroes,
// may Daze); break it and the spiral stops. The Veil Wing throws Daze dust. She calls a Dust Moth each round (max 3).
// Weak to Snap, so Arc Rush (Snap + Charge) breaks a Wing in one round. Sheet changes for today's engine are in
// ch2/ENGINE-NEEDS.md (the sheet wants the spiral to need both Wings, and the Queen grounded at 30%).
(function (root) {
  'use strict';
  var T = {
    file: 'bosses/dustqueen.js',
    foes: {
      queen: { name: 'Dust Queen', lv: 9, hp: 1000, atk: 22, def: 10, aim: 15, dodge: 8, will: 5, part: true, core: true, boss: true,
        gold: 400, drop: ['kitegaunt'], el: { snap: 1.5, gust: 0.5 },
        moves: [{ name: 'Sting', power: 1, target: 'front', look: 'bite' }, { name: 'Dust Lash', power: 0.6, target: 'all', look: 'burst' },
          { name: 'Sting', power: 1.15, target: 'lowest', look: 'bite' }] },
      stormwing: { name: 'Storm Wing', lv: 9, hp: 200, atk: 15, def: 8, aim: 14, dodge: 10, will: 4, part: true, exp: 0, gold: 0,
        el: { snap: 1.5 },
        moves: [{ name: 'Gust', power: 0.8, target: 'front', look: 'burst' }] },
      veilwing: { name: 'Veil Wing', lv: 9, hp: 200, atk: 13, def: 8, aim: 14, dodge: 10, will: 4, part: true, exp: 0, gold: 0,
        el: { snap: 1.5 },
        moves: [{ name: 'Dust Veil', power: 0.6, target: 'lowest', status: 'daze', base: 35, look: 'burst' }] }
    },
    groups: { g2_queen: { foes: ['stormwing', 'queen', 'veilwing'], boss: 'dustqueen' } },
    bosses: {
      dustqueen: { name: 'Dust Queen', lv: 9,
        big: { name: 'Sand Spiral', at: 6, every: 5, warn: 4, pct: 45, status: 'daze', base: 50, needs: 'stormwing', hint: 'break the Storm Wing' },
        spawn: { part: 'queen', below: 100, foe: 'moth', max: 3 },
        teach: 'arcrush' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
