// Hidden Sums: Learn to play steps (games/hidden/hidden-learn-steps.js). Plays the guided lesson through every
// step with the pure logic. Run: node --test tests/logic-hidden-learn.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../games/hidden/hidden.js');
const L = require('../games/hidden/hidden-learn-steps.js');

test('learn: 4-8 steps, each short with one thing to do, Step N of M', () => {
  assert.ok(L.STEPS.length >= 4 && L.STEPS.length <= 8, L.STEPS.length);
  L.STEPS.forEach((s, i) => {
    assert.ok(s.say.length <= 60, s.say);
    s.say.split(/(?<=[.?!])\s+/).forEach((sen) => assert.ok(sen.split(/\s+/).length <= 10, 'sentence over 10 words: ' + sen));
    assert.ok(!!s.next !== !!s.box, 'a step is either Next or one box');
    assert.equal(L.count(i), `Step ${i + 1} of ${L.STEPS.length}`);
  });
  assert.equal(L.KEY, 'og.hidden.learn.v1');
  assert.match(L.END.title, /ready/);
});

test('learn: the lesson sums are real long sums, with only the lesson boxes hidden', () => {
  const d = L.puzzle('D'), m = L.puzzle('M');
  assert.equal(d.layout.work.q, 21);
  assert.equal(d.layout.work.r, 0);
  assert.equal(m.layout.work.S, 69);
  for (const p of [d, m]) {
    const boxes = H.boxes(p).map((c) => c.key).sort();
    const asked = L.STEPS.filter((s) => s.mode === p.mode && s.box).map((s) => s.box).sort();
    assert.deepEqual(boxes, asked, p.mode + ': every box is a step, every step a box');
    assert.equal(H.stepHint(p, {}) !== null, true, 'hints work on a lesson sum');
  }
});

test('learn: play the guided lesson through every step to the end', () => {
  const grids = { D: {}, M: {} }, puz = { D: L.puzzle('D'), M: L.puzzle('M') };
  let i = 0;
  while (i < L.STEPS.length) {
    const s = L.STEPS[i], g = grids[s.mode];
    if (s.next) { assert.equal(L.check(s, g), 'next'); i++; continue; }
    assert.equal(L.check(s, g), 'wait');
    const cell = puz[s.mode].layout.cells.find((c) => c.key === s.box);
    assert.equal(cell.v, s.v, `step ${i + 1}: the digit it asks for is the answer`);
    assert.ok(new RegExp('Tap ' + s.v + '\\.$').test(s.say), 'the bubble names the digit to tap');
    g[s.box] = (s.v + 1) % 10;
    assert.equal(L.check(s, g), 'wrong');
    assert.match(L.wrongSay(s), new RegExp('needs a ' + s.v));
    g[s.box] = s.v;
    assert.equal(L.check(s, g), 'done');
    i++;
  }
  for (const m of ['D', 'M']) {
    assert.equal(H.wrongBoxes(puz[m], grids[m]), 0);
    assert.ok(H.boxes(puz[m]).every((c) => grids[m][c.key] === c.v), m + ' sum filled in');
  }
});
