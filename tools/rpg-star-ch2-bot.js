// Pip Star Crew chapter 2 human-like bot (party Kip, Oda, Bex + guest Mara). Good but not best moves:
// it misses a ready Arc Rush 1 round in 3 (opts.miss), sometimes hits a random foe (opts.slip), heals under 40%,
// and Guards on the round the boss's big move lands. It puts the combo pair after any fast-foe pin, as a player
// learns to do. opts.combos = false: never builds a combo.
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');

function pick(D, st, b, opts, rnd) {
  opts = opts || {};
  const live = RPG.liveFoes(b), cd = RPG.bigCountdown(D, b), heroes = RPG.liveHeroes(st);
  const can = (h, t) => heroes.includes(h) && RPG.known(D, st, h).includes(t) && (D.techs[t].cost ? st.heroes[h].en >= D.techs[t].cost : st.heroes[h].uses[t] > 0);
  const maxHp = (h) => RPG.heroStats(D, st, h).hp;
  const low = heroes.filter((h) => st.heroes[h].hp < maxHp(h) * 0.4).sort((a, c) => st.heroes[a].hp / maxHp(a) - st.heroes[c].hp / maxHp(c));
  const B = b.boss && D.bosses[b.boss];
  const maker = B && B.big && live.find((f) => [].concat(B.big.needs || []).includes(f.id));
  const core = b.boss && live.find((f) => D.foes[f.id].core);
  const parts = live.filter((f) => D.foes[f.id].part);
  // Target: the big-move maker, then the other parts, then the core; in normal fights the toughest foe for the
  // combo and the weakest for plain hits.
  const tough = live.slice().sort((a, c) => c.hp - a.hp)[0];
  const weak = live.slice().sort((a, c) => a.hp - c.hp)[0];
  const ct = b.boss ? (maker || parts.find((f) => !D.foes[f.id].core) || core) : tough;
  const focus = b.boss ? ct : weak;
  const out = {};
  const used = new Set();
  const put = (h, act) => { out[h] = act; used.add(h); };
  // Big move this round: Oda Wards the lowest, everyone else Guards.
  if (cd === 0) {
    const w = heroes.slice().sort((a, c) => st.heroes[a].hp - st.heroes[c].hp)[0];
    if (can('oda', 'ward')) put('oda', { type: 'tech', tech: 'ward', target: w });
    heroes.forEach((h) => { if (!used.has(h)) put(h, B.big.pierce ? { type: 'hit', target: ct.uid } : { type: 'guard' }); });
    return order(D, b, heroes, out, null);
  }
  // Heals first.
  if (low.length && heroes.includes('oda')) {
    if (can('oda', 'mend')) put('oda', { type: 'tech', tech: 'mend', target: low[0] });
    else if (st.items.cookgel > 0) put('oda', { type: 'item', item: 'cookgel', target: low[0] });
    else if (st.items.mendgel > 0) put('oda', { type: 'item', item: 'mendgel', target: low[0] });
  }
  const low2 = low.filter((h) => !out.oda || out.oda.target !== h);
  if (low2.length && can('mara', 'rally')) put('mara', { type: 'skill', tech: 'rally', target: low2[0] });
  // Arc Rush.
  let pair = null;
  const worth = ct && ct.hp > 60;
  if (opts.combos !== false && worth && !used.has('kip') && !used.has('bex') && can('kip', 'snap') && can('bex', 'charge') && rnd() >= (opts.miss == null ? 1 / 3 : opts.miss)) {
    put('kip', { type: 'tech', tech: 'snap', target: ct.uid });
    put('bex', { type: 'tech', tech: 'charge', target: ct.uid });
    pair = ['kip', 'bex'];
  }
  for (const h of heroes) {
    if (used.has(h)) continue;
    let tgt = focus;
    if (opts.slip && rnd() < opts.slip) tgt = live[Math.floor(rnd() * live.length)];
    const F = D.foes[tgt.id], el = F.el || {};
    const hit = RPG.hitDamage(RPG.heroStats(D, st, h).atk, F.def);
    const techs = RPG.known(D, st, h).filter((t) => D.techs[t].power && can(h, t));
    const best = techs.map((t) => [t, RPG.techDamage(D.techs[t].power, st.heroes[h].lv, RPG.elemMult(el, D.techs[t].el))]).sort((a, c) => c[1] - a[1])[0];
    if (tgt.st.frozen > 0) { put(h, { type: 'hit', target: tgt.uid }); continue; }
    if (h === 'bex' && can('bex', 'wildswing') && tgt.hp > hit * 1.5) { put(h, { type: 'skill', tech: 'wildswing', target: tgt.uid }); continue; }
    if (h === 'mara' && can('mara', 'towline') && tgt.hp > hit * 1.5 && !F.part) { put(h, { type: 'skill', tech: 'towline', target: tgt.uid }); continue; }
    if (h === 'oda' && can('oda', 'clang') && tgt.hp > hit * 1.5 && !F.part) { put(h, { type: 'skill', tech: 'clang', target: tgt.uid }); continue; }
    if (best && best[1] > hit * 1.3 && tgt.hp > hit) { put(h, { type: 'tech', tech: best[0], target: tgt.uid }); continue; }
    put(h, { type: 'hit', target: tgt.uid });
  }
  return order(D, b, heroes, out, pair);
}
// Strip order: the combo pair goes right after the last fast-foe pin so no pin splits it.
function order(D, b, heroes, out, pair) {
  const rest = heroes.filter((h) => !pair || !pair.includes(h));
  let list = rest.slice();
  if (pair) {
    const pins = RPG.liveFoes(b).filter((f) => D.foes[f.id].fast && !(f.st.frozen > 0)).map((f) => D.foes[f.id].fast);
    const at = Math.min(pins.length ? Math.max(...pins) : 0, rest.length);
    list = rest.slice(0, at).concat(pair, rest.slice(at));
  }
  return list.map((h) => ({ hero: h, act: out[h] }));
}
function fight(D, st, groupId, opts, rnd) {
  const b = RPG.startFight(D, st, groupId);
  let n = 0;
  while (!b.over && n < 60) { RPG.playRound(D, st, b, pick(D, st, b, opts, rnd)); n++; }
  if (!b.over) b.over = 'lose';
  return { over: b.over, rounds: b.round, b };
}
module.exports = { pick, fight };
