// First-visit welcome (v1.252.0): who is new, the saved state, deep links and the 4 picks (js/menu/welcome.js).
// Run: node --test tests/logic-welcome.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const W = require('../js/menu/welcome.js');
const E = require('../js/menu/explore.js');

test('welcome: a brand-new visitor is new; theme, Effects and its own key are not save data', () => {
  assert.equal(W.fresh([], null), true);
  assert.equal(W.fresh(['og.theme.v1', 'og.fx.v1'], null), true);
  assert.equal(W.fresh(['og.welcome.v1'], { state: 'open' }), true);
});

test('welcome: any other key is an existing player, who never sees it', () => {
  ['og.mygames.v1', 'og.stats.v1', 'og.sudoku.save.v1', 'og.recent.v1', 'dice.v1', 'anything'].forEach((k) => {
    assert.equal(W.fresh([k], null), false, k);
    assert.equal(W.fresh(['og.theme.v1', k], null), false, k + ' with a theme');
  });
  assert.equal(W.fresh(null, null), true, 'no key list: no keys');
});

test('welcome: open and wait show it again, done never; bad values count as never shown', () => {
  assert.equal(W.fresh(['og.mygames.v1', 'og.stats.v1'], { state: 'open' }), true, 'closed tab mid-way');
  assert.equal(W.fresh(['og.mygames.v1'], { state: 'wait' }), true, 'first visit was a deep link');
  assert.equal(W.fresh([], { state: 'done' }), false, 'done, even with storage cleared to it');
  [null, 'done', 3, [], {}, { state: 'later' }].forEach((v) => assert.equal(W.state(v), null, JSON.stringify(v)));
  assert.equal(W.state({ state: 'done' }), 'done');
});

test('welcome: only on plain Home', () => {
  assert.equal(W.onHome(''), true);
  assert.equal(W.onHome('#'), true);
  ['#explore', '#categories', '#stats', '#stats-dice', '#about'].forEach((h) => assert.equal(W.onHome(h), false, h));
});

test('welcome: 4 picks a profile, the first 4 not on Home, in list order; the same as Explore', () => {
  E.PROFILES.forEach((p) => {
    const mine = [p.games[0].id, p.games[2].id];
    const got = W.picks(p.id, mine).map((x) => x.id);
    assert.deepEqual(got, p.games.map((g) => g.id).filter((id) => !mine.includes(id)).slice(0, 4), p.id);
    assert.deepEqual(got, E.picks(p.id, mine).shown.map((x) => x.id), p.id + ' matches Explore');
    assert.ok(got.every((id) => p.games.some((g) => g.id === id && g.why)), p.id + ': each with a why line');
  });
  assert.deepEqual(W.picks('nope', []), []);
  assert.equal(W.PROFILES.length, 8);
});

test('welcome: page wiring: files load before draw.js, are precached, and the Configuration replay exists', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const at = (f) => html.indexOf('src="' + f + '"');
  ['js/menu/welcome.js', 'js/menu/welcome-fx.js', 'js/menu/welcome-ui.js'].forEach((f) => {
    assert.ok(at(f) > at('js/menu/explore.js') && at(f) < at('js/menu/draw.js'), f + ' loads after explore.js, before draw.js');
  });
  assert.ok(html.includes('href="css/welcome.css"'));
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  ['./js/menu/welcome.js', './js/menu/welcome-fx.js', './js/menu/welcome-ui.js', './css/welcome.css'].forEach((f) => assert.ok(sw.includes("'" + f + "'"), f + ' precached'));
  const ui = fs.readFileSync(path.join(root, 'js/menu/welcome-ui.js'), 'utf8');
  assert.ok(/Show the welcome again/.test(ui) && /cfg-sheet/.test(ui));
});
