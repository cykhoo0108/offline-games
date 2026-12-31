// Pip Star Crew chapter 2 data: Bex's and Mara's techs and skills, Frost II, and the Arc Rush combo.
// Owner: skills job. Techs cost EN, never miss, never crit. Skills have uses per rest and can miss.
// Stand-ins until the engine can do more (ch2/ENGINE-NEEDS.md): Roar hits one foe (want: all foes skip a turn),
// Cover halves one ally's damage (want: Bex takes the hits).
(function (root) {
  'use strict';
  var T = {
    file: 'ch2/skills.js',
    techs: {
      charge: { name: 'Charge', kind: 'tech', cost: 3, power: 14, target: 'foe', look: 'slash', info: 'Arc Rush part.', text: 'A shoulder rush on one foe. Never misses.' },
      wildswing: { name: 'Wild Swing', kind: 'skill', uses: 5, hits: 1, mult: 2, target: 'foe', look: 'slash', text: 'One huge swing, x2. Can miss.' },
      roar: { name: 'Roar', kind: 'skill', uses: 2, hits: 1, mult: 0.5, status: 'daze', base: 80, look: 'burst', target: 'foe', text: 'A big roar at one foe. It may skip a turn.' },
      cover: { name: 'Cover', kind: 'skill', uses: 3, buff: 'half', rounds: 2, look: 'shield', target: 'hero', text: 'Bex stands by one ally: half damage for 2 rounds.' },
      rally: { name: 'Rally', kind: 'skill', uses: 3, heal: 18, look: 'heal', target: 'hero', text: 'Mara cheers one hero on. Heals.' },
      towline: { name: 'Tow Line', kind: 'skill', uses: 4, hits: 1, mult: 1.3, status: 'daze', base: 50, look: 'shot', target: 'foe', text: 'A hook on a rope. May Daze.' },
      frost2: { name: 'Frost II', kind: 'tech', el: 'frost', cost: 7, power: 26, base: 'frost', look: 'burst', info: 'Kip learns it at Lv 9.', target: 'foe', text: 'Strong ice on one foe. Counts as Frost.' }
    },
    combos: {
      arcrush: { name: 'Arc Rush', parts: ['snap', 'charge'], mult: 3,
        text: 'Snap + Charge side by side: one foe or part takes x3. Shells do not help it.' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
