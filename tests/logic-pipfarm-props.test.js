// Pip Farm props (v1.221.0): a farm thing per shop level (games/pipfarm/pf-props.js). Run: node --test tests/logic-pipfarm-props.test.js
const test = require('node:test');
const assert = require('node:assert');
const P = require('../games/pipfarm/pipfarm.js');
const R = P.props, E = P.events;
const ids = (s) => R.props(s).map((p) => p.id).sort();

test('props: every shop row (6 upgrades + 3 guards) puts out at least one thing, each table row is sound', () => {
  const rows = P.UPGRADES.map((u) => u.id).concat(E.GUARDS.map((g) => g.id));
  rows.forEach((r) => assert.ok(R.PROPS.some((p) => p.row === r), r + ' has a thing'));
  const max = {}; P.UPGRADES.forEach((u) => { max[u.id] = u.max; }); E.GUARDS.forEach((g) => { max[g.id] = g.cost.length; });
  const SLOTS = ['head', 'scare', 'water', 'barn', 'board', 'stall', 'bunting', 'fence'];
  R.PROPS.forEach((p) => {
    assert.ok(rows.includes(p.row), p.id + ': a real row');
    assert.ok(p.at >= 1 && p.at <= max[p.row], p.id + ': a level the row has');
    assert.ok(SLOTS.includes(p.slot), p.id + ': a known slot');
    assert.ok(p.name && p.name.length < 28, p.id + ': a short name');
    if (p.swap) { assert.ok(R.BY[p.swap], p.id + ' swaps a real thing'); assert.equal(R.BY[p.swap].row, p.row); assert.ok(R.BY[p.swap].at < p.at); }
  });
  assert.equal(new Set(R.PROPS.map((p) => p.id)).size, R.PROPS.length, 'ids are unique');
});

test('props: a new farm shows none; each level shows exactly its things (swaps replace)', () => {
  const s = P.fresh();
  assert.deepEqual(ids(s), []);
  s.lv.auto = 1; assert.deepEqual(ids(s), ['basket']);
  s.lv.auto = 2; assert.deepEqual(ids(s), ['basket'], 'Lv 2: still one basket');
  s.lv.auto = 3; assert.deepEqual(ids(s), ['basket2'], 'two baskets take the place of one');
  s.lv.auto = 5; assert.deepEqual(ids(s), ['crate']);
  s.lv.auto = 7; assert.deepEqual(ids(s), ['cart']);
  s.lv.auto = 8; assert.deepEqual(ids(s), ['cart2']);
  const g = P.fresh();
  g.guard.scare = 1; assert.deepEqual(ids(g), [], 'Scarecrow Lv 1 is the Scarecrow itself');
  g.guard.scare = 2; assert.deepEqual(ids(g), ['coat']);
  g.guard.scare = 3; assert.deepEqual(ids(g), ['coat', 'scare2'], 'the coat stays, a second scarecrow comes');
  g.guard.barrel = 3; g.guard.fence = 3;
  assert.deepEqual(ids(g), ['barrel2', 'coat', 'gate', 'mill', 'scare2', 'stone']);
});

test('props: more levels never show fewer things, and a row at its top shows its last thing', () => {
  P.UPGRADES.forEach((u) => {
    const s = P.fresh(); let n = 0;
    for (let l = 0; l <= u.max; l++) {
      s.lv[u.id] = l;
      const k = R.props(s).length;
      assert.ok(k >= n, u.id + ' Lv ' + l + ': ' + k + ' things, was ' + n);
      n = k;
    }
    const last = R.PROPS.filter((p) => p.row === u.id).pop();
    assert.ok(ids(s).includes(last.id), u.id + ' at the top shows ' + last.id);
  });
  const all = P.fresh();
  P.UPGRADES.forEach((u) => { all.lv[u.id] = u.max; }); E.GUARDS.forEach((g) => { all.guard[g.id] = g.cost.length; });
  assert.deepEqual(ids(all), ['bin2', 'bunt2', 'barrel2', 'cart2', 'clover', 'coat', 'flag', 'gate', 'mill', 'rack', 'scare2', 'shoe2', 'stone', 'barrow2'].sort());
});

test('props: a buy names what it put out; an old save shows the things of its levels', () => {
  const s = P.fresh(); s.lv.auto = 2; s.lv.lucky = 2;
  const a = R.props(s); s.lv.auto = 3; s.lv.lucky = 3;
  assert.deepEqual(R.added(a, R.props(s)).map((p) => p.id).sort(), ['basket2', 'clover']);
  assert.deepEqual(R.added(R.props(s), R.props(s)), []);
  // a save from before v1.221.0 has only levels: it reads back with its things on show
  const old = JSON.stringify({ v: 1, pips: 9, lv: { dice: 7, auto: 5, soil: 10, weed: 2, pair: 1, lucky: 5 }, faces: [1, 2, 3, 4, 5, 6, 1, 2], guard: { scare: 2, fence: 1, barrel: 3 } });
  assert.deepEqual(ids(P.readSave(old)), ['barrel2', 'barrow2', 'bin', 'bunt', 'clover', 'coat', 'crate', 'mill', 'rack', 'shoe2']);
  assert.ok(!('props' in JSON.parse(P.toSave(P.readSave(old)))), 'nothing new is saved');
});
