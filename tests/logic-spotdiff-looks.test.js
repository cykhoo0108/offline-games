// Spot the Difference looks and puzzles (v1.289.0): every theme draws in every look, the new looks keep
// every change kind fair (new colours far apart, flips that show, sizes, moves), look codes, the 112
// puzzles of 8 fixed pictures, progress, old saves, and the Daily look from 2027. The pixel check of
// every puzzle picture is tests/e2e-spotdiff-looks.js.
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const S = require('../games/spotdiff/spotdiff.js');
const LK = require('../games/spotdiff/spotdiff-looks.js');

const ROOT = path.join(__dirname, '..');
const G = path.join(ROOT, 'games', 'spotdiff');
const NEW = ['fl', 'oc', 'bp', 'li', 'fb'];

function loadArt() {
  const ctx = { Math, Object, Array, String, Number, JSON };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/vendor/rough.min.js'), 'utf8') + '\nthis.rough = rough;', ctx);
  const html = fs.readFileSync(path.join(G, 'index.html'), 'utf8');
  [...html.matchAll(/<script defer src="([^"]+)"><\/script>/g)].map((m) => m[1])
    .filter((f) => !f.startsWith('../../') && f !== 'spotdiff-ui.js' && f !== 'spotdiff-list.js')
    .forEach((f) => vm.runInContext(fs.readFileSync(path.join(G, f), 'utf8'), ctx));
  return ctx;
}

