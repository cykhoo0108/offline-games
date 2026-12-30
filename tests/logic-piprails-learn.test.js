// Pip Rails: Learn to play steps (games/piprails/logic/learn.js). Plays the learner round through every step with
// the pure rules, on every path a player could take. Run: node --test tests/logic-piprails-learn.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../games/piprails/logic/map.js');
require('../games/piprails/logic/rules.js');
require('../games/piprails/logic/score.js');
const L = require('../games/piprails/logic/learn.js');

R.use(L.MAP);
const clone = (x) => JSON.parse(JSON.stringify(x));

test('learn: 4-8 steps, short words, Step N of M, stages in order', () => {
  assert.ok(L.STEPS.length >= 4 && L.STEPS.length <= 8);
  let last = 0;
  L.STEPS.forEach((s, i) => {
    s.say.split(/(?<=[.?!])\s+/).forEach((sen) => assert.ok(sen.split(/\s+/).length <= 10, 'sentence over 10 words: ' + sen));
    assert.ok(s.at >= last, 'stages never go back');
    last = s.at;
    assert.equal(L.count(i), `Step ${i + 1} of ${L.STEPS.length}`);
    assert.ok(['start', 'flip', 'stop', 'lines'].includes(s.ring));
  });
  for (let st = 0; st < L.DONE; st++) assert.ok(L.STEPS.some((s) => s.at === st), 'a step for stage ' + st);
  assert.equal(L.KEY, 'og.piprails.learn.v1');
});

test('learn: the game is Solo, Local cards first, never saved or counted', () => {
  const G = L.game(1);
  assert.equal(G.role, 'solo');
  assert.equal(G.lesson, true);
  assert.equal(G.recorded, true, 'sheet.js never records stats for it');
  assert.deepEqual(G.host.deck.slice(0, 3), L.CARDS);
  assert.equal(G.host.deck.length, 11);
  assert.ok(L.CARDS.every((id) => R.card(id).kind === 'local' && R.SHAPES.includes(R.card(id).t)));
  assert.equal(G.sheet.order[0], L.PEN);
});

// Every path: each card always has a stop to reach, and the ringed stop is a legal one with the card's shape.
test('learn: play the round through every step, on every legal path', () => {
  let paths = 0;
  function walk(G, i) {
    const S = G.sheet;
    const step = L.stepAt(L.stage(S), i);
    if (step === L.STEPS.length) {
      paths++;
      assert.equal(S.lines[0].length, 3);
      assert.match(L.endSay(S), /scored \d+ points/);
      assert.equal(S.phase, 'play', 'the round never ends early');
      return;
    }
    const s = L.STEPS[step];
    if (s.next) { assert.equal(L.stepAt(L.stage(S), step + 1), step + 1, 'Next goes to the step for the same stage'); return walk(G, step + 1); }
    if (s.ring === 'flip') {
      const got = R.hostFlip(G.host);
      assert.equal(got.length, 1);
      assert.ok(R.pick(S, got[0]));
      assert.equal(L.STEPS[L.stepAt(L.stage(S), step)].ring, 'stop', 'after Flip: draw');
      return walk(G, step);
    }
    const ms = R.moves(S), t = L.target(S);
    assert.ok(ms.length > 0, 'a stop to reach for ' + S.card);
    assert.ok(ms.some((m) => m.to === t));
    assert.equal(R.MAP.stops[t].sym, R.card(S.card).t, 'the ringed stop has the card\u2019s shape');
    // Skip is taken back (the page undoes it)
    const sk = clone(G);
    R.skip(sk.sheet);
    assert.ok(L.skipped(sk.sheet));
    for (const m of ms) {
      const g2 = clone(G);
      assert.ok(R.draw(g2.sheet, m.link));
      assert.ok(!L.skipped(g2.sheet));
      walk(g2, step);
    }
  }
  walk(L.game(1), 0);
  assert.ok(paths >= 4, 'paths: ' + paths);
});

test('learn: Undo goes back to the step for that stage', () => {
  const G = L.game(1), S = G.sheet;
  R.pick(S, R.hostFlip(G.host)[0]);
  R.draw(S, R.moves(S)[0].link);
  assert.equal(L.stepAt(L.stage(S), 2), 3);
  R.undo(S);
  assert.equal(L.stepAt(L.stage(S), 3), 2);
  R.undo(S);
  assert.equal(L.stepAt(L.stage(S), 2), 1, 'back to Tap Flip, not the map intro');
  assert.equal(L.stepAt(L.stage(S), 1), 1);
  assert.equal(L.stepAt(0, -1), 0, 'a new lesson starts on the map intro');
});
