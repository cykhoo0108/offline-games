// Linked games Phase 6 (v1.232.0, js/collect-data.js, js/link-collect.js, js/link-town.js, js/town-art.js, js/collect-art6.js,
// tools/card-backs-css.js; offline-apps-design/linked-games/phase6/NOTES.md): the 8 card backs won in card games, the 3
// UI-game looks, the 4 frames, the Card Sharp set (Gold back, Card Table frame, title), Board Keeper's frame, wearing a
// frame, Linked games off, junk saves, the made CSS matching its table, and looks never changing what a Stats.record pays.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const L = require('../js/link.js');
const C = require('../js/collect-data.js');
const A6 = require('../js/collect-art6.js');
const T = require('../js/town-art.js');

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const stats = (won) => { const g = {}; Object.keys(won).forEach((k) => { g[k] = { played: won[k], won: won[k] }; }); return { games: g }; };
const by = (st, game) => { const o = {}; L.itemsOf(st, game).forEach((x) => { o[x.id.split('.')[2]] = x; }); return o; };
const BACKS = ['star', 'leaf', 'durian', 'crane', 'button', 'lantern', 'thorn'];
const CARD_WINS = { klondike: 5, golf: 5, eights: 5, spider: 3, gin: 5, suitsort: 5, pipflip: 5 };
const AT = new Date(2026, 11, 28, 10);

test('data: 8 backs + Classic, each won in a card game, art and css for every one', () => {
  const it = C.ITEMS.filter((x) => x.game === 'cards' && !x.fest);   // v1.239.0 the Kite back is a festival piece (tests/logic-link8.test.js)
  assert.deepStrictEqual(it.map((x) => x.id.split('.')[2]), ['classic'].concat(BACKS, ['gold']));
  const cardGames = L.DATA.GAMES.filter((g) => g[1] === 'cards').map((g) => g[0]);
  it.filter((x) => !x.starter).forEach((x) => {
    const own = x.routes.filter((r) => r.own);
    assert.ok(own.length, x.id + ' has its own route');
    own.forEach((r) => assert.ok(r.set || cardGames.indexOf(r.won) >= 0, x.id + ' own route is a card game'));
    assert.ok(cardGames.indexOf(x.go) >= 0, x.id + ' go is a card game');
  });
  assert.deepStrictEqual(Object.keys(A6.BACKS).sort(), BACKS.concat('gold', 'kite', 'mandarin').sort());   // v1.240.0 Mandarin: Chinese New Year
  const css = fs.readFileSync(path.join(__dirname, '..', 'css', 'card-backs.css'), 'utf8');
  Object.keys(A6.BACKS).forEach((n) => {
    assert.ok(css.indexOf('html.lk-back-' + n + ' {') >= 0 && css.indexOf('html[data-theme="dark"].lk-back-' + n + ' {') >= 0, n + ' light and dark');
    assert.ok(A6.ART['cards.back.' + n]().startsWith('<svg'), n + ' art');
  });
  assert.doesNotMatch(css, /url\((?!"data:)/, 'no file or web url');
  C.ITEMS.filter((x) => /^(word|tiptoe|sudoku|passport)\./.test(x.id) && x.id.split('.')[1] !== 'mode' && !x.fest).forEach((x) => assert.ok(A6.ART[x.id], x.id + ' art'));   // v1.233.0 modes: js/collect-art7.js
  ['back', 'tiles', 'hazard', 'paper'].forEach((k) => assert.ok(C.TRY_KINDS.indexOf(k) >= 0));
  assert.ok(C.TRY_KINDS.indexOf('frame') < 0, 'no try for frames');
});

test('css/card-backs.css is the one tools/card-backs-css.js makes from BACKS', () => {
  const file = path.join(__dirname, '..', 'css', 'card-backs.css');
  const was = fs.readFileSync(file, 'utf8');
  require('child_process').execFileSync(process.execPath, [path.join(__dirname, '..', 'tools', 'card-backs-css.js')]);
  const now = fs.readFileSync(file, 'utf8');
  if (now !== was) fs.writeFileSync(file, was);
  assert.strictEqual(now, was);
});

test('fresh save: only the starters; wins in each card game open its back, Ready to claim', () => {
  let b = by(mem(), 'cards');
  assert.deepStrictEqual(Object.keys(b).filter((k) => b[k].open), ['classic']);
  assert.deepStrictEqual([b.star.have, b.star.need, b.crane.need], [0, 5, 3]);
  b = by(mem({ 'og.stats.v1': stats({ klondike: 4, spider: 3, golf: 9 }) }), 'cards');
  assert.ok(!b.star.open && b.star.have === 4);
  assert.ok(b.crane.open && b.crane.ready && b.leaf.open);
  assert.strictEqual(b.gold.have, 2);
  const st = mem({ 'og.stats.v1': stats({ word: 10, tiptoe: 4, sudoku: 10 }) });
  assert.ok(by(st, 'word').wood.open && !by(st, 'tiptoe').acorn.open && by(st, 'sudoku').graph.open);
  assert.ok(L.claimItem(st, 'word.tiles.wood').ok);
  assert.deepStrictEqual(L.claimItem(st, 'word.tiles.wood'), { ok: false, why: 'own' });
});

test('link routes: Pip Rails quests open Leaf and Durian sooner, paused with Linked games off', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1, rails: { wilds: ['a', 'b', 'c', 'd'], my: ['a', 'b'] } } });
  let b = by(st, 'cards');
  assert.ok(b.leaf.ready && !b.leaf.open, 'met link route: Ready, open after the claim');
  assert.ok(!b.durian.ready);
  assert.ok(L.claimItem(st, 'cards.back.leaf').ok);
  assert.ok(by(st, 'cards').leaf.open);
  const off = mem({ 'og.link.v1': { v: 1, on: 0, rails: { wilds: ['a', 'b', 'c', 'd'] } } });
  b = by(off, 'cards');
  assert.ok(!b.leaf.ready, 'off: link route waits');
  assert.deepStrictEqual(L.buyItem(off, 'cards.back.star').why, 'off');
  const offWins = mem({ 'og.link.v1': { v: 1, on: 0 }, 'og.stats.v1': stats({ golf: 5 }) });
  assert.ok(by(offWins, 'cards').leaf.open, 'off: its own card game still opens it');
});