test('looks: 7 looks, the 5 new ones with 6 object colours at least dE 30 apart', () => {
  assert.deepEqual(S.LOOK_LIST, ['ink', 'ht'].concat(NEW));
  for (const id of NEW) {
    const L = LK.LOOKS[id];
    assert.ok(L.name && L.short && L.par > 0 && L.minDE >= 30, id);
    for (const c of L.palette) assert.match(L.hex[c], /^#[0-9a-f]{6}$/, id + ' ' + c);
    for (let i = 0; i < L.palette.length; i++) for (let j = i + 1; j < L.palette.length; j++)
      assert.ok(LK.deltaE(L.hex[L.palette[i]], L.hex[L.palette[j]]) >= 30, id + ': ' + L.palette[i] + '/' + L.palette[j]);
    // every colour name the drawings use has a colour in this look
    for (const c of ['K', 'P', 'white', 'cream', 'wall', 'tile', 'sky', 'grass', 'sand', 'sea', 'night', 'leaf', 'wood', 'woodl', 'dark', 'metal', 'p', 'l', 'm', 'k'])
      assert.match(L.hex[c], /^#[0-9a-f]{6}$/, id + ' has ' + c);
  }
});

test('looks: the own look keeps old levels; other looks make their own fair levels', () => {
  assert.deepEqual(S.makeLevel('park', 7, 'ink'), S.makeLevel('park', 7), 'own look = no look');
  for (const t of S.THEME_LIST) {
    for (const look of S.LOOK_LIST) {
      const st = S.STYLES[look], L = LK.LOOKS[look], kinds = {};
      for (let seed = 1; seed <= 60; seed++) {
        const lv = S.makeLevel(t, seed, look), at = lv.code;
        assert.equal(lv.style, look);
        assert.ok(lv.diffs.length >= st.diffs[0] && lv.diffs.length <= st.diffs[1], at);
        assert.equal(lv.par, st.par * lv.diffs.length);
        assert.ok(new Set(lv.diffs.map((d) => d.type)).size >= 4, at + ': 4 kinds');
        for (const d of lv.diffs) {
          kinds[d.type] = 1;
          const it = lv.left.find((o) => o.id === d.id);
          if (d.type === 'recolour' && L) assert.ok(LK.deltaE(L.hex[it.col], L.hex[d.col]) >= L.minDE, at + ': new colour far enough');
          if (d.type === 'flip' && L) assert.ok(!L.noFlip[it.kind], at + ': ' + it.kind + ' is not flipped in ' + look);
          if (L && it.col) assert.ok(L.hex[it.col], at + ': ' + it.col + ' is a colour of ' + look);
        }
        assert.equal(S.parseCode(lv.code).code, lv.code);
        assert.deepEqual(S.makeLevel(t, seed, look), lv, 'same level each time');
      }
      assert.deepEqual(Object.keys(kinds).sort(), S.TYPES.slice().sort(), t + ' ' + look + ': every change kind');
    }
  }
});

test('looks: codes with a look', () => {
  assert.equal(S.code('park', 12, 'fl'), 'park-0012-fl');
  assert.equal(S.code('park', 12, 'ink'), 'park-0012', 'own look: no suffix');
  assert.equal(S.code('beach', 3, 'ink'), 'beach-0003-ink');
  assert.deepEqual(S.parseCode('Park 12 FL'), { theme: 'park', seed: 12, look: 'fl', code: 'park-0012-fl' });
  assert.equal(S.parseCode('park-0012-ink').code, 'park-0012', 'naming the own look is the plain code');
  for (const bad of ['park-0012-zz', 'park-0012-flat', 'park-0012-f']) assert.equal(S.parseCode(bad), null, bad);
  assert.equal(S.readSave({ v: 1, best: { 'park-0012-fl': 3, 'park-0012-zz': 2 } }).best['park-0012-fl'], 3);
  assert.equal(Object.keys(S.readSave({ v: 1, best: { 'park-0012-zz': 2 } }).best).length, 0);
});

test('looks: every new look draws every theme, light colours written in, no Rough.js', () => {
  const ctx = loadArt(), A = ctx.SpotDiffArt, SD = ctx.SpotDiff;
  for (const look of NEW) {
    for (const t of SD.THEME_LIST) {
      const lv = SD.makeLevel(t, 5, look), L = A.panelSVG(lv, 'L', 'a'), R = A.panelSVG(lv, 'R', 'b');
      assert.ok(/^<svg class="sc st-[a-z]+ st-new"[\s\S]*<\/svg>$/.test(L), look + t);
      assert.ok(!/NaN|undefined|class="f-|class="s-/.test(L + R), look + ' ' + t + ': clean, colours written in');
      assert.ok((L.length + R.length) / 1024 < 220, look + ' ' + t + ' size');
      // every difference changes the SVG of its object; nothing else changes
      const same = lv.left.filter((it) => !lv.diffs.some((d) => d.id === it.id));
      for (const it of same) assert.equal(A.itemSVG(look, it), A.itemSVG(look, lv.right.find((r) => r.id === it.id)), 'unchanged ' + it.kind);
      for (const d of lv.diffs) {
        const a = lv.left.find((o) => o.id === d.id), b = lv.right.find((o) => o.id === d.id);
        if (d.type === 'remove') { assert.equal(b, undefined); continue; }
        assert.notEqual(A.itemSVG(look, a), A.itemSVG(look, b), lv.code + ' ' + d.type + ' changes the drawing');
        if (d.type === 'recolour') assert.ok(A.itemSVG(look, b).includes(LK.LOOKS[look].hex[d.col]), lv.code + ': new colour drawn');
      }
    }
  }
});

test('puzzles: 112 puzzles of 8 fixed pictures, own look = seeds 1-8 but for the skipped', () => {
  let n = 0;
  for (const look of S.LOOK_LIST) {
    const list = S.puzzlesOf(look);
    assert.equal(list.length, 16, look);
    assert.deepEqual(list.map((id) => S.parsePid(id).theme).sort(), S.THEME_LIST.slice().sort());
    // the themes whose own look it is come first
    const own = S.THEME_LIST.filter((t) => S.THEMES[t].style === look).length;
    list.forEach((id, i) => assert.equal(S.THEMES[S.parsePid(id).theme].style === look, i < own, id));
    for (const id of list) {
      const seeds = S.puzzleSeeds(id), p = S.parsePid(id);
      assert.equal(seeds.length, S.PER_PUZZLE, id);
      assert.equal(new Set(seeds).size, 8, id + ' 8 different');
      seeds.forEach((sd, i) => {
        const lv = S.makeLevel(p.theme, sd, p.look);
        assert.ok(lv && lv.diffs.length >= S.STYLES[p.look].diffs[0], id + ' ' + sd);
        assert.equal(S.pictureNo(lv), i + 1);
      });
      n++;
    }
  }
  assert.equal(n, 112);
  const skip = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools', 'spotdiff-skip.json'), 'utf8'));
  for (const t of S.THEME_LIST) {
    const seeds = S.puzzleSeeds(S.pid(t)), want = [];
    for (let sd = 1; want.length < 8; sd++) if (skip.indexOf(S.code(t, sd)) < 0) want.push(sd);
    assert.deepEqual(seeds, want, t + ': seeds 1-8 minus the skipped ones');
  }
  for (const id of Object.keys(require('../games/spotdiff/spotdiff-puzzles.js').SEEDS))
    for (const sd of S.puzzleSeeds(id)) { const p = S.parsePid(id); assert.ok(skip.indexOf(S.code(p.theme, sd, p.look)) < 0, id + ' skips hard pictures'); }
  assert.equal(S.pictureNo(S.makeLevel('park', 815)), 0, 'a code outside the set');
  assert.equal(S.parsePid('park-zz'), null);
  assert.equal(S.parsePid('moon-fl'), null);
});

test('puzzles: progress of 8, stars per picture, done mark', () => {
  const id = 'garden-bp', seeds = S.puzzleSeeds(id), sv = S.blankSave();
  let pr = S.progress(sv, id);
  assert.deepEqual([pr.done, pr.next, pr.stars.length], [0, 1, 8]);
  for (let i = 0; i < 5; i++) {
    const lv = S.makeLevel('garden', seeds[i], 'bp');
    assert.equal(S.clear(sv, lv, lv.par * 1000 * (i === 0 ? 1.5 : 1)), i === 0 ? 2 : 3);
  }
  pr = S.progress(sv, id);
  assert.deepEqual([pr.done, pr.next], [5, 6]);
  assert.deepEqual(pr.stars.slice(0, 6), [2, 3, 3, 3, 3, 0]);
  assert.equal(sv.next.garden, undefined, 'another look does not move the old theme counter');
  const lv8 = S.makeLevel('garden', seeds[7], 'bp');
  S.clear(sv, lv8, 1000);
  assert.equal(S.progress(sv, id).next, 6, 'next is the first one not cleared');
  for (const sd of seeds) S.clear(sv, S.makeLevel('garden', sd, 'bp'), 1000);
  pr = S.progress(sv, id);
  assert.deepEqual([pr.done, pr.next], [8, 0], 'done');
  assert.equal(S.progress(sv, 'garden-ink').done, 0, 'own look is its own puzzle');
  const saved = S.readSave(JSON.stringify({ v: 1, best: sv.best, next: sv.next, days: {}, cur: null }));
  assert.equal(S.progress(saved, id).done, 8, 'kept after save and load');
});

test('puzzles: old saves map onto the own-look puzzle and never crash', () => {
  // a v1.282 save: Park played through seed 7 in order, Beach to 20, a code played, a picture in progress
  const old = { v: 1, best: { 'park-0001': 3, 'park-0002': 2, 'park-0005': 1, 'park-0815': 3, 'beach-0003': 2 }, next: { park: 8, beach: 21 },
    days: { '2026-12-01': 3 }, cur: { code: 'park-0008', day: null, found: [0], t: 4000, wrong: 0, hints: 0 }, at: 'park', paused: true };
  const sv = S.readSave(JSON.stringify(old));
  const park = S.progress(sv, 'park-ink');
  assert.deepEqual(park.stars.slice(0, 8), [3, 2, 0, 0, 1, 0, 0, 0]);
  assert.deepEqual(park.cleared.slice(0, 8), [true, true, true, true, true, true, true, false], 'seeds below the old next count');
  assert.deepEqual([park.done, park.next], [7, 8]);
  assert.equal(S.progress(sv, 'beach-ht').done, 8, 'played past 8: done');
  assert.equal(S.progress(sv, 'park-fl').done, 0, 'other looks start fresh');
  assert.equal(sv.best['park-0815'], 3, 'codes outside the set are kept');
  assert.equal(sv.cur.code, 'park-0008');
  assert.equal(S.pictureNo(S.makeLevel('park', 8)), 8, 'the picture in progress is picture 8');
  // broken saves
  for (const bad of [null, '', '{', '[]', 7, { v: 2 }, { v: 1, best: 5, next: 'x', days: [], cur: 3 },
    { v: 1, best: { 'park-0001-zz': 3, 'park-0001-fl': 9 }, next: { moon: 3, park: -1 }, cur: { code: 'park-0001-fl', found: 'x' } }]) {
    const s = S.readSave(typeof bad === 'string' || bad === null ? bad : JSON.stringify(bad));
    assert.deepEqual(Object.keys(s.best), []);
    for (const look of S.LOOK_LIST) for (const id of S.puzzlesOf(look)) assert.equal(S.progress(s, id).done, 0);
  }
  const lk = S.readSave({ v: 1, cur: { code: 'park-0005-oc', found: [1], t: 2000 } });
  assert.equal(lk.cur.code, 'park-0005-oc', 'a picture in a new look in progress is kept');
});

test('puzzle cards: a light strip of each theme in each look, words readable on it', () => {
  const ctx = loadArt(), CB = ctx.SpotDiffCardBg, SD = ctx.SpotDiff;
  for (const t of SD.THEME_LIST) {
    const pr = CB.props(t);
    assert.ok(pr.length === 2 && pr.every((k) => SD.K[k] && SD.THEMES[t].zones.some((z) => z.kinds.includes(k))), t + ': two of its own things');
    for (const look of S.LOOK_LIST) {
      const svg = CB.svg(t, look);
      assert.ok(/^<svg class="thbg"[\s\S]*<\/svg>$/.test(svg) && !/NaN|undefined|class="f-|class="s-/.test(svg), t + ' ' + look + ': clean, colours written in');
      assert.ok(svg.length < 24 * 1024, t + ' ' + look + ' small: ' + svg.length);
      assert.equal(CB.svg(t, look), svg, 'same each time');
    }
  }
  // words: #1d1a18 and #4a4540 on a band of white at .88 over the darkest art pixel (worst case: black)
  const css = fs.readFileSync(path.join(G, 'spotdiff.css'), 'utf8');
  assert.match(css, /\.thb\.bg \.lbl \{[^}]*background: rgba\(255, 255, 255, \.88\)/);
  const lum = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); };
  const L = (hex) => { const n = [1, 3, 5].map((i) => lum(parseInt(hex.substr(i, 2), 16))); return 0.2126 * n[0] + 0.7152 * n[1] + 0.0722 * n[2]; };
  const band = Math.round(255 * 0.88), bandL = lum(band);
  for (const fg of ['#1d1a18', '#4a4540']) assert.ok((bandL + 0.05) / (L(fg) + 0.05) >= 4.5, fg + ' contrast ' + ((bandL + 0.05) / (L(fg) + 0.05)).toFixed(1));
  assert.match(css, /\.thb\.bg small, \.thb\.bg\.done small \{ color: #4a4540; \}/);
});

test('daily: the theme and seed as shipped; a look from all 7 from 2027-01-01 only', () => {
  assert.equal(S.daily('2026-12-31').look, undefined, 'old days: no look (the theme\'s own)');
  const seen = new Set();
  for (let i = 0; i < 365; i++) {
    const d = new Date(2027, 0, 1 + i), k = S.dayKey(d), dl = S.daily(k);
    assert.ok(S.LOOK_LIST.includes(dl.look), k);
    assert.ok(S.makeLevel(dl.theme, dl.seed, dl.look), k);
    seen.add(dl.look);
  }
  assert.equal(seen.size, 7, 'every look comes up in 2027');
});
