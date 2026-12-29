// Pip Picnic logic tests: the eat rule, refused and stranded taps, win and stuck, undo-free state, and the solver
// over all 5 levels (each can be won; levels 3-5 have a losing order; levels 1-2 cannot be lost).
// Run: node --test tests/logic-pippicnic.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const ROOT = path.join(__dirname, '..');
const P = require('../games/pippicnic/logic/picnic.js');
const LEVELS = require('../games/pippicnic/data/levels.js');

const lv = (rows) => ({ id: 't', rows });

test('pippicnic: ants eat what they reach through empty cells and their own colour', () => {
  // a = a ring of red round a blue centre, plus a blue pixel outside
  const L = lv(['rrr.', 'rbr.', 'rrrb']);
  let s = P.newGame(L);
  assert.equal(s.total, 10);
  assert.deepEqual(P.reach(s, 'b').map((e) => e.i), [11], 'only the outside blue');
  assert.equal(P.reach(s, 'r').length, 8, 'the ring is all reachable');
  const r = P.tap(s, 'r');
  assert.ok(r.ok); assert.equal(r.eaten.length, 8); assert.equal(r.left, 0);
  s = r.state;
  assert.deepEqual(P.reach(s, 'b').map((e) => e.i).sort((a, b) => a - b), [5, 11], 'the centre opens up');
  s = P.tap(s, 'b').state;
  assert.ok(P.won(s)); assert.ok(!P.lost(s)); assert.deepEqual(s.taps, ['r', 'b']);
});

test('pippicnic: a blocked tap is refused for free; a half-hidden colour strands crumbs', () => {
  const L = lv(['rrr.', 'rbr.', 'rrrb']);
  const s = P.newGame(L);
  const walled = P.newGame(lv(['rrr', 'rbr', 'rrr']));
  const no = P.tap(walled, 'b');
  assert.equal(no.ok, false); assert.equal(no.why, 'blocked'); assert.equal(no.state, walled, 'state unchanged');
  assert.equal(walled.swarms.b, 1, 'swarm kept');
  const r = P.tap(s, 'b');
  assert.ok(r.ok); assert.equal(r.eaten.length, 1); assert.equal(r.left, 1, '1 crumb walled in');
  assert.equal(s.cells[11], 'b', 'tap never changes the old state');
  assert.deepEqual(P.stranded(r.state), ['b']);
  assert.ok(P.lost(r.state), 'stranded = lost');
  assert.equal(P.tap(r.state, 'b').why, 'none', 'the swarm is out');
  const done = P.tap(P.tap(walled, 'r').state, 'b').state;
  assert.equal(P.tap(done, 'b').why, 'gone');
});

test('pippicnic: swarms from the level, nest cells on the bottom rim, paths from the nest', () => {
  const L = { id: 't', rows: ['ab', 'ab'], swarms: { a: 2 } };
  const s = P.newGame(L);
  assert.deepEqual(s.swarms, { a: 2, b: 1 });
  const W = 4, H = 4;
  const n0 = P.nestCell(s, 0, 2), n1 = P.nestCell(s, 1, 2);
  assert.equal(Math.floor(n0 / W), H - 1); assert.equal(Math.floor(n1 / W), H - 1);
  assert.ok(n0 % W < n1 % W, 'nests left to right');
  const r = P.reach(s, 'a', n0);
  const p = P.path(r.prev, r[0].r);
  assert.equal(p[0], n0, 'the walk starts at the nest');
  for (let k = 1; k < p.length; k++) {
    const a = p[k - 1], b = p[k];
    assert.equal(Math.abs(a % W - b % W) + Math.abs(Math.floor(a / W) - Math.floor(b / W)), 1, 'one step at a time');
  }
  assert.deepEqual(P.colours({ rows: ['ab'], order: ['b', 'a'] }).map((c) => c.key), ['b', 'a']);
});

