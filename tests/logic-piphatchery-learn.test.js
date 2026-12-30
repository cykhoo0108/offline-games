// Pip Hatchery "Learn to play": the fixed round plays through every step with the rules alone.
// Run: node --test tests/logic-piphatchery-learn.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const H = require('../games/piphatchery/piphatchery.js');
const L = require('../games/piphatchery/logic/learn.js');

test('hatch learn: a fixed solo starter game, past the goals, on the draft', () => {
  const g = L.newGame();
  assert.ok(H.valid(g) && g.learn && g.starter && g.mode === 'solo');
  assert.equal(g.phase, 'draft');
  assert.equal(g.sheets[0].goals.length, 3);
  const d = g.draft, P = L.PICK;
  assert.ok(d.by[P.sprout] === -1 && d.by[P.sun] === -1 && d.by[P.goods] === -1, 'the ringed dice are free (not Pip\u2019s)');
  assert.equal(d.pool[P.sprout].d, 'sprout');
  assert.equal(d.pool[P.sun].d, 'sun');
  assert.ok(!d.pip.jobs.includes('hatch') && !d.pip.jobs.includes('echo'), 'Pip does not sit on the taught jobs');
  assert.deepEqual(L.newGame(), g, 'the same game every time');
});

test('hatch learn: 4 to 8 steps, short words, one tap an act', () => {
  assert.ok(L.STEPS.length >= 4 && L.STEPS.length <= 8);
  for (const t of L.FLAT.map((f) => f.act.text).concat([L.END.title, L.END.text])) {
    for (const sen of t.split(/[.!?]\s*/).filter(Boolean)) assert.ok(sen.split(/\s+/).length <= 11, 'short: ' + sen);
  }
  assert.ok(L.FLAT.every((f) => f.act.ring), 'every act rings something');
});

test('hatch learn: doing each ringed tap passes every act and ends the round', () => {
  const g = L.newGame(), s = g.sheets[0], P = L.PICK, st = { g, pen: null };
  const tap = {
    ['[data-die="' + P.sprout + '"]']: () => H.soloPick(g, P.sprout),
    ['[data-die="' + P.sun + '"]']: () => H.soloPick(g, P.sun),
    ['[data-split="' + P.goods + '"]']: () => H.soloSplit(g, P.goods),
    '#dk-gain': () => { assert.deepEqual(H.gainNeeds(s), [], 'no gain picks'); return H.gain(s, {}); },
    '[data-job="hatch"][data-di="0"]': () => H.doJob(s, 0, 'hatch'),
    ['[data-hatch="' + P.beast + '"]']: () => { const c = H.canHatch(s, P.beast); assert.ok(c.ok && c.pen); st.pen = P.beast; return true; },
    '#pk-place': () => { const sp = H.spots(s.g, H.shapeOf('pen:' + P.beast))[0]; const cells = H.shape(H.shapeOf('pen:' + P.beast), sp.rot, sp.flip).map((q) => H.idx(q[0] + sp.x, q[1] + sp.y)); st.pen = null; return H.hatch(s, P.beast, cells); },
    '#lb-done': () => { H.endHatch(s); return true; },
    '[data-job="echo"][data-di="1"]': () => { assert.ok(!H.needsPick(H.face(s.rs.dice[1]))); return H.doJob(s, 1, 'echo'); },
    ['[data-pay="' + P.keeper + '"]']: () => H.pay(s, P.keeper),
    '#dk-end': () => H.sheetDone(g)
  };
  let i = L.next(0, st), seen = 0;
  while (i < L.FLAT.length) {
    const f = L.FLAT[i];
    seen++;
    if (!f.act.done) {
      assert.equal(f.act.ring, '#st-danger');
      assert.ok(s.Dg > 0 && s.S >= s.Dg, 'danger shows, and the shields cover it (no red)');
      i = L.next(i + 1, st);
      continue;
    }
    assert.ok(!f.act.done(st), 'not done before the tap: ' + f.act.text);
    assert.ok(tap[f.act.ring], 'a tap for ' + f.act.ring);
    assert.ok(tap[f.act.ring](), 'the tap works: ' + f.act.ring);
    assert.ok(f.act.done(st), 'done after the tap: ' + f.act.text);
    assert.equal(L.next(i, st), i + 1, 'one tap, one act');
    i = L.next(i, st);
    if (f.act.ring === '#dk-gain') assert.ok(s.L >= 2 && s.C >= 1, 'Leaf to hatch, a coin to pay');
  }
  assert.equal(seen, L.FLAT.length, 'no act skipped');
  assert.ok(L.over(st) && g.r === 1 && g.phase === 'draft');
  assert.equal(s.bz[P.beast].n, 1, 'one beast hatched');
  assert.equal(s.pay[P.keeper], 1);
});
