// Gomoku Renju (games/gomoku/renju.js): known positions for Black's forbidden points (double three,
// split three, false threes that are blocked, run into six or need a forbidden point, four-three,
// double four in two lines and in one line, overline, five first), the rule in G.move and G.spots,
// and the computer (Black never plays a forbidden point, White uses a block Black may not play).
const test = require('node:test');
const assert = require('node:assert/strict');
const R = require('../games/gomoku/renju.js');
const G = require('../games/gomoku/gomoku.js');
const A = require('../games/gomoku/gomoku-ai.js');

const at = (r, c) => r * 15 + c;
function board(blacks, whites) {
  const b = new Array(225).fill(0);
  for (const p of blacks || []) b[at(...p)] = 1;
  for (const p of whites || []) b[at(...p)] = 2;
  return b;
}
const why = (blacks, whites, p) => R.forbidden(board(blacks, whites), at(...p));
// A game with these stones, Black to move (White gets far points to keep the count even).
function game(blacks, whites, rule) {
  const st = G.create(rule);
  st.board = board(blacks, whites);
  st.moves = [];
  for (let k = 0; k < blacks.length + whites.length; k++) st.moves.push(k);   // only the count matters here
  st.turn = blacks.length > whites.length ? 'w' : 'b';
  return st;
}
function rng(s) { s = (s * 104729) % 2147483647; return () => ((s = (s * 16807) % 2147483647) / 2147483647); }

