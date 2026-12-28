// Pip Rows at a table: Host only, Host + Play, Player (games/piprows/piprows-table.js).
const test = require('node:test');
const assert = require('node:assert');
const R = require('../games/piprows/piprows.js');
const T = require('../games/piprows/piprows-table.js');

// Play a sheet's part with a simple rule (first pick, else skip) and return what it saw.
function step(P) {
  if (!P.turn || P.turn.ended) T.roll(P);
  const U = P.turn;
  if (U.step === 'white') { const rs = T.whiteRows(P); T.markWhite(P, rs.length ? rs[0] : null); }
  if (U.step === 'colour') { const ps = T.colourPicks(P); T.markColour(P, ps.length ? ps[0] : null); }
  return U;
}
// A turn with chosen dice (no auto skip).
function turnWith(P, dice) {
  P.turn = { n: P.n, dice: dice.slice(), w: dice[0] + dice[1], mine: T.mine(P), step: 'white', white: -1,
    wl: [0, 0, 0, 0], cl: [0, 0, 0, 0], miss: false, ended: false, auto: false };
  return P.turn;
}

test('same code, same dice: the host and every seat see turn n alike for 60 turns', () => {
  const H = T.newHost('R-40718', ['Ana', 'Ben', 'Cai', 'Dee']);
  const seats = [0, 1, 2, 3].map((s) => T.newTable('r 40718', { size: 4, seat: s }));
  const hp = T.newTable('R-40718', { names: ['Ana', 'Ben', 'Cai', 'Dee'], seat: 0 });
  T.hostNext(H);
  for (let n = 0; n < 60; n++) {
    const hd = T.hostDice(H);
    assert.deepStrictEqual(hd, R.roll(40718, n));
    for (const P of seats.concat([hp])) {
      if (P.over) continue;
      assert.strictEqual(P.n, n);
      const U = step(P);
      assert.deepStrictEqual(U.dice, hd, 'turn ' + n);
      assert.strictEqual(U.mine, T.roller(n, 4) === P.seat);
    }
    T.hostNext(H);
  }
});

test('roller rule: only the roller opens step 2 and only the roller takes a miss', () => {
  const me = T.newTable('R-00042', { size: 3, seat: 1 });
  // Turn 0 is seat 0's roll: white only, no miss on a skip.
  turnWith(me, [3, 4, 1, 1, 1, 1]);
  assert.strictEqual(me.turn.mine, false);
  T.markWhite(me, null);
  assert.strictEqual(me.turn.step, 'done');
  assert.strictEqual(T.me(me).miss, 0);
  assert.strictEqual(me.n, 1);
  // Turn 1 is mine: step 2 opens; skipping both is a miss.
  turnWith(me, [3, 4, 2, 2, 2, 2]);
  assert.strictEqual(me.turn.mine, true);
  T.markWhite(me, null);
  assert.strictEqual(me.turn.step, 'colour');
  assert.ok(T.colourPicks(me).length > 0);
  assert.ok(T.colourPicks(me).some((q) => q.r === 0 && q.v === 5));
  T.markColour(me, null);
  assert.strictEqual(T.me(me).miss, 1);
  assert.strictEqual(me.turn.miss, true);
  // A colour cross is no miss.
  me.n = 4; turnWith(me, [1, 2, 3, 1, 1, 1]);
  assert.strictEqual(me.turn.mine, true);
  T.markWhite(me, 0);
  T.markColour(me, { r: 0, v: 4 });
  assert.strictEqual(T.me(me).miss, 1);
  assert.deepStrictEqual(T.me(me).x[0], [1, 2]);
});

test('roll: a sheet with no box for the white sum skips by itself', () => {
  const P = T.newTable('R-00042', { size: 2, seat: 1 });
  for (let r = 0; r < 4; r++) T.me(P).x[r] = [9];
  // Berry/Sun 9 = value 11, Leaf/Sky 9 = value 3: only 12 (Berry, Sun) or 2 (Leaf, Sky) are left, and those need 5 crosses.
  P.n = 0; T.roll(P);
  if (P.turn.w !== 12 && P.turn.w !== 2) { assert.strictEqual(P.turn.auto, true); assert.strictEqual(P.turn.step, 'done'); }
});