test('pippicnic: 5 levels, 2-5 colours, pictures from Nonogram, palettes complete', () => {
  assert.equal(LEVELS.length, 5);
  const N = require('../games/nonogram/nonogram.js');
  global.Nonogram = N; require('../games/nonogram/pictures.js');
  const count = {}, ids = {};
  N.PICTURES.forEach((p) => { count[p.size] = (count[p.size] || 0) + 1; ids['N' + p.size + '-' + String(count[p.size]).padStart(4, '0')] = p; });
  LEVELS.forEach((L, k) => {
    assert.equal(L.id, k + 1);
    const cols = P.colours(L);
    assert.ok(cols.length >= 2 && cols.length <= 5, L.name + ': ' + cols.length + ' colours');
    cols.forEach((c) => assert.ok(L.pal[c.key] && /^#[0-9a-f]{6}$/.test(L.pal[c.key][0]) && L.pal[c.key][1], L.name + ': palette ' + c.key));
    const src = ids[L.from];
    assert.ok(src, L.name + ': from ' + L.from);
    assert.equal(L.rows.length, src.rows.length, L.name + ': same size as its Nonogram picture');
    let lostPx = 0, added = 0, all = 0;
    L.rows.forEach((row, y) => { for (let x = 0; x < row.length; x++) {
      all++; if (src.rows[y][x] !== '.' && row[x] === '.') lostPx++; if (src.rows[y][x] === '.' && row[x] !== '.') added++;
    } });
    assert.equal(lostPx, 0, L.name + ': every Nonogram pixel is still there');
    assert.ok(added <= all * 0.1, L.name + ': at most a few pixels added (' + added + ', the cupcake case is filled with cream)');
    assert.ok(L.tip && L.name);
  });
  assert.ok(LEVELS[0].rows.length * LEVELS[0].rows[0].length <= 100, 'level 1 is small');
});

test('pippicnic: the solver proves every level, and wrong orders fail on 3-5', () => {
  const want = [[2, 0], [3, 0]];
  LEVELS.forEach((L, k) => {
    const r = P.solve(L);
    assert.ok(r.wins.length > 0, L.name + ' can be won');
    // replay one win and one loss through tap()
    let s = P.newGame(L);
    r.wins[0].forEach((c) => { s = P.tap(s, c).state; });
    assert.ok(P.won(s), L.name + ': the winning order wins');
    if (k < 2) {
      assert.deepEqual([r.wins.length, r.losses.length], want[k], L.name + ': cannot be lost');
      assert.equal(P.randomWinRate(L, 200, 3), 1, L.name + ': any taps win');
    } else {
      assert.ok(r.losses.length > 0, L.name + ': has a losing order');
      s = P.newGame(L);
      r.losses[0].forEach((c) => { s = P.tap(s, c).state; });
      assert.ok(P.lost(s) && !P.won(s), L.name + ': the losing order is stuck');
      const rate = P.randomWinRate(L, 600, 5);
      assert.ok(rate > 0.1 && rate < 0.7, L.name + ': a random tapper wins ' + rate);
    }
    assert.ok(P.hint(P.newGame(L)), L.name + ': a hint from the start');
  });
  // level 5 needs an order over the colours: icing before cherry, bands before case
  const lost = P.solve(LEVELS[4]).losses.map((o) => o.join(''));
  assert.ok(lost.includes('r') && lost.some((o) => /^[^n]*t/.test(o)), 'Cupcake: cherry first or case before bands fails');
});

test('pippicnic: hint is a winning first tap, null when lost', () => {
  const L = LEVELS[2];
  let s = P.newGame(L);
  for (let i = 0; i < 4 && !P.won(s); i++) { const h = P.hint(s); assert.ok(h); s = P.tap(s, h).state; }
  assert.ok(P.won(s));
  const bad = P.tap(P.newGame(L), 'w').state;
  assert.equal(P.hint(bad), null);
});

test('pippicnic: in the menu, Stats, the offline list and light only', () => {
  const Menu = require('../js/menu.js');
  const g = Menu.GAMES.find((x) => x.id === 'pippicnic');
  assert.ok(g && g.group === 'pics' && g.name === 'Pip Picnic');
  assert.equal(g.open((k) => (k === 'og.pippicnic.v1' ? { cur: 3, taps: ['g', 'n'] } : null)).code, 'Level 3');
  assert.equal(g.open(() => ({ cur: 1, taps: [] })), null);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  const dir = path.join(ROOT, 'games', 'pippicnic');
  (function walk(d, rel) {
    for (const f of fs.readdirSync(d)) {
      const p = path.join(d, f), r = rel + f;
      if (fs.statSync(p).isDirectory()) walk(p, r + '/');
      else if (!/\.md$/.test(f)) assert.ok(sw.includes(`'./games/pippicnic/${r}'`), 'precached: ' + r);
    }
  })(dir, '');
  const html = fs.readFileSync(path.join(dir, 'index.html'), 'utf8');
  assert.match(html, /data-theme-only="light"/);
  assert.ok(!/https?:\/\//.test(html.replace(/<meta[^>]*>/g, '')), 'no outside address');
  assert.ok(fs.readFileSync(path.join(ROOT, 'js/stats.js'), 'utf8').includes("id: 'pippicnic'"));
  assert.ok(!/Food Hunt/i.test(fs.readdirSync(dir, { recursive: true }).filter((f) => /\.(js|html|css)$/.test(f)).map((f) => fs.readFileSync(path.join(dir, f), 'utf8')).join('')), 'no source name');
});
