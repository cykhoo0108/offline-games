// v1.268.3 Dull said out loud: a die showing 1 that Dull cuts says so in the preview and the log (no rule change).
const test = require('node:test');
const assert = require('node:assert/strict');
const D = require('../games/dice/dice.js');

function at(code, gear, dice, traits) {
  const s = D.newRun(code); D.enter(s, 0);
  const f = s.fight; f.traits = traits || ['dull']; f.guard = 0; f.block = 0; f.hp = f.max = 99; f.add = 0;
  s.hp = 10; s.maxHp = 30;
  if (gear) s.gear = gear.map((id) => ({ id }));
  f.dice = dice.map((v) => ({ v, on: -1 }));
  return s;
}
const dull = (ev) => ev.filter((e) => e.k === 'trait' && e.id === 'dull');

test('Field Kit vs Dull: a 1 heals 0 and says why; a 3 heals 2, no Dull', () => {
  let s = at('R3AAN-69752', ['acid', 'fieldkit'], [1]);
  assert.equal(D.preview(s, 0, 1), 'heal 1 \u2212 1 Dull = 0');
  let r = D.place(s, 0, 1);
  assert.equal(s.hp, 10);
  assert.deepEqual(dull(r.ev), [{ k: 'trait', id: 'dull', n: 1 }]);
  assert.ok(!('dullC' in s.fight) && !('dullU' in s.fight), 'no marks left in the save');
  s = at('R3AAN-69752', ['acid', 'fieldkit'], [3]);
  r = D.place(s, 0, 1);
  assert.equal(s.hp, 12);
  assert.equal(dull(r.ev).length, 0);
});

test('Dull on a hit, a block and mana: the preview says the cut; no Dull, no words', () => {
  assert.equal(D.preview(at('RSN-48213', ['sword', 'shield'], [1]), 0, 0), 'Deal 1 \u2212 1 Dull = 0');
  assert.equal(D.preview(at('RSN-48213', ['sword', 'shield'], [1]), 0, 1), 'block 1 \u2212 1 Dull = 0');
  assert.equal(D.preview(at('RSN-48213', ['sword', 'shield'], [2]), 0, 0), 'Deal 2');
  assert.equal(D.preview(at('RSN-48213', ['sword', 'shield'], [1], []), 0, 0), 'Deal 1');
  const s = at('RMO-48213', null, [1, 4]);
  assert.match(D.preview(s, 0, 0), /\(Dull \u22121\)/);
  const r = D.place(s, 0, 0);
  assert.equal(dull(r.ev).length, 1);
});

test('Dull that takes nothing says nothing (Acid Bow 1: half of 1 is 0 already)', () => {
  const s = at('R3AAN-69752', ['acid', 'fieldkit'], [1]);
  assert.equal(dull(D.place(s, 0, 0).ev).length, 0);
});

test('the Dull tag text', () => {
  assert.equal(D.TRAITS.dull.text, 'A die showing 1 gives 1 less.');
});
