// Chinese Chess puzzles: every shipped puzzle is proved again with our own solver (games/xiangqi/xiangqi-mate.js),
// plus the puzzle rules (games/xiangqi/xiangqi-puzzle.js): moves, wrong moves, hints, stars, the daily, the save.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const X = require('../games/xiangqi/xiangqi-mate.js');
const XP = require('../games/xiangqi/xiangqi-puzzle.js');
const LIST = require('../games/xiangqi/data/puzzles.js');
const P = X._p;

const pos = (fen) => { const g = X.parse(fen); return P.position(g.board, g.turn); };
const str = (m) => X.sqName(m & 127) + X.sqName(m >> 7);
const S = () => new X.MateSearch();

test('xiangqi puzzles: ids, groups, tiers, legal positions, Red to move', () => {
  const ids = new Set();
  LIST.forEach((p) => {
    assert.ok(!ids.has(p.id), 'unique id ' + p.id); ids.add(p.id);
    assert.ok(XP.GROUPS.some((g) => g.id === p.g), p.id + ' group');
    assert.ok('emh'.includes(p.tier) && p.tier.length === 1, p.id + ' tier');
    const g = X.parse(p.fen);
    assert.equal(g.turn, 'r', p.id + ' Red to move');
    assert.ok(XP.valid(g.board, 'r'), p.id + ' legal position');
    assert.ok(p.src === 'gen' || p.src === 'wk' || (p.src && p.src.book && p.src.year), p.id + ' source');
  });
  assert.ok(LIST.length >= 120, 'at least 120 puzzles');
  assert.ok(LIST.filter((p) => p.stale).length <= 3, 'at most 3 stalemate wins');
});

// Attacker node with r moves left: every stored move mates within r; full nodes hold every such move; each stored
// reply is the one that holds out longest (ties: the first in move order).
function proveNode(s, id, fen, node, r, full) {
  const p = pos(fen);
  const keys = s.keys(p, r).map(str).sort();
  const got = Object.keys(node);
  if (full) assert.deepEqual(got.slice().sort(), keys, id + ' accepted moves at ' + fen);
  else got.forEach((k) => assert.ok(keys.includes(k), id + ' ' + k + ' mates within ' + r));
  got.forEach((k) => {
    const v = node[k], after = X.playMoves(fen, [k]);
    const st = X.create(after);
    if (v === 0) { assert.equal(X.allMoves(st.board, 'b').length, 0, id + ' ' + k + ' mates now'); return; }
    const h = s.hold(pos(after), r - 1);
    assert.ok(h.len > 0, id + ' ' + k + ' still lost');
    assert.equal(v[0], str(h.m), id + ' ' + k + ': stored reply holds out longest');
    proveNode(s, id, X.playMoves(after, [v[0]]), v[1], r - 1, full);
  });
}

test('xiangqi puzzles: every mate is a forced mate in exactly n, with the stored accepted moves and replies', () => {
  LIST.filter((p) => p.g !== 'def').forEach((p) => {
    const s = S(), p0 = pos(p.fen);
    if (p.n > 1) assert.equal(s.len(p0, p.n - 1), 0, p.id + ': no shorter mate');
    assert.ok(s.attack(p0, p.n), p.id + ': mate in ' + p.n);
    const keys = s.keys(p0, p.n).map(str).sort();
    assert.deepEqual(Object.keys(p.ok).sort(), keys, p.id + ': key moves');
    assert.ok(keys.length <= 2 && (keys.length < 2 || keys[0].slice(0, 2) === keys[1].slice(0, 2)), p.id + ': one key move');
    proveNode(s, p.id, p.fen, p.ok, p.n, !p.part);
  });
});

