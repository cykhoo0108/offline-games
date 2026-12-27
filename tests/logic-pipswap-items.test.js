// Pip Swap items (v1.184.0, offline-apps-design/pipswap-items): the item table, the bag in the save, using +3 Moves in a
// level and on the Out of moves panel, the stars rule (added moves never count), and the Pip Farm trade that fills the bag
// through the shared mailbox (js/mail.js). Run: node --test tests/logic-pipswap-items.test.js
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const E = require('../games/pipswap/pipswap.js');
const I = require('../games/pipswap/items.js');
const P = require('../games/pipfarm/pipfarm.js');
const M = require('../js/mail.js');
const ROOT = path.join(__dirname, '..');

function mem(init) {
  const d = Object.assign({}, init || {});
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const bagOf = (n) => { const sv = E.blankSave(); if (n) sv.items.moves3 = n; return sv; };
// plays the bot (sees every swap) until the level ends; returns S
function playOut(S, cap) { let k = 0; while (!S.over && k++ < (cap || 200)) { const m = E.botPick(S); E.move(S, m[0], m[1]); } return S; }

test('items: the table', () => {
  assert.deepEqual(I.ITEMS.map((it) => it.id), ['moves3', 'snap', 'spool']);
  const it = I.itemOf('moves3');
  assert.equal(it.name, '+3 Moves'); assert.deepEqual(it.when, ['play', 'out']); assert.equal(it.mail, 'pipswap');
  assert.equal(typeof it.use, 'function'); assert.ok(it.about.length > 10);
  assert.equal(I.itemOf('nope'), null);
  I.ITEMS.forEach((x) => { assert.ok(x.id && x.name && x.short && x.about && Array.isArray(x.when)); x.when.forEach((w) => assert.ok(['play', 'out'].includes(w))); });
  const ui = fs.readFileSync(path.join(ROOT, 'games/pipswap/items-ui.js'), 'utf8');
  I.ITEMS.forEach((x) => assert.ok(new RegExp('\\b' + x.id + ': \'<svg').test(ui), x.id + ' has art'));
});

test('items: the bag in the save (checked, capped, old saves empty)', () => {
  assert.deepEqual(E.blankSave().items, {});
  assert.deepEqual(I.readBag(JSON.stringify({ v: 1, best: {} })), {}, 'a save from before items: an empty bag');
  assert.deepEqual(I.readBag(JSON.stringify({ v: 1, items: { moves3: 4, gold: 9 } })), { moves3: 4 }, 'unknown ids dropped');
  assert.deepEqual(I.readBag(JSON.stringify({ v: 1, items: { moves3: 'x' } })), {});
  assert.deepEqual(I.readBag(JSON.stringify({ v: 1, items: { moves3: -2 } })), {});
  assert.deepEqual(I.readBag(JSON.stringify({ v: 1, items: { moves3: 2.7 } })), { moves3: 2 });
  assert.deepEqual(I.readBag(JSON.stringify({ v: 1, items: { moves3: 1e9 } })), { moves3: I.MAX });
  assert.deepEqual(I.readBag(JSON.stringify({ v: 1, items: [3] })), {});
  const sv = bagOf(0);
  assert.equal(I.add(sv, 'moves3', 2), 2); assert.equal(I.count(sv, 'moves3'), 2);
  assert.equal(I.add(sv, 'gold', 2), 0); assert.equal(I.add(sv, 'moves3', 0), 0);
  sv.items.moves3 = 998; assert.equal(I.add(sv, 'moves3', 5), 1, 'capped at 999');
  assert.deepEqual(I.readBag(JSON.stringify(sv)), { moves3: 999 }, 'round trip');
});

test('items: +3 Moves in a level: 3 more moves, one from the bag, not in the Daily, not with an empty bag', () => {
  const sv = bagOf(2), S = E.start(E.level(5), 7), m0 = S.moves;
  assert.equal(I.time(S), 'play');
  assert.equal(I.use(sv, S, 'moves3'), true);
  assert.equal(S.moves, m0 + 3); assert.equal(S.bought, 3); assert.equal(I.count(sv, 'moves3'), 1);
  assert.equal(I.use(sv, S, 'moves3'), true); assert.equal(S.moves, m0 + 6); assert.equal(S.bought, 6);
  assert.deepEqual(sv.items, {}, 'an empty count leaves the bag');
  assert.equal(I.use(sv, S, 'moves3'), false, 'empty bag'); assert.equal(S.moves, m0 + 6);
  const D = E.start(E.daily('2026-12-24'), 1);
  assert.equal(I.time(D), ''); assert.equal(I.use(bagOf(3), D, 'moves3'), false, 'no items in the Daily');
  assert.equal(I.use(bagOf(3), S, 'gold'), false);
  // a saved game keeps what was added
  const back = E.readSave(JSON.stringify({ v: 1, cur: S }));
  assert.equal(back.cur.bought, 6); assert.equal(back.cur.moves, m0 + 6);
  const old = JSON.parse(JSON.stringify(S)); delete old.bought;
  assert.equal(E.readSave(JSON.stringify({ v: 1, cur: old })).cur.bought, 0, 'a game saved before items');
});

test('items: Out of moves: +3 Moves brings the level back; a bobbin loss stays lost', () => {
  const def = { n: 1, name: 't', rows: Array(8).fill('########'), goals: [{ t: 'score', n: 1e9 }], m: 2, s: [1, 2], kinds: 5 };
  const S = playOut(E.start(def, 3));
  assert.equal(S.over, 'lost'); assert.equal(S.moves, 0);
  assert.equal(I.time(S), 'out'); assert.equal(I.canUse(bagOf(0), S, 'moves3'), false, 'nothing in the bag');
  const sv = bagOf(1);
  assert.equal(I.canUse(sv, S, 'moves3'), true);
  assert.equal(I.use(sv, S, 'moves3'), true);
  assert.equal(S.over, null); assert.equal(S.moves, 3); assert.equal(S.why, null);
  assert.ok(E.legalMoves(S).length > 0, 'a swap is ready');
  const m = E.botPick(S); assert.equal(E.move(S, m[0], m[1]).ok, true, 'play goes on'); assert.equal(S.moves, 2);
  const B = E.start(def, 3); B.over = 'lost'; B.why = 'bobbin';
  assert.equal(I.time(B), ''); assert.equal(I.use(bagOf(1), B, 'moves3'), false, 'moves were not the problem');
  const W = E.start(def, 3); W.over = 'won';
  assert.equal(I.use(bagOf(1), W, 'moves3'), false, 'not after a win');
});

test('items: stars count from the level\'s own moves: the same play wins the same stars with or without +3', () => {
  let diff = 0, checked = 0;
  for (const n of [1, 4, 12, 25, 47]) for (let seed = 1; seed <= 6; seed++) {
    const A = playOut(E.start(E.level(n), seed));
    const sv = bagOf(1), B = E.start(E.level(n), seed);
    I.use(sv, B, 'moves3');
    playOut(B);
    if (A.over !== 'won') continue;
    checked++;
    assert.equal(B.over, 'won'); assert.equal(B.left, A.left + 3, 'the 3 moves are still there');
    assert.equal(B.stars, A.stars, 'level ' + n + ' seed ' + seed + ': no stars bought');
    assert.equal(E.starLeft(B), A.left);
    if (B.stars !== E.starsFor(B.left, B.ml)) diff++;
  }
  assert.ok(checked >= 15, 'enough wins: ' + checked);
  assert.ok(diff >= 1, 'counting the raw moves would have given more stars at least once');
  // starLeft never goes below 0
  const S = E.start(E.level(1), 1); S.bought = 3; S.moves = 2;
  assert.equal(E.starLeft(S), 0); assert.equal(E.starLeft(S, 9), 6);
  // used at the very end, the win has 1 star at most from the moves the item gave
  assert.equal(E.starsFor(E.starLeft({ over: 'won', left: 3, bought: 3 }), [1, 2]), 1);
});

test('items: Pip Farm trade -> mailbox -> Pip Swap bag (once), the wiring', () => {
  const t = P.tradeOf('pipswap');
  assert.deepEqual([t.name, t.n, t.unit, t.units], ['Pip Swap', 1, '+3 Moves item', '+3 Moves items']);
  assert.ok(M.GAMES.includes('pipswap'));
  const s = P.fresh(), day = '2026-12-24', st = mem();
  s.pips = 7e8;   // v1.189.0: the first trade today costs 100M, the next 500M (any game)
  assert.ok(P.trade(s, 'pipswap', day)); assert.equal(s.pips, 6e8, 'the same price as every trade');
  assert.equal(P.trade(s, 'pipswap', day), null, 'once a day');
  assert.ok(P.trade(s, 'dice', day), 'other games keep their own day');
  assert.equal(M.send(st, 'pipswap', t.n), true);
  assert.equal(M.peek(st, 'pipswap'), 1);
  assert.ok(P.trade(s, 'pipswap', '2026-12-25')); M.send(st, 'pipswap', 1);
  // Pip Swap opens: takes the box once and adds it to its own bag
  const sv = E.readSave(st.getItem(E.KEY));
  const got = M.take(st, 'pipswap'); I.add(sv, 'moves3', got);
  assert.equal(got, 2); assert.equal(I.count(sv, 'moves3'), 2);
  assert.equal(M.take(st, 'pipswap'), 0, 'claimed once');
  assert.equal(st.getItem(M.KEY), null, 'the mailbox is empty');
  // Pip Farm never writes Pip Swap's save
  const farm = fs.readFileSync(path.join(ROOT, 'games/pipfarm/pipfarm-ui.js'), 'utf8') + fs.readFileSync(path.join(ROOT, 'games/pipfarm/pipfarm.js'), 'utf8');
  assert.ok(!farm.includes('og.pipswap'));
  // the same through items.js takeMail (what the page calls on open)
  const st2 = mem(); M.send(st2, 'pipswap', 3);
  const sv2 = E.blankSave();
  assert.deepEqual(I.takeMail(sv2, st2, M), { moves3: 3 }); assert.deepEqual(I.takeMail(sv2, st2, M), {}, 'once');
  assert.equal(I.count(sv2, 'moves3'), 3);
  const ui = fs.readFileSync(path.join(ROOT, 'games/pipswap/items-ui.js'), 'utf8') + fs.readdirSync(path.join(ROOT, 'games/pipswap/ui')).map((f) => fs.readFileSync(path.join(ROOT, 'games/pipswap/ui', f), 'utf8')).join('\n');
  assert.ok(ui.includes('I.takeMail(ctx.save(), st, root.OGMail)') && ui.includes('IT.takeMail();') && ui.includes('PipSwapItems.readBag(raw)'));
  const html = fs.readFileSync(path.join(ROOT, 'games/pipswap/index.html'), 'utf8');
  const at = (f) => html.indexOf('src="' + f + '"');
  assert.ok(html.indexOf('../../js/mail.js') > 0 && html.indexOf('../../js/mail.js') < at('ui/core.js'), 'mail.js before the UI');
  assert.ok(at('pipswap.js') < at('items.js') && at('items.js') < at('items-ui.js') && at('items-ui.js') < at('ui/core.js'), 'module order');
  assert.ok(html.includes('href="items.css"'));
  assert.ok(/Get them in <b>Pip Farm<\/b>/.test(html), 'How to play says where items come from');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of ['js/mail.js', 'games/pipswap/items.js', 'games/pipswap/items-ui.js', 'games/pipswap/items.css']) assert.ok(sw.includes(`'./${f}'`), f + ' precached');
});

