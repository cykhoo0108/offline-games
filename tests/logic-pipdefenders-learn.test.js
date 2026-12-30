// Pip Defenders "Learn to play" (and DEF-2's 14 px text floor): the set first turn plays through every step.
// Run: node --test tests/logic-pipdefenders-learn.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const PD = require('../games/pipdefenders/pipdefenders.js');
const L = require('../games/pipdefenders/learn.js');

test('learn: 4-8 steps, short words, a key of its own', () => {
  assert.ok(L.STEPS.length >= 4 && L.STEPS.length <= 8, 'steps: ' + L.STEPS.length);
  assert.equal(L.KEY, 'og.pipdefenders.learn.v1');
  for (const s of L.STEPS) {
    for (const t of s.say.split(/[.!?]\s*/).filter(Boolean)) assert.ok(t.split(/\s+/).length <= 10, 'at most 10 words: ' + t);
    assert.ok(!!s.next !== !!s.done, 'Next or a check, not both: ' + s.say);
    assert.equal(typeof s.ring, 'function');
  }
  assert.equal(L.END.title, 'You\u2019re ready!');
});

test('learn: the set state is a real game: the whole deck, a set hand, the set encounter cards on top', () => {
  const S = L.setup(), T = L.setup();
  assert.deepEqual(S, T, 'the same every time');
  assert.ok(PD.valid(S));
  assert.deepEqual(S.hand, L.HAND);
  assert.deepEqual(S.hand.concat(S.deck).sort(), PD.Cards.H.tin.deck.slice().sort(), 'no card added or lost');
  assert.deepEqual(S.edeck.slice(-2), [L.REVEAL, L.BOOST]);
  assert.ok(S.id.hp < S.id.max && S.id.side === 'ae');
});

test('learn: every step can be done in order and the villain phase is the same each time', () => {
  const S = L.setup();
  const v = { S, sel: null, pay: [], busy: false };
  const steps = L.STEPS;
  const doneAt = (k) => steps[k].done ? steps[k].done(v) : true;
  assert.match(steps[0].ring(v), /#hand/);
  // 2: tap Toy Soldier
  assert.ok(!doneAt(1));
  const i = S.hand.indexOf('soldier');
  assert.equal(steps[1].ring(v), '#hand [data-i="' + i + '"]');
  assert.ok(PD.canPlay(S, i), 'Toy Soldier can be played');
  v.sel = { k: 'play', i };
  assert.ok(doneAt(1));
  // 3: Tin Can pays it
  assert.ok(!doneAt(2));
  const j = S.hand.indexOf('tincan');
  v.pay = [j];
  assert.ok(doneAt(2));
  assert.ok(PD.payOk(S, v.pay, PD.costOf(S, 'soldier'), PD.Cards.P.soldier.need, i), 'Tin Can pays 2');
  // 4: Pay
  assert.ok(!doneAt(3));
  assert.ok(PD.act(S, { t: 'play', i, pay: v.pay }, { manual: true }).ok);
  v.sel = null; v.pay = [];
  assert.ok(doneAt(3));
  // 5: Rest
  assert.ok(!doneAt(4));
  assert.ok(PD.moves(S).some((m) => m.t === 'rest'), 'Rest is there');
  assert.ok(PD.act(S, { t: 'rest' }, { manual: true }).ok);
  assert.ok(doneAt(4));
  // 6: End turn, 7: the villain phase, one step at a time as the page plays it
  assert.ok(!doneAt(5));
  const mess = S.main.mess;
  assert.ok(PD.act(S, { t: 'end' }, { manual: true }).ok);
  assert.ok(doneAt(5));
  v.busy = true;
  assert.ok(!doneAt(6));
  while (PD.advance(S)) assert.ok(!S.pend && !S.over, 'no choice and no end in the villain phase');
  v.busy = false;
  assert.ok(doneAt(6));
  assert.ok(S.main.mess > mess && S.main.mess < S.main.max, 'the mess went up, not to the end');
  assert.deepEqual(S.minions.map((m) => m.c), [L.REVEAL], 'a Lost Sock came in');
  assert.equal(S.round, 2);
  assert.equal(S.phase, 'player');
});

test('DEF-2: no Pip Defenders style sets text under 14 px', () => {
  const dir = path.join(__dirname, '..', 'games', 'pipdefenders');
  const bad = [];
  for (const f of fs.readdirSync(dir).filter((x) => x.endsWith('.css'))) {
    fs.readFileSync(path.join(dir, f), 'utf8').split('\n').forEach((line, n) => {
      for (const m of line.matchAll(/font(?:-size)?:\s*(?:\d{3}\s+)?(\d*\.?\d+)(rem|px)/g)) {
        const px = m[2] === 'rem' ? +m[1] * 16 : +m[1];
        if (px < 14) bad.push(f + ':' + (n + 1) + ' ' + m[0]);
      }
      if (/var\(--fs-(min|sm)\)/.test(line)) bad.push(f + ':' + (n + 1) + ' --fs-min/--fs-sm');
    });
  }
  assert.deepEqual(bad, []);
});
