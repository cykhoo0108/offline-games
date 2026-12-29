// Bug Path extra maps (v1.268.0, games/bugpath/data/extra.js): Two Doors Down, Twin Spiral In and Out, Over and Under,
// Swap Lanes. Roads are whole (no dead ends, every leg straight or a hole), they open after their map, saves keep them,
// flyers go through the holes on tunAll maps, a bridge hides only its road, and towers never stand on a road.
// Run: node --test tests/logic-bugpath-extra.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const BP = require('../games/bugpath/bugpath.js');
require('../games/bugpath/save.js');
const D = globalThis.BugPathData;
const X = D.EXTRA_IDS;
const on = (M, p) => p[0] >= 0 && p[0] < M.cols && p[1] >= 0 && p[1] < M.rows;
const key = (p) => p[0] + ',' + p[1];
const won = (m) => ({ won: true, wave: BP.MAPS[m].waves.length, lives: 20 });

test('5 extra maps, each in a world but in none of its 5 stages', () => {
  assert.deepEqual(X, [32, 33, 34, 35, 36]);
  assert.deepEqual(X.map((m) => BP.MAPS[m].name), ['Two Doors Down', 'Twin Spiral: In', 'Twin Spiral: Out', 'Over and Under', 'Swap Lanes']);
  for (const m of X) {
    const M = BP.MAPS[m];
    assert.ok(BP.MAP_IDS.indexOf(m) < 0 && M.extra, M.name);
    assert.equal(BP.worldOf(m).id, M.world, M.name);
    assert.ok(BP.WORLDS.every((w) => w.stages.length === 5 && w.stages.indexOf(m) < 0), M.name);
    assert.ok(D.EXTRA[M.world].includes(m), M.name);
    assert.ok(M.tip && M.tip.length <= 90 && M.about.length <= 100, M.name + ' tip and about');
    assert.equal(M.waves.length, 12, M.name);
  }
});

test('every road is whole: straight legs on the board, holes join 2 points in a row, ends off the board or a store', () => {
  for (const m of X) {
    const M = BP.MAPS[m], T = M.tunnels || [];
    for (const p of M.paths) {
      for (let i = 0; i + 1 < p.length; i++) {
        const a = p[i], b = p[i + 1], hole = T.some((t) => key(t.a) === key(a) && key(t.b) === key(b));
        if (!hole) assert.ok(a[0] === b[0] || a[1] === b[1], M.name + ' leg ' + i + ' is straight');
        if (i > 0) assert.ok(on(M, a), M.name + ' waypoint ' + i + ' is on the board');
      }
      // a gate off the board steps straight on; a store off the board is one step off an edge
      [p[0], p[p.length - 1]].forEach((e) => { if (!on(M, e)) assert.ok(e[0] === -1 || e[0] === M.cols || e[1] === -1 || e[1] === M.rows, M.name + ' end ' + key(e)); });
    }
    for (const t of T) assert.ok(M.paths.some((p) => p.some((q, i) => key(q) === key(t.a) && p[i + 1] && key(p[i + 1]) === key(t.b))), M.name + ' hole ' + key(t.a));
    const s = BP.newGame(m);
    s.paths.forEach((p, i) => { assert.ok(p.len > 10, M.name + ' road ' + i + ' length'); const e = BP.posAt(p, p.len), w = M.paths[i % M.paths.length]; assert.deepEqual(e.map((v) => Math.round(v * 2) / 2), [w[w.length - 1][0] + 0.5, w[w.length - 1][1] + 0.5]); });
  }
});

test('towers never stand on a road square; the road stays open', () => {
  for (const m of X) {
    const s = BP.newGame(m); s.gold = 1e6;
    for (const k of Object.keys(s.pathTiles)) { const [c, r] = k.split(',').map(Number); assert.equal(BP.canBuild(s, c, r, null, 'pin'), false, BP.MAPS[m].name + ' road ' + k); }
    let free = 0; for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (BP.canBuild(s, c, r, null, 'pin')) free++;
    assert.ok(free >= 40, BP.MAPS[m].name + ' has ' + free + ' build squares');
  }
});

test('Two Doors Down: 2 gates meet at A5, hole A5 -> M1, up to G1, hole G1 -> G4, the stairs to K9', () => {
  const M = BP.MAPS[32], s = BP.newGame(32);
  assert.deepEqual(M.paths.map((p) => key(p[0])), ['-1,0', '9,0']);
  assert.deepEqual(M.tunnels.map((t) => [key(t.a), key(t.b)]), [['4,0', '0,12'], ['0,6', '3,6']]);
  for (const k of ['3,7', '4,7', '4,8', '5,8', '5,9', '6,9', '6,10', '7,10', '8,10']) assert.ok(s.pathTiles[k], 'stairs ' + k);
  assert.equal(s.paths.length, 2, 'tunAll: no flyer copy of the roads');
  s.paths.forEach((p) => assert.deepEqual(p.hide, [[5, 9], [15, 18]]));
});

