// Home search (v1.279.0): hidden aliases (js/menu/aliases.js), initials, typos, joined words; our own words first.
// Run: node --test tests/logic-search.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const Menu = require('../js/menu.js');
const ALIASES = require('../js/menu/core.js').ALIASES;

const ids = (q) => Menu.search(q).map((g) => g.id);
const by = (id) => Menu.GAMES.find((g) => g.id === id);

test('search: Tower of Saviour finds Pip Swirl, however it is typed', () => {
  for (const q of ['ToS', 'tos', 'TOS', 'Tower of Saviour', 'tower of savior', 'Tower of Saviors', 'TowerOfSaviour', 'tower-of-saviour', 'tower_of_savior', '  TOWER OF SAVIOUR ']) {
    assert.ok(ids(q).includes('pipswirl'), `${q} finds Pip Swirl`);
  }
  assert.equal(Menu.score(by('pipswirl'), 'Tower of Saviour'), 2.5, 'a full alias scores 2.5');
});

test('search: initials, & and "and"', () => {
  assert.ok(ids('PAD').includes('pipswirl'), 'PAD: Puzzle & Dragons');
  assert.ok(ids('P&D').includes('pipswirl'), 'P&D');
  assert.deepEqual(ids('puzzle & dragons'), ids('puzzle and dragons'), '& and "and" are the same');
  assert.ok(ids('puzzle & dragons').includes('pipswirl'));
  assert.deepEqual(ids('STS'), ['dice'], 'STS: Slay the Spire, only Pip Climb');
  assert.ok(ids('pvz').includes('bugpath') && ids('BTD6').includes('bugpath'), 'PvZ, BTD6: Bug Path');
  // Lower-case style words give no initials: 'roll and write' is not 'raw'.
  assert.ok(!ids('raw').includes('piprows'), 'no initials from style words');
});

test('search: one typo forgiven for words of 5+ letters, not shorter', () => {
  assert.ok(ids('tower of savoir').includes('pipswirl'), 'savoir (swapped letters)');
  assert.ok(ids('wrodle').includes('word'), 'wrodle: Word');
  assert.ok(ids('minesweper').includes('tiptoe'), 'minesweper: Mine Sweep');
  assert.ok(ids('bloxors').includes('rollbrick'), 'bloxors: Roll Brick');
  assert.ok(ids('swril').includes('pipswirl'), 'swril: our own name, typo');
  assert.ok(!ids('uni').includes('eights'), 'uni is not Uno: short words need the exact start');
  assert.ok(!ids('azards').includes('tiptoe'), 'the sub line takes no typos');
});

test('search: partial words from 3 letters, joined-up names', () => {
  assert.ok(ids('tower of sav').includes('pipswirl'), 'tower of sav');
  assert.ok(ids('blo').includes('bugpath'), 'blo: Bloons');
  assert.ok(ids('pipswirl').includes('pipswirl') && ids('pip-swirl').includes('pipswirl'), 'joined and dashed name');
  assert.ok(ids('minesweeper').includes('tiptoe') && ids('freecell').includes('suitsort') && ids('free-cell').includes('suitsort'));
});

test('search: our name and own words rank above alias hits', () => {
  const s = (id, q) => Menu.score(by(id), q);
  assert.ok(s('skyscrapers', 'tower') > s('pipswirl', 'tower'), 'tower: tag hit above alias hit');
  assert.ok(s('pipswirl', 'tower of saviour') > s('pipswirl', 'swril') && s('pipswirl', 'swril') > s('pipswirl', 'tower of sav'));
  const r = ids('tower');
  assert.ok(r.indexOf('skyscrapers') < r.indexOf('pipswirl') && r.indexOf('bugpath') < r.indexOf('pipswirl'), 'tower: own tags first: ' + r);
  assert.deepEqual(ids('chess').slice(0, 3), ['chess', 'animalchess', 'xiangqi']);
});

