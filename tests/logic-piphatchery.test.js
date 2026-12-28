// Pip Hatchery logic: codes, pools, faces, the deal, a sheet (gain, jobs, hatch, places, paths, paying), the tour,
// park day, Mishaps, the score, whole games (solo, pass, a table) and saves.
const test = require('node:test');
const assert = require('node:assert');
const H = require('../games/piphatchery/piphatchery.js');
const B = require('../tools/piphatch-bot.js');
const D = H.D, N = H.N;
const deal = { keepers: ['bo', 'mai', 'kit'], builds: ['lagoon', 'nest', 'egglab'], goals: [] };
const fresh = (o) => H.newSheet(Object.assign({ seat: 0, name: 'Ana', map: 'A', deal }, o || {}));
const die = (d, f) => ({ d, f });
const face = (id, code) => die(id, H.DIE[id].faces.indexOf(code));

test('codes, daily and seeds', () => {
  assert.ok(H.codeOk('HATCH-1234') && !H.codeOk('HATCH-0123') && !H.codeOk('ATL-1234'));
  assert.equal(H.cleanCode(' hatch 5678 '), 'HATCH-5678');
  assert.equal(H.cleanCode('12'), null);
  const a = H.dailyCode('2026-12-28'), b = H.dailyCode('2026-12-29');
  assert.ok(H.codeOk(a.code) && a.code !== b.code && a.map === 'A' && b.map === 'B');
  assert.deepEqual(H.dailyCode('2026-12-28'), a);
});

test('dice: 6 dice, 36 faces, 24 with danger, none over 3; faces parse', () => {
  assert.equal(D.DICE.length, 6);
  const faces = [].concat(...D.DICE.map((d) => d.faces.map(H.parseFace)));
  assert.equal(faces.length, 36);
  assert.equal(faces.filter((f) => f.d > 0).length, 24);
  assert.ok(faces.every((f) => f.d <= 3));
  assert.deepEqual(H.parseFace('S1/L1*1'), { code: 'S1/L1*1', or: [{ S: 1 }, { L: 1 }], d: 1, any: false });
  assert.deepEqual(H.goodsOf(H.parseFace('S1/L1*1'), 1), { L: 1 });
  assert.deepEqual(H.goodsOf(H.parseFace('A1*1'), 'F'), { F: 1 });
  assert.deepEqual(H.goodsOf(H.parseFace('L1C1'), undefined), { L: 1, C: 1 });
});

test('pool: same code same dice, sizes 6 / 5 / 7 / 9, snake order', () => {
  const s = H.seedOf('HATCH-4321');
  assert.deepEqual(H.pool(s, 2, 3), H.pool(s, 2, 3));
  assert.notDeepEqual(H.pool(s, 2, 3), H.pool(s, 3, 3));
  assert.deepEqual([1, 2, 3, 4].map((n) => H.pool(s, 0, n).length), [6, 5, 7, 9]);
  assert.deepEqual(H.pool(s, 0, 1).map((x) => x.d).sort(), D.DICE.map((d) => d.id).sort());
  const p2 = H.pool(s, 0, 2).map((x) => x.d);
  assert.equal(new Set(p2).size, 5);
  const p4 = H.pool(s, 0, 4).map((x) => x.d);
  assert.ok(D.DICE.every((d) => p4.indexOf(d.id) >= 0), 'all 6 dice in a 4-player pool');
  assert.deepEqual(H.order(0, 2), [0, 1, 1, 0]);
  assert.deepEqual(H.order(1, 3), [1, 2, 0, 0, 2, 1]);
  const pip = H.pipCard(s, 0);
  assert.equal(new Set(pip.at).size, 2); assert.equal(new Set(pip.jobs).size, 2);
});

test('deal: 3 Keepers, 3 Big Builds, 5 goals; the starter deal', () => {
  const d = H.deal('HATCH-2222');
  assert.equal(new Set(d.keepers).size, 3); assert.equal(new Set(d.builds).size, 3); assert.equal(new Set(d.goals).size, 5);
  assert.deepEqual(H.deal('HATCH-2222'), d);
  const st = H.deal('HATCH-2222', true);
  assert.deepEqual(st.keepers, D.STARTER.keepers); assert.deepEqual(st.builds, []);
});

