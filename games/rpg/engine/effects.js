// RPG engine part 5b: the effects every fight shares. Hero statuses (cure, a status that makes a hero act last),
// stat mods on foes (a debuff: { atk: -20 } for N rounds), lasting hero buffs (cut: take N% less damage; haste: one
// slot left in the strip, even past a pin), the round ticks, and field techs used out of fights (Way Back).
// Data-driven: a status with `last: true` (Chill) sends a hero to the end of the strip; mods on atk / def / hp are a %
// of the stat, mods on aim / dodge / will are points. Pure logic; battle.js calls these.
(function (root) {
  'use strict';
  var RPG = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.RPG;

  RPG.FLAT_MODS = { aim: 1, dodge: 1, will: 1 };
  // Stats s ({ atk, def, ... }) with the live mods applied. Never below 0.
  RPG.modStats = function (s, mods) {
    RPG.keys(mods).forEach(function (k) {
      var m = mods[k];
      if (!(m && m.r > 0) || s[k] == null) return;
      s[k] = RPG.FLAT_MODS[k] ? s[k] + m.pct : Math.round(s[k] * (100 + m.pct) / 100);
      if (s[k] < 0) s[k] = 0;
    });
    return s;
  };
  // Put a debuff (or buff) on a foe: debuff { stat: pct }, for `rounds` rounds (this one counts). A new one on the same
  // stat replaces the old one.
  RPG.addMods = function (f, debuff, rounds) {
    f.mods = f.mods || {};
    RPG.keys(debuff).forEach(function (k) { f.mods[k] = { pct: debuff[k], r: rounds || 1 }; });
  };
  // The mods live on a foe now: { stat: pct } (for labels).
  RPG.liveMods = function (f) {
    var out = {};
    RPG.keys(f.mods).forEach(function (k) { if (f.mods[k].r > 0) out[k] = f.mods[k].pct; });
    return out;
  };

  // ---- hero statuses ----
  // Clear statuses from a hero. cure: true (every status) or a list of status ids. Pushes 'cure' events.
  RPG.cureHero = function (D, b, h, cure, ev) {
    var hs = b.hs[h], list = cure === true ? RPG.keys(D.status) : [].concat(cure);
    if (!hs) return;
    list.forEach(function (k) { if (D.status[k] && hs[k] > 0) { hs[k] = 0; ev.push({ t: 'cure', hero: h, status: k }); } });
  };
  // The status ids a cure: true clears, as names (for cards): every status but the foe-only Frozen.
  RPG.cureNames = function (D, cure) {
    var list = cure === true ? RPG.keys(D.status).filter(function (k) { return k !== 'frozen'; }) : [].concat(cure);
    return list.map(function (k) { return D.status[k] ? D.status[k].name : k; });
  };
  // Does a hero act last this round (a `last` status such as Chill)?
  RPG.actsLast = function (D, b, h) {
    var hs = b.hs[h];
    return !!hs && RPG.keys(hs).some(function (k) { return hs[k] > 0 && D.status[k] && D.status[k].last; });
  };
  RPG.isQuick = function (b, h) { return !!(b.hs[h] && b.hs[h].quick > 0); };

  // ---- ticks ----
  // At the start of a round, once its strip is set: `last` statuses (Chill) count down. Landed in round N with
  // `rounds: 2`, a status moves the hero in rounds N+1 and N+2.
  RPG.tickStart = function (D, b) {
    RPG.keys(b.hs).forEach(function (h) {
      var hs = b.hs[h];
      RPG.keys(hs).forEach(function (k) { if (hs[k] > 0 && D.status[k] && D.status[k].last) hs[k]--; });
    });
  };
  // At the end of a round: hero buffs (cut, haste) and foe mods and opened shells count down.
  RPG.tickEnd = function (D, st, b, ev) {
    RPG.keys(b.hs).forEach(function (h) {
      var s = b.hs[h];
      if (s.cut > 0) s.cut--;
      if (s.quick > 0) s.quick--;
    });
    b.foes.forEach(function (f) {
      RPG.keys(f.mods).forEach(function (k) { if (f.mods[k].r > 0) f.mods[k].r--; });
      if (f.st.unshell > 0) { f.st.unshell--; if (!f.st.unshell && !f.down) ev.push({ t: 'reshell', foe: f.uid }); }
    });
  };

  // ---- field techs (out of fights) ----
  // The field techs the party can use here now: [{ hero, tech }]. Way Back works inside a dungeon (not a town), away
  // from the door.
  RPG.fieldTechs = function (D, st) {
    var out = [];
    st.party.forEach(function (h) {
      var H = st.heroes[h];
      if (H.down) return;
      RPG.known(D, st, h).forEach(function (t) {
        var T = D.techs[t];
        if (!T.field || (T.cost && H.en < T.cost)) return;
        if (T.field === 'door' && !(st.dg && !st.dg.town && !RPG.dgAtDoor(D, st))) return;
        out.push({ hero: h, tech: t });
      });
    });
    return out;
  };
  // Is the party standing at the dungeon's way in (room 0, its start tile)?
  RPG.dgAtDoor = function (D, st) {
    var R = D.dungeons[st.dg.id].rooms[0];
    return st.dg.room === 0 && st.dg.x === R.start[0] && st.dg.y === R.start[1];
  };
  // Use a field tech. Way Back: pay EN, back to the dungeon door (room 0's start), saved there. Returns true when done.
  RPG.fieldUse = function (D, st, h, t) {
    var T = D.techs[t];
    if (!RPG.fieldTechs(D, st).some(function (x) { return x.hero === h && x.tech === t; })) return false;
    if (T.cost) st.heroes[h].en -= T.cost;
    if (T.field === 'door') {
      var R = D.dungeons[st.dg.id].rooms[0];
      st.dg.room = 0; st.dg.x = R.start[0]; st.dg.y = R.start[1];
      st.safe = { dg: RPG.copy(st.dg) };
    }
    return true;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = RPG;
})(typeof window !== 'undefined' ? window : globalThis);
