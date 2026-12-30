// Kid-safe words and text (gamer review 2026-12-30: CW-1, CW-4, W-1, BM-2).
// Codewords: no Easy grid or clue we hand out holds an unsafe word; retired grids are never
// a new game or a future daily. Word: retired answers are never a daily or a new game, stay
// accepted guesses, and every past daily keeps its word. Bar Models: units and parts read right.
// Run: node --test tests/logic-kidsafe.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const CW = require('../games/codewords/codewords.js');
const CLUES = require('../games/codewords/clues.js');
const RETIRED = require('../games/codewords/retired.js');
const { unsafeWords, retired } = require('../tools/codewords/retire.js');
const Word = require('../games/word/word.js');
const WordLists = require('../games/word/words.js');
const BM = require('../games/barmodels/barmodels.js');
const MEAN = require('../games/word/meanings.js');

const UNSAFE = new Set(unsafeWords());
// Words a clue for a child must not use (the unsafe list plus a few more).
const CLUE_BAD = new Set([...UNSAFE].map((w) => w.toLowerCase()).concat(('kill killed kills killing killer weapon weapons ' +
  'bullet bullets gun guns drunk alcohol alcoholic wine sex sexual naked nude drug drugs murder murders attack attacked ' +
  'jail prison criminal cigarette tobacco gamble gambling suicide corpse').split(' ')));
const words = (p) => p.slots.map((s) => s.cells.map((c) => p.grid[c]).join(''));
const live = (lv) => { const out = []; for (let i = 0; i < CW.listSize(lv); i++) if (!CW.isRetired(lv, i)) out.push(CW.fromCode(CW.formatCode(lv, i))); return out; };
const day = (n) => { const d = new Date(Date.UTC(2026, 0, 1) + n * 864e5); return new Date(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); };

test('codewords: retired.js is what tools/codewords/retire.js makes from unsafe.txt', () => {
  assert.deepEqual(JSON.parse(JSON.stringify(RETIRED)), retired(UNSAFE));
  for (const w of ['ABUSE', 'ABUSED', 'ABUSES', 'GUN', 'GUNS', 'MOONED', 'BLOOD', 'SMOKE', 'WEAPON']) assert.ok(UNSAFE.has(w), w);
});

test('codewords: every Easy grid handed out (Q8, Q4) and every Q8 clue is child-safe', () => {
  let grids = 0;
  for (const lv of [8, 4]) {
    for (const p of live(lv)) {
      grids++;
      for (const w of words(p)) {
        assert.ok(!UNSAFE.has(w), p.code + ' holds ' + w);
        if (lv !== 8) continue;
        const c = CLUES[w];
        assert.ok(c, p.code + ' ' + w + ' has a clue');
        const bad = c.toLowerCase().split(/[^a-z]+/).filter((t) => CLUE_BAD.has(t));
        assert.deepEqual(bad, [], p.code + ' ' + w + ': ' + c);
        assert.doesNotMatch(c, /\((pl\.|past|-s)\)/, w + ': ' + c);
      }
    }
  }
  assert.ok(grids >= 500, 'most Easy grids stay: ' + grids);
  // The review's own finds (CW-4).
  assert.equal(CLUES.BOOKS, 'Sets of bound pages to read');
  assert.ok(CW.isRetired(8, 1) && CW.isRetired(8, 181) && CW.isRetired(8, 50), 'Q8-0001 (MOONED), Q8-0181 (ABUSE), Q8-0050 (GUN)');
});

test('codewords: retired grids are never a new game or a future daily; old codes still open', () => {
  let x = 0; const rnd = () => (x = (x + 0.6180339887) % 1);
  for (const lv of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
    for (let i = 0; i < 600; i++) assert.ok(!CW.parseCode(CW.randomCode(lv, rnd)).retired, 'random Q' + lv);
    for (let n = CW.KEEP_DAY + 1; n <= CW.KEEP_DAY + 600; n++) assert.ok(!CW.parseCode(CW.dailyCode(lv, day(n))).retired, 'daily Q' + lv + ' day ' + n);
    // Every day up to KEEP_DAY keeps its old grid (a missed daily played late is the same).
    const size = CW.listSize(lv);
    for (let n = 0; n <= CW.KEEP_DAY; n++) assert.equal(CW.dailyCode(lv, day(n)), CW.formatCode(lv, ((n * 37 + lv * 11) % size + size) % size));
  }
  const c = CW.parseCode('Q8-0181');
  assert.equal(c.retired, true);
  assert.ok(CW.fromCode('Q8-0181'), 'a retired grid still builds for old saves');
  assert.equal(CW.parseCode('Q2-0015').retired, CW.isRetired(2, 15));
});