// v1.223.0 Linked games: Snap and Spool from Maths dailies (js/link.js), placed on a plain button.
test('items: Snap and Spool: the rows, their mail boxes, levels only, never on the Out of moves panel', () => {
  for (const id of ['snap', 'spool']) {
    const it = I.itemOf(id);
    assert.equal(it.place, true); assert.deepEqual(it.when, ['play']); assert.equal(it.mail, 'pipswap' + id);
    assert.ok(M.isId(it.mail));
  }
  const sv = E.blankSave(); sv.items = { snap: 2, spool: 1 };
  const S = E.start(E.level(1), 3);
  assert.equal(I.canUse(sv, S, 'snap'), true);
  assert.equal(I.use(sv, S, 'snap'), false, 'a placed item needs a square');
  const D = E.start(E.daily('2026-12-27'), 1);
  assert.equal(I.canUse(sv, D, 'snap'), false, 'not in the Daily');
  S.over = 'lost'; S.why = 'moves';
  assert.deepEqual(I.usable(sv, S).map((x) => x.id), [], 'the Out of moves panel offers +3 Moves only');
  assert.deepEqual(I.readBag(JSON.stringify({ v: 2, items: { snap: 3, spool: 'x', moves3: 1 } })), { snap: 3, moves3: 1 });
});

