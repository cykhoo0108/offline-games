// Pip Star Crew chapter 3 human-like bot (party Kip, Oda, Bex, Lumo). Good but not best moves, like a casual player:
// it misses a ready combo 1 round in 3 (opts.miss), sometimes hits a random foe (opts.slip, also the Wyrm's crust
// that shrugs Hits off), heals under 40% (Mend All when two are low), Guards (and Oda uses Ward II when it has it)
// on the round of a big move, and plays a dive round safe (heals, Guards). Combos it builds: Ice Gale (Kip Frost +
// Lumo Gust), Arc Rush (Kip Snap + Bex Charge), Thunder Drop (Lumo Gust then Kip Snap) on three foes once known.
// Lumo throws Gust II / Spark II at groups. It never uses Lull, Sap, Mark, Haste or Old Words (a casual player
// rarely does). opts.combos = false: never builds a combo.
'use strict';
const RPG = require('../games/rpg/engine/rpg.js');

function pick(D, st, b, opts, rnd) {
  opts = opts || {};
  const live = RPG.targets(D, b), cd = RPG.bigCountdown(D, b), heroes = RPG.liveHeroes(st);
  const can = (h, t) => heroes.includes(h) && RPG.known(D, st, h).includes(t) && RPG.canAct(st, b, h) && (D.techs[t].cost ? st.heroes[h].en >= D.techs[t].cost : st.heroes[h].uses[t] > 0);
  const maxHp = (h) => RPG.heroStats(D, st, h).hp;
  const frac = (h) => st.heroes[h].hp / maxHp(h);
  const low = heroes.filter((h) => frac(h) < 0.4).sort((a, c) => frac(a) - frac(c));
  const out = {}, used = new Set();
  const put = (h, act) => { if (heroes.includes(h) && !used.has(h)) { out[h] = act; used.add(h); } };
  const heal = (lim) => {
    const hurt = heroes.filter((h) => frac(h) < lim);
    if (hurt.length >= 2 && can('oda', 'mendall')) put('oda', { type: 'tech', tech: 'mendall' });
    else if (hurt.length && can('oda', 'mend')) put('oda', { type: 'tech', tech: 'mend', target: hurt.sort((a, c) => frac(a) - frac(c))[0] });
    const rest = hurt.filter((h) => !(out.oda && (out.oda.tech === 'mendall' || out.oda.target === h)));
    for (const h of rest) {
      const it = ['c3_seagel', 'cookgel', 'mendgel'].find((i) => st.items[i] > 0);
      const who = heroes.find((x) => !used.has(x));
      if (it && who) { put(who, { type: 'item', item: it, target: h }); st.items[it]--; out[who].undo = it; }
    }
  };
  // Dive round: nothing to hit. Heal up and Guard.
  if (!live.length) {
    heal(0.7);
    if (can('lumo', 'song') && heroes.some((h) => st.heroes[h].en < 6)) put('lumo', { type: 'skill', tech: 'song' });
    heroes.forEach((h) => put(h, { type: 'guard' }));
    return order(D, b, heroes, out, null);
  }
  // Big move this round: Ward II if Oda has it, everyone else Guards (a hurt crew heals first).
  if (cd === 0) {
    if (can('oda', 'ward2')) put('oda', { type: 'skill', tech: 'ward2' });
    else heal(0.6);
    heroes.forEach((h) => put(h, { type: 'guard' }));
    return order(D, b, heroes, out, null);
  }
  if (low.length) heal(0.4);
  const B = b.boss && D.bosses[b.boss];
  const core = b.boss && live.find((f) => D.foes[f.id].core);
  const tough = live.slice().sort((a, c) => c.hp - a.hp)[0];
  const weak = live.slice().sort((a, c) => a.hp - c.hp)[0];
  const ct = b.boss ? core || tough : tough;
  // Hits go to the head in a boss fight (the tail hits back, the crust shrugs Hits off: a casual player learns
  // that from the log), else to the weakest foe.
  const focus = b.boss ? core || live.find((f) => !D.foes[f.id].breakBy) || tough : weak;
  const miss = () => rnd() < (opts.miss == null ? 1 / 3 : opts.miss);
  let pair = null;
  const free = (h) => !used.has(h) && heroes.includes(h);
  if (opts.combos !== false && ct && ct.hp > 50 && !miss()) {
    if (st.book.icegale && free('kip') && free('lumo') && can('kip', 'frost') && can('lumo', 'gust')) {
      put('kip', { type: 'tech', tech: 'frost', target: ct.uid }); put('lumo', { type: 'tech', tech: 'gust', target: ct.uid }); pair = ['kip', 'lumo'];
    } else if (st.book.thunderdrop && live.length >= 3 && free('kip') && free('lumo') && can('kip', 'snap') && can('lumo', 'gust')) {
      put('lumo', { type: 'tech', tech: 'gust', target: ct.uid }); put('kip', { type: 'tech', tech: 'snap', target: ct.uid }); pair = ['lumo', 'kip'];
    } else if (free('kip') && free('bex') && can('kip', 'snap') && can('bex', 'charge')) {
      put('kip', { type: 'tech', tech: 'snap', target: ct.uid }); put('bex', { type: 'tech', tech: 'charge', target: ct.uid }); pair = ['kip', 'bex'];
    }
  }
  for (const h of heroes) {
    if (used.has(h)) continue;
    let tgt = focus;
    if (opts.slip && rnd() < opts.slip) tgt = live[Math.floor(rnd() * live.length)];
    const F = D.foes[tgt.id], el = F.el || {};
    const hit = F.breakBy ? 0 : RPG.hitDamage(RPG.heroStats(D, st, h).atk, F.def) * (F.hard || 1);
    if (h === 'lumo' && live.length >= 2) {
      const t = ['gust2', 'spark2'].filter((x) => can('lumo', x)).sort((a, c) => live.reduce((s, f) => s + RPG.elemMult(D.foes[f.id].el, D.techs[c].el), 0) - live.reduce((s, f) => s + RPG.elemMult(D.foes[f.id].el, D.techs[a].el), 0))[0];
      if (t) { put(h, { type: 'tech', tech: t }); continue; }
    }
    const techs = RPG.known(D, st, h).filter((t) => D.techs[t].power && D.techs[t].target !== 'foes' && can(h, t));
    const best = techs.map((t) => [t, RPG.techDamage(D.techs[t].power, st.heroes[h].lv, RPG.elemMult(el, D.techs[t].el))]).sort((a, c) => c[1] - a[1])[0];
    if (tgt.st.frozen > 0) { put(h, { type: 'hit', target: tgt.uid }); continue; }
    if (h === 'bex' && can('bex', 'wildswing') && tgt.hp > hit * 1.5 && !F.breakBy) { put(h, { type: 'skill', tech: 'wildswing', target: tgt.uid }); continue; }
    if (h === 'oda' && can('oda', 'clang') && tgt.hp > hit * 1.5 && !F.part) { put(h, { type: 'skill', tech: 'clang', target: tgt.uid }); continue; }
    if (best && best[1] > hit * 1.3 && tgt.hp > hit) { put(h, { type: 'tech', tech: best[0], target: tgt.uid }); continue; }
    put(h, { type: 'hit', target: tgt.uid });
  }
  return order(D, b, heroes, out, pair);
}
// Strip order: the combo pair goes right after the last fast-foe pin so no pin splits it.
function order(D, b, heroes, out, pair) {
  heroes.forEach((h) => { if (out[h] && out[h].undo) { delete out[h].undo; } });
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
  while (!b.over && n < 60) {
    const o = pick(D, st, b, opts, rnd);
    o.forEach((x) => { if (x.act.type === 'item') st.items[x.act.item]++; });   // pick reserved them; the round spends them
    RPG.playRound(D, st, b, o); n++;
  }
  if (!b.over) b.over = 'lose';
  return { over: b.over, rounds: b.round, b };
}
module.exports = { pick, fight };
