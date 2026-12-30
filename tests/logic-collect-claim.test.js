// Collection Ready to claim (v1.286.0, js/link-collect.js claimables, js/collect-ui.js;
// offline-apps-design/new-ideas/collection-claim/DESIGN.md). The tab bubble and the strip read one list, L.claimables.
// For several saves: its count is the ready items plus the earned Pip pieces Linked games lets you claim, and every entry
// in it can be claimed (so the bubble never counts something that cannot go away). The user's case: Pip Swap's Attic
// Trunk and Bug Path's Pantry Raid, opened in their own games, are the 2.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const L = require('../js/link.js');
require('../js/collect-data.js');
require('../js/link-collect.js');

function mem(init) {
  const d = {};
  Object.keys(init || {}).forEach((k) => { d[k] = typeof init[k] === 'string' ? init[k] : JSON.stringify(init[k]); });
  return { getItem: (k) => (k in d ? d[k] : null), setItem: (k, v) => { d[k] = String(v); }, removeItem: (k) => { delete d[k]; }, d };
}
const AT = new Date(2026, 11, 28, 10);
const MON = '2026-12-28';
// Pip Swap: a World 7 boss won (ids 153/154); Bug Path: all 5 stages of world 6 (The Roof, stages 26-30) won.
const SWAP = { best: { 153: { st: 2 } } };
const BUG = { best: { 26: { won: 1 }, 27: { won: 1 }, 28: { won: 1 }, 29: { won: 1 }, 30: { won: 1 } } };
const stamps = (n) => { const o = {}; L.DATA.GAMES.slice(0, n).forEach((g) => { o[g[0]] = MON; }); return o; };
const SAVES = {
  fresh: () => mem(),
  user2: () => mem({ 'og.link.v1': { v: 1, on: 1 }, 'og.pipswap.v1': SWAP, 'og.bugpath.v2': BUG }),
  user2off: () => mem({ 'og.link.v1': { v: 1, on: 0 }, 'og.pipswap.v1': SWAP, 'og.bugpath.v2': BUG }),
  wardrobe: () => mem({ 'og.link.v1': { v: 1, on: 1, stamps: stamps(25), pages: { grids: MON } } }),
  wardrobeOff: () => mem({ 'og.link.v1': { v: 1, on: 0, stamps: stamps(25), pages: { grids: MON } } }),
  mixed: () => mem({ 'og.link.v1': { v: 1, on: 1, stamps: stamps(25), pages: { grids: MON } }, 'og.pipswap.v1': SWAP, 'og.bugpath.v2': BUG }),
};
function expected(st) {
  const s = L.read(st), wear = s.on ? L.wardrobe(s).filter((w) => w.ready).length : 0;
  return L.readyCount(st) + wear;
}

test("the user's case: Attic Trunk and Pantry Raid are the 2", () => {
  const cs = L.claimables(SAVES.user2(), AT);
  assert.deepStrictEqual(cs.map((c) => c.id).sort(), ['bugpath.map.pantry', 'pipswap.map.attic']);
  assert.deepStrictEqual(cs.map((c) => c.kind), ['map', 'map']);
  // own routes: Linked games off still opens them, so still 2
  assert.strictEqual(L.claimables(SAVES.user2off(), AT).length, 2);
  assert.strictEqual(L.claimables(SAVES.fresh(), AT).length, 0);
});

test('count = ready items + earned Pip pieces you can claim, for each save', () => {
  Object.keys(SAVES).forEach((k) => {
    const st = SAVES[k]();
    assert.strictEqual(L.claimables(st, AT).length, expected(st), k);
  });
  assert.ok(L.claimables(SAVES.wardrobe(), AT).some((c) => c.wear && c.id === 'avatar.badge.stamp'));
  assert.ok(!L.claimables(SAVES.wardrobeOff(), AT).some((c) => c.wear), 'claimWear needs Linked games on');
  assert.ok(L.claimables(SAVES.mixed(), AT).length > 2);
});

test('every entry can be claimed, and claiming it takes it off the list (the bubble goes to 0)', () => {
  Object.keys(SAVES).forEach((k) => {
    const st = SAVES[k]();
    let cs = L.claimables(st, AT);
    const n = cs.length;
    for (let i = 0; i < n; i++) {
      const c = cs[0], r = c.wear ? L.claimWear(st, c.id, AT) : L.claimItem(st, c.id, AT);
      assert.ok(r.ok, k + ' ' + c.id + ' ' + r.why);
      const next = L.claimables(st, AT);
      assert.ok(!next.some((x) => x.id === c.id), k + ' ' + c.id + ' gone');
      assert.ok(next.length <= cs.length - 1, k + ' count drops');
      cs = next;
      if (!cs.length) break;
    }
    assert.strictEqual(L.claimables(st, AT).length, 0, k + ' ends at 0');
  });
});