test('Pennies: a back sooner, Gold and set frames never for sale', () => {
  const st = mem({ 'og.link.v1': { v: 1, on: 1, coins: 50 } });
  assert.deepStrictEqual(L.buyItem(st, 'cards.back.crane', AT), { ok: true, coins: 25 });
  assert.deepStrictEqual(L.buyItem(st, 'cards.back.gold', AT).why, 'sale');
  assert.deepStrictEqual(L.buyItem(st, 'passport.frame.cards', AT).why, 'sale');
  assert.deepStrictEqual(L.buyItem(st, 'passport.frame.globe', AT).why, 'sale');
  assert.deepStrictEqual(L.buyItem(st, 'passport.frame.klsentral', AT).why, 'coins');
});

test('Card Sharp: 7 backs give the title, the Gold back and the Card Table frame; Board Keeper gives its frame', () => {
  const st = mem({ 'og.stats.v1': stats(CARD_WINS) });
  const cs = L.setsOf(st).filter((s) => s.id === 'cardsharp')[0];
  assert.deepStrictEqual([cs.have, cs.need, cs.done], [7, 7, true]);
  assert.ok(by(st, 'cards').gold.open);
  assert.ok(by(st, 'passport').cards.open && by(st, 'passport').cards.ready);
  assert.ok(L.setTitle(st, 'cardsharp'));
  const six = Object.assign({}, CARD_WINS, { gin: 4 });
  const s6 = mem({ 'og.stats.v1': stats(six) });
  assert.ok(!by(s6, 'cards').gold.open && !by(s6, 'passport').cards.open);
  assert.ok(!L.setTitle(s6, 'cardsharp'));
  const two = { chess: { sums: { medium: 3 } }, xiangqi: { sums: { medium: 4 } }, gomoku: { sums: { hard: 3 } }, mancala: { sums: { cpuWin: 5 } } };
  assert.ok(by(mem({ 'og.stats.v1': { games: two } }), 'passport').board.open, 'the 5 boards of Board Keeper');
  delete two.gomoku;
  assert.strictEqual(by(mem({ 'og.stats.v1': { games: two } }), 'passport').board.have, 4);
});

