// Bug Path v1.269.0 weak picks (design offline-apps-design/bug-path-2/tower-dps, Surprises 4-6, 8): no last pick
// loses damage it does not say it loses. Run: node --test tests/logic-bugpath-picks.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const BP = require('../games/bugpath/bugpath.js');

const st = (k, lvl, fork) => BP.stats({ k, lvl, fork, mods: {} });
const dps = (x) => x.dmg / x.rate;

test('Pierce Shot and Net Shot hit at least as hard a second as their level 2', () => {
  assert.ok(dps(st('sniper', 2, 'a')) >= dps(st('sniper', 1)), 'Pierce Shot >= Scope on one bug');
  assert.ok(st('sniper', 2, 'a').line > 0 && st('sniper', 2, 'a').lineDmg === 12, 'Pierce Shot keeps its line: 12 to the rest of it');
  assert.ok(dps(st('sling', 2, 'b')) >= dps(st('sling', 1)), 'Net Shot >= Strong Band');
  assert.ok(st('sling', 2, 'b').net > 0, 'Net Shot keeps its net');
});

test('Spit keeps its pace across meals: Twin Head spits as often as Quick Gut', () => {
  const where = {}; BP.BRANCHES.forEach((br) => BP.TREE[br].rows.forEach((row, i) => row.forEach((b, j) => { where[b.id] = [br, i, 'abc'[j]]; })));
  const spits = (fork) => {
    const tree = {}; ['ftSpit', 'ftGut'].forEach((id) => { const w = where[id]; tree[BP.treeKey(w[0], w[1])] = w[2]; });   // Twin Head digests 2 s
    const s = BP.newGame(1, { tree, kit: BP.ORDER }); s.gold = 99999; s.running = true; s.wave = 1; s.instant = 1; s.queue = [{ t: 'ant', at: 1e9, scale: 1, path: 0 }];
    const t = BP.build(s, 'flytrap', 3, 2); BP.upgrade(s, t); if (fork) BP.upgrade(s, t, fork);
    const big = BP.addBug(s, 'roach', 5.6, 1, 0); Object.assign(big, { hp: 1e6, max: 1e6, tier: 3 });   // a Leader: spat at, never eaten
    let lost = 0;
    for (let i = 0; i < 400; i++) {   // 20 s; an Ant to eat stands by the trap at all times
      if (!s.bugs.some((b) => b.t === 'ant' && b.hp > 0)) BP.addBug(s, 'ant', 6, 1, 0);
      s.bugs.forEach((b) => { if (b.t === 'ant') { b.d = 6; b.pos = BP.posAt(s.paths[0], 6); } });
      s.fx = []; BP.step(s, 0.05); lost += s.fx.filter((f) => f.k === 'pebble').length; big.d = 5.6; big.pos = BP.posAt(s.paths[0], 5.6); big.hp = 1e6;
    }
    return lost / 20;   // spits a second (1 every 0.5 s at best)
  };
  const quick = spits(null), twin = spits('a');
  assert.ok(quick > 1.8, 'Quick Gut spits about 2 a second: ' + quick);
  assert.ok(twin > 1.8 && twin >= quick - 0.1, 'Twin Head spits ' + twin + ' vs Quick Gut ' + quick);
});

test('a level that adds no damage says so (Lamp, Factory picks, Honey Pot); the Storm Rod says it needs Wet', () => {
  const W = BP.words;
  ['lamp:1', 'lamp:2:a', 'lamp:2:b', 'factory:2:a', 'factory:2:b', 'honey:1', 'honey:2:a', 'honey:2:b'].forEach((x) => {
    const [k, l, sd] = x.split(':'); assert.match(W.upLine(k, +l, sd), /same \{fist\}/, x);
  });
  ['pin:1', 'stamp:1', 'sniper:2:a', 'sling:2:b', 'factory:1', 'rod:2:a'].forEach((x) => {
    const [k, l, sd] = x.split(':'); assert.doesNotMatch(W.upLine(k, +l, sd), /same/, x);
  });
  assert.match(globalThis.BugPathData.ABOUT.rod, /only to Wet/); assert.match(globalThis.BugPathData.ABOUT.rod, /Rain Barrel/); assert.match(globalThis.BugPathData.ABOUT.rod, /Dry Bolt/);
});
