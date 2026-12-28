// Logic tests for Sudoku Learn (v1.244.0): the stepper (games/sudoku/sudoku-steps.js) against the grader on the 1200
// list puzzles, its moves never wrong, every lesson position checked, lesson words fit, the progress save.
// Run: node --test tests/logic-sudoku-learn.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const St = require('../games/sudoku/sudoku-steps.js');
const Su = require('../games/sudoku/sudoku.js');
const G = require('../tools/sudoku-lists/grader.js');
const L = require('../games/sudoku/sudoku-learn.js');
const LISTS = ['hard', 'expert', 'master', 'extreme'];
LISTS.forEach((n) => require('../games/sudoku/lists/' + n + '.js'));
const all = [];
LISTS.forEach((n) => globalThis.SudokuLists[n].forEach((p) => all.push(p.split('').map(Number))));

test('the stepper gives the grader\'s grade and trick counts on all 1200 list puzzles', () => {
  assert.equal(all.length, 1200);
  let bad = 0;
  all.forEach((p) => {
    const a = G.grade(p), b = St.grade(p);
    if (a.level !== b.level || JSON.stringify(a.counts) !== JSON.stringify(b.counts)) bad++;
  });
  assert.equal(bad, 0);
});

test('every Learn-order move on the list puzzles is right (no wrong digit, no right note cleared)', () => {
  const used = {};
  all.forEach((p) => {
    const sol = Su.solve(p).solution;
    St.walk(p, (g, c, mv) => {
      used[mv.trick] = 1;
      if (mv.place) assert.equal(mv.place[1], sol[mv.place[0]], mv.trick + ' places the right digit');
      mv.clear.forEach(([x, m]) => assert.equal(m & (1 << sol[x]), 0, mv.trick + ' keeps the right note'));
      assert.ok(mv.place || mv.clear.length, mv.trick + ' moves');
    });
  });
  ['lastCell', 'boxSingle', 'pointing', 'claiming', 'skyscraper', 'kite', 'wWing', 'emptyRect', 'uniqueRect'].forEach((t) => assert.ok(used[t], t + ' is used'));
});

test('the ring counts: corners and ring hold the same digits on any solved grid', () => {
  assert.equal(St.CORNERS.length, 16); assert.equal(St.RING.length, 16);
  const rng = Su.mulberry32(7);
  for (let k = 0; k < 20; k++) {
    const g = Su.generate('easy', rng).solution;
    St.ringTally(g).forEach(([a, b]) => assert.equal(a, b));
  }
});

test('every lesson position: one answer, right digits and notes, nothing easier moves, the trick finds the ask', () => {
  const ORD = St.ORDER;
  L.LESSONS.forEach((les) => {
    const gr = L.grids(les.id);
    assert.ok(gr.pos.length >= 5, les.id + ' has a Show, a Try and 3 practice positions');
    gr.pos.forEach((p, i) => {
      const tag = les.id + ' #' + i, giv = p.g.split('').map(Number), sol = Su.solve(giv).solution;
      assert.equal(Su.countSolutions(giv), 1, tag + ' has one answer');
      p.b.split('').forEach((v, x) => { if (+v) assert.equal(+v, sol[x], tag + ' board digit right'); if (giv[x]) assert.equal(+v, giv[x], tag + ' keeps givens'); });
      const P = L.position(les.id, i);
      for (let x = 0; x < 81; x++) if (!P.g[x]) assert.ok(P.c[x] & (1 << sol[x]), tag + ' notes keep the right digit');
      assert.equal(!!p.n, !!les.notes, tag + ' notes shown as the lesson says');
      if (les.kind === 'note') {
        const x = p.a.m[0];
        assert.equal(p.a.m[1], St.fresh(P.g).c[x], tag + ' asks for the cell\'s real notes');
        assert.ok(St.POP[p.a.m[1]] >= 2);
        return;
      }
      const end = les.easy || les.trick;
      for (let t = 0; t < ORD.indexOf(end); t++) assert.equal(St.find(ORD[t], P.g, P.c), null, tag + ' ' + ORD[t] + ' (easier) finds nothing');
      const mv = P.mv;
      assert.ok(mv, tag + ' the trick moves');
      if (p.a.p) assert.deepEqual(mv.place, p.a.p, tag + ' the trick places the ask');
      else assert.deepEqual(mv.clear, p.a.c, tag + ' the trick clears the ask');
      if (les.trick === 'ring') {
        const x = mv.place[0], bit = 1 << mv.place[1];
        assert.equal(mv.cells.length, 1, tag + ' one open ring spot');
        assert.ok(St.POP[P.c[x]] > 1, tag + ' not a naked single');
        [St.ROW[x], 9 + St.COL[x], 18 + St.BOX[x]].forEach((u) => assert.ok(St.UNITS[u].filter((y) => P.c[y] & bit).length > 1, tag + ' not a hidden single'));
      }
      if (p.t) {
        const g = Uint8Array.from(P.g), c = Uint16Array.from(P.c);
        St.apply(g, c, mv);
        assert.equal(sol[p.t[0]], p.t[1], tag + ' the follow-up single is right');
        const x = p.t[0], bit = 1 << p.t[1];
        assert.ok(St.POP[c[x]] === 1 || [St.ROW[x], 9 + St.COL[x], 18 + St.BOX[x]].some((u) => St.UNITS[u].filter((y) => c[y] & bit).length === 1), tag + ' the follow-up is a single');
      }
    });
  });
});

