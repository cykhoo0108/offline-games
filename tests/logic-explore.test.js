// Explore games (v1.247.0): the profile lists (js/menu/explore-data.js) and the picks rules (js/menu/explore.js).
// Run: node --test tests/logic-explore.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Menu = require('../js/menu.js');
const E = require('../js/menu/explore.js');

const IDS = new Set(Menu.GAMES.map((g) => g.id));
const known = (id) => IDS.has(id);

test('explore data: 6-8 profiles, each with an id, name, blurb, Pip icon and 15 real games, none twice', () => {
  assert.ok(E.PROFILES.length >= 6 && E.PROFILES.length <= 8, 'profile count ' + E.PROFILES.length);
  const seen = new Set();
  E.PROFILES.forEach((p) => {
    assert.ok(/^[a-z]+$/.test(p.id) && !seen.has(p.id), 'profile id ' + p.id);
    seen.add(p.id);
    assert.ok(p.name && p.blurb && p.blurb.length <= 40, p.id + ': name and a short blurb');
    assert.ok(/^<svg class="ex-ic" viewBox="0 0 64 64" aria-hidden="true">/.test(p.icon) && /#fbf1d6/.test(p.icon), p.id + ': a 64 x 64 Pip icon');
    assert.equal(p.games.length, 15, p.id + ': 15 games');
    const ids = p.games.map((g) => g.id);
    assert.equal(new Set(ids).size, 15, p.id + ': no game twice');
    p.games.forEach((g) => {
      assert.ok(IDS.has(g.id), p.id + ': ' + g.id + ' is a game in the menu');
      assert.ok(g.why && g.why.length <= 60 && /[.!?]$/.test(g.why), p.id + '/' + g.id + ': one short why line');
    });
  });
});

test('explore picks: the first 4 not in My games, in list order', () => {
  const rogue = E.profile('rogue').games.map((g) => g.id);
  let r = E.picks('rogue', [], 4, known);
  assert.deepEqual(r.shown.map((g) => g.id), rogue.slice(0, 4), 'nothing on Home: the top 4');
  assert.equal(r.left, 15);
  assert.equal(r.total, 15);
  r = E.picks('rogue', [rogue[0], rogue[2], 'sudoku'], 4, known);
  assert.deepEqual(r.shown.map((g) => g.id), [rogue[1], rogue[3], rogue[4], rogue[5]], 'Home games drop out, order kept');
  assert.equal(r.left, 13);
  assert.equal(E.picks('rogue', [rogue[0]]).shown.length, E.SHOW, 'default: SHOW (4)');
  assert.equal(E.SHOW, 4);
});

test('explore picks: adding the top pick brings in the 5th', () => {
  E.PROFILES.forEach((p) => {
    const ids = p.games.map((g) => g.id);
    const before = E.picks(p.id, [], 4, known).shown.map((g) => g.id);
    const after = E.picks(p.id, [before[0]], 4, known).shown.map((g) => g.id);
    assert.deepEqual(after, ids.slice(1, 5), p.id);
  });
});

test('explore picks: fewer than 4 left shows what is left; none left shows none', () => {
  const rogue = E.profile('rogue').games.map((g) => g.id);
  let r = E.picks('rogue', rogue.slice(0, 13), 4, known);
  assert.deepEqual(r.shown.map((g) => g.id), rogue.slice(13), 'two left');
  assert.equal(r.left, 2);
  r = E.picks('rogue', rogue.slice(), 4, known);
  assert.deepEqual(r.shown, []);
  assert.equal(r.left, 0);
  assert.deepEqual(E.picks('nope', []).shown, [], 'unknown profile: nothing');
  assert.equal(E.picks('rogue', null).left, 15, 'bad My games list: treated as empty');
  assert.equal(E.picks('rogue', [], 4, (id) => id !== rogue[0]).shown[0].id, rogue[1], 'an id the menu lacks is skipped');
});

test('explore saved profile: only a real profile id counts', () => {
  assert.equal(E.KEY, 'og.explore.v1');
  assert.equal(E.saved({ profile: 'cards' }), 'cards');
  assert.equal(E.saved({ profile: 'zzz' }), null);
  assert.equal(E.saved(null), null);
  assert.equal(E.saved('cards'), null);
});

test('explore: the page loads the files in order, and they are precached', () => {
  const root = path.join(__dirname, '..');
  const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const files = ['js/menu/explore-data.js', 'js/menu/explore.js', 'js/menu/explore-ui.js'];
  const at = files.map((f) => html.indexOf('src="' + f + '"'));
  assert.ok(at.every((i) => i > 0) && at[0] < at[1] && at[1] < at[2], 'data, rules, screen in order');
  assert.ok(at[2] < html.indexOf('src="js/menu/draw.js"'), 'before draw.js (which starts the page)');
  files.concat(['css/explore.css']).forEach((f) => assert.ok(sw.includes("'./" + f + "'"), f + ' in sw.js'));
  assert.ok(html.includes('id="view-explore"') && html.includes('id="m-explore"') && html.includes('id="explore-go"'));
});