test('search: an exact alias ranks above a match inside one of our names (v1.295.0)', () => {
  const s = (id, q) => Menu.score(by(id), q);
  for (const q of ['ToS', 'tos', 'Tower of Saviour']) {
    assert.ok(s('pipswirl', q) > s('futoshiki', q), `${q}: the alias beats tos inside Futoshiki`);
    assert.equal(ids(q)[0], 'pipswirl', `${q}: Pip Swirl first: ${ids(q)}`);
  }
  assert.ok(ids('tos').includes('futoshiki'), 'Futoshiki still found for tos');
  // A name or word start still beats an alias: 'chess' and 'pip' keep our own games on top.
  assert.deepEqual(ids('chess').slice(0, 3), ['chess', 'animalchess', 'xiangqi']);
  assert.ok(s('skyscrapers', 'sky') > s('pipswirl', 'sky'));
});

test('search: no alias hits for 1 or 2 letters; old results kept', () => {
  const old = (q) => Menu.GAMES.filter((g) => Menu.score(g, q) >= 1).map((g) => g.id);
  for (const q of ['p', 'to', 'td', 'ps', 'x', 'pa', 'c8']) assert.deepEqual(ids(q).sort(), old(q).sort(), `${q}: own words only`);
  assert.deepEqual(ids('zebra'), [], 'zebra: nothing');
  assert.deepEqual(ids('qqq'), [], 'qqq: nothing');
});

test('search: samples (one per famous name)', () => {
  for (const [q, id] of [['Slay the Spire', 'dice'], ['dicey dungeons', 'dice'], ['bloons', 'bugpath'], ['kingdom rush', 'bugpath'], ['Minesweeper', 'tiptoe'],
    ['FreeCell', 'suitsort'], ['food hunt', 'pippicnic'], ['colony flow', 'pippicnic'], ['wordle', 'word'], ['spelling bee', 'hive'], ['rush hour', 'carpark'],
    ['candy crush', 'pipswap'], ['uno', 'eights'], ['battleship', 'seabattle'], ['qwixx', 'piprows'], ['kenken', 'calcudoku'], ['picross', 'nonogram'],
    ['flow free', 'dotlanes'], ['cartographers', 'pipatlas'], ['scoundrel', 'pipdelve'], ['onitama', 'fivemoves'], ['gobblet', 'stacktac'], ['congkak', 'mancala'],
    ['polytopia', 'kingdoms'], ['knife hit', 'tackwheel'], ['circle the cat', 'fence'], ['flip 7', 'pipflip'], ['railroad ink', 'piprails'], ['神魔之塔', 'pipswirl']]) {
    assert.ok(ids(q).includes(id), `${q} finds ${id}: ${ids(q)}`);
  }
});

test('aliases: every game has some, every key is a game; search only, never shown', () => {
  for (const g of Menu.GAMES) assert.ok(Array.isArray(ALIASES[g.id]) && ALIASES[g.id].length >= 3, `${g.id} has aliases`);
  for (const id of Object.keys(ALIASES)) assert.ok(by(id), `alias entry ${id} is a game`);
  const ROOT = path.join(__dirname, '..');
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  assert.ok(sw.includes("'./js/menu/aliases.js'"), 'precached');
  // Only lists.js (search) and the file itself read ALIASES.
  const js = (d) => fs.readdirSync(path.join(ROOT, d)).filter((f) => f.endsWith('.js')).map((f) => path.join(d, f));
  for (const f of js('js').concat(js('js/menu'))) {
    if (/aliases\.js$|lists\.js$/.test(f)) continue;
    assert.ok(!fs.readFileSync(path.join(ROOT, f), 'utf8').includes('ALIASES'), `${f} does not read the aliases`);
  }
  assert.ok(!/ALIASES|aliases/.test(fs.readFileSync(path.join(ROOT, 'js/changelog.js'), 'utf8').replace(/^\s*\/\/.*$/gm, '')), 'not in What\u2019s new');
  // Speed: 60+ games a keystroke.
  const t0 = process.hrtime.bigint();
  for (let i = 0; i < 200; i++) Menu.search('tower of savoir' + (i % 3 ? '' : 's'));
  const ms = Number(process.hrtime.bigint() - t0) / 1e6 / 200;
  assert.ok(ms < 5, `one search under 5 ms (${ms.toFixed(2)} ms)`);
});
