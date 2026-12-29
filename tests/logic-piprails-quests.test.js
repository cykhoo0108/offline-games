// Pip Rails Solo quests (logic/quests.js): 8 a world, each reads one number; met by a finished game; saved for good.
// Run: node --test tests/logic-piprails-quests.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('path');
const G = path.join(__dirname, '..', 'games', 'piprails', 'logic');
const R = require(path.join(G, 'map.js'));
require(path.join(G, 'rules.js')); require(path.join(G, 'score.js')); require(path.join(G, 'quests.js'));

// a seeded careful game on map id; wild: false makes the bot skip every wild card
function game(id, seed, wild) {
  R.use(id);
  let s = seed;
  const rng = () => { s = (s * 16807) % 2147483647; return s / 2147483647; };
  const H = R.newHost(rng), S = R.newSheet('blue', [], { open: H.open });
  while (S.phase !== 'over') {
    while (S.phase === 'play') {
      for (const c of R.hostFlip(H)) R.pick(S, c);
      while (S.card) {
        const ms = R.moves(S);
        if (!ms.length || (wild === false && S.step === 0 && R.card(S.card).t === 'any')) { R.skip(S); break; }
        R.draw(S, ms[Math.floor(rng() * ms.length)].link);
      }
    }
    R.hostNextRound(H, rng); R.nextRound(S, { open: H.open });
  }
  return S;
}

test('quests: 8 a world, unique ids, 1-2 easy, 1-2 hard, one map-rule quest, a number each', () => {
  for (const id of R.MAP_IDS) {
    const qs = R.quests(id), keys = Object.keys(R.questStats(game(id, 3)));
    assert.equal(qs.length, 8, id);
    assert.equal(new Set(qs.map((q) => q.id)).size, 8, id + ' ids');
    const t = (n) => qs.filter((q) => q.tier === n).length;
    assert.ok(t(1) >= 1 && t(1) <= 2 && t(3) >= 1 && t(3) <= 2 && t(2) >= 4, id + ' tiers');
    assert.ok(qs.some((q) => q.id === 'mr') && qs.some((q) => q.id === 'hd'), id + ' rule and hard quests');
    qs.forEach((q) => { assert.ok(keys.includes(q.k), id + ' ' + q.k); assert.ok(q.n > 0 && q.name && q.text.length < 90, id + ' ' + q.id); });
  }
  R.use('my');
});

test('quest stats: wild-card stretches counted (Undo takes one back); no-wild total only with none', () => {
  R.use('my');
  const S = R.newSheet('blue', []);
  R.pick(S, 'Lj');
  const m = R.moves(S)[0];
  R.draw(S, m.link);
  assert.equal(S.wild, 1);
  R.undo(S);
  assert.ok(!S.wild, 'Undo takes the wild stretch back');
  const A = game('my', 5), B = game('my', 5, false);
  assert.ok(A.wild > 0 && R.questStats(A).noWildTotal === 0);
  assert.equal(B.wild || 0, 0);
  assert.equal(R.questStats(B).noWildTotal, R.finalScore(B, true).total);
});

test('quest stats: each world rule number is read from the lines', () => {
  R.use('wilds');
  const A = R.DATA.landmarks.map((x) => R.stopAt(x.c, x.r));
  const l = R.MAP.links.find((x) => R.MAP.stops[x.a].mon >= 0 && R.MAP.stops[x.b].mon >= 0 && Math.abs(R.MAP.stops[x.a].mon - R.MAP.stops[x.b].mon) === 1);
  let S = R.newSheet('blue', []); if (l) { S.lines[0] = [l.id]; assert.equal(R.questStats(S).run, 2); }
  assert.ok(A.length === 8);
  R.use('shores');
  S = R.newSheet('blue', []); S.lines = [R.MAP.links.filter((x) => x.tag === 'bridge').map((x) => x.id).slice(0, 1), R.MAP.links.filter((x) => x.tag === 'bridge').map((x) => x.id).slice(1), [], []];
  assert.equal(R.questStats(S).bridges, 3);
  R.use('realms');
  const gates = R.MAP.stops.filter((x) => x.excl).map((x) => x.id);
  S = R.newSheet('blue', []); S.lines[0] = gates.map((g) => R.MAP.adj[g][0]);
  assert.equal(R.questStats(S).gatesOnOne, 2);
  R.use('vale');
  S = R.newSheet('blue', []); S.lines[0] = R.MAP.links.filter((x) => x.tag === 'sa').map((x) => x.id);
  assert.equal(R.questStats(S).stairs, 2);
  R.use('my');
  S = R.newSheet('blue', []); S.lines = [0, 1, 2, 3].map((k) => [R.MAP.adj[R.MAP.hub][k]]);
  assert.equal(R.questStats(S).hubLines, 4);
});

test('quests met, saved once, counted per map', () => {
  const S = game('my', 9), st = R.questStats(S), met = R.questsMet(S);
  assert.deepEqual(met.map((q) => q.id), R.quests('my').filter((q) => st[q.k] >= q.n).map((q) => q.id));
  const rec = {};
  const got = R.questsAdd(rec, 'my', R.quests('my').slice(0, 3), '2026-12-26');
  assert.equal(got.length, 3);
  assert.equal(R.questsAdd(rec, 'my', R.quests('my').slice(0, 4), '2026-12-27').length, 1, 'a done quest is not new again');
  assert.equal(rec.my.s1, '2026-12-26');
  assert.deepEqual(R.questCount(rec, 'my'), [4, 8]);
  assert.deepEqual(R.questCount(rec, 'vale'), [0, 8]);
  assert.deepEqual(R.questCount(null, 'wilds'), [0, 8]);
});

// v1.255.1: a Night (B) map asks its own n where the casual bot met a quest far more or less often than on Day
// (R.QUESTS_B); the ids, tiers, kinds and the shared record stay the world's.
test('quests: a Night map reads its own numbers and words; Day and the record are unchanged', () => {
  for (const w of R.MAP_IDS) {
    const A = R.quests(w), B = R.quests(w + 'b'), nb = R.QUESTS_B[w] || {};
    assert.deepEqual(B.map((q) => [q.id, q.k, q.tier]), A.map((q) => [q.id, q.k, q.tier]), w);
    assert.deepEqual(A, R.QUESTS[w], w + ' Day is the table');
    B.forEach((q, i) => {
      if (!nb[q.id]) return assert.equal(q, A[i], w + 'b ' + q.id);
      assert.ok(q.n > 0 && q.n !== A[i].n && q.text.includes(String(q.n)) && q.text.length < 90, w + 'b ' + q.id);
    });
    Object.keys(nb).forEach((id) => assert.ok(A.some((q) => q.id === id), w + 'b ' + id + ' is a quest'));
  }
  const S = game('wildsb', 9), st = R.questStats(S);
  assert.deepEqual(R.questsMet(S).map((q) => q.id), R.quests('wildsb').filter((q) => st[q.k] >= q.n).map((q) => q.id));
  assert.equal(R.quests('wildsb').find((q) => q.id === 's1').n, 157);
  const rec = {};
  R.questsAdd(rec, 'wildsb', R.quests('wildsb').slice(0, 2), 1);
  assert.deepEqual(R.questCount(rec, 'wilds'), [2, 8], 'a Night quest ticks the world');
  R.use('my');
});
