// Chess puzzles: every shipped puzzle is proved again with our own solver (games/chess/chess-mate.js), the Mate in 1
// patterns are checked for a mix, plus the puzzle rules (games/chess/chess-puzzle.js): moves, wrong moves, hints,
// stars, the daily, the save.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const C = require('../games/chess/chess.js');
const CM = require('../games/chess/chess-mate.js');
const CP = require('../games/chess/chess-puzzle.js');
const LIST = require('../games/chess/data/puzzles.js');

const S = () => new CM.MateSearch();
const pos = (fen) => C.parse(fen);

test('chess mate solver: mates, no shorter mates, stalemate is not a win, threats, patterns', () => {
  const scholar = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR w KQkq - 4 4';
  assert.deepEqual(CM.mateIn(scholar, 2).keys, ['h5f7']);
  assert.equal(CM.mateIn(scholar, 2).n, 1);
  // Only move Qb6 would stalemate: never a mate.
  assert.equal(CM.mateIn('k7/2Q5/1K6/8/8/8/8/8 w - - 0 1', 1).keys.includes('c7b6'), false);
  assert.ok(CM.mateIn('k7/2Q5/1K6/8/8/8/8/8 w - - 0 1', 1).keys.includes('c7b7'));
  // Back rank: Rxd8# at once; with a knight on f8 in the way, no mate in 1.
  assert.deepEqual(CM.mateIn('3r2k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1', 1).keys, ['d1d8']);
  assert.equal(CM.mateIn('5nk1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1', 1).n, 0, 'the knight is in the way');
  assert.equal(CM.mateIn('6k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1', 1).n, 1);
  assert.equal(CM.pattern('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d8'), 'back');
  assert.equal(CM.pattern('6rk/6pp/8/6N1/8/8/8/6K1 w - - 0 1', 'g5f7'), 'smother');
  assert.equal(CM.pattern('8/P7/8/8/8/8/1R6/k1K5 w - - 0 1', 'a7a8q'), 'promo');
  assert.equal(CM.pattern('6k1/5ppp/8/8/8/8/5PPP/3R2K1 w - - 0 1', 'd1d2'), null, 'not a mate');
  // Threat: after a pass, White mates in 1 (Qxf7#) — so Black to move is under threat.
  const t = 'r1bqkb1r/pppp1ppp/2n2n2/4p2Q/2B1P3/8/PPPP1PPP/RNB1K1NR b KQkq - 4 4';
  assert.equal(CM.threat(t, 1), 1);
  assert.equal(CM.pass('4k3/8/8/8/8/8/8/R3K2R b - - 0 1').split(' ')[1], 'w');
  assert.equal(CM.pass('4k3/8/8/8/8/8/8/4r1K1 w - - 0 1'), null, 'the waiting side would be in check');
  assert.equal(CM.tokenOf('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1g1'), 'O-O');
  assert.equal(CM.tokenOf('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1', 'e1h1'), 'O-O');
});

test('chess puzzles: ids, groups, tiers, sources, legal positions', () => {
  const ids = new Set();
  LIST.forEach((p) => {
    assert.ok(!ids.has(p.id), 'unique id ' + p.id); ids.add(p.id);
    assert.ok(CP.GROUPS.some((g) => g.id === p.g), p.id + ' group');
    assert.ok(['e', 'm', 'h'].includes(p.tier), p.id + ' tier');
    assert.ok(p.src === 'gen' || p.src === 'li', p.id + ' source');
    const g = C.create(p.fen);
    assert.equal(g.result, null, p.id + ' not over');
    const q = pos(p.fen);
    assert.ok(!C.attacked(q.b, q.king[(q.turn ^ 8) >> 3], q.turn), p.id + ' the side not to move is not in check');
    assert.equal(C.fen(q), p.fen, p.id + ' FEN is in our own form');
  });
  assert.ok(LIST.length >= 200 && LIST.length <= 400, 'a few hundred puzzles: ' + LIST.length);
  CP.GROUPS.forEach((g) => assert.ok(LIST.filter((p) => p.g === g.id).length >= 25, g.id + ' has puzzles'));
  assert.ok(LIST.filter((p) => p.src === 'gen').length >= 50, 'our own puzzles');
  assert.ok(LIST.some((p) => CP.side(p) === 'b') && LIST.some((p) => CP.side(p) === 'w'), 'both colours to move');
});