test('sheet: start, seat sparks, gain ignores my danger, left-over brings danger, caps', () => {
  const s = fresh({ extra: ['F', 'L'] });
  assert.deepEqual([s.L, s.F, s.X], [2, 2, 0]);
  H.startRound(s, 0, [face('snap', 'F2*3'), face('sun', 'C2')], face('pebble', 'P3*1'));
  assert.equal(H.waiting(s), 'gain');
  H.gain(s, {});
  assert.deepEqual([s.F, s.C, s.P, s.Dg], [4, 2, 3, 1]);
  const t = fresh(); t.L = 8;
  H.add(t, { L: 3 });
  assert.deepEqual([t.L, t.C], [8, 3], 'a full spark track turns into coins');
  const u = fresh();
  H.startRound(u, 0, [face('guard', 'S1/F1*1'), face('wish', 'A1*1')], face('sprout', 'S1/L1*1'));
  assert.deepEqual(H.gainNeeds(u).map((n) => n.key), [0, 1, 'left']);
  H.gain(u, { 0: 1, 1: 'X', left: 0 });
  assert.deepEqual([u.F, u.X, u.S, u.Dg], [2, 1, 1, 1]);
});

test('jobs: forage, stash, craft, echo; the same job twice costs 1 danger; Pip\'s job costs its die\'s danger', () => {
  const s = fresh();
  H.startRound(s, 0, [face('sprout', 'L2'), face('sprout', 'L1C1')], null);
  assert.equal(H.doJob(s, 0, 'forage', 'L'), false, 'gain first');
  H.gain(s, {});
  assert.ok(H.doJob(s, 0, 'forage', 'F'));
  assert.equal(H.jobCost(s, 1, 'forage'), 1);
  assert.ok(H.doJob(s, 1, 'forage', 'L'));
  assert.deepEqual([s.L, s.F, s.Dg], [6, 2, 1]);
  const t = fresh();
  H.startRound(t, 0, [face('sun', 'C2'), face('pebble', 'w1*2')], null, null, { jobs: ['craft', 'echo'], dice: [face('snap', 'F2*3'), face('guard', 'S2')] });
  H.gain(t, {});
  assert.deepEqual(t.place, ['w']);
  assert.equal(H.jobCost(t, 0, 'craft'), 3);
  assert.ok(H.doJob(t, 1, 'echo'));
  assert.deepEqual([t.place.length, t.Dg], [1, 0], 'Echo copies no Whirly; Pip on Echo has no danger');
  assert.ok(H.doJob(t, 0, 'craft', 'P'));
  assert.deepEqual([t.P, t.Dg], [3, 3]);
  assert.equal(H.waiting(t), 'place');
  assert.ok(H.skipPlace(t, 0));
  assert.ok(H.endRound(t));
  assert.equal(t.rs, null);
});

test('hatch: recipe, Star stands in, first pen placed, max 4 a kind, danger and Cheers', () => {
  const s = fresh(); s.L = 4; s.F = 0; s.X = 2;
  H.startRound(s, 0, [face('sprout', 'L2'), face('sun', 'C2')], null);
  H.gain(s, {}); H.doJob(s, 0, 'hatch');
  assert.equal(H.waiting(s), 'hatch');
  assert.ok(H.canHatch(s, 'zippip').ok, '1 Leaf + 1 Star for the Fang');
  assert.equal(H.hatch(s, 'zippip', null), false, 'needs its pen');
  assert.equal(H.hatch(s, 'zippip', [0, 1, 2, 10, 11, 12]), true);
  assert.deepEqual([s.L, s.X, s.Dg, s.cheer, s.bz.zippip.n], [5, 1, 1, 2, 1]);
  assert.equal(H.hatch(s, 'mossmoo', [0, 1, 10, 11]), false, 'that pen square is taken');
  assert.ok(H.hatch(s, 'mossmoo', [60, 61, 70, 71]));
  assert.ok(H.hatch(s, 'mossmoo')); assert.ok(H.hatch(s, 'zippip'));
  assert.equal(H.canHatch(s, 'mossmoo').why, 'No Hatch job waiting');
  assert.deepEqual([s.bz.mossmoo.live, s.bz.zippip.live], [2, 2]);
  assert.ok(s.hatched);
});