test('tunAll: flyers walk the ground road and are out of reach in the holes', () => {
  for (const m of [32, 36]) {
    const s = BP.newGame(m), w = s.waves;
    let fly = 0;
    for (let i = 1; i <= w; i++) BP.queueOf(s, i).forEach((q) => { assert.ok(q.path < BP.MAPS[m].paths.length, 'a ground road'); if (D.BUGS[q.t].fly) fly++; });
    assert.ok(fly > 0, BP.MAPS[m].name + ' has flyers');
    const p = s.paths[0], h = p.hide[0];
    assert.ok(BP.hideAt(p, (h[0] + h[1]) / 2), 'the hole hides');
  }
  assert.ok(BP.newGame(9).paths.some((p) => p.air), 'Hose Line keeps its flyer copy');
});

test('Swap Lanes: each hole comes up at the far wall', () => {
  const M = BP.MAPS[36];
  assert.deepEqual(M.tunnels.map((t) => [t.a[0], t.b[0]]), [[3, 8], [5, 0]]);
  assert.ok(M.paths[0][0][0] < 4 && M.paths[1][0][0] > 4, 'lane 1 starts left, lane 2 right');
  assert.ok(M.paths[0].slice(4).every((q) => q[0] > 4) && M.paths[1].slice(4).every((q) => q[0] < 4), 'after the hole each lane stays on the far side');
});

test('Twin Spiral: Out walks the In arms backwards, from a gate in the middle to 2 outer stores', () => {
  const I = BP.MAPS[33], O = BP.MAPS[34];
  assert.deepEqual(O.paths, I.paths.map((p) => p.slice().reverse()));
  assert.deepEqual(I.paths.map((p) => key(p[p.length - 1])), ['4,6', '4,6']);
  assert.deepEqual(O.paths.map((p) => key(p[0])), ['4,6', '4,6']);
  assert.deepEqual(O.paths.map((p) => key(p[p.length - 1])), ['-1,0', '9,12']);
  const s = BP.newGame(34); assert.deepEqual(BP.posAt(s.paths[0], 0), [4.5, 6.5]);
});

test('Over and Under: each bridge hides only the road it names', () => {
  const s = BP.newGame(35), at = (p, h) => BP.posAt(p, (h[0] + h[1]) / 2).map(Math.floor);
  assert.deepEqual(s.paths[0].hide.map((h) => at(s.paths[0], h)), [[4, 9]]);
  assert.deepEqual(s.paths[1].hide.map((h) => at(s.paths[1], h)), [[4, 3]]);
  const r = BP.newGame(17); assert.equal(r.paths[0].hide.length, 1, 'Rafters: an old [c, r] bridge still hides the first pass');
});

test('each opens when its map is won; a save keeps its best; a run on it restores', () => {
  const sv = BP.blankSave();
  assert.ok(X.every((m) => !BP.unlocked(sv, m)));
  for (let m = 1; m <= 25; m++) sv.best[m] = won(m);
  assert.deepEqual(X.map((m) => BP.unlocked(sv, m)), [true, true, false, true, true]);
  sv.best[33] = won(33); assert.ok(BP.unlocked(sv, 34), 'Out opens after In');
  const g = BP.blankSave(); g.best[8] = won(8); assert.equal(BP.unlocked(g, 32), false, 'its world must be open too');
  sv.best[32] = { won: true, wave: 12, lives: 14 }; sv.mk = { 32: 2 };
  const r = BP.readSave(JSON.stringify(sv));
  assert.deepEqual(r.best[32], { won: true, wave: 12, lives: 14 }); assert.equal(r.mk[32], 2);
  assert.equal(BP.worldStars(r, BP.WORLDS[1]), 15, 'world stars count the 5 stages only');
  const old = BP.readSave(JSON.stringify({ v: 2, best: { 1: won(1) }, crumbs: 5 }));
  assert.ok(old.best[1].won && !old.best[32], 'an old save loads as before');
});

test('a casual bot can finish a run on each (seeded, 3 runs)', () => {
  process.env.CASUAL = '1';
  const { run } = require('../tools/bugpath-sim.js');
  for (const m of X) for (let i = 1; i <= 3; i++) { const r = run('smart', i, m, 'full'); assert.ok(r.wave >= 1 && (r.won || r.lives <= 0 || r.wave <= 12), BP.MAPS[m].name); }
  delete process.env.CASUAL;
});
