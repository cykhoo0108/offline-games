// Pip Star Crew human-like bot for tools/rpg-star-sim.js and the tests. It picks good but not best moves:
// it does not see a ready combo 1 round in 3 (opts.miss), sometimes hits a random foe (opts.slip),
// heals when a hero is under 40%, and Guards when the boss's big move lands this round.
// opts.combos = false: never builds a combo (the "no combo" bot).
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');

function pick(D, st, b, opts, rnd) {
  opts = opts || {};
  const live = RPG.liveFoes(b), cd = RPG.bigCountdown(D, b);
  const heroes = RPG.liveHeroes(st);
  const out = [];
  const can = (h, t) => RPG.known(D, st, h).includes(t) && (D.techs[t].cost ? st.heroes[h].en >= D.techs[t].cost : st.heroes[h].uses[t] > 0);
  const low = heroes.filter((h) => st.heroes[h].hp < RPG.heroStats(D, st, h).hp * 0.4).sort((a, c) => st.heroes[a].hp - st.heroes[c].hp)[0];
  // Target: the boss part that makes the big move while it stands, else the foe with the least HP.
  const B = b.boss && D.bosses[b.boss];
  const maker = B && B.big && live.find((f) => f.id === B.big.needs);
  const frozen = live.find((f) => f.st.frozen > 0);
  const core = b.boss && live.find((f) => D.foes[f.id].core);
  let focus = maker || core || live.slice().sort((a, c) => a.hp - c.hp)[0];
  if (frozen && (!maker || frozen === maker)) focus = frozen;
  const ct = maker || (b.boss && live.find((f) => D.foes[f.id].core));
  const wantCombo = opts.combos !== false && heroes.length === 2 && ct && !(ct.st.frozen > 0) && !frozen && can('kip', 'frost') && can('oda', 'ward') && rnd() >= (opts.miss == null ? 1 / 3 : opts.miss);
  const pins = live.filter((f) => D.foes[f.id].fast);
  if (wantCombo && !pins.length) {
    return [{ hero: 'kip', act: { type: 'tech', tech: 'frost', target: ct.uid } }, { hero: 'oda', act: { type: 'tech', tech: 'ward', target: 'kip' } }];
  }
  for (const h of heroes) {
    let tgt = focus;
    if (opts.slip && rnd() < opts.slip) tgt = live[Math.floor(rnd() * live.length)];
    // The big move lands this round: Oda Wards the hero with less HP (Guard does not stop a piercing move).
    if (cd === 0 && h === 'oda' && can('oda', 'ward')) {
      const w = heroes.slice().sort((a, c) => st.heroes[a].hp - st.heroes[c].hp)[0];
      out.push({ hero: h, act: { type: 'tech', tech: 'ward', target: w } }); continue;
    }
    if (cd === 0 && !(B.big.pierce) && !(maker && maker.st.frozen > 0 && h === 'kip')) { out.push({ hero: h, act: { type: 'guard' } }); continue; }
    if (h === 'oda') {
      if (low && can('oda', 'mend')) { out.push({ hero: h, act: { type: 'tech', tech: 'mend', target: low } }); continue; }
      if (low && st.items.mendgel > 0) { out.push({ hero: h, act: { type: 'item', item: 'mendgel', target: low } }); continue; }
      if (!tgt.st.frozen && can('oda', 'clang') && D.foes[tgt.id].hp >= 30 && !D.foes[tgt.id].part) { out.push({ hero: h, act: { type: 'skill', tech: 'clang', target: tgt.uid } }); continue; }
      out.push({ hero: h, act: { type: 'hit', target: tgt.uid } });
      continue;
    }
    // Kip: a tech the foe is weak to, else Frost on a tough foe, else a plain hit (always on a frozen one).
    const el = D.foes[tgt.id].el || {};
    const T = ['snap', 'frost'].filter((t) => can(h, t)).sort((a, c) => (el[D.techs[c].el] || 1) - (el[D.techs[a].el] || 1))[0];
    const hitDmg = RPG.hitDamage(RPG.heroStats(D, st, h).atk, D.foes[tgt.id].def);
    if (!(tgt.st.frozen > 0) && T && (el[D.techs[T].el] || 1) >= 1 && RPG.techDamage(D.techs[T].power, st.heroes[h].lv, el[D.techs[T].el] || 1) > hitDmg * 1.3 && tgt.hp > hitDmg) {
      out.push({ hero: h, act: { type: 'tech', tech: T, target: tgt.uid } });
      continue;
    }
    if (low === h && st.items.mendgel > 0 && !can('oda', 'mend')) { out.push({ hero: h, act: { type: 'item', item: 'mendgel', target: h } }); continue; }
    out.push({ hero: h, act: { type: 'hit', target: tgt.uid } });
  }
  return out;
}

// Fight to the end. Returns { over, rounds }.
function fight(D, st, groupId, opts, rnd) {
  const b = RPG.startFight(D, st, groupId);
  let n = 0;
  while (!b.over && n < 60) { RPG.playRound(D, st, b, pick(D, st, b, opts, rnd)); n++; }
  if (!b.over) b.over = 'lose';
  return { over: b.over, rounds: b.round, b };
}

module.exports = { pick, fight };
