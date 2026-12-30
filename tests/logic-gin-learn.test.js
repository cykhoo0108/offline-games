// Gin Rummy "Learn to play": the fixed hand plays through every step to a knock. Run: node --test tests/logic-gin-learn.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const G = require('../games/gin/gin.js');
const L = require('../games/gin/gin-learn.js');

test('gin learn: the fixed deal is a full deck in the Gin.deal shape', () => {
  const h = L.deal();
  const all = h.hands[0].concat(h.hands[1], h.pile, h.stock).sort((a, b) => a - b);
  assert.deepEqual(all, [...Array(52).keys()]);
  assert.equal(h.hands[0].length, 10);
  assert.equal(h.hands[1].length, 10);
  assert.equal(h.stock.length, 31);
  assert.equal(h.turn, 0, 'the learner goes first');
  assert.equal(G.best(h.hands[1]).melds.length, 0, 'the computer has nothing, so it never knocks first');
});

test('gin learn: 4 to 8 steps, short kind words', () => {
  assert.ok(L.STEPS.length >= 4 && L.STEPS.length <= 8);
  for (const s of L.STEPS.concat([L.END])) {
    for (const t of [s.text, s.title].filter(Boolean)) {
      for (const sen of t.split(/[.!?]\s*/).filter(Boolean)) assert.ok(sen.split(/\s+/).length <= 11, 'short: ' + sen);
    }
  }
  assert.equal(new Set(L.STEPS.map((s) => s.id)).size, L.STEPS.length);
});

test('gin learn: playing the ringed moves passes every step and ends in a knock', () => {
  const st = { moves: [], sel: -1, end: null, turn: 0, phase: 'draw' };
  let h = L.replay([]), i = 0, seen = [];
  const sync = () => { h = L.replay(st.moves); st.end = h.end; st.turn = h.turn; st.phase = h.phase; };
  const play = (tk) => {
    assert.ok(L.allow(i, tk), L.STEPS[i].id + ' allows ' + tk);
    if (tk.startsWith('sel')) { st.sel = +tk.slice(3); return; }
    assert.equal(G.play(h, tk), '', tk);
    st.moves.push(tk); st.sel = -1; sync();
  };
  const bot = () => {
    while (!h.end && h.turn === 1) {
      const a = L.think(h);
      const tk = typeof a === 'string' ? 's' : (a.knock ? 'k' : 'x') + a.c;
      assert.equal(G.play(h, tk), '', 'bot ' + tk);
      st.moves.push(tk); sync();
    }
  };
  // Every step: the step's own target, then Next on info steps.
  const act = {
    draw: () => play('s'),
    fits: () => {
      assert.ok(h.hands[0].includes(L.cards.seven));
      assert.ok(G.best(h.hands[0]).melds.some((m) => m.includes(L.cards.seven)), 'the 7 is in a run');
    },
    pick: () => play('sel' + L.cards.king),
    throw: () => { play('x' + L.cards.king); assert.ok(!L.ready(4, st), 'Next waits for the computer'); bot(); },
    safe: () => assert.ok(L.ready(4, st)),
    draw2: () => play('s'),
    pick2: () => play('sel' + L.cards.nine),
    knock: () => {
      assert.equal(G.canThrow(h, L.cards.nine, true), '', 'the knock is legal');
      play('k' + L.cards.nine);
    }
  };
  while (i < L.STEPS.length) {
    const s = L.STEPS[i];
    seen.push(s.id);
    assert.ok(!L.allow(i, 'p'), s.id + ': the pile card is never a ringed move');
    act[s.id]();
    if (s.info) { assert.ok(L.ready(i, st)); i++; }
    else { assert.ok(L.done(i, st), s.id + ' done'); i = L.next(i, st); }
  }
  assert.deepEqual(seen, L.STEPS.map((s) => s.id), 'no step skipped');
  assert.ok(h.end && !h.end.draw);
  assert.equal(h.end.knocker, 0);
  assert.equal(h.end.winner, 0, 'the learner wins the hand');
  assert.equal(h.end.k.dw, 5);
  assert.ok(!h.end.gin && !h.end.undercut);
  assert.ok(h.end.pts > 0 && h.end.pts < G.TARGET, 'one hand never ends the game');
});

test('gin learn: wrong moves are not allowed', () => {
  assert.ok(!L.allow(0, 'p'));
  assert.ok(!L.allow(2, 'sel' + L.cards.nine));
  assert.ok(!L.allow(7, 'x' + L.cards.nine), 'the last step wants Knock, not a plain throw');
  assert.ok(!L.allow(1, 's'), 'info steps take no move');
});
