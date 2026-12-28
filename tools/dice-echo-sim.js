// Pip Climb Echo Tower check (v1.234.0, not shipped): a casual human-like bot climbs the tower for many weeks.
// Casual: the greedy bot of tools/dice-sim.js, but a share of its turns are sloppy (each die on a random card it fits)
// and a share of its picks are random. No hero tree, no threats, no pacts (as the tower plays).
// Target (PHASE5-PLUS 5.5): fight 3 cleared about half the time, fight 5 rarely.
// Run: node tools/dice-echo-sim.js [weeks 200] [sloppy turns 0.25] [random picks 0.3] [weapons: first | all | id,id]
const D = require('../games/dice/dice.js');
const SIM = require('./dice-sim.js');
if (process.env.ECHO_HP) D.ECHO_HP = process.env.ECHO_HP.split(',').map(Number);   // tuning: the health share a fight
const N = +(process.argv[2] || 200), SLOP = +(process.argv[3] || 0.25), RND = +(process.argv[4] || 0.3), WSEL = process.argv[5] || 'first';
function rng(seed) { let x = (seed >>> 0) || 1; return () => { x ^= x << 13; x >>>= 0; x ^= x >> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; }; }
function sloppy(s, r) {
  const f = s.fight;
  for (let guard = 0; guard < 20 && s.phase === 'fight'; guard++) {
    const free = f.dice.map((x, i) => (x.on < 0 && !x.stuck ? i : -1)).filter((i) => i >= 0);
    if (!free.length) break;
    const d = free[Math.floor(r() * free.length)];
    const cs = s.gear.map((g, c) => c).filter((c) => !D.why(s, d, c));
    if (!cs.length) { f.dice[d].stuck = f.dice[d].stuck || 0; break; }
    D.place(s, d, cs[Math.floor(r() * cs.length)]);
  }
  if (s.phase === 'fight') D.endTurn(s);
}
function climb(s, r) {
  for (let step = 0; step < 3000 && s.phase !== 'over'; step++) {
    if (s.phase === 'map') D.enter(s, D.choices(s)[0]);
    else if (s.phase === 'fight') { if (s.fight.turn > 150) D.resign(s); else if (r() < SLOP && ['warrior', 'archer', 'guardian', 'druid', 'mage'].indexOf(s.cls) >= 0) sloppy(s, r); else SIM.playTurn(s); }
    else if (s.phase === 'path') D.pickPath(s, r() < 0.5 ? 'A' : 'B');
    else if (s.phase === 'gift') D.takeGift(s, SIM.pickGift(s));
    else if (s.phase === 'notch') { const m = SIM.pickNotch(s); if (m) D.cutNotch(s, m.k, m.c); else D.notchBack(s); }
    else if (s.phase === 'temper') { const c = D.temperCan(s); D.temperForm(s, c[Math.floor(r() * c.length)]); }
    else if (s.phase === 'stair') D.stair(s, false);
    else if (s.phase === 'event') D.eventPick(s, D.eventLines(s).findIndex((l) => !l.why));
    else {
      let i = SIM.pickOffer(s);
      if (r() < RND && s.offer && s.offer.length) { const ok = s.offer.map((o, k) => k).filter((k) => !D.cantTake(s, k)); if (ok.length) i = ok[Math.floor(r() * ok.length)]; }
      const drop = i >= 0 && D.needsDrop(s, i) ? SIM.dropPick(s) : undefined;
      if (drop != null && drop < 0) i = -1;
      if (drop != null && drop < 0) i = -1;
      D.take(s, i, drop);
    }
  }
  return D.echoWon(s);
}
const weapons = [];
D.CLASSES.filter((k) => !k.secret).forEach((k) => {
  const ws = WSEL === 'all' ? k.weapons : WSEL === 'first' ? k.weapons.slice(0, 1) : k.weapons.filter((w) => WSEL.split(',').indexOf(w.id) >= 0);
  ws.forEach((w) => weapons.push([k.name, w.id]));
});
const all = [0, 0, 0, 0, 0, 0];
console.log('| Class | Weapon | weeks | fight 1 | fight 2 | fight 3 | fight 4 | fight 5 |');
console.log('|---|---|---|---|---|---|---|---|');
for (const [cn, w] of weapons) {
  const reach = [0, 0, 0, 0, 0, 0];
  for (let i = 0; i < N; i++) {
    const day = new Date(2027, 0, 4 + 7 * i, 12), wk = D.echoWeek(day), s = D.newEcho(wk, w);
    const n = climb(s, rng(D.echoSeed(wk) * 31 + i + 7));
    for (let k = 1; k <= n; k++) reach[k]++;
  }
  for (let k = 1; k <= 5; k++) all[k] += reach[k];
  console.log('| ' + cn + ' | ' + w + ' | ' + N + ' | ' + [1, 2, 3, 4, 5].map((k) => Math.round(reach[k] / N * 100) + '%').join(' | ') + ' |');
}
const T = N * weapons.length;
console.log('| All | | ' + T + ' | ' + [1, 2, 3, 4, 5].map((k) => Math.round(all[k] / T * 100) + '%').join(' | ') + ' |');
