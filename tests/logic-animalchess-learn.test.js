// Animal Chess "Learn to play": the set position plays through every step with the real rules and ends in a den win.
// Run: node --test tests/logic-animalchess-learn.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const A = require('../games/animalchess/animalchess.js');
const L = require('../games/animalchess/animalchess-learn-steps.js');

test('learn: 4-8 steps, short words, a key of its own', () => {
  assert.ok(L.STEPS.length >= 4 && L.STEPS.length <= 8, 'steps: ' + L.STEPS.length);
  assert.equal(L.KEY, 'og.animalchess.learn.v1');
  for (const s of L.STEPS) {
    for (const sentence of s.say.split(/[.!?]\s*/).filter(Boolean)) assert.ok(sentence.split(/\s+/).length <= 10, 'at most 10 words: ' + sentence);
    assert.equal([s.next, s.pick != null, !!s.move].filter(Boolean).length, 1, 'one thing to do: ' + s.say);
  }
  assert.equal(L.END.title, 'You\u2019re ready!');
});

test('learn: every step can be done with the real rules, and the last one wins in the den', () => {
  const st = A.create(L.FEN);
  assert.equal(st.turn, 'r');
  let sel = -1;
  L.STEPS.forEach((s, k) => {
    const n0 = st.moves.length;
    assert.ok(!st.result, 'no result before step ' + (k + 1));
    assert.ok(!L.done(s, st, sel, n0), 'step ' + (k + 1) + ' is not done before the tap');
    if (s.next) { assert.ok(s.ring >= 0 && s.ring < 63); return; }
    if (s.pick != null) {
      assert.equal(L.ring(s, sel), s.pick);
      assert.ok(A.targets(st, s.pick).length > 0, 'the picked animal can move');
      sel = s.pick;
      assert.ok(L.done(s, st, sel, n0));
      return;
    }
    const [f, t] = s.move;
    if (sel !== f) { assert.equal(L.ring(s, sel), f, 'ring on the animal first'); sel = f; }
    assert.equal(L.ring(s, sel), t, 'then on where it goes');
    assert.ok(A.targets(st, f).includes(t), 'step ' + (k + 1) + ': a legal move');
    const r = A.move(st, f, t);
    sel = -1;
    assert.ok(r, 'step ' + (k + 1) + ' plays');
    assert.ok(L.done(s, st, sel, n0), 'step ' + (k + 1) + ' is done');
    if (k === 3) assert.equal(r.taken, 'c', 'the Dog takes the Cat');
    if (k === 4) assert.ok(r.jump, 'the Lion jumps the water');
    if (k === 5) assert.equal(r.taken, 't', 'the Cat takes the Tiger in the trap');
    if (k === 2) assert.ok(A.water(t), 'the Rat is in the water');
    const rep = L.reply(k);
    if (k < L.STEPS.length - 1) {
      assert.ok(rep, 'Blue has a set answer after step ' + (k + 1));
      assert.ok(A.targets(st, rep[0]).includes(rep[1]), 'Blue\u2019s answer is legal');
      A.move(st, rep[0], rep[1]);
      assert.ok(!st.result, 'Blue\u2019s answer ends nothing');
    } else assert.equal(rep, null);
  });
  assert.deepEqual(st.result, { winner: 'r', reason: 'den' });
});

test('learn: the trap step is a real trap (the Tiger has rank 0 there)', () => {
  assert.equal(A.trapOf(58), 'r');
  const st = A.create('6e/7/7/7/7/7/7/7/1Ct4 r');
  assert.ok(A.canTake(st.board, 57, 58, st.opts), 'a Cat takes a Tiger in the Red trap');
  const st2 = A.create('6e/7/7/7/7/7/7/1Ct4/7 r');
  assert.ok(!A.canTake(st2.board, 50, 51, st2.opts), 'and not off the trap');
});