test('items: placing: plain buttons only; the special lands; no move spent; never counts to a Make order', () => {
  const sv = E.blankSave(); sv.items = { snap: 1, spool: 1 };
  const S = E.start(E.level(1), 5), m0 = S.moves;
  const plain = S.p.findIndex((v, i) => S.mask[i] && v >= 0 && E.kind(v) >= 0 && !E.special(v) && v === E.base(v));
  const k = E.kind(S.p[plain]);
  // refused: a hole, a special, a knot, lint
  const T = JSON.parse(JSON.stringify(S));
  const hole = T.mask.findIndex((x) => !x);
  if (hole >= 0) assert.equal(I.canPlace(T, hole), false);
  T.p[0] = E.make(1, E.SNAP); assert.equal(I.canPlace(T, 0), false, 'a special');
  T.p[1] = E.make(2, 0) | E.KNOT; assert.equal(I.canPlace(T, 1), false, 'a knot');
  T.p[2] = E.make(2, 0); T.lint[2] = 1; assert.equal(I.canPlace(T, 2), false, 'lint');
  assert.equal(I.place(sv, S, 'snap', plain), true);
  assert.equal(E.spec(S.p[plain]), E.SNAP); assert.equal(E.kind(S.p[plain]), k, 'keeps its colour');
  assert.equal(S.moves, m0, 'no move spent'); assert.equal(S.placed, 1); assert.equal(I.count(sv, 'snap'), 0);
  assert.deepEqual(sv.iused, { snap: 1 }, 'the New tag goes');
  assert.equal(I.place(sv, S, 'snap', plain + 1), false, 'the bag is empty');
  const j = S.p.findIndex((v, i) => i !== plain && I.canPlace(S, i));
  assert.equal(I.place(sv, S, 'spool', j), true); assert.equal(E.isSpool(S.p[j]), true);
  // A Make-order level: a placed Snap fired does not count; only made ones do.
  const lv = E.LEVELS.find((L) => L.goals.some((q) => q.t === 'make' && q.sp === 'snap'));
  assert.ok(lv, 'a level that orders Snaps');
  const R = E.start(lv, 9), sv2 = E.blankSave(); sv2.items = { snap: 1 };
  const at = R.p.findIndex((v, i) => I.canPlace(R, i));
  I.place(sv2, R, 'snap', at);
  const g = R.goals.find((q) => q.t === 'make');
  const nb = E.nbrs ? E.nbrs(R, at).find((b) => R.p[b] >= 0 && !E.knotted(R.p[b])) : null;
  if (nb != null) { E.move(R, at, nb); assert.equal(g.got, 0, 'the placed Snap fired, the order did not move'); }
});

test('items: not on a boss\'s first try; the next try may; save fields read strictly', () => {
  const boss = E.LEVELS.map((L) => L.n).find((n) => E.isBoss(n));
  const sv = E.blankSave(); sv.items = { snap: 1 };
  const S = E.start(E.level(boss), 1);
  I.started(sv, S);
  assert.equal(sv.bt[boss], 1);
  assert.equal(I.bossFirst(sv, S), true); assert.equal(I.canUse(sv, S, 'snap'), false);
  I.started(sv, S);
  assert.equal(I.canUse(sv, S, 'snap'), true, 'a second try');
  const L1 = E.start(E.level(1), 1); I.started(sv, L1);
  assert.equal(I.bossFirst(sv, L1), false); assert.equal(sv.bt[1], undefined, 'levels are not counted');
  assert.deepEqual(I.readExtra(JSON.stringify({ bt: { [boss]: 2, 1: 5, x: 3 }, iused: { snap: 1, gold: 1 } })), { bt: { [boss]: 2 }, iused: { snap: 1 } });
  assert.deepEqual(I.readExtra('junk'), { bt: {}, iused: {} });
});