test('locks: my own lock, a reported lock, take it back; 2 locks end the game after the turn', () => {
  const P = T.newTable('R-00042', { size: 2, seat: 1 });
  T.me(P).x[0] = [0, 1, 2, 3, 4];
  turnWith(P, [6, 6, 1, 1, 1, 1]);
  T.markWhite(P, 0);
  assert.strictEqual(T.me(P).lk[0], 1);
  assert.deepStrictEqual(P.locked, [1, 0, 0, 0]);
  assert.strictEqual(P.over, false);
  assert.strictEqual(T.report(P, 0), false, 'my own lock cannot be taken back');
  assert.strictEqual(T.report(P, 2), true);
  assert.strictEqual(P.over, true);
  assert.strictEqual(P.why, 'locks');
  assert.strictEqual(T.report(P, 2), true, 'a wrong tap comes off');
  assert.strictEqual(P.over, false);
  // Reported mid-turn: the row closes at once, the end waits for the turn to end.
  turnWith(P, [1, 1, 1, 1, 1, 1]);
  T.report(P, 3);
  assert.strictEqual(P.over, false);
  assert.ok(T.whiteRows(P).indexOf(3) < 0);
  T.markWhite(P, null);
  assert.strictEqual(P.over, true);
  assert.strictEqual(R.score(T.me(P)), T.score(P));
});

test('a lock in step 1 closes that row for my step 2', () => {
  const P = T.newTable('R-00042', { size: 2, seat: 0 });
  T.me(P).x[0] = [0, 1, 2, 3, 4];
  turnWith(P, [6, 6, 6, 1, 1, 1]);
  T.markWhite(P, 0);
  assert.strictEqual(P.turn.step, 'colour');
  assert.ok(T.colourPicks(P).every((q) => q.r !== 0));
});

test('end: my 4th miss ends it; Game over ends it between turns only', () => {
  const P = T.newTable('R-00042', { size: 2, seat: 0 });
  T.me(P).miss = 3;
  turnWith(P, [1, 1, 1, 1, 1, 1]);
  assert.strictEqual(T.callEnd(P), false, 'not in the middle of a turn');
  T.markWhite(P, null); T.markColour(P, null);
  assert.strictEqual(P.over, true);
  assert.strictEqual(P.why, 'misses');
  const Q = T.newTable('R-00042', { size: 2, seat: 1 });
  assert.strictEqual(T.callEnd(Q), true);
  assert.strictEqual(Q.why, 'called');
});

test('host: Roll, Next roll, Back one, rolls so far, lock chips, Game over', () => {
  const H = T.newHost('R-00007', ['Ana', '', 'Cai']);
  assert.deepStrictEqual(H.names, ['Ana', 'Player 2', 'Cai']);
  assert.strictEqual(T.hostDice(H), null);
  T.hostNext(H); assert.deepStrictEqual(T.hostDice(H), R.roll(7, 0));
  T.hostNext(H); T.hostNext(H);
  assert.strictEqual(H.n, 2);
  const past = T.hostPast(H);
  assert.deepStrictEqual(past.map((e) => e.n), [2, 1, 0]);
  assert.deepStrictEqual(past.map((e) => e.a), [2, 1, 0]);
  assert.strictEqual(past[0].w, R.roll(7, 2)[0] + R.roll(7, 2)[1]);
  T.hostBack(H); assert.strictEqual(H.n, 1);
  T.hostLock(H, 1); assert.strictEqual(H.over, false);
  T.hostLock(H, 3); assert.strictEqual(H.over, true); assert.strictEqual(H.why, 'locks');
  assert.strictEqual(T.hostNext(H), false);
  T.hostLock(H, 3); assert.strictEqual(H.over, false, 'taking the lock off goes on');
  T.hostEnd(H); assert.strictEqual(H.why, 'misses');
  T.hostResume(H); assert.strictEqual(H.over, false);
});

test('Host + Play: seat 0 is the host, the size is the names list', () => {
  const P = T.newTable('R-00042', { names: ['Ana', 'Ben', 'Cai'], seat: 0 });
  assert.strictEqual(P.size, 3);
  assert.strictEqual(T.me(P).name, 'Ana');
  assert.strictEqual(T.mine(P, 0), true);
  assert.strictEqual(T.mine(P, 1), false);
  assert.strictEqual(T.mine(P, 3), true);
});

test('valid: saves read back strictly', () => {
  const P = T.newTable('R-00042', { size: 4, seat: 2 });
  step(P); step(P);
  assert.ok(T.valid(T.clone(P)));
  assert.ok(T.valid(T.newHost('R-1', ['a', 'b'])));
  const bad = [null, {}, Object.assign(T.clone(P), { seat: 4 }), Object.assign(T.clone(P), { size: 6 }),
    Object.assign(T.clone(P), { locked: [0, 0, 2, 0] }), Object.assign(T.clone(P), { code: 'nope' }),
    Object.assign(T.newHost('R-1', ['a', 'b']), { names: ['a'] })];
  const Q = T.clone(P); Q.players[0].x[0] = [3, 2]; bad.push(Q);
  bad.forEach((b, i) => assert.strictEqual(T.valid(b), false, 'bad ' + i));
});
