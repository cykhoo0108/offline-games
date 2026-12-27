// Bug Path progress at a glance (offline-apps-design/bugpath-progress): BugPath.worldProgress counts per world.
// Run: node --test tests/logic-bugpath-progress.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const BP = require('../games/bugpath/bugpath.js');

const W = (id) => BP.WORLDS.filter((w) => w.id === id)[0];
const win = (m, lives) => ({ won: true, wave: 99, lives });

test('progress: a blank save counts nothing, Swarm shut, 5 challenges a world', () => {
  for (const w of BP.WORLDS) {
    const p = BP.worldProgress(BP.blankSave(), w);
    assert.deepEqual([p.stages, p.won, p.stars, p.maxStars, p.swarmOpen, p.swarm, p.marks, p.maxMarks, p.ch, p.chWon, p.chGold, p.done],
      [5, 0, 0, 15, false, 0, 0, 25, 5, 0, 0, false], 'world ' + w.id);
    assert.equal(p.row.length, 5);
  }
});

test('progress: an old stored save shows its counts at once (readSave), Swarm by stage, silver vs gold', () => {
  const raw = JSON.stringify({ v: 2, crumbs: 0, tree: {}, run: null,
    best: { 1: win(1, 20), 2: win(2, 12), 3: win(3, 3), 4: { won: false, wave: 4, lives: 0 }, 5: win(5, 20) },
    mk: { 1: 2, 3: 1, 4: 5 }, chal: { 1: { f: 2, l: 0 }, 2: { f: 1, l: 3 }, 3: { f: 0, l: 2 } } });
  const p = BP.worldProgress(BP.readSave(raw), W(1));
  assert.equal(p.won, 4);
  assert.equal(p.stars, 3 + 2 + 1 + 0 + 3);
  assert.equal(p.swarmOpen, true, 'stage 5 won opens Swarm');
  assert.equal(p.swarm, 2, 'stages 1 and 3 won with marks (a loss keeps no marks)');
  assert.equal(p.marks, 3);
  assert.deepEqual([p.chWon, p.chGold], [2, 1]);
  assert.deepEqual(p.row.map((r) => r.flag), [2, 1, 0, 0, 0]);
  assert.equal(p.done, false);
});

test('progress: the crown needs every star, Swarm on every stage and every challenge gold', () => {
  const g = BP.blankSave(), w = W(2);
  g.mk = {}; g.chal = {};
  for (const m of w.stages) { g.best[m] = { won: true, wave: BP.MAPS[m].waves.length, lives: 20 }; g.mk[m] = 1; g.chal[m] = { f: 2, l: 0 }; }
  assert.equal(BP.worldProgress(g, w).done, true);
  g.chal[w.stages[2]].f = 1; assert.equal(BP.worldProgress(g, w).done, false, 'a silver challenge');
  g.chal[w.stages[2]].f = 2; delete g.mk[w.stages[0]]; assert.equal(BP.worldProgress(g, w).done, false, 'a stage not won in Swarm');
  g.mk[w.stages[0]] = 3; g.best[w.stages[1]].lives = 19; assert.equal(BP.worldProgress(g, w).done, false, '2 stars on a stage');
  g.best[w.stages[1]].lives = 20; assert.equal(BP.worldProgress(g, w).done, true);
  assert.equal(BP.worldProgress(g, W(1)).done, false, 'another world is its own');
});