test('chess puzzles: Mate in 1 is a mix: each pattern proved, at most 4 of one, none twice in a row', () => {
  const m1 = LIST.filter((p) => p.g === 'm1'), count = {};
  m1.forEach((p) => {
    assert.ok(CP.PATTERNS[p.pat], p.id + ' pattern name');
    assert.equal(CM.pattern(p.fen, Object.keys(p.ok)[0]), p.pat, p.id + ' pattern');
    count[p.pat] = (count[p.pat] || 0) + 1;
  });
  Object.entries(count).forEach(([k, n]) => assert.ok(n <= 4, k + ' ' + n));
  assert.ok(Object.keys(count).length >= 10, 'at least 10 patterns: ' + Object.keys(count).length);
  for (let i = 1; i < m1.length; i++) assert.notEqual(m1[i].pat, m1[i - 1].pat, m1[i].id + ' after ' + m1[i - 1].id);
});

// Attacker node with r moves left: every stored move mates within r; full nodes hold every such move; each stored
// reply is the one that holds out longest (ties: the first in move order).
function proveNode(s, id, fen, node, r, full) {
  const p = pos(fen), keys = s.keys(p, r).map(C.token).sort(), got = Object.keys(node);
  if (full) assert.deepEqual(got.slice().sort(), keys, id + ' accepted moves at ' + fen);
  else got.forEach((k) => assert.ok(keys.includes(k), id + ' ' + k + ' mates within ' + r));
  got.forEach((k) => {
    const v = node[k], after = CM.play(fen, [k]);
    if (v === 0) { assert.ok(CM.mated(after), id + ' ' + k + ' mates now'); return; }
    const h = s.hold(pos(after), r - 1);
    assert.ok(h.len > 0, id + ' ' + k + ' still lost');
    assert.equal(v[0], C.token(h.m), id + ' ' + k + ': stored reply holds out longest');
    proveNode(s, id, CM.play(after, [v[0]]), v[1], r - 1, full);
  });
}

test('chess puzzles: every mate is a forced mate in exactly n, with the stored accepted moves and replies', () => {
  LIST.filter((p) => p.g !== 'def').forEach((p) => {
    const s = S(), p0 = pos(p.fen);
    assert.equal(p.g, p.n === 1 ? 'm1' : p.n === 2 ? 'm2' : p.n === 3 ? 'm3' : 'm45', p.id + ' group by length');
    if (p.n > 1) assert.equal(s.len(p0, p.n - 1), 0, p.id + ': no shorter mate');
    assert.ok(s.attack(p0, p.n), p.id + ': mate in ' + p.n);
    const keys = s.keys(p0, p.n).map(C.token).sort();
    assert.deepEqual(Object.keys(p.ok).sort(), keys, p.id + ': key moves');
    assert.ok(keys.length <= 2 && keys.every((k) => k.slice(0, 4) === keys[0].slice(0, 4)), p.id + ': one key move');
    proveNode(s, p.id, p.fen, p.ok, p.n, !p.part);
  });
});

test('chess puzzles: stop the mate: they threaten mate, only the stored moves stop it, each reply is legal', () => {
  LIST.filter((p) => p.g === 'def').forEach((p) => {
    const k = p.k || 1;
    assert.ok(!C.inCheck(pos(p.fen)), p.id + ' not in check');
    assert.ok(CM.threat(p.fen, k) > 0, p.id + ' a threat');
    const safe = C.legal(pos(p.fen)).map(C.token).filter((tk) => !S().len(pos(CM.play(p.fen, [tk])), k));
    assert.deepEqual(safe.sort(), Object.keys(p.ok).sort(), p.id + ' the safe moves');
    Object.keys(p.ok).forEach((m) => assert.doesNotThrow(() => CM.play(p.fen, [m, p.ok[m]]), p.id + ' reply legal'));
  });
});

test('chess puzzles: play a mate in 2: good move, reply, mate, stars', () => {
  const pz = LIST.find((p) => p.g === 'm2');
  const line = CP.line(pz), s = CP.start(pz);
  assert.equal(s.left, 2);
  const r0 = CP.play(s, line[0]);
  assert.ok(r0.good && !r0.solved);
  assert.equal(r0.reply, line[1]);
  CP.reply(s, r0.reply);
  const r2 = CP.play(s, line[2]);
  assert.ok(r2.good && r2.solved);
  assert.equal(s.g.result.reason, 'checkmate');
  assert.equal(CP.stars(s), 3);
});

