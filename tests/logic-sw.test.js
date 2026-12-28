// Service worker plan (sw-plan.js) and the release manifest (tools/sw-files.js, sw-files.json). v1.250.0.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const P = require('../sw-plan.js');
const T = require('../tools/sw-files.js');

const ROOT = path.join(__dirname, '..');

test('sw-files.json is what tools/sw-files.js writes now (hashes, sizes, version)', () => {
  const now = fs.readFileSync(path.join(ROOT, 'sw-files.json'), 'utf8');
  assert.ok(now === T.text(T.build(ROOT)), 'sw-files.json is stale: run node tools/sw-files.js (after every file change and the CACHE_VERSION bump)');
  const man = JSON.parse(now), { version } = T.readSw(ROOT);
  assert.strictEqual(man.version, version);
});

test('norm: a folder is its index.html; PRECACHE folder duplicates are planned once', () => {
  assert.strictEqual(P.norm('./'), './index.html');
  assert.strictEqual(P.norm('./games/sudoku/'), './games/sudoku/index.html');
  assert.strictEqual(P.norm('./games/sudoku/index.html?daily'), './games/sudoku/index.html');
  const { precache } = T.readSw(ROOT);
  const list = P.list(precache);
  assert.strictEqual(new Set(list).size, list.length, 'each file once');
  assert.ok(!list.some((u) => u.endsWith('/')), 'no folder entries');
  assert.ok(!list.includes(P.FILES), 'the manifest is not planned as a file');
  assert.ok(precache.filter((u) => u.endsWith('/')).length >= 50, 'the folder lines are still there (other tests read them)');
});

test('groups: game folders are their game; Home, menus and shared css/js are the shell; word data goes with the word games', () => {
  const man = JSON.parse(fs.readFileSync(path.join(ROOT, 'sw-files.json'), 'utf8'));
  assert.deepStrictEqual(P.groups('./games/dice/index.html', man), ['dice']);
  for (const u of ['./index.html', './css/common.css', './js/app.js', './js/menu/draw.js', './sw-plan.js', './offline.html', './whatsnew/index.html', './js/changelog-old.js'])
    assert.ok(P.isShell(u, man), u + ' is in the shell');
  assert.deepStrictEqual(P.groups('./js/words/words-data.js', man).filter((g) => ['codewords', 'hive', 'wordhunt'].includes(g)).sort(), ['codewords', 'hive', 'wordhunt']);
  // A file the manifest does not know yet goes by its folder.
  assert.deepStrictEqual(P.groups('./games/newgame/x.js', man), ['newgame']);
  assert.deepStrictEqual(P.groups('./js/new.js', man), []);
  // Every shell page's tags are in the shell (Home works offline from the first install).
  const shellPages = Object.keys(man.files).filter((u) => u.endsWith('.html') && P.isShell(u, man));
  for (const p of shellPages) {
    const h = fs.readFileSync(path.join(ROOT, p), 'utf8'), dir = path.posix.dirname(p.slice(2));
    for (const m of h.matchAll(/<script\b[^>]*\bsrc="([^"]+)"|<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"/g)) {
      const f = './' + path.posix.normalize(path.posix.join(dir, (m[1] || m[2]).split(/[?#]/)[0]));
      assert.ok(P.isShell(f, man), p + ' loads ' + f + ', which is not in the shell');
    }
  }
  // Each game's page and the files it loads are in that game's group (or the shell).
  for (const id of P.allGames(Object.keys(man.files))) {
    const p = './games/' + id + '/index.html', files = P.gameFiles(Object.keys(man.files), man, id);
    if (!man.files[p]) continue;
    const h = fs.readFileSync(path.join(ROOT, p), 'utf8');
    for (const m of h.matchAll(/<script\b[^>]*\bsrc="([^"]+)"|<link\b[^>]*\brel="stylesheet"[^>]*\bhref="([^"]+)"/g)) {
      const f = './' + path.posix.normalize(path.posix.join('games/' + id, (m[1] || m[2]).split(/[?#]/)[0]));
      assert.ok(P.isShell(f, man) || files.includes(f), id + ' loads ' + f + ', not in its group');
    }
  }
});

function fakeMan(version) {
  return { version, files: {
    './index.html': ['h-index', 1000, '', 400], './js/app.js': ['h-app', 2000, '', 800],
    './games/a/index.html': ['h-a', 300, 'a', 100], './games/a/a.js': ['h-a-js', 5000, 'a', 2000],
    './games/b/index.html': ['h-b', 300, 'b', 100], './games/b/b.js': ['h-b-js', 7000, 'b', 3000],
    './js/shared.js': ['h-sh', 900, 'a b', 300],
  } };
}
const LIST = ['./index.html', './js/app.js', './games/a/index.html', './games/a/a.js', './games/b/index.html', './games/b/b.js', './js/shared.js'];

test('plan: an update with one changed file downloads only that file', () => {
  const man = fakeMan('v2');
  const old = {};
  for (const u of LIST) old[u] = man.files[u][0];
  old['./games/a/a.js'] = 'h-a-js-OLD';
  const p = P.plan({ list: LIST, man, version: 'v2', games: ['a'], shell: true, old });
  assert.deepStrictEqual(p.fetch, ['./games/a/a.js']);
  assert.deepStrictEqual(p.keep, ['./index.html', './js/app.js', './games/a/index.html', './js/shared.js']);
  assert.strictEqual(p.bytes, 5000);
});

test('plan: a stale manifest (another version) trusts no hash: everything wanted is a download', () => {
  const man = fakeMan('v1'), old = {};
  for (const u of LIST) old[u] = man.files[u][0];
  const p = P.plan({ list: LIST, man, version: 'v2', games: [], shell: true, old });
  assert.deepStrictEqual(p.keep, []);
  assert.deepStrictEqual(p.fetch, ['./js/app.js', './index.html']);   // pages last
});

test('plan: first install is the shell only; games come with their shared files; pages go last', () => {
  const man = fakeMan('v2');
  assert.deepStrictEqual(P.plan({ list: LIST, man, version: 'v2', games: [], shell: true, old: {} }).fetch, ['./js/app.js', './index.html']);
  assert.deepStrictEqual(P.gameFiles(LIST, man, 'b'), ['./games/b/index.html', './games/b/b.js', './js/shared.js']);
  assert.deepStrictEqual(P.plan({ list: LIST, man, version: 'v2', games: ['b'], shell: false, old: {} }).fetch, ['./games/b/b.js', './js/shared.js', './games/b/index.html']);
  assert.strictEqual(P.wanted(LIST, man, 'all', false).length, 5);
  assert.deepStrictEqual(P.cachedGames(['./index.html', './games/b/', './games/a/a.js', './games/a/index.html']), ['b', 'a']);
  assert.strictEqual(P.bytes(P.gameFiles(LIST, man, 'a'), man, true), 2400);
  assert.strictEqual(P.size(2400), 'about 2 KB');
  assert.strictEqual(P.size(3.14e6), 'about 3.1 MB');
});

test('hashes: the tool and the worker cut SHA-256 the same way', () => {
  const crypto = require('crypto');
  const d = crypto.createHash('sha256').update('abc').digest();
  assert.strictEqual(P.hex(d), 'ba7816bf8f01cfea');
  assert.strictEqual(T.hashOf(Buffer.from('abc')), 'ba7816bf8f01cfea');
  assert.strictEqual(P.hex(new Uint8Array(d).buffer), 'ba7816bf8f01cfea');
});