// Same caps as tools/xiangqi-puzzles.js (M1_CAP, M1_PIECE): Mate in 1 must not be mostly one kind of mate.
test('xiangqi puzzles: mate in 1 mixes mating pieces and patterns, no near-copies', () => {
  const m1 = LIST.filter((p) => p.g === 'm1'), pat = {}, piece = {}, seen = new Set();
  m1.forEach((p) => {
    const key = Object.keys(p.ok)[0], k = X.matePattern(p.fen, key);
    pat[k] = (pat[k] || 0) + 1; piece[k[0]] = (piece[k[0]] || 0) + 1;
    assert.ok(!seen.has(k + key), p.id + ': same pattern and key move as another (' + k + ' ' + key + ')');
    seen.add(k + key);
  });
  assert.ok(m1.length >= 30, 'at least 30 mate in 1');
  Object.keys(pat).forEach((k) => assert.ok(pat[k] <= 4, k + ': ' + pat[k] + ' puzzles, at most 4'));
  Object.keys(piece).forEach((k) => assert.ok(piece[k] <= Math.ceil(m1.length / 4), k + ' mates ' + piece[k] + ' of ' + m1.length));
  'RNCP'.split('').forEach((k) => assert.ok((piece[k] || 0) >= 4, k + ' mates at least 4'));
  assert.ok(Object.keys(pat).filter((k) => /disc|double/.test(k)).length >= 2, 'combos: discovered or double checks');
  assert.ok(Object.keys(pat).length >= 8, 'at least 8 patterns');
  // The first 8 tiles show at least 3 mating pieces.
  assert.ok(new Set(m1.slice(0, 8).map((p) => X.matePattern(p.fen, Object.keys(p.ok)[0])[0])).size >= 3, 'first tiles mixed');
});
test('xiangqi puzzles: matePattern names the mate', () => {
  assert.equal(X.matePattern('2C2k3/3Ran3/3ab4/4c4/4R4/8p/9/1r2B4/4Nr3/3AKA3 w', 'd8d9'), 'R-file-double');
  assert.equal(X.matePattern('2C2k3/4R4/2N6/P8/9/9/9/9/4A4/1r1AK1c2 w', 'c7d9'), 'N-jump-disc');
  assert.equal(X.matePattern('r1bak1nR1/4a4/2n6/p1C1p4/6b1r/9/P1P3P2/N3C4/9/1RBAKAB1c w', 'h9g9'), 'R-rank');
});

test('xiangqi puzzles: defend: they threaten mate, only the stored moves stop it, each reply is legal', () => {
  LIST.filter((p) => p.g === 'def').forEach((p) => {
    const g = X.parse(p.fen), k = p.k || 1;
    assert.ok(!X.inCheck(g.board, 'r'), p.id + ' not in check');
    assert.ok(X.mateThreat(p.fen, k) > 0, p.id + ' a threat');
    const safe = X.allMoves(g.board, 'r').filter((m) => !S().len(pos(X.playMoves(p.fen, [XP.str(m[0], m[1])])), k)).map((m) => XP.str(m[0], m[1]));
    assert.deepEqual(safe.sort(), Object.keys(p.ok).sort(), p.id + ' the safe moves');
    Object.keys(p.ok).forEach((m) => assert.doesNotThrow(() => X.playMoves(p.fen, [m, p.ok[m]]), p.id + ' reply legal'));
  });
});

test('xiangqi puzzles: play a mate in 2: good move, reply, mate, stars', () => {
  const pz = LIST.find((p) => p.g === 'm2' && !p.part);
  const line = XP.line(pz);
  let s = XP.start(pz);
  assert.equal(s.left, 2);
  const m0 = XP.mv(line[0]), r0 = XP.play(s, m0[0], m0[1]);
  assert.ok(r0.good && !r0.solved);
  assert.deepEqual(r0.reply, XP.mv(line[1]));
  XP.reply(s, r0.reply);
  const m2 = XP.mv(line[2]), r2 = XP.play(s, m2[0], m2[1]);
  assert.ok(r2.good && r2.solved);
  assert.equal(XP.stars(s), 3);
});

