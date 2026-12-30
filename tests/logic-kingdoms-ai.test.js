// Logic tests for the Map Rivals computer player. Run: node --test tests/logic-kingdoms-ai.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const K = require('../games/kingdoms/kingdoms.js');
const AI = require('../games/kingdoms/kingdoms-ai.js');
const H = require('../tools/kingdoms-human-bot.js');

const clone = (x) => JSON.parse(JSON.stringify(x));
const key = (a) => JSON.stringify(a);

// Plays a whole game; every action the players pick must be in the legal list and succeed.
function game(seed, size, p0, p1, check) {
  const st = K.create({ size, limit: 30 }, seed), rnd = K.mulberry32(seed + 99), ctx = [{}, {}];
  let steps = 0, perTurn = 0, turnKey = '';
  while (st.phase === 'play') {
    const p = st.turn, lvl = p ? p1 : p0;
    const a = AI.next(st, lvl, rnd, ctx[p]);
    if (check) assert.ok(AI.actions(st).map(key).includes(key(a)), `seed ${seed}: illegal ${key(a)}`);
    const r = AI.apply(st, a);
    assert.ok(r.ok, `seed ${seed}: ${key(a)} failed`);
    const tk = st.round + '.' + st.turn;
    perTurn = tk === turnKey ? perTurn + 1 : 0; turnKey = tk;
    assert.ok(perTurn <= AI.CAP + 2, `seed ${seed}: a turn never ended`);
    assert.ok(++steps < 20000, `seed ${seed}: the game never ended`);
  }
  return st;
}

test('AI moves are always legal (easy and normal, 6 seeds a size)', () => {
  for (const size of ['small', 'medium']) for (let s = 0; s < 6; s++) game(300 + s, size, 'easy', 'normal', true);
});

test('AI vs AI and human-like bot vs AI games end, 20 seeds a size', () => {
  for (const size of ['small', 'medium']) for (let s = 0; s < 20; s++) {
    const a = game(1000 + s * 7, size, 'normal', 'easy', false);
    assert.equal(a.phase, 'over');
    const b = game(2000 + s * 7, size, H.PROFILE, s % 2 ? 'easy' : 'normal', false);
    assert.equal(b.phase, 'over');
    assert.ok(b.round <= 30);
  }
});

test('the AI never reads hidden units: changing an unseen enemy unit does not change its play', () => {
  let tried = 0;
  for (let s = 0; s < 12; s++) {
    const st = K.create({ size: 'small', limit: 30 }, 500 + s), rnd = K.mulberry32(s), ctx = [{}, {}];
    while (st.phase === 'play' && st.round < 6) AI.playTurn(st, st.turn ? 'normal' : 'easy', rnd, ctx[st.turn]);
    if (st.phase !== 'play') continue;
    if (st.turn === 0) K.endTurn(st);
    const vis = K.visible(st, 1), N = st.n * st.n;
    const hidden = [];
    for (let i = 0; i < N; i++) if (!vis[i] && !K.unitAt(st, i) && (st.t[i] === 'f' || st.t[i] === 'w') && !K.cityAt(st, i)) hidden.push(i);
    if (hidden.length < 2) continue;
    st.units.push({ id: st.nextId++, p: 0, type: 'warrior', at: hidden[0], hp: 10, home: -1, moved: false, acted: false, born: 1 });
    const other = clone(st), u = other.units[other.units.length - 1];
    u.at = hidden[hidden.length - 1]; u.hp = 2; u.type = 'rider';
    const r1 = K.mulberry32(77), r2 = K.mulberry32(77), c1 = {}, c2 = {};
    for (let k = 0; k < 6 && st.turn === 1 && st.phase === 'play'; k++) {
      const a = AI.next(st, 'normal', r1, c1), b = AI.next(other, 'normal', r2, c2);
      assert.deepEqual(a, b, `seed ${s} step ${k}`);
      AI.apply(st, a); AI.apply(other, b);
      const h1 = st.units[st.units.length - 1], h2 = other.units[other.units.length - 1];
      if (K.visible(st, 1)[h1.at] || K.visible(other, 1)[h2.at]) break;    // now in view: it may differ
    }
    tried++;
  }
  assert.ok(tried >= 6, 'enough games checked: ' + tried);
});

test('a turn always ends within the step cap', () => {
  const st = K.create({ size: 'small' }, 42), ctx = {};
  st.players[0].stars = 500;
  const n = AI.playTurn(st, 'normal', K.mulberry32(1), ctx);
  assert.equal(st.turn, 1);
  assert.ok(n <= AI.CAP + 2);
});

test('save and restore keep the cpu field; old saves load as 2-player games', () => {
  const st = K.create({ size: 'small' }, 7);
  st.cpu = 'easy';
  const back = K.restore(clone(st));
  assert.equal(back.cpu, 'easy');
  const old = clone(st); delete old.cpu;
  const b2 = K.restore(old);
  assert.ok(b2 && b2.cpu == null);
  // a restored game plays on with the AI
  AI.playTurn(back, 'easy', K.mulberry32(3), {});
  assert.equal(back.turn, 1);
});
