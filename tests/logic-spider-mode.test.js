// Spider Red & Black mode rules (Linked games Phase 7.2). Run: node --test tests/logic-spider-mode.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const SP = require('../games/spider/spider.js');
const M = require('../games/spider/spider-mode.js');
const P = require('../tools/spider-probe.js');

// A card from rank and run: suit = run % 4 (0 spades, 1 hearts, 2 diamonds, 3 clubs); red = hearts, diamonds.
const card = (r, run) => (run || 0) * 13 + r - 1;
const board = (cols, down, stock) => {
  const b = { ns: 4, cols: [], down: [], stock: stock || [], home: [] };
  for (let i = 0; i < 10; i++) { b.cols.push((cols[i] || []).map(([r, run]) => card(r, run))); b.down.push((down || [])[i] || 0); }
  return b;
};

test('red & black: a run moves together when colours alternate, not by suit', () => {
  // col 0: 9S 8H 7C 6D (alternating); col 1: 9H 8D (both red); col 2: 7H; col 3: empty
  const b = board([[[9, 0], [8, 1], [7, 3], [6, 2]], [[9, 1], [8, 2]], [[7, 1]], []]);
  assert.equal(M.runLen(b, 0), 4);
  assert.equal(M.runLen(b, 1), 1, 'red on red does not link');
  assert.ok(M.linked(card(8, 1), card(9, 0)) && !M.linked(card(8, 1), card(9, 2)));
  assert.equal(M.check(b, [0, 3, 4]), '', 'the whole alternating run to an empty column');
  assert.equal(M.check(b, [1, 3, 2]), 'run', 'red on red cannot move together');
  assert.equal(M.check(b, [2, 1, 1]), '', 'a card still goes on any card a rank higher: 7H on 8D');
  assert.equal(M.check(b, [2, 0, 1]), 'fit');
  assert.equal(SP.runLen(Object.assign({}, b, { ns: 4 }), 0), 1, 'base Spider (by suit) differs');
});

test('red & black: a K..A in alternating colours goes home; a one-suit run does not', () => {
  const alt = [];
  for (let r = 13; r >= 2; r--) alt.push([r, r % 2 ? 0 : 1]);   // K spades, Q hearts, J spades ... 2 hearts
  const b = board([alt, [[1, 3]], [[5, 0]]], [0, 0, 0]);       // A clubs (black) goes on the 2 of hearts
  const out = M.apply(b, [1, 0, 1]);
  assert.deepEqual(out.home, [0]);
  assert.equal(b.home.length, 1);
  assert.equal(b.cols[0].length, 0);
  const one = [];
  for (let r = 13; r >= 1; r--) one.push([r, 0]);
  const b2 = board([one]);
  assert.equal(M.fullRun(b2, 0), false, 'K..A of spades is not alternating');
  assert.equal(M.runLen(b2, 0), 1);
});

test('red & black: deal, codes, no clash with Spider codes', () => {
  const d = M.fromCode('SPR-00042');
  assert.equal(d.code, 'SPR-00042');
  assert.equal(d.mode, 'two');
  assert.deepEqual(d.board.cols.map((c) => c.length), [6, 6, 6, 6, 5, 5, 5, 5, 5, 5]);
  assert.equal(d.board.stock.length, 50);
  assert.deepEqual([].concat(...d.board.cols, d.board.stock).sort((x, y) => x - y), Array.from({ length: 104 }, (_, i) => i));
  assert.deepEqual(M.fromCode('spr 42').board, d.board, 'same code, same deal');
  assert.notDeepEqual(d.board.cols, SP.fromCode('SP4-00042').board.cols, 'not the 4-suit deal of the same number');
  assert.equal(M.parseCode('R-7').code, 'SPR-00007');
  assert.equal(M.parseCode('123').code, 'SPR-00123');
  assert.ok(M.isCode('SPR-1') && M.isCode('r 99999') && !M.isCode('SP4-00001') && !M.isCode('123'));
  assert.equal(SP.parseCode('SPR-00001'), null, 'Spider codes stay as they were');
  assert.equal(M.parseCode('SPR-123456'), null);
  assert.match(M.randomCode(() => 0.5), /^SPR-50000$/);
});

test('red & black: hint, tap move, replay, stuck', () => {
  const b = board([[[9, 0], [8, 1]], [[7, 3]], [[7, 1]], [[10, 2]]], [1, 0, 0, 0]);
  // tapping the 7 of clubs: onto the red 8 (links up)
  assert.deepEqual(M.bestMove(b, 1, 0), [1, 0, 1]);
  const h = M.hint(b);
  assert.ok(h && !M.check(b, h));
  const d = M.fromCode('SPR-00011');
  const list = [];
  const cur = M.clone(d.board);
  for (let i = 0; i < 60; i++) {
    const m = M.hint(cur);
    if (!m) break;
    list.push(m); M.apply(cur, m);
  }
  const r = M.replay(d, list.concat([[0, 0, 1]]));
  assert.equal(r.ok, list.length, 'a bad move stops the replay');
  assert.deepEqual(r.board, cur);
  assert.equal(M.stuck(board([[[5, 0]], [[9, 1]]].concat(Array.from({ length: 8 }, () => [[3, 3]])))), true);
});

test('red & black: the sim probe (alt) plays the same as the shipped rules', () => {
  for (const seed of [3, 17, 99]) {
    const d = M.fromCode(M.formatCode(seed));
    const deck = [].concat(...d.board.cols.map((c) => c)).length;
    assert.equal(deck, 54);
    // Build the probe board from the same cards.
    const pb = { ns: 4, ncol: 10, colour: false, alt: true, cols: d.board.cols.map((c) => c.slice()), down: d.board.down.slice(),
      stock: d.board.stock.slice(), home: [], cells: [] };
    const mb = M.clone(d.board);
    const rnd = SP.mulberry32(seed);
    for (let i = 0; i < 300; i++) {
      const a = M.moves(mb).map(String).sort(), b = P.moves(pb).map((m) => String(m[0] === P.STOCK ? [M.STOCK] : m)).sort();
      assert.deepEqual(a, b, 'same moves, seed ' + seed + ' step ' + i);
      let m = a.length ? a[Math.floor(rnd() * a.length)].split(',').map(Number) : null;
      if (!m || rnd() < 0.08) { if (M.check(mb, [M.STOCK])) { if (!m) break; } else m = [M.STOCK]; }
      M.apply(mb, m); P.apply(pb, m[0] === M.STOCK ? [P.STOCK] : m);
      assert.equal(mb.home.length, pb.home.length);
    }
  }
});
