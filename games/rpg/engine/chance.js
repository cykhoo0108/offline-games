// RPG engine part 2: the fight odds (hit%, crit%, crit damage, status land%) and plain damage.
// Hits can miss and crit; techs and items never do. Numbers come from DESIGN 5.1.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;
  var clamp = RPG.clamp;

  RPG.hitPct = function (aim, dodge) { return clamp(85 + 2 * (aim - dodge), 60, 98); };
  RPG.critPct = function (aim) { return clamp(Math.floor(3 + aim / 4), 3, 20); };
  RPG.landPct = function (base, will) { return clamp(base - 3 * (will || 0), 10, 90); };
  // Plain hit: ATK against half DEF, no spread. A crit is x1.6 and ignores half the target's DEF.
  RPG.hitDamage = function (atk, def, crit) {
    if (crit) return Math.max(1, Math.round((atk - Math.floor(def / 4)) * 1.6));
    return Math.max(1, atk - Math.floor(def / 2));
  };
  // One plain hit roll. r: a 0-1 dice function. pct: a set hit % (a skill's `hit`), else from AIM and DODGE.
  // Returns { hit, crit, dmg }.
  RPG.rollHit = function (r, a, d, mult, pct) {
    var hit = r() * 100 < (pct || RPG.hitPct(a.aim, d.dodge));
    if (!hit) return { hit: false, crit: false, dmg: 0 };
    var crit = r() * 100 < RPG.critPct(a.aim);
    return { hit: true, crit: crit, dmg: Math.max(1, Math.round(RPG.hitDamage(a.atk, d.def, crit) * (mult || 1))) };
  };
  // Element multiplier from a target's table (x2 very weak, x1.5 weak, x0.5 resist, x0 immune).
  RPG.elemMult = function (table, el) { return el && table && table[el] != null ? table[el] : 1; };
  // A tech's damage: never misses, never crits; scales with the user's level.
  RPG.techDamage = function (power, lv, mult) { return Math.max(0, Math.round(power * (1 + 0.1 * (lv - 1)) * (mult == null ? 1 : mult))); };
  RPG.healAmount = function (power, lv) { return Math.round(power + 3 * (lv - 1)); };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
