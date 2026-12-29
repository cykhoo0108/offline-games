// Bug Path Pantry Raid (Linked games Phase 7.2, offline-apps-design/linked-games/phase7-2/pantry/NOTES.md): map 31, the
// endless wave maker (pure and seeded), health and tiers that grow, the record in its own key, and runs that end.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const BP = require('../games/bugpath/bugpath.js');

test('map 31 is a special stage: Kitchen look, in no world, not in MAP_IDS', () => {
  const M = BP.MAPS[31];
  assert.ok(M && M.endless && M.name === 'Pantry Raid');
  assert.strictEqual(BP.worldOf(31).id, 3);
  assert.ok(BP.MAP_IDS.indexOf(31) < 0);
  assert.ok(BP.WORLDS.every((w) => w.stages.indexOf(31) < 0));
  assert.strictEqual(BP.worldOf(14).id, 3); assert.strictEqual(BP.worldOf(30).id, 6); assert.strictEqual(BP.worldOf(1).id, 1);   // the stages unchanged
  assert.strictEqual(BP.unlocked({ best: {} }, 31), false);   // no stage rule opens it
});

test('the wave maker is pure: same seed and wave, same wave; other seeds differ', () => {
  for (const w of [1, 5, 12, 30, 60]) assert.deepStrictEqual(BP.pantryWave(42, w), BP.pantryWave(42, w));
  const a = [], b = [];
  for (let w = 1; w <= 20; w++) { a.push(JSON.stringify(BP.pantryWave(1, w))); b.push(JSON.stringify(BP.pantryWave(2, w))); }
  assert.notDeepStrictEqual(a, b);
});

test('waves are valid, grow, and bring a boss every 5', () => {
  const P = BP.PANTRY;
  for (let seed = 1; seed <= 20; seed++) {
    let last = 0;
    for (let w = 1; w <= 50; w++) {
      const G = BP.pantryWave(seed, w);
      assert.ok(G.length >= 2, 'groups ' + w);
      G.forEach((g) => { assert.ok(BP.BUGS[g[0]], g[0]); assert.ok(g[1] >= 1 && g[1] <= 40); assert.ok(g[2] >= 0.3); });
      const bosses = G.filter((g) => BP.BUGS[g[0]].boss);
      assert.strictEqual(bosses.length, w % P.bossEvery === 0 ? 1 : 0, 'boss on wave ' + w);
      if (bosses.length) assert.ok(!BP.BUGS[G[G.length - 2][0]].boss, 'an escort before the boss');
      const hp = G.filter((g) => !BP.BUGS[g[0]].boss).reduce((s, g) => s + g[1] * BP.BUGS[g[0]].hp, 0);
      if (w >= 10 && w % 10 === 0) { assert.ok(hp > last * 0.9, 'budget grows ' + w); last = hp; }
    }
  }
  assert.strictEqual(BP.pantryHp(5), 1); assert.strictEqual(BP.pantryHp(10), 1);
  assert.ok(BP.pantryHp(20) > 1.5 && BP.pantryHp(40) > BP.pantryHp(30));
  assert.strictEqual(BP.pantryTiers(7), null);
  assert.deepStrictEqual(BP.pantryTiers(8).per20, [1, 0]); assert.deepStrictEqual(BP.pantryTiers(31).per20, [4, 3]);
});

test('a pantry run is endless, plays its seed\'s waves, and its queue health grows', () => {
  const s = BP.newPantry({ seed: 9 });
  assert.strictEqual(s.waves, Infinity); assert.strictEqual(s.endless, 1); assert.strictEqual(s.map, 31);
  assert.ok(BP.startWave(s));
  assert.deepStrictEqual(BP.wavesOf(s)[0], BP.pantryWave(9, 1));
  assert.strictEqual(BP.waveList(s).w, 1);
  const q1 = BP.queueOf(s, 1)[0].scale, q30 = BP.queueOf(s, 30)[0].scale;
  assert.ok(q30 > q1 * (1 + 0.05 * 29) * 3, 'x hpK from wave 10');
  assert.ok(BP.queueOf(s, 30).some((q) => q.tier === 3), 'Leaders late on');
  const st = BP.newGame(14, {});   // a stage stays as it was
  assert.strictEqual(st.waves, 12); assert.ok(!st.endless && !st.endW);
  assert.ok(BP.kitAid(null, 31, ['pin', 'ink']).length > 0, 'kit aid looks at 30 waves, not forever');
});

