// RPG engine part 3: the EXP curve, hero stats (level curve + gear), techs known, level-ups.
// need(L) = round(a * L^b) EXP to the next level; foe EXP = round(fa * F^fb); a boss pays x boss.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.need = function (D, L) { var E = D.exp; return Math.round(E.a * Math.pow(L, E.b)); };
  RPG.foeExp = function (D, F, boss) { var E = D.exp; return Math.round(E.fa * Math.pow(F, E.fb)) * (boss ? E.boss : 1); };
  RPG.MAX_LV = 30;

  var STATS = ['hp', 'atk', 'def', 'aim', 'dodge', 'will', 'en'];
  RPG.STATS = STATS;
  // A hero's stats at a level with no gear.
  RPG.baseStats = function (D, id, lv) {
    var H = D.heroes[id], s = {};
    STATS.forEach(function (k) { s[k] = Math.floor((H.base[k] || 0) + (H.grow[k] || 0) * (lv - 1)); });
    return s;
  };
  // Stats with gear on. gear: { weapon, armor, charm } of item ids (defaults to the hero's save).
  RPG.heroStats = function (D, st, id, gear) {
    var h = st.heroes[id], s = RPG.baseStats(D, id, h.lv);
    gear = gear || h.gear;
    RPG.keys(gear).forEach(function (slot) {
      var g = gear[slot] && D.gear[gear[slot]];
      if (g) STATS.forEach(function (k) { if (g[k]) s[k] += g[k]; });
    });
    s.lv = h.lv;
    return s;
  };
  // Techs and skills known at the hero's level (plus any a worn item gives). A learn entry [lv, tech, ch] counts from
  // chapter ch on.
  RPG.known = function (D, st, id) {
    var h = st.heroes[id], out = [];
    D.heroes[id].learn.forEach(function (l) { if (l[0] <= h.lv && !(l[2] > (st.ch || 1)) && out.indexOf(l[1]) < 0) out.push(l[1]); });
    RPG.keys(h.gear).forEach(function (s) { var g = h.gear[s] && D.gear[h.gear[s]]; if (g && g.tech && out.indexOf(g.tech) < 0) out.push(g.tech); });
    (h.extra || []).forEach(function (t) { if (out.indexOf(t) < 0) out.push(t); });
    return out;
  };
  // Give EXP to every hero in the party (full EXP each). Returns level-up notes:
  // [{ hero, from, to, learned: [tech ids] }].
  RPG.addExp = function (D, st, n) {
    var notes = [];
    st.party.forEach(function (id) {
      if (st.heroes[id].guest) return;   // guests get no EXP
      var h = st.heroes[id], from = h.lv, before = RPG.known(D, st, id);
      h.exp += n;
      while (h.lv < RPG.MAX_LV && h.exp >= RPG.need(D, h.lv)) { h.exp -= RPG.need(D, h.lv); h.lv++; }
      if (h.lv > from) {
        var s0 = RPG.baseStats(D, id, from), s1 = RPG.baseStats(D, id, h.lv);
        h.hp += s1.hp - s0.hp; h.en += s1.en - s0.en;
        var learned = RPG.known(D, st, id).filter(function (t) { return before.indexOf(t) < 0; });
        learned.forEach(function (t) { var T = D.techs[t]; if (T.uses) h.uses[t] = T.uses; });
        notes.push({ hero: id, from: from, to: h.lv, learned: learned });
      }
    });
    return notes;
  };
  // For the win screen: a level-up's stat gains { hp: +5, atk: +2, ... } (zeros left out).
  RPG.levelGains = function (D, id, from, to) {
    var a = RPG.baseStats(D, id, from), c = RPG.baseStats(D, id, to), out = {};
    STATS.forEach(function (k) { if (c[k] !== a[k]) out[k] = c[k] - a[k]; });
    return out;
  };
  // Where a hero's EXP bar stood before gaining n EXP: { lv, exp } (walks back over level-ups).
  RPG.expBefore = function (D, st, id, n) {
    var h = st.heroes[id], lv = h.lv, exp = h.exp - n;
    while (exp < 0 && lv > 1) { lv--; exp += RPG.need(D, lv); }
    return { lv: lv, exp: Math.max(0, exp) };
  };
  // Full HP, EN and skill uses (town, camp, refill pad). Status is cleared too.
  RPG.rest = function (D, st) {
    st.party.forEach(function (id) {
      var h = st.heroes[id], s = RPG.heroStats(D, st, id);
      h.hp = s.hp; h.en = s.en; h.down = false;
      RPG.known(D, st, id).forEach(function (t) { if (D.techs[t].uses) h.uses[t] = D.techs[t].uses; });
    });
  };
  // HP and EN stay inside the max after a gear change.
  RPG.fitHero = function (D, st, id) {
    var h = st.heroes[id], s = RPG.heroStats(D, st, id);
    h.hp = Math.min(h.hp, s.hp); h.en = Math.min(h.en, s.en);
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