test('map: buildings never touch (corners too); paths join at most 2', () => {
  const s = fresh();
  assert.ok(H.buildAt(s, 'h', [0, 1]) > 0);
  assert.equal(H.buildAt(s, 'h', [12, 13]), -1, 'corner touch');
  assert.equal(H.buildAt(s, 'h', [3, 4]) > 0, true);
  assert.equal(H.buildAt(s, 'w', [20, 21, 22]), -1, 'not the Whirly shape');
  assert.equal(H.buildAt(s, 'h', [83, 84]), -1, 'touches the Gate');
  s.P = 5;
  assert.equal(H.layPath(s, 50), false, 'not next to anything');
  assert.ok(H.layPath(s, 84)); assert.ok(H.layPath(s, 74));
  assert.ok(H.layPath(s, 64));
  assert.equal(H.canPath(s.g, 73), false, 'a fork at 74');
  assert.equal(H.canPath(s.g, 75), false);
  assert.ok(H.layPath(s, 63));
  const b = fresh({ map: 'B' });
  assert.equal(b.g[H.idx(2, 4)], '=');
  assert.equal(H.buildAt(b, 'h', [H.idx(2, 4), H.idx(3, 4)]), -1, 'no building on the stream');
});

test('tour: Gate -> paths -> buildings -> exit; no repeats; new buildings cheer; exits circle once', () => {
  const s = fresh(); s.P = 20;
  // A path up column 4 from the Gate to the top edge, a Snack Hut beside it at row 5.
  [84, 74, 64, 54, 44, 34, 24, 14].forEach((i) => assert.ok(H.layPath(s, i), 'path ' + i));
  const hut = H.buildAt(s, 'h', [52, 53]);
  assert.ok(hut > 0);
  const adj = H.graph(s);
  assert.ok(adj.b0.indexOf('p84') >= 0 && adj['p54'].indexOf('b' + hut) >= 0);
  assert.equal(H.tourOk(s, ['b0', 'p84']), false, 'ends on a path');
  assert.ok(H.tourOk(s, ['b0', 'p84', 'p74', 'p64', 'p54', 'b' + hut]));
  const best = H.bestTour(s, 0.5);
  assert.equal(best[best.length - 1], 'b' + hut, 'no exit yet: the hut');
  // Lay to the top edge at x 2 (Exit 7): 14 -> 13 -> 12 -> 2.
  [13, 12, 2].forEach((i) => assert.ok(H.layPath(s, i), 'path ' + i));
  const best2 = H.bestTour(s, 0.5);
  assert.equal(best2[best2.length - 1], 'e2');
  const v = H.applyTour(s, best2);
  assert.deepEqual(v, { cheer: 0, exit: 2 }, 'the hut is a dead end, so the tour skips it to reach the exit');
  assert.ok(s.exits[2]);
  assert.equal(H.tourOk(s, best2), false, 'a circled exit cannot end a tour again');
  assert.deepEqual(H.reach(s), [2]);
  const v2 = H.applyTour(s, H.bestTour(s, 0.5));
  assert.equal(v2.cheer, 1);
  assert.equal(H.applyTour(s, ['b0', 'p84', 'p74', 'p64', 'p54', 'b' + hut]).cheer, 0, 'toured once only');
});

test('park day: income, Keepers, Cheer marks, Escapes and Mishaps', () => {
  const s = fresh();
  H.buildAt(s, 'h', [0, 1]); H.buildAt(s, 'w', [3, 4, 13]);
  s.hired.mai = true; s.hired.fen = true; s.hired.ollie = true;
  s.cheer = 7;
  H.parkIncome(s, 1, 0);
  assert.deepEqual([s.C, s.cheer, s.S], [2, 8, 1], 'hut 1 + Chef Mai 1 coin; Whirly 1 Cheer; Fen 1 Shield');
  s.Dg = 6;
  const f = H.parkFinish(s);
  assert.deepEqual(f.marks, { C: 1, P: 1 }, 'marks at 4 and 8');
  assert.equal(s.S, 2, 'Vet Ollie stops one');
  assert.deepEqual([s.E, f.mishaps, s.mishNeed], [4, 1, 1]);
  assert.deepEqual(H.mishapOptions(s), ['attr']);
  assert.ok(H.mishap(s, 'attr'));
  assert.equal(s.g[0], '#');
  assert.equal(H.mishapCan(s, 'attr'), false, 'each kind once');
  const t = fresh(); t.hired.hana = true; t.Dg = 4; t.L = 3;
  H.parkFinish(t);
  assert.deepEqual([t.E, t.mishNeed, t.hush], [4, 0, true], 'Hush Hana skips the first');
});