test('xiangqi puzzles: wrong move, back, hint, retry keeps stars, show answer after 3', () => {
  const pz = LIST.find((p) => p.g === 'm2' && !p.part);
  let s = XP.start(pz);
  const g = X.parse(pz.fen), keys = Object.keys(pz.ok);
  const bad = X.allMoves(g.board, 'r').find((m) => !keys.includes(XP.str(m[0], m[1])));
  const r = XP.play(s, bad[0], bad[1]);
  assert.equal(r.good, false);
  XP.back(s, 0);
  assert.equal(s.st.moves.length, 0);
  assert.equal(XP.stars(s), 2);
  const h = XP.hint(s);
  assert.deepEqual([h.f, h.t, h.level], [XP.mv(keys[0])[0], -1, 1]);
  assert.equal(XP.stars(s), 1);
  assert.equal(XP.hint(s).t, XP.mv(XP.line(pz)[0])[1]);
  s = XP.retry(s);
  assert.equal(XP.stars(s), 1, 'retry keeps what was used');
  XP.play(s, bad[0], bad[1]); XP.back(s, 0); XP.play(s, bad[0], bad[1]); XP.back(s, 0);
  assert.ok(XP.canShow(s));
  assert.deepEqual(XP.answer(s), XP.line(pz));
  assert.equal(XP.stars(s), 0);
  assert.equal(XP.play(s, 0, 0).ok, false, 'illegal');
});

test('xiangqi puzzles: a defend puzzle is solved by a safe move, then their reply', () => {
  const pz = LIST.find((p) => p.g === 'def');
  const s = XP.start(pz), k = Object.keys(pz.ok)[0], m = XP.mv(k);
  const r = XP.play(s, m[0], m[1]);
  assert.ok(r.good && r.solved);
  assert.deepEqual(r.reply, XP.mv(pz.ok[k]));
  XP.reply(s, r.reply);
  assert.ok(s.done);
});

test('xiangqi puzzles: daily is fixed by date, never a mate in 1, easier on Monday; save, streak, totals, next', () => {
  const d1 = new Date(2027, 0, 4), a = XP.daily(LIST, d1), b = XP.daily(LIST, new Date(2027, 0, 4, 20));
  assert.equal(a.id, b.id);
  for (let i = 0; i < 60; i++) {
    const d = new Date(2027, 0, 1 + i), p = XP.daily(LIST, d);
    assert.notEqual(p.g, 'm1');
    if (d.getDay() === 1) assert.equal(p.tier, 'e');
    if (d.getDay() === 6) assert.equal(p.tier, 'h');
  }
  let sv = XP.clean({ best: { 'm1-1': 2, bogus: 3, 'm2-1': 9 }, streak: 'x' }, Object.fromEntries(LIST.map((p) => [p.id, 1])));
  assert.deepEqual(sv.best, { 'm1-1': 2 });
  XP.solve(sv, 'm1-1', 1); assert.equal(sv.best['m1-1'], 2, 'best kept');
  XP.solve(sv, 'm1-1', 3); assert.equal(sv.best['m1-1'], 3);
  XP.solve(sv, 'm2-1', 2, '2027-01-04', '2027-01-03'); assert.equal(sv.streak, 1);
  XP.solve(sv, 'm2-2', 2, '2027-01-05', '2027-01-04'); assert.equal(sv.streak, 2);
  XP.solve(sv, 'm2-3', 2, '2027-01-07', '2027-01-06'); assert.equal(sv.streak, 1);
  assert.equal(sv.bestStreak, 2);
  assert.equal(XP.streakNow(sv, '2027-01-09', '2027-01-08'), 0);
  const t = XP.totals(sv, LIST);
  assert.equal(t.solved, 4); assert.equal(t.by.m2.done, 3);
  assert.equal(XP.next(LIST, LIST.find((p) => p.id === 'm2-1'), sv).id, 'm2-4');
});
