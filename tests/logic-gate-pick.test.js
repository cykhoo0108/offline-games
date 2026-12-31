// tools/gate-pick.js (dev-only): which lane a diff picks. Fixtures: tests/fixtures/gate-pick/*.diff.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const os = require('os');
const path = require('path');
const { parseDiff, pick, loadCheck, appended, ENTRY_GROUPS } = require('../tools/gate-pick.js');

const ROOT = path.join(__dirname, '..');
const FIX = path.join(__dirname, 'fixtures', 'gate-pick');
const GROUPS = { sudoku: ['e2e-sudoku', 'e2e-sudoku-learn'], target: ['e2e-target'] };
const opt = {
  exists: (p) => p !== 'img/posters/tile.webp',
  groupsFor: (ids) => [].concat(...ids.map((id) => GROUPS[id] || [])),
  testGroups: (paths) => paths.filter((p) => p === 'tests/e2e-target.js').map(() => 'e2e-target'),
};
const lane = (name) => pick(parseDiff(fs.readFileSync(path.join(FIX, name + '.diff'), 'utf8')), opt);

test('gate-pick: one game (+ version bump and precache path) is the GAME lane', () => {
  const p = lane('game-only');
  assert.strictEqual(p.lane, 'GAME');
  assert.deepStrictEqual(p.games, ['sudoku']);
  assert.deepStrictEqual(p.groups, ['e2e-sudoku', 'e2e-sudoku-learn']);
  assert.deepStrictEqual(p.commands, ['node tools/gate-pick.js --check sw-files.json', 'node tools/gate.js --only e2e-sudoku,e2e-sudoku-learn --jobs 3', 'node tools/release-check.js']);
});

test('gate-pick: two games and a changed test is still the GAME lane, with both games\' groups once', () => {
  const p = lane('two-games');
  assert.strictEqual(p.lane, 'GAME');
  assert.deepStrictEqual(p.games, ['sudoku', 'target']);
  assert.deepStrictEqual(p.groups, ['e2e-sudoku', 'e2e-sudoku-learn', 'e2e-target']);
});

test('gate-pick: a new game\'s entries in the list files is the ENTRIES lane', () => {
  const p = lane('new-game-entries');
  assert.strictEqual(p.lane, 'ENTRIES', p.why.join('\n'));
  assert.deepStrictEqual(p.games, ['hexa']);
  ENTRY_GROUPS.forEach((g) => assert.ok(p.groups.includes(g), g));
  assert.deepStrictEqual(p.loads.sort(), ['js/changelog-old.js', 'js/changelog.js', 'js/menu/aliases.js', 'js/menu/games.js', 'js/menu/icons.js', 'js/menu/posters.js', 'js/stats.js']);
  assert.match(p.commands[0], /^node tools\/gate-pick\.js --check /);
  assert.strictEqual(p.commands[p.commands.length - 1], 'node tools/release-check.js');
});

test('gate-pick: a changed (not added) list entry is the FULL lane', () => {
  const p = lane('entry-edit');
  assert.strictEqual(p.lane, 'FULL');
  assert.match(p.why[0], /js\/menu\/games\.js: a removed or changed line/);
  assert.deepStrictEqual(p.commands, ['node tools/gate.js']);
});

test('gate-pick: an item put at the end of a one-line list is an add; one put in the middle or a changed item is not', () => {
  const x = "    pipstarcrew: ['JRPG', 'party RPG']";
  assert.ok(appended(x, "    pipstarcrew: ['JRPG', 'party RPG', 'crew RPG']"));
  assert.ok(appended(x, x + ','));
  assert.ok(!appended(x, "    pipstarcrew: ['JRPG', 'crew RPG', 'party RPG']"));
  assert.ok(!appended(x, "    pipstarcrew: ['JRPG', 'party rpg']"));
  assert.ok(!appended(x, "    pipstarcrew: ['JRPG']"));
});

test('gate-pick: linked games, Passport and game lines on their hooks are the FULL lane', () => {
  assert.match(lane('link-data').why[0], /js\/link-data\.js: linked games/);
  assert.match(lane('passport').why[0], /passport\/index\.html: linked games/);
  const h = lane('game-link-hook');
  assert.strictEqual(h.lane, 'FULL');
  assert.match(h.why[0], /games\/porch\/ui\/talk\.js: a line calls the link/);
});

test('gate-pick: shared code (common.css, sw.js logic) is the FULL lane', () => {
  assert.deepStrictEqual(lane('common-css').why, ['css/common.css: shared file']);
  assert.match(lane('sw-logic').why[0], /^sw\.js code changed/);
});

test('gate-pick: a changelog entry that moves to changelog-old is an add; one that is dropped is not', () => {
  const mv = parseDiff(fs.readFileSync(path.join(FIX, 'new-game-entries.diff'), 'utf8')).filter((f) => /changelog/.test(f.path));
  assert.strictEqual(pick(mv, opt).lane, 'ENTRIES');
  const drop = mv.filter((f) => f.path === 'js/changelog.js');
  assert.strictEqual(pick(drop, opt).lane, 'FULL');
});

test('gate-pick: sw.js may drop a precache path only for a file that is gone', () => {
  const f = { path: 'sw.js', status: 'M', binary: false, adds: [], dels: ["  './img/posters/tile.webp',"] };
  assert.strictEqual(pick([f], opt).lane, 'GAME');
  assert.match(pick([f], Object.assign({}, opt, { exists: () => true })).why[0], /drops img\/posters\/tile\.webp, which still exists/);
});

test('gate-pick: the load check passes on the real lists and catches a broken entry', () => {
  assert.deepStrictEqual(loadCheck(['js/menu/games.js', 'js/stats.js', 'js/changelog.js', 'js/menu/posters.js', 'sw-files.json'], ROOT), []);
  const tmp = fs.mkdtempSync(path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'gate-pick-'));
  try {
    fs.mkdirSync(path.join(tmp, 'js', 'menu'), { recursive: true });
    fs.copyFileSync(path.join(ROOT, 'js', 'menu.js'), path.join(tmp, 'js', 'menu.js'));
    for (const f of fs.readdirSync(path.join(ROOT, 'js', 'menu'))) fs.copyFileSync(path.join(ROOT, 'js', 'menu', f), path.join(tmp, 'js', 'menu', f));
    const g = path.join(tmp, 'js', 'menu', 'games.js'), src = fs.readFileSync(g, 'utf8');
    fs.writeFileSync(g, src.replace(/\n\s*\];\s*\n/, "\n    { id: 'ghost', name: 'Ghost' }\n  ];\n"));   // a new entry with no comma before it
    assert.match(loadCheck(['js/menu/games.js'], tmp)[0], /^js\/menu\/games\.js: SyntaxError/);
    fs.writeFileSync(g, src.replace(/\n\s*\];\s*\n/, ",\n    { id: 'sudoku', name: 'Sudoku again', group: 'grids' }\n  ];\n"));   // an id twice
    assert.match(loadCheck(['js/menu/games.js'], tmp)[0], /id twice: sudoku/);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});