test('score: parts and ranks', () => {
  const s = fresh();
  s.bz.mossmoo = { n: 2, live: 2, pen: H.buildAt(s, 'pen:mossmoo', [0, 1, 10, 11]) };
  s.hired.fen = true; s.hired.bo = true; s.cheer = 12; s.L = 3; s.E = 2;
  s.built.nest = true; H.buildAt(s, 'build:nest', [5, 15, 25, 35]);
  const sc = H.score(s), by = Object.fromEntries(sc.parts.map((p) => [p.k, p.pts]));
  assert.deepEqual(by, { beasts: 4, home: 2, keepers: 3, builds: 5, exits: 0, cheers: 10, sparks: 2, escapes: -2 });
  assert.equal(sc.total, 24);
  assert.equal(H.rank(0), 'Sprout Keeper'); assert.equal(H.rank(85), 'Hatch Legend');
});

test('solo game: goals, Pip blocks, split, all 6 rounds and 3 park days, save shape', () => {
  const g = H.newGame({ mode: 'solo', code: 'HATCH-1357', map: 'A' });
  assert.equal(g.phase, 'goals');
  assert.equal(H.pickGoals(g, g.deal.goals.slice(0, 2)), false);
  assert.ok(H.pickGoals(g, g.deal.goals.slice(0, 3)));
  const free = g.draft.by.map((x, i) => (x === -1 ? i : -1)).filter((i) => i >= 0);
  assert.equal(free.length, 4);
  assert.equal(H.soloPick(g, g.draft.pip.at[0]), false, 'Pip\'s die');
  H.soloPick(g, free[0]); H.soloPick(g, free[1]);
  assert.equal(H.soloPick(g, free[2]), false, 'only 2');
  assert.ok(H.soloSplit(g, free[3]));
  assert.equal(g.phase, 'turns');
  assert.ok(H.valid(JSON.parse(JSON.stringify(g))));
  const r = B.playSolo('HATCH-2468', 'B', 'casual', H.rng(1, 1, 1));
  assert.ok(r.g.over && r.g.r === H.ROUNDS);
  assert.ok(r.score.total > 0);
  assert.equal(r.sheet.goals.length, 3);
});

test('pass the phone and a table: the same code gives every phone the same dice', () => {
  const r = B.playPass('HATCH-9753', 'A', ['casual', 'casual', 'casual'], H.rng(2, 2, 2));
  assert.ok(r.g.over); assert.equal(r.res.length, 3);
  assert.deepEqual(r.g.sheets.map((s) => s.L + s.F + s.X >= 0), [true, true, true]);
  const h = H.hostNew('HATCH-1111', 3, ['Ana', 'Ben', 'Cai']);
  assert.equal(H.hostWho(h), 0);
  [0, 1, 2, 3, 4, 5].forEach((i) => assert.ok(H.hostPick(h, i)));
  assert.equal(H.hostWho(h), null);
  assert.equal(H.hostLeft(h), 6);
  assert.deepEqual(H.hostTaken(h, 1), [1, 4]);
  assert.ok(H.hostBack(h)); assert.equal(H.hostWho(h), 0);
  assert.ok(H.hostPick(h, 6)); assert.equal(H.hostLeft(h), 5);
  const p = H.newGame({ mode: 'player', code: 'HATCH-1111', size: 3, seat: 1, names: ['Ben'] });
  assert.deepEqual(p.draft.pool, H.hostPool(h));
  assert.equal(H.tablePick(p, [1, 1], 5), false);
  assert.ok(H.tablePick(p, H.hostTaken(h, 1), H.hostLeft(h)));
  assert.equal(p.sheets[0].seat, 1);
  assert.equal(p.sheets[0].L + p.sheets[0].F, 2, 'no extra sparks at 3 players');
  const p4 = H.newGame({ mode: 'player', code: 'HATCH-1111', size: 4, seat: 3 });
  assert.equal(p4.sheets[0].L + p4.sheets[0].F, 3, 'at 4 players seats 3 and 4 start with 1 extra');
  assert.ok(H.hostNext(h)); assert.equal(h.r, 1); assert.equal(H.hostWho(h), 1);
  assert.ok(H.hostBack(h)); assert.equal(h.r, 0);
  assert.ok(H.hostValid(h));
});