test('chess puzzles: wrong move, back, hint, retry keeps stars, show answer after 3', () => {
  const pz = LIST.find((p) => p.g === 'm2');
  let s = CP.start(pz);
  const keys = Object.keys(pz.ok), bad = C.legal(pos(pz.fen)).map(C.token).find((t) => !keys.includes(t));
  const r = CP.play(s, bad);
  assert.equal(r.good, false);
  CP.back(s, 0);
  assert.equal(s.g.moves.length, 0);
  assert.equal(CP.stars(s), 2);
  const h = CP.hint(s), q = CP.squares(s.g, keys[0]);
  assert.deepEqual([h.f, h.t, h.level], [q.f, -1, 1]);
  assert.equal(CP.stars(s), 1);
  assert.equal(CP.hint(s).t, CP.squares(s.g, CP.line(pz)[0]).t);
  s = CP.retry(s);
  assert.equal(CP.stars(s), 1, 'retry keeps what was used');
  CP.play(s, bad); CP.back(s, 0); CP.play(s, bad); CP.back(s, 0);
  assert.ok(CP.canShow(s));
  assert.deepEqual(CP.answer(s), CP.line(pz));
  assert.equal(CP.stars(s), 0);
  assert.equal(CP.play(s, 'a1a1').ok, false, 'illegal');
});

test('chess puzzles: a stop-the-mate puzzle is solved by a safe move, then their reply; Black puzzles play Black', () => {
  const pz = LIST.find((p) => p.g === 'def');
  const s = CP.start(pz), k = Object.keys(pz.ok)[0];
  const r = CP.play(s, k);
  assert.ok(r.good && r.solved);
  assert.equal(r.reply, pz.ok[k]);
  CP.reply(s, r.reply);
  assert.ok(s.done);
  const pb = LIST.find((p) => p.g === 'm1' && CP.side(p) === 'b');
  assert.match(CP.goal(pb), /^Black to move\. Mate in 1\./);
  const sb = CP.start(pb);
  assert.ok(CP.play(sb, Object.keys(pb.ok)[0]).solved);
});

test('chess puzzles: daily is fixed by date, never a mate in 1, easier on Monday; save, streak, totals, next', () => {
  const a = CP.daily(LIST, new Date(2027, 0, 4)), b = CP.daily(LIST, new Date(2027, 0, 4, 20));
  assert.equal(a.id, b.id);
  for (let i = 0; i < 60; i++) {
    const d = new Date(2027, 0, 1 + i), p = CP.daily(LIST, d);
    assert.notEqual(p.g, 'm1');
    if (d.getDay() === 1) assert.equal(p.tier, 'e');
    if (d.getDay() === 6) assert.equal(p.tier, 'h');
  }
  const sv = CP.clean({ best: { 'm1-1': 2, bogus: 3, 'm2-1': 9 }, streak: 'x' }, Object.fromEntries(LIST.map((p) => [p.id, 1])));
  assert.deepEqual(sv.best, { 'm1-1': 2 });
  CP.solve(sv, 'm1-1', 1); assert.equal(sv.best['m1-1'], 2, 'best kept');
  CP.solve(sv, 'm1-1', 3); assert.equal(sv.best['m1-1'], 3);
  CP.solve(sv, 'm2-1', 2, '2027-01-04', '2027-01-03'); assert.equal(sv.streak, 1);
  CP.solve(sv, 'm2-2', 2, '2027-01-05', '2027-01-04'); assert.equal(sv.streak, 2);
  CP.solve(sv, 'm2-3', 2, '2027-01-07', '2027-01-06'); assert.equal(sv.streak, 1);
  assert.equal(sv.bestStreak, 2);
  assert.equal(CP.streakNow(sv, '2027-01-09', '2027-01-08'), 0);
  const t = CP.totals(sv, LIST);
  assert.equal(t.solved, 4); assert.equal(t.by.m2.done, 3);
  assert.equal(CP.next(LIST, LIST.find((p) => p.id === 'm2-1'), sv).id, 'm2-4');
});