test('frames: KL Sentral by Malaysia quests, Globe by stamps on all 8 pages; wear only an open one', () => {
  const q = {}; for (let i = 0; i < 8; i++) q['q' + i] = 1;
  const st = mem({ 'og.piprails.quests.v1': { my: q } });
  assert.ok(by(st, 'passport').klsentral.open);
  assert.ok(!L.wearFrame(st, 'globe'), 'locked: no');
  assert.ok(!L.wearFrame(st, 'nope'), 'unknown: no');
  assert.ok(L.wearFrame(st, 'klsentral'));
  assert.strictEqual(L.read(st).frame, 'klsentral');
  assert.strictEqual(L.wearOf(L.read(st)).frame, 'passport.frame.klsentral');
  assert.ok(L.wearFrame(st, 'none'));
  assert.strictEqual(L.read(st).frame, '');
  const stamps = {}; L.DATA.PAGES.forEach((p) => { const g = L.DATA.GAMES.filter((x) => x[1] === p.id)[0][0]; stamps[g] = '2026-12-20'; });
  const g8 = mem({ 'og.link.v1': { v: 1, on: 1, stamps } });
  assert.ok(by(g8, 'passport').globe.ready);
  delete stamps.sudoku; stamps.calcudoku = '2026-12-20';
  assert.ok(by(mem({ 'og.link.v1': { v: 1, on: 1, stamps } }), 'passport').globe.ready, 'any game of a page counts');
  delete stamps.calcudoku;
  assert.strictEqual(by(mem({ 'og.link.v1': { v: 1, on: 1, stamps } }), 'passport').globe.have, 7);
});

test('save cleaning: junk frame drops; Linked games off keeps a worn frame', () => {
  for (const f of ['nope', 'none', 5, null, 'KLSENTRAL']) assert.strictEqual(L.read(mem({ 'og.link.v1': { v: 1, on: 1, frame: f } })).frame, '', String(f));
  assert.strictEqual(L.read(mem({ 'og.link.v1': { v: 1, on: 0, frame: 'globe' } })).frame, 'globe');
});

test('town-art: the frame ring sits behind Pip, an unknown frame draws nothing', () => {
  assert.deepStrictEqual(T.FRAMES.sort(), ['board', 'cards', 'globe', 'klsentral']);
  const bare = T.pip({});
  T.FRAMES.forEach((n) => {
    const s = T.pip({ frame: 'passport.frame.' + n });
    assert.ok(s.indexOf('tw-frame') > 0 && s.indexOf('tw-frame') < s.indexOf('#fbf1d6'), n + ' behind the body');
  });
  assert.strictEqual(T.pip({ frame: 'passport.frame.nope' }), bare);
  assert.strictEqual(T.pip({ frame: 'avatar.hat.chef' }), bare);
});

test('looks never change pays: a Stats.record pays the same with every Phase 6 look and frame', () => {
  const rec = { result: 'win', level: 'all' };
  const pay = (st) => { const r = L.note(st, 'klondike', rec, AT); return [r && r.coins, L.read(st).coins]; };
  const own = {}; C.ITEMS.filter((x) => /^(cards|word|tiptoe|sudoku|passport)\./.test(x.id) && !x.starter).forEach((x) => { own[x.id] = '2026-12-20'; });
  const a = mem(), b = mem({ 'og.link.v1': { v: 1, on: 1, own, frame: 'globe' }, 'og.cards.looks.v1': { back: 'gold' } });
  assert.deepStrictEqual(pay(a), pay(b));
});
