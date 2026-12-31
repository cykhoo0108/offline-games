// Pip Star Crew chapter 3 data: all of Lumo's techs and skills (Lv 12-25), the chapter 3 learnAdd techs for Kip,
// Oda and Bex, the four chapter 3 combos and the Chill status. Owner: skills job. Bare ids frozen in REVIEW B.
// Techs cost EN, never miss, never crit. Elements: frost, gust, spark, snap only.
// Fields the engine does not read yet (HANDOVER.md, ENGINE NEEDS): target 'foes' on a tech, target 'heroes',
// `revive`, `lull`, `debuff`, `en` on a skill, buff 'haste' and 'cut', `unshell`, `field`; a combo's `area`,
// `pierce`, `debuff`, `status`; status 'chill'. No chapter 3 skill rolls its own hit % (polish 3 `hit`).
(function (root) {
  'use strict';
  var T = {
    file: 'ch3/skills.js',
    techs: {
      // Lumo
      gust: { name: 'Gust', kind: 'tech', el: 'gust', cost: 3, power: 12, target: 'foe', look: 'burst', info: 'Ice Gale part. Thunder Drop lead.', text: 'A sharp wind on one foe.' },
      spark: { name: 'Spark', kind: 'tech', el: 'spark', cost: 3, power: 12, target: 'foe', look: 'beam', info: 'Sun Lance and Heat Hammer part.', text: 'A hot spark of light on one foe.' },
      gust2: { name: 'Gust II', kind: 'tech', el: 'gust', cost: 9, power: 13, base: 'gust', target: 'foes', look: 'burst', text: 'Wind on every foe. Counts as Gust.' },
      spark2: { name: 'Spark II', kind: 'tech', el: 'spark', cost: 9, power: 13, base: 'spark', target: 'foes', look: 'beam', text: 'Sparks on every foe. Counts as Spark.' },
      lull: { name: 'Lull', kind: 'skill', uses: 3, leave: 50, target: 'foe', look: 'heal', text: 'A soft song. One foe may fall asleep and leave. Not bosses.' },
      sap: { name: 'Sap', kind: 'tech', cost: 4, debuff: { atk: -20 }, rounds: 3, target: 'foe', look: 'burst', text: 'One foe hits 20% softer for 3 rounds.' },
      song: { name: 'Song', kind: 'skill', uses: 2, en: 4, target: 'heroes', look: 'heal', text: 'Lumo sings. Every hero gets 4 EN back.' },
      gust3: { name: 'Gust III', kind: 'tech', el: 'gust', cost: 14, power: 22, base: 'gust', target: 'foes', look: 'burst', text: 'A storm on every foe. Counts as Gust.' },
      spark3: { name: 'Spark III', kind: 'tech', el: 'spark', cost: 12, power: 34, base: 'spark', target: 'foe', look: 'beam', text: 'A blaze of light on one foe. Counts as Spark.' },
      oldwords: { name: 'Old Words', kind: 'skill', uses: 3, unshell: 2, target: 'foe', look: 'shield', text: 'Old machine words. A boss part drops its shell or shield for 2 rounds.' },
      // learnAdd, chapter 3 band
      wayback: { name: 'Way Back', kind: 'tech', cost: 4, field: 'door', target: 'hero', look: 'heal', text: 'Out of fights: back to the dungeon door.' },
      haste: { name: 'Haste', kind: 'tech', cost: 4, buff: 'quick', rounds: 1, target: 'hero', look: 'shield', text: 'One hero moves 1 slot left in the strip, even past a foe pin.' },
      mark: { name: 'Mark', kind: 'skill', uses: 3, debuff: { dodge: -10 }, rounds: 3, sure: true, target: 'foe', look: 'shot', text: 'Marks one foe. It dodges less for 3 rounds.' },
      snap2: { name: 'Snap II', kind: 'tech', el: 'snap', cost: 9, power: 13, base: 'snap', target: 'foes', look: 'burst', text: 'A shock on every foe. Counts as Snap.' },
      mendall: { name: 'Mend All', kind: 'tech', cost: 8, heal: 14, target: 'heroes', look: 'heal', text: 'Heal every hero a little.' },
      revive: { name: 'Revive', kind: 'tech', cost: 10, raise: 30, target: 'hero', look: 'heal', text: 'A fallen hero gets up with 30% HP.' },
      ward2: { name: 'Ward II', kind: 'skill', uses: 2, buff: 'cut', cut: 60, rounds: 4, target: 'heroes', look: 'shield', text: 'Every hero takes 60% less damage for 4 rounds.' },
      charge2: { name: 'Charge II', kind: 'tech', cost: 6, power: 24, base: 'charge', target: 'foe', look: 'slash', text: 'A big shoulder rush. Counts as Charge.' }
    },
    combos: {
      icegale: { name: 'Ice Gale', parts: ['frost', 'gust'], mult: 2.5, area: 'all',
        text: 'Frost + Gust side by side, any order: an ice storm hits every foe and every part.' },
      sunlance: { name: 'Sun Lance', parts: ['spark', 'charge'], mult: 3, pierce: true,
        text: 'Spark + Charge side by side: one foe takes x3. Shells and Guard do not help it.' },
      thunderdrop: { name: 'Thunder Drop', parts: ['gust', 'snap'], first: 'gust', mult: 2.2, area: 'all', status: 'daze', base: 30,
        text: 'Gust first, then Snap: shock rides the wind to every foe. May Daze.' },
      heathammer: { name: 'Heat Hammer', parts: ['spark', 'clang'], mult: 1.5, debuff: { def: -50 }, rounds: 3,
        text: 'Spark + Clang side by side: a hot bonk. That foe loses half its DEF for 3 rounds.' }
    },
    status: {
      chill: { name: 'Chill', rounds: 2, last: true, text: 'Cold and slow. Acts last in the strip.' }
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = T;
  else (root.RPGStarParts = root.RPGStarParts || []).push(T);
})(typeof window !== 'undefined' ? window : globalThis);
