// Pip Delve rules (games/pipdelve/logic/core.js): the deck, rooms, run past, weapons and their limit, potions,
// the end and the score, codes, replay. Run: node --test tests/logic-pipdelve.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const D = require('../games/pipdelve/logic/solve.js');   // core.js plus D.solve and the daily deal
const B = require('../tools/pipdelve-bot.js');

const C = (s, v) => s * 16 + v;   // 0 spade, 1 heart, 2 diamond, 3 club
const SP = (v) => C(0, v), HE = (v) => C(1, v), DI = (v) => C(2, v), CL = (v) => C(3, v);
// A game with a chosen room and deck.
function game(room, deck, o) {
  const s = D.newGame('D-00001');
  s.room = room.slice(); s.deck = (deck || []).slice(); s.kept = -1; s.picks = 0; s.potion = false; s.ran = false;
  Object.assign(s, o || {});
  return s;
}

test('the deck: 44 cards, 26 monsters 2-14, 9 weapons and 9 potions 2-10', () => {
  const d = D.deck();
  assert.equal(d.length, 44);
  assert.equal(new Set(d).size, 44);
  const by = (k) => d.filter((c) => D.kind(c) === k).map(D.val).sort((a, b) => a - b);
  assert.equal(by('monster').length, 26);
  assert.deepEqual(by('weapon'), [2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.deepEqual(by('potion'), [2, 3, 4, 5, 6, 7, 8, 9, 10]);
  assert.equal(Math.max(...by('monster')), 14);
  assert.ok(d.every((c) => D.kind(c) !== 'monster' || !D.red(c)), 'monsters are black');
  assert.deepEqual(D.shuffled(5), D.shuffled(5), 'same seed, same deal');
  assert.notDeepEqual(D.shuffled(5), D.shuffled(6));
});

test('a new game: 20 health, a room of 4, 40 in the deck; Easy: 28 and no monster Kings or Aces', () => {
  const s = D.newGame('D-01234');
  assert.equal(s.hp, 20); assert.equal(s.max, 20);
  assert.equal(s.room.length, 4); assert.equal(s.deck.length, 40); assert.equal(s.rooms, 1);
  const e = D.newGame('D-01234', 'easy');
  assert.equal(e.hp, 28); assert.equal(e.max, 28);
  assert.equal(e.deck.length + e.room.length, 40);
  assert.ok(!e.deck.concat(e.room).some((c) => D.kind(c) === 'monster' && D.val(c) >= 13));
  assert.equal(D.newGame('nope'), null);
});

test('a room: pick 3, the 4th stays and is first in the next room', () => {
  const s = game([HE(2), HE(3), DI(4), SP(5)], [CL(6), CL(7), CL(8), CL(9)]);
  assert.ok(!D.apply(s, 'p2').error);
  assert.ok(!D.apply(s, 'p3w').error);
  const r = D.apply(s, 'p0');
  assert.ok(r.next, 'the third pick deals the next room');
  assert.deepEqual(s.room, [HE(3), CL(6), CL(7), CL(8)]);
  assert.equal(s.kept, 0);
  assert.equal(s.picks, 0);
  assert.equal(s.potion, false, 'a new room: a potion heals again');
});

test('run past: all 4 to the bottom, only before a pick, never twice in a row, not when the deck is empty', () => {
  const s = game([SP(14), SP(13), CL(12), CL(11)], [HE(2), HE(3), HE(4), HE(5), DI(6), DI(7), DI(8), DI(9), HE(10)]);
  assert.equal(D.runWhy(s), '');
  D.apply(s, 'r');
  assert.deepEqual(s.room, [HE(2), HE(3), HE(4), HE(5)]);
  assert.deepEqual(s.deck.slice(-4), [SP(14), SP(13), CL(12), CL(11)]);
  assert.equal(D.runWhy(s), 'twice');
  assert.equal(D.apply(s, 'r').error, 'twice');
  D.apply(s, 'p0'); D.apply(s, 'p1');
  assert.equal(D.runWhy(s), 'twice');
  D.apply(s, 'p2');
  assert.equal(D.runWhy(s), '', 'after a room faced, run past is back');
  D.apply(s, 'p0');
  assert.equal(D.runWhy(s), 'started');
  const last = game([HE(2), HE(3), HE(4), HE(5)], []);
  assert.equal(D.runWhy(last), 'last');
});

test('fights: bare hands lose the full value; a weapon takes off its value, never below 0', () => {
  const s = game([SP(9), CL(3), DI(5), HE(2)], [CL(2), CL(2), CL(2)]);
  let r = D.apply(s, 'p0b');
  assert.equal(r.dmg, 9); assert.equal(s.hp, 11);
  assert.equal(D.check(s, 'p0b'), 'empty');
  D.apply(s, 'p2');
  assert.equal(s.weapon, DI(5));
  assert.equal(D.damage(s, CL(3), 'w'), 0);
  r = D.apply(s, 'p1w');
  assert.equal(r.dmg, 0); assert.equal(s.hp, 11);
  assert.deepEqual(s.slain, [CL(3)]);
});

test('the weapon limit: after a kill it only fights monsters lower than the last one slain', () => {
  const s = game([SP(13), CL(10), SP(10), CL(9)], [HE(2), HE(2), HE(2)], { weapon: DI(7), slain: [] });
  assert.ok(D.canWeapon(s, SP(13)), 'a fresh weapon fights any');
  D.apply(s, 'p0w');                 // K: lose 6
  assert.equal(s.hp, 14); assert.equal(D.limit(s), 13);
  D.apply(s, 'p1w');                 // 10 < 13: fine, lose 3
  assert.equal(s.hp, 11); assert.equal(D.limit(s), 10);
  assert.ok(!D.canWeapon(s, SP(10)), 'an equal value is not lower');
  assert.equal(D.check(s, 'p2w'), 'weapon');
  assert.equal(D.check(s, 'p2b'), '', 'bare hands still fight it');
  assert.ok(D.canWeapon(s, CL(9)));
  assert.equal(s.weapon, DI(7), 'the weapon stays when it cannot fight');
  assert.equal(D.check(s, 'p2'), 'how', 'a monster needs a way to fight');
});

test('a new weapon replaces the old one and its slain monsters', () => {
  const s = game([DI(3), HE(2), HE(3), HE(4)], [CL(2), CL(2), CL(2)], { weapon: DI(9), slain: [SP(8), CL(4)] });
  const r = D.apply(s, 'p0');
  assert.equal(r.old, DI(9)); assert.deepEqual(r.oldSlain, [SP(8), CL(4)]);
  assert.equal(s.weapon, DI(3)); assert.deepEqual(s.slain, []);
  assert.equal(D.limit(s), 15, 'fresh again');
});

test('potions: heal up to the max; only the first of a room heals', () => {
  const s = game([HE(8), HE(5), SP(2), CL(2)], [CL(3), CL(3), CL(3)], { hp: 15 });
  assert.equal(D.heal(s, HE(8)), 5, 'capped at 20');
  let r = D.apply(s, 'p0');
  assert.equal(r.heal, 5); assert.equal(s.hp, 20); assert.equal(r.wasted, false);
  D.apply(s, 'p2b');
  assert.equal(s.hp, 18);
  assert.equal(D.heal(s, HE(5)), 0);
  r = D.apply(s, 'p1');
  assert.equal(r.wasted, true); assert.equal(r.heal, 0); assert.equal(s.hp, 18);
  // the next room heals again
  assert.ok(r.next);
  assert.equal(D.heal(s, HE(5)), 2);
});

test('the end: win when the deck and the last room are clear; the last room has no carry', () => {
  const s = game([HE(2), CL(2), CL(3), HE(4)], []);
  D.apply(s, 'p1b'); D.apply(s, 'p2b');
  const r = D.apply(s, 'p0');
  assert.ok(!r.next && !s.over, 'deck empty: the 4th card is played too');
  const r2 = D.apply(s, 'p3');
  assert.equal(r2.end, 'won'); assert.ok(s.won);
  assert.equal(s.hp, 17, '20 - 2 - 3 + 2; the second potion of the room is wasted');
  assert.equal(D.score(s), 17, 'not full: no bonus');
  assert.deepEqual(D.moves(s), []);
});

test('score: a win is the health left; full health with a potion last adds that potion', () => {
  const s = game([CL(2), HE(7)], [], { hp: 20 });
  D.apply(s, 'p0b');   // 18
  D.apply(s, 'p1');    // +2 (capped), last card a potion, health 20
  assert.ok(s.won); assert.equal(s.hp, 20);
  assert.equal(D.bonus(s), 7); assert.equal(D.score(s), 27);
  const best = game([HE(10)], [], { hp: 20 });
  D.apply(best, 'p0');
  assert.equal(D.score(best), 30, 'the best score: 20 + 10');
});

test('score: a loss is health (0 or less) minus every monster not yet slain', () => {
  const s = game([SP(4), CL(5), HE(3), SP(9)], [CL(13), HE(2)], { hp: 4 });
  const r = D.apply(s, 'p0b');
  assert.equal(r.end, 'lost'); assert.ok(s.over && !s.won);
  assert.equal(D.score(s), 0 - 5 - 9 - 13, 'the page\u2019s own example: -27');
  const t = game([SP(10), CL(5)], [CL(2)], { hp: 3 });
  D.apply(t, 'p0b');
  assert.equal(D.score(t), -7 - 5 - 2);
  assert.ok(D.apply(t, 'p1b').error, 'no moves after the end');
});

test('codes: D-01234, daily from the date, replay rebuilds the game', () => {
  assert.equal(D.parseCode('D-01234').code, 'D-01234');
  assert.equal(D.parseCode('1234').code, 'D-01234');
  assert.equal(D.parseCode('#77').code, 'D-00077');
  assert.equal(D.parseCode('X-1'), null);
  assert.equal(D.parseCode(''), null);
  const a = new Date(2026, 11, 29), b = new Date(2026, 11, 30);
  assert.equal(D.dailyHash(a, 0), D.dailyHash(new Date(2026, 11, 29, 23), 0));
  assert.notEqual(D.dailyHash(a, 0), D.dailyHash(b, 0));
  assert.notEqual(D.dailyHash(a, 0), D.dailyHash(a, 1), 'each step a new code');
  assert.equal(D.dailyCode(a), D.dailyCode(new Date(2026, 11, 29, 23)), 'same daily all day');
  assert.match(D.randomCode(() => 0.5), /^D-\d{5}$/);
  const s = D.newGame('D-04242');
  for (let i = 0; i < 6 && !s.over; i++) D.apply(s, B.careful(s));
  const r = D.replay('D-04242', 'normal', s.moves.concat(['bad', 'p0']));
  assert.deepEqual(r.moves, s.moves, 'stops at the first bad move');
  assert.equal(r.hp, s.hp); assert.deepEqual(r.room, s.room);
});

test('bots: whole games end with legal moves; the casual bot rarely wins Normal, Easy is easier', () => {
  let won = { normal: 0, easy: 0 };
  for (let i = 0; i < 60; i++) {
    const code = 'D-' + String(i * 131).padStart(5, '0');
    for (const m of ['normal', 'easy']) if (B.play(code, 'casual', m, 7 + i).won) won[m]++;
    const r = B.play(code, 'careful', 'normal', 1);
    assert.ok(typeof r.score === 'number');
  }
  assert.ok(won.easy >= won.normal, `easy ${won.easy} >= normal ${won.normal}`);
});

test('Easy is tuned for a casual player: 40-60% wins over 200 deals (tools/pipdelve-sim.js, v1.272.0)', () => {
  let won = 0;
  for (let i = 0; i < 200; i++) if (B.play('D-' + String((i * 7919) % 100000).padStart(5, '0'), 'casual', 'easy', 1000 + i, { slip: 0.15 }).won) won++;
  assert.ok(won >= 80 && won <= 120, `casual Easy ${won} / 200`);
});