const REVIEW = ['abuse', 'blood', 'death', 'drunk', 'naked', 'shoot', 'smoke', 'vodka'];
test('word: retired answers are answers in deny.txt; still accepted guesses', () => {
  const deny = fs.readFileSync(path.join(__dirname, '../tools/word-lists/deny.txt'), 'utf8').split(/\r?\n/)
    .filter((l) => l && !l.startsWith('#')).map((l) => l.replace(/^!/, ''));
  const want = [];
  for (let i = 0; i < Word.COUNT; i++) if (deny.includes(Word.answer(i))) want.push(Word.answer(i));
  assert.equal(WordLists.retired, want.join(''), 'words.js retired = answers in deny.txt, in answer order');
  for (const w of REVIEW) {
    let i = 0; while (Word.answer(i) !== w) i++;
    assert.ok(Word.isRetired(i), w + ' retired');
    assert.ok(Word.isValid(w), w + ' is still a guess');
    assert.equal(Word.parseCode('W-' + i).retired, true);
  }
});

test('word: daily and new game never give a retired word; past dailies unchanged', () => {
  for (let n = 0; n <= Word.KEEP_DAY; n++) assert.equal(Word.daily(day(n)).index, n % Word.DAILY_N, 'day ' + n + ' keeps its word');
  for (let n = Word.KEEP_DAY + 1; n <= Word.KEEP_DAY + 2 * Word.DAILY_N; n++) assert.ok(!Word.isRetired(Word.daily(day(n)).index), 'day ' + n);
  // A safe day keeps its old word: only retired days move.
  for (let n = Word.KEEP_DAY + 1; n <= Word.KEEP_DAY + 400; n++) {
    const old = n % Word.DAILY_N;
    if (!Word.isRetired(old)) assert.equal(Word.daily(day(n)).index, old);
  }
  // A moved day does not repeat a nearby day's word.
  const at = new Map();
  for (let n = Word.KEEP_DAY + 1; n <= Word.KEEP_DAY + 2 * Word.DAILY_N; n++) {
    const i = Word.daily(day(n)).index;
    if (at.has(i)) assert.ok(n - at.get(i) >= 300, 'word ' + i + ' on days ' + at.get(i) + ' and ' + n);
    at.set(i, n);
  }
  for (let k = 0; k < 4000; k++) assert.ok(!Word.isRetired(Word.randomIndex(() => k / 4000)));
});

test('bar models: hints and lines say 1 unit, 2 units; P6 percentage hint (BM-2)', () => {
  assert.equal(BM.fromCode('6-00037').why[0], 'Adults are 1 of 4 equal parts (25%); children are 3. Draw 1 unit and 3 units.');
  for (const lv of ['4', '5', '6', 'C']) {
    for (let i = 0; i < 300; i++) {
      const p = BM.fromCode(lv + '-' + String(i).padStart(5, '0'));
      const t = p.why.join(' ') + ' ' + p.lines(1).map((l) => l.t).join(' ') + ' ' + p.lines(2).map((l) => l.t).join(' ');
      assert.doesNotMatch(t, /(^|[^0-9])1 (extra )?(units|parts)\b/, p.code + ': ' + t);
      assert.doesNotMatch(t, /(^|[^0-9])([02-9]|\d\d+) (extra )?unit\b(?!s)(?! =)/, p.code + ': ' + t);
      assert.doesNotMatch(t, /\b1 extra unit of \S+ are\b/, p.code);
    }
  }
});

test('word: meanings (W-3) are for live answers only and child-safe', () => {
  const live = new Set();
  for (let i = 0; i < Word.COUNT; i++) if (!Word.isRetired(i)) live.add(Word.answer(i));
  const keys = Object.keys(MEAN);
  assert.ok(keys.length > 900, 'meanings: ' + keys.length);
  for (const k of keys) {
    assert.ok(live.has(k), k + ' is not a live answer');
    const m = MEAN[k];
    assert.ok(typeof m === 'string' && m.length > 1 && m.length <= 60, k + ': ' + m);
    assert.ok(!m.toLowerCase().includes(k), k + ': the meaning holds the word');
    for (const x of m.toLowerCase().split(/[^a-z]+/)) assert.ok(!CLUE_BAD.has(x), k + ': ' + m);
  }
});
