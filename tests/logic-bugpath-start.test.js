// Bug Path v1.295.0 Starter help (gamer review 2026-12-30 BUG-1): loaner towers for a new tree.
// Run: node --test tests/logic-bugpath-start.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const BP = require('../games/bugpath/bugpath.js');

function free(s, k) { for (let c = 0; c < s.cols; c++) for (let r = 0; r < s.rows; r++) if (BP.canBuild(s, c, r, null, k)) return [c, r]; return null; }
function put(s, k) { const q = free(s, k); return BP.build(s, k, q[0], q[1]); }
function treeWorth(n) {   // a tree with at least n Crumbs spent (Common first, then each tower's rows)
  const t = {};
  for (const br of BP.BRANCHES) for (let i = 0; i < BP.TREE[br].rows.length; i++) {
    if (BP.treeSpent(t) >= n) return t;
    if (BP.treeSideOk(br, i, 'a')) t[BP.treeKey(br, i)] = 'a'; else break;
  }
  return t;
}

test('loaners: 2 on an empty tree, 1 less a 100 Crumbs, Desk and Garden only', () => {
  assert.equal(BP.loanOf({}, 1), 2);
  assert.equal(BP.loanOf({}, 6), 2);
  const t1 = treeWorth(100), t2 = treeWorth(200);
  assert.equal(BP.loanOf(t1, 1), BP.treeSpent(t1) < 200 ? 1 : 0);
  assert.equal(BP.loanOf(t2, 1), 0);
  for (const m of BP.MAP_IDS) if (BP.worldOf(m).id > 2) assert.equal(BP.loanOf({}, m), 0, 'map ' + m);
  assert.equal(BP.loanOf({}, BP.PANTRY_MAP), 0, 'not in Pantry Raid');
});

test('a game has loaners only when asked (opts.loan): tests, sims and Challenges keep none', () => {
  assert.equal(BP.newGame(1).loan, 0);
  assert.equal(BP.newGame(1, { loan: true }).loan, 2);
  assert.equal(BP.newGame(20, { loan: true }).loan, 0);
});

test('a loaner is free, sells for its upgrades only, and a fresh one gives its loan back', () => {
  const s = BP.newGame(1, { loan: true }), g0 = s.gold;
  assert.equal(BP.costOf(s, 'ink'), 0);
  const a = put(s, 'ink');
  assert.ok(a && a.loan); assert.equal(s.gold, g0); assert.equal(s.loan, 1);
  assert.equal(BP.sell(s, a), 0, 'fresh, no upgrades: 0 back'); assert.equal(s.loan, 2, 'the loan comes back');
  const b = put(s, 'pin'), c = put(s, 'pin');
  assert.ok(b.loan && c.loan); assert.equal(s.loan, 0); assert.equal(s.gold, g0);
  assert.equal(BP.costOf(s, 'pin'), BP.TOWERS.pin.cost, 'the third tower costs gold');
  const up = BP.upCost(b, s); assert.ok(BP.upgrade(s, b)); assert.equal(s.gold, g0 - up);
  b.fresh = false;
  assert.equal(BP.sellValue(b), Math.floor(up * BP.SELL), 'an old loaner: its upgrades at the sell rate');
  BP.sell(s, b); assert.equal(s.loan, 0, 'an old loaner keeps the loan used');
});

test('road towers and the Honey Pot are never loaners', () => {
  const s = BP.newGame(1, { loan: true });
  for (const k of Object.keys(BP.TOWERS)) if (BP.TOWERS[k].road || k === 'honey') assert.equal(BP.loanOk(s, k), false, k);
});

test('the run save keeps the loaners left; an older run without them has none', () => {
  const s = BP.newGame(1, { loan: true }); put(s, 'pin');
  const run = BP.snap(s); assert.equal(run.ln, 1);
  assert.equal(BP.restore(JSON.parse(JSON.stringify(run))).loan, 1);
  delete run.ln; assert.equal(BP.restore(run).loan, 0);
});