test('lesson words: every frame, question and yes line fits 90 characters on every position', () => {
  assert.equal(L.LESSONS.length, 27);
  L.LESSONS.forEach((les) => {
    assert.ok(les.frames.length >= 3 && les.frames.length <= 5, les.id + ' has 3-5 frames');
    L.grids(les.id).pos.forEach((p, i) => {
      const P = L.ready(L.position(les.id, i));
      les.frames.map((f) => f.t).concat([les.q, les.yes, les.whyIn || '', les.whyOut || '']).forEach((t) => {
        const s = L.words(t, P.mv, les);
        assert.ok(s.length <= 90, les.id + ': "' + s + '" is ' + s.length);
        assert.ok(!/\{\w+\}/.test(s), les.id + ': "' + s + '" has a gap');
        assert.ok(!/undefined|NaN/.test(s), les.id + ': "' + s + '"');
      });
    });
  });
});

test('"A real puzzle" codes are list codes or live levels that exist', () => {
  L.LESSONS.forEach((les) => {
    const r = L.grids(les.id).real;
    if (['w-wing', 'empty-rect', 'unique-rect', 'ring'].includes(les.id)) { assert.equal(r, ''); assert.ok(L.grids(les.id).pos.length >= 6); return; }
    assert.ok(r === 'easy' || r === 'medium' || (Su.parseCode(r) && !Su.parseCode(r).missing), les.id + ' real ' + r);
  });
});

test('checking a try and the why line', () => {
  const P = L.ready(L.position('x-wing', 1)), want = L.clearCells(P.mv);
  assert.ok(L.checkClear(P.mv, want.slice()).ok);
  assert.equal(L.checkClear(P.mv, want.slice(1)).miss, 1);
  const pat = P.mv.cells[0];
  assert.deepEqual(L.checkClear(P.mv, want.concat([pat])).wrong, [pat]);
  assert.equal(L.why(P, pat), 'This cell is a corner of the X-Wing.');
  const Q = L.position('hidden-single', 1);
  assert.ok(L.checkPlace(Q.mv, Q.mv.place[0], Q.mv.place[1]));
  assert.ok(!L.checkPlace(Q.mv, Q.mv.place[0], Q.mv.place[1] % 9 + 1));
  assert.match(L.why(Q, Q.mv.place[0], Q.mv.place[1] % 9 + 1), /^Right cell/);
  const N = L.position('notes', 1);
  assert.ok(L.checkNote(N.mv, N.pos.a.m[1]));
  assert.equal(L.unitName(22), 'the middle box');
  assert.equal(L.words('{unit} is {digits}.', { area: [18], digits: [3, 8] }), 'The top-left box is 3 and 8.');
});

test('progress save: clean, marks, next up, chapters', () => {
  let s = L.clean(null);
  assert.deepEqual(s, { v: 1, l: {}, at: '' });
  assert.equal(L.nextUp(s), 'rules');
  L.tryDone(s, 'rules');
  assert.equal(L.mark(s, 'rules'), 'tick');
  assert.equal(L.nextUp(s), 'scanning');
  L.practiceDone(s, 'rules', 3);
  assert.equal(L.mark(s, 'rules'), 'star');
  s = L.clean(JSON.parse(JSON.stringify(Object.assign(s, { at: 'x-wing', l: Object.assign(s.l, { nope: { t: 1 }, 'x-wing': { t: 1, p: 99 } }) }))));
  assert.equal(s.l.nope, undefined);
  assert.equal(s.l['x-wing'].p, 9);
  assert.equal(s.at, 'x-wing');
  assert.equal(L.learned(s), 2);
  const c4 = L.chapter(s, 4);
  assert.equal(c4.n, 7); assert.equal(c4.t, 1);
  assert.deepEqual(c4.ids, ['x-wing', 'skyscraper', 'kite', 'swordfish', 'xy-wing', 'xyz-wing', 'jellyfish']);
});