test('the record: clean, held waves, best kept, runs counted', () => {
  assert.deepStrictEqual(BP.pantryClean(null), { v: 1, best: 0, runs: 0, ch: {} });
  assert.deepStrictEqual(BP.pantryClean({ best: -3, runs: 'x' }), { v: 1, best: 0, runs: 0, ch: {} });
  assert.deepStrictEqual(BP.pantryClean({ best: 12.7, runs: 3 }), { v: 1, best: 12, runs: 3, ch: {} });
  const mem = {}, store = { getItem: (k) => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
  assert.deepStrictEqual(BP.pantryRead(store), { v: 1, best: 0, runs: 0, ch: {} });
  const rec = BP.pantryRead(store);
  let r = BP.pantryNote(rec, { wave: 8, over: true });
  assert.deepStrictEqual(r, { held: 7, best: 7, newBest: true });
  r = BP.pantryNote(rec, { wave: 5, running: false, over: false });   // left between waves: wave 5 was held
  assert.deepStrictEqual(r, { held: 5, best: 7, newBest: false });
  BP.pantryWrite(store, rec);
  assert.deepStrictEqual(JSON.parse(mem[BP.PANTRY_KEY]), { v: 1, best: 7, runs: 2, ch: {} });
  assert.strictEqual(BP.PANTRY_KEY, 'og.bugpath.pantry.v1');
  mem[BP.PANTRY_KEY] = '{bad';
  assert.deepStrictEqual(BP.pantryRead(store), { v: 1, best: 0, runs: 0, ch: {} });
});

test('a casual bot run ends (no bot plays forever), empty tree below the full tree', () => {
  process.env.CASUAL = '1';
  const sim = require('../tools/bugpath-sim.js');
  const e = sim.run('smart', 3, 31, 'empty'), m = sim.run('smart', 3, 31, 'max');
  delete process.env.CASUAL;
  assert.ok(!e.won && e.time < 5000 && e.wave >= 5 && e.wave <= 25, 'empty ' + e.wave);
  assert.ok(!m.won && m.time < 5000 && m.wave > e.wave && m.wave <= 45, 'max ' + m.wave);
});

// v1.255.0 (offline-apps-design/new-ideas/pantry-raid/DESIGN.md): no must-take towers, and the challenges.
test('Pantry Raid has no must-take towers; the stages keep theirs', () => {
  assert.strictEqual(BP.kitWorld(31), 0);
  assert.deepStrictEqual(BP.required(BP.kitWorld(31), BP.ORDER), []);
  assert.deepStrictEqual(BP.required(BP.kitWorld(13), BP.ORDER), ['tack', 'pepper']);
  assert.deepStrictEqual(BP.kitOf(BP.ORDER, ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sling'], BP.kitWorld(31)), ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sling']);
  assert.deepStrictEqual(BP.kitOf(BP.ORDER, ['pin', 'ink'], BP.kitWorld(31)), ['pin', 'ink']);
  assert.ok(BP.fillGaps(null, 31, [], 0) === null || BP.fillGaps(null, 31, [], 0).pick.length <= BP.KIT);
});

test('each challenge applies its one rule; goals rise easy to hard', () => {
  const C = BP.PANTRY_CH;
  assert.ok(C.length >= 4 && C.length <= 6);
  assert.strictEqual(new Set(C.map((c) => c.id)).size, C.length);
  const plain = BP.newPantry({ seed: 9 });
  assert.ok(!plain.pch && !plain.cap && !plain.mkGold && !plain.mkSp && plain.kit.length === 6);
  const kit = ['pin', 'ink', 'glue', 'lamp', 'stamp', 'sling'];
  const g = (id) => BP.newPantry({ seed: 9, pch: id, kit });
  assert.strictEqual(g('shelf').cap, 7);
  assert.strictEqual(g('purse').mkGold, 0.5);
  assert.deepStrictEqual(g('one').kit, ['pin']); assert.strictEqual(BP.pchKit('one'), 1); assert.strictEqual(BP.pchKit(''), BP.KIT);
  assert.strictEqual(g('rush').mkSp, 1.3);
  const b = g('boss'); BP.startWave(b);
  const bosses = BP.wavesOf(b).slice(0, 10).map((w) => w.some((x) => BP.BUGS[x[0]].boss));
  assert.deepStrictEqual(bosses, [false, true, false, true, false, true, false, true, false, true]);
  assert.ok(g('nope').pch === undefined, 'an unknown id plays a plain Raid');
  // every challenge: same start gold and lives as the Raid (no power up or down outside its rule)
  C.forEach((c) => { const s = g(c.id); assert.strictEqual(s.gold, plain.gold); assert.strictEqual(s.lives, plain.lives); assert.ok(c.goal > 0 && /^#[0-9a-f]{6}$/.test(c.jar)); });
});

test('a challenge run counts in its own line: best, runs, the jar once at its goal', () => {
  const rec = BP.pantryClean(null), C = BP.pchOf('rush');
  let r = BP.pantryNote(rec, { wave: C.goal, over: true, pch: 'rush' });
  assert.deepStrictEqual(r, { held: C.goal - 1, best: C.goal - 1, newBest: true, ch: 'rush', goal: C.goal, jar: false, hasJar: false });
  r = BP.pantryNote(rec, { wave: C.goal + 1, over: true, pch: 'rush' });
  assert.strictEqual(r.jar, true); assert.strictEqual(r.hasJar, true);
  r = BP.pantryNote(rec, { wave: C.goal + 3, over: true, pch: 'rush' });
  assert.strictEqual(r.jar, false, 'the jar comes once'); assert.strictEqual(r.best, C.goal + 2);
  assert.deepStrictEqual(rec.ch.rush, { best: C.goal + 2, runs: 3, jar: 1 });
  assert.strictEqual(rec.best, 0); assert.strictEqual(rec.runs, 0);
  assert.strictEqual(BP.pantryJars(rec), 1);
  const back = BP.pantryClean(JSON.parse(JSON.stringify(rec)));
  assert.deepStrictEqual(back.ch, { rush: { best: C.goal + 2, runs: 3, jar: 1 } });
  assert.deepStrictEqual(BP.pantryClean({ ch: { rush: { best: -1, jar: 'yes' }, zzz: { best: 4 } } }).ch, {}, 'bad lines and unknown ids drop');
});
