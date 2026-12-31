// Shop gear preview (engine/gear.js): what a gear item does on each hero before buying, its notes, Buy + equip.
'use strict';
const test = require('node:test');
const assert = require('node:assert');
const RPG = require('../games/rpg/engine/rpg.js');
const D = require('../games/rpg/scenario/star/index.js').data;

test('gearPreview: stat changes against the worn gear for each hero; Can\'t use for the rest', () => {
  const st = RPG.newGame(D, 'shop');
  st.ch = 3; RPG.join(D, st, 'bex', false); RPG.join(D, st, 'lumo', false);
  st.heroes.kip.gear.weapon = 'arcblaster';
  const P = RPG.gearPreview(D, st, 'c3_harpoon'), kip = P.find((r) => r.hero === 'kip');
  assert.deepStrictEqual(P.map((r) => r.hero), st.party);
  assert.ok(kip.can && kip.slot === 'weapon' && kip.old === 'arcblaster');
  const now = RPG.heroStats(D, st, 'kip'), atk = kip.rows.find((x) => x.stat === 'atk');
  assert.strictEqual(atk.from, now.atk);
  assert.strictEqual(atk.d, D.gear.c3_harpoon.atk - (D.gear.arcblaster.atk || 0));
  assert.strictEqual(atk.to, atk.from + atk.d);
  for (const r of P.filter((x) => x.hero !== 'kip')) assert.ok(!r.can && !r.rows.length, r.hero + " can't use it");
  // an armor anyone can wear: every hero gets rows, and a stat only the old armor had shows as a drop
  st.heroes.oda.gear.armor = 'c3_sailcoat';
  const mail = RPG.gearPreview(D, st, 'c3_saltmail');
  assert.ok(mail.every((r) => r.can));
  const oda = mail.find((r) => r.hero === 'oda'), dodge = oda.rows.find((x) => x.stat === 'dodge');
  assert.ok(dodge && dodge.d === -D.gear.c3_sailcoat.dodge, 'losing the Sail Coat dodge shows');
  st.heroes.oda.gear.armor = 'c3_saltmail';
  assert.ok(RPG.gearPreview(D, st, 'c3_saltmail').find((r) => r.hero === 'oda').same);
  assert.deepStrictEqual(RPG.gearPreview(D, st, 'c3_seagel'), [], 'items have no preview');
  assert.deepStrictEqual(RPG.gearNotes(D, 'c3_harpoon'), ['Common weapon', 'Only Kip']);
  assert.ok(RPG.gearNotes(D, 'frostlens').some((n) => /Gives the/.test(n)) || !D.gear.frostlens.tech);
});

test('buyEquip: pays, wears it, the old gear goes to the bag; refuses a hero who cannot wear it or no gold', () => {
  const st = RPG.newGame(D, 'shop2');
  st.gold = 1000; st.heroes.kip.gear.weapon = 'pea';
  assert.ok(!RPG.buyEquip(D, st, 'c3_harpoon', 'oda'));
  assert.strictEqual(st.gold, 1000);
  assert.ok(RPG.buyEquip(D, st, 'c3_harpoon', 'kip'));
  assert.strictEqual(st.heroes.kip.gear.weapon, 'c3_harpoon');
  assert.ok(st.bag.includes('pea') && !st.bag.includes('c3_harpoon'));
  assert.strictEqual(st.gold, 1000 - D.gear.c3_harpoon.price);
  st.gold = 0;
  assert.ok(!RPG.buyEquip(D, st, 'c3_saltmail', 'kip'));
});