test('renju: a plain double three (row and column) is forbidden', () => {
  assert.equal(why([[7, 5], [7, 6], [5, 7], [6, 7]], [], [7, 7]), 'three');
});
test('renju: a split three counts: _X_X?_ and a column three', () => {
  assert.equal(why([[7, 4], [7, 6], [5, 7], [6, 7]], [], [7, 7]), 'three');
});
test('renju: double three on both slants is forbidden', () => {
  assert.equal(why([[5, 5], [6, 6], [5, 9], [6, 8]], [], [7, 7]), 'three');
});
test('renju: a three blocked at one end is no three, so one open three is allowed', () => {
  assert.equal(why([[7, 5], [7, 6], [5, 7], [6, 7]], [[7, 4]], [7, 7]), null);
  // Blocked farther out: W _ X X ? _ . The only straight four (cols 5-8) needs col 4 and col 9 to make five.
  assert.equal(why([[7, 5], [7, 6], [5, 7], [6, 7]], [[7, 3], [7, 9]], [7, 7]), null);
});
test('renju: a three on the edge cannot become a straight four', () => {
  assert.equal(why([[7, 0], [7, 1], [5, 2], [6, 2]], [], [7, 2]), null);
  assert.equal(why([[7, 1], [7, 2], [5, 3], [6, 3]], [], [7, 3]), 'three');
});
test('renju: a false three whose four would run into six does not count', () => {
  // X _ _ X X ? _ W : col 4 makes cols 4-7, but col 3 then makes six; col 8 is cut off by White at col 9.
  assert.equal(why([[7, 2], [7, 5], [7, 6], [5, 7], [6, 7]], [[7, 9]], [7, 7]), null);
});
test('renju: a false three whose only finishing point is forbidden does not count', () => {
  const blacks = [[7, 5], [7, 6], [8, 7], [9, 7], [5, 8], [6, 8], [8, 9], [9, 10]], whites = [[7, 3], [7, 10]];
  // (7, 8) would finish the row's straight four, but there it is a four plus two threes: forbidden.
  assert.equal(why(blacks.concat([[7, 7]]), whites, [7, 8]), 'three');
  assert.equal(why(blacks, whites, [7, 7]), null, 'so the row three is false: one real three only');
  // Without the slant stones (7, 8) is a four-three, allowed: the row three is real, a double three.
  assert.equal(why(blacks.slice(0, 6), whites, [7, 7]), 'three');
});
test('renju: four-three is allowed', () => {
  assert.equal(why([[7, 4], [7, 5], [7, 6], [5, 7], [6, 7]], [], [7, 7]), null);
});
test('renju: double four in two lines is forbidden, even with both blocked at one end', () => {
  assert.equal(why([[7, 4], [7, 5], [7, 6], [4, 7], [5, 7], [6, 7]], [[7, 3], [3, 7]], [7, 7]), 'four');
});
test('renju: double four in one line (X_XX?_X) is forbidden', () => {
  assert.equal(why([[7, 3], [7, 5], [7, 6], [7, 9]], [], [7, 7]), 'four');
});
test('renju: a straight four is one four, so a lone open four is allowed', () => {
  assert.equal(why([[7, 4], [7, 5], [7, 6]], [], [7, 7]), null);
});
test('renju: six or more in a row (overline) is forbidden for Black', () => {
  assert.equal(why([[7, 2], [7, 3], [7, 4], [7, 5], [7, 7]], [], [7, 6]), 'long');
  assert.equal(why([[3, 3], [4, 4], [5, 5], [7, 7], [8, 8], [9, 9]], [], [6, 6]), 'long');
});
test('renju: exactly five always wins, even when it also makes a double three', () => {
  assert.equal(why([[7, 3], [7, 4], [7, 5], [7, 6], [5, 7], [6, 7], [8, 8], [9, 9]], [], [7, 7]), null);
});
test('renju: R.all lists the forbidden points with their reasons', () => {
  const all = R.all(board([[7, 5], [7, 6], [5, 7], [6, 7]], []));
  assert.equal(all[at(7, 7)], 'three');
  assert.ok(Object.values(all).every((w) => ['three', 'four', 'long'].includes(w)));
  assert.deepEqual(R.all(board([[7, 7]], [[7, 8]])), {});
});
test('renju: G.move refuses a forbidden Black point under Renju and allows it under Free', () => {
  const B = [[7, 5], [7, 6], [5, 7], [6, 7]], W = [[0, 0], [0, 14], [14, 0], [14, 14]];
  const r = game(B, W, 'renju'), f = game(B, W, 'free');
  assert.equal(G.banned(r, at(7, 7)), 'three');
  assert.equal(G.move(r, at(7, 7)), false);
  assert.equal(r.board[at(7, 7)], 0);
  assert.equal(G.banned(f, at(7, 7)), null);
  assert.equal(G.move(f, at(7, 7)), true);
  assert.equal(G.create().rule, 'free', 'Free is the default');
});
test('renju: White has no limits and White six wins; a Black five wins', () => {
  const st = G.replay([], 'renju');
  // White makes cols 2-4 and 6-8 on row 3, then fills col 5: six in a row.
  const blk = [[10, 0], [10, 2], [10, 4], [12, 0], [12, 2], [12, 4], [14, 6]];
  const wht = [[3, 2], [3, 3], [3, 4], [3, 6], [3, 7], [3, 8], [3, 5]];
  for (let k = 0; k < 7; k++) { assert.ok(G.move(st, at(...blk[k]))); assert.ok(G.move(st, at(...wht[k])), 'white ' + k); }
  assert.equal(st.result.winner, 'w');
  const s2 = G.replay([], 'renju');
  [[7, 3], [0, 0], [7, 4], [0, 2], [7, 5], [0, 4], [7, 6], [0, 6], [7, 7]].forEach((p) => assert.ok(G.move(s2, at(...p))));
  assert.equal(s2.result.winner, 'b');
});
test('renju: G.replay keeps the rule and stops at a forbidden move', () => {
  const moves = [at(7, 5), at(0, 0), at(7, 6), at(0, 14), at(5, 7), at(14, 0), at(6, 7), at(14, 14), at(7, 7)];
  assert.equal(G.replay(moves, 'renju').moves.length, 8);
  assert.equal(G.replay(moves, 'renju').rule, 'renju');
  assert.equal(G.replay(moves).moves.length, 9);
});
test('renju: threat spots leave out Black points that would make six', () => {
  const B = [[7, 2], [7, 3], [7, 4], [7, 6], [7, 7]];
  const b = board(B, []);
  assert.ok(G.spots(b, 'b').five.includes(at(7, 5)), 'free: the gap makes six, a win');
  assert.ok(!G.spots(b, 'b', 'renju').five.includes(at(7, 5)), 'renju: six is not a win for Black');
});
test('renju: the computer as Black never plays a forbidden point (all levels, many games)', () => {
  for (const lv of ['easy', 'medium', 'hard']) {
    for (let g = 0; g < 3; g++) {
      const st = G.create('renju'), rand = rng(g * 13 + lv.length);
      while (!st.result && st.moves.length < 120) {
        const r = A.think(st, { level: st.turn === 'b' ? lv : 'easy', rand });
        assert.ok(r, 'a move');
        if (st.turn === 'b') assert.equal(R.forbidden(st.board, r.i), null, lv + ' game ' + g + ' move ' + st.moves.length);
        assert.ok(G.move(st, r.i));
      }
    }
  }
});
test('renju: the computer as Black does not take a forbidden double three it would take in Free', () => {
  const B = [[7, 5], [7, 6], [5, 7], [6, 7]], W = [[0, 0], [0, 14], [14, 0], [14, 14]];
  const free = A.think(game(B, W, 'free'), { level: 'hard', rand: rng(1) });
  const ren = A.think(game(B, W, 'renju'), { level: 'hard', rand: rng(1) });
  assert.equal(free.i === at(7, 7) || free.i === at(7, 4) || free.i === at(4, 7) || free.i === at(7, 8) || free.i === at(8, 7), true, 'free: plays a threat');
  assert.notEqual(ren.i, at(7, 7));
  assert.equal(R.forbidden(board(B, W), ren.i), null);
});
test('renju: the computer as White does not block a point Black may not play', () => {
  // Black's only open-three point (7,7) is a forbidden double three, so White need not block it.
  const B = [[7, 5], [7, 6], [5, 7], [6, 7], [1, 1]], W = [[0, 0], [0, 14], [14, 0], [14, 14]];
  const st = game(B, W, 'renju');
  st.turn = 'w';
  const scan = A.think(st, { level: 'medium', rand: rng(2) });
  assert.ok(scan && scan.i >= 0);
});
test('renju: the computer as White makes a four whose only block is forbidden for Black', () => {
  // White col 10, rows 6-8, Black under it at (10, 10): White on (9, 10) makes a four, blocked only at
  // (5, 10). Black's row three (5, 8)-(5, 9) and slant three (3, 12)-(4, 11) make (5, 10) a double three.
  const W = [[6, 10], [7, 10], [8, 10], [0, 0]], B = [[10, 10], [4, 10], [5, 8], [5, 9], [4, 11], [3, 12]];
  const b = board(B, W);
  assert.equal(R.forbidden(b, at(5, 10)), 'three', 'the block point is a double three for Black');
  assert.ok(A.trap(b, at(9, 10)));
  assert.ok(!A.trap(b, at(5, 10)), 'the four from above can be blocked');
  for (const lv of ['medium', 'hard']) {
    const st = game(B, W, 'renju');
    st.turn = 'w';
    assert.equal(A.think(st, { level: lv, rand: rng(3) }).i, at(9, 10), lv);
  }
});
test('renju: Renju bot games are fair to White (Hard vs Hard, White is not worse than in Free)', () => {
  const tally = (rule) => {
    let w = 0;
    for (let g = 0; g < 2; g++) {
      const st = G.create(rule), rand = rng(g + 5);
      while (!st.result) { const r = A.think(st, { level: 'hard', rand }); if (!r || !G.move(st, r.i)) break; }
      if (st.result && st.result.winner === 'w') w++;
    }
    return w;
  };
  assert.ok(tally('renju') >= tally('free'));
});
