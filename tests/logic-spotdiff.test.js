// Spot the Difference logic: the level maker (500 seeds per theme: 5-7 differences, Halftone 5-6, at least
// 4 kinds, circles never overlap, nothing leaves the picture, changes only on big enough objects, same seed =
// same level), codes, taps, stars, the Daily, save/load, the drawing (every kind and theme draws, both
// pictures differ only where a difference is), menu + Stats + precache + size.
// Run: node --test tests/logic-spotdiff.test.js
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const S = require('../games/spotdiff/spotdiff.js');

const ROOT = path.join(__dirname, '..');
const N = 500;
const NEW = ['bedroom', 'classroom', 'farm', 'space', 'train', 'campsite', 'snow', 'aquarium'];
const LOOKS = ['fl', 'oc', 'bp', 'li', 'fb'];
const ART = ['spotdiff-art.js'].concat(NEW.map((t) => 'art/' + t + '.js'), ['spotdiff-lookkit.js'], LOOKS.map((l) => 'looks/' + l + '.js'));
const DATA = ['spotdiff-looks.js', 'spotdiff-puzzles.js', 'spotdiff-cardbg.js', 'spotdiff-list.js'];

test('spotdiff: 16 themes, 8 in each style; the first 8 keep their place', () => {
  assert.equal(S.THEME_LIST.length, 16);
  assert.deepEqual(S.THEME_LIST.slice(0, 8), ['kitchen', 'park', 'garden', 'playroom', 'beach', 'market', 'harbour', 'cafe']);
  assert.deepEqual(S.OLD_LIST, S.THEME_LIST.slice(0, 8));
  assert.deepEqual(S.THEME_LIST.slice(8), NEW);
  assert.deepEqual(Object.keys(S.THEMES).sort(), S.THEME_LIST.slice().sort());
  for (const st of ['ink', 'ht']) assert.equal(S.THEME_LIST.filter((t) => S.THEMES[t].style === st).length, 8, st);
  assert.equal(new Set(S.THEME_LIST.map((t) => S.THEMES[t].salt)).size, 16, 'own salts');
  for (const t of S.THEME_LIST) for (const z of S.THEMES[t].zones) for (const k of z.kinds) assert.ok(S.K[k], t + ': kind ' + k);
});

test('spotdiff: ' + N + ' seeds per theme make fair levels', () => {
  for (const t of S.THEME_LIST) {
    const st = S.STYLES[S.THEMES[t].style];
    for (let seed = 1; seed <= N; seed++) {
      const lv = S.makeLevel(t, seed), at = t + '-' + seed;
      assert.ok(lv, at + ' makes a level');
      const n = lv.diffs.length;
      assert.ok(n >= st.diffs[0] && n <= st.diffs[1] && n >= 5 && n <= 7, at + ': ' + n + ' differences');
      assert.ok(new Set(lv.diffs.map((d) => d.type)).size >= 4, at + ': 4 kinds');
      assert.equal(new Set(lv.diffs.map((d) => d.id)).size, n, at + ': one change an object');
      const rings = [];
      for (const d of lv.diffs) {
        assert.equal(d.rings.length, d.type === 'move' ? 2 : 1, at + ': rings of ' + d.type);
        for (const r of d.rings) rings.push(S.ringBox(r));
        const it = lv.left[d.id], b = S.box(it);
        assert.ok(b.w * b.h >= st.area, at + ': big enough to change');
        if (d.type === 'flip') assert.ok(S.K[it.kind].asym, at + ': flip only on a kind that looks flipped');
        if (d.type === 'recolour') assert.ok(d.col && d.col !== it.col, at + ': a new colour');
      }
      for (let i = 0; i < rings.length; i++) {
        assert.ok(rings[i].x > -6 && rings[i].x + rings[i].w < S.W + 6, at + ': circle inside');
        for (let j = i + 1; j < rings.length; j++) assert.ok(!S.overlap(rings[i], rings[j]), at + ': circles ' + i + ', ' + j + ' do not overlap');
      }
      for (const side of [lv.left, lv.right]) {
        for (const it of side) { const b = S.box(it); assert.ok(b.x >= 3.9 && b.x + b.w <= S.W - 3.9 && b.y >= 1.9 && b.y + b.h <= S.H + 1, at + ': ' + it.kind + ' inside'); }
      }
      // The second picture = the first with only the differences changed.
      const gone = lv.diffs.filter((d) => d.type === 'remove').map((d) => d.id);
      assert.equal(lv.right.length, lv.left.length - gone.length, at + ': removed');
      for (const r of lv.right) {
        const l = lv.left[r.id], d = lv.diffs.find((x) => x.id === r.id);
        const same = r.x === l.x && r.y === l.y && r.s === l.s && r.col === l.col && r.flip === l.flip && r.kind === l.kind && r.seed === l.seed;
        assert.equal(same, !d, at + ': object ' + r.id + (d ? ' changed by ' + d.type : ' unchanged'));
      }
    }
  }
});

test('spotdiff: same seed = same level; seeds and themes differ', () => {
  for (const t of S.THEME_LIST) {
    assert.deepEqual(S.makeLevel(t, 42), S.makeLevel(t, 42));
    assert.notDeepEqual(S.makeLevel(t, 42).left, S.makeLevel(t, 43).left);
  }
  // pinned: if the maker changes, saved codes would open other pictures
  const k = S.makeLevel('kitchen', 1);
  assert.equal(k.code, 'kitchen-0001');
  assert.equal(JSON.stringify(k.diffs.map((d) => d.type)), JSON.stringify(S.makeLevel('kitchen', 1).diffs.map((d) => d.type)));
  assert.equal(S.makeLevel('kitchen', 0), null);
  assert.equal(S.makeLevel('kitchen', 10000), null);
  assert.equal(S.makeLevel('moon', 1), null);
  assert.ok(S.makeLevel('cafe', 9999));
});

test('spotdiff: codes', () => {
  assert.deepEqual(S.parseCode('park-0123'), { theme: 'park', seed: 123, look: 'ink', code: 'park-0123' });
  assert.equal(S.parseCode(' Park 123 ').code, 'park-0123');
  assert.equal(S.parseCode('Caf\u00e9-7').code, 'cafe-0007');
  for (const bad of ['', 'park', 'park-0', 'park-10000', 'moon-1', 'park-12a', null]) assert.equal(S.parseCode(bad), null, String(bad));
});

test('spotdiff: taps hit a difference (either spot of a move), not elsewhere', () => {
  const lv = S.makeLevel('beach', 2203);
  lv.diffs.forEach((d, i) => { for (const r of d.rings) assert.equal(S.hitTest(lv, r.cx, r.cy), i); });
  let miss = 0;
  for (let x = 2; x < S.W; x += 7) for (let y = 2; y < S.H; y += 7) {
    const i = S.hitTest(lv, x, y);
    if (i < 0) { miss++; continue; }
    const ok = lv.diffs[i].rings.some((r) => ((x - r.cx) / r.rx) ** 2 + ((y - r.cy) / r.ry) ** 2 <= 1.15);
    assert.ok(ok, 'hit only inside a circle');
  }
  assert.ok(miss > 1000, 'most of the picture is not a difference');
});

test('spotdiff: stars and par', () => {
  const lv = S.makeLevel('kitchen', 5);
  assert.equal(lv.par, 20 * lv.diffs.length);
  assert.equal(S.makeLevel('market', 5).par, 25 * S.makeLevel('market', 5).diffs.length);
  assert.equal(S.stars(lv.par * 1000, lv.par), 3);
  assert.equal(S.stars(lv.par * 1000 + 1, lv.par), 2);
  assert.equal(S.stars(lv.par * 2000, lv.par), 2);
  assert.equal(S.stars(lv.par * 2000 + 1, lv.par), 1);
});

test('spotdiff: Daily from the date, every theme over a year', () => {
  assert.deepEqual(S.daily('2026-12-08'), S.daily('2026-12-08'));
  const seen = new Set();
  const d0 = new Date(2026, 0, 1);
  for (let i = 0; i < 365; i++) {
    const k = S.dayKey(new Date(2026, 0, 1 + i)), d = S.daily(k);
    assert.ok(S.makeLevel(d.theme, d.seed), k);
    seen.add(d.theme);
  }
  assert.equal(seen.size, 8);
  assert.ok([...seen].every((t) => S.OLD_LIST.includes(t)), 'before 2027 only the first 8 themes');
  assert.equal(S.dayKey(d0), '2026-01-01');
  const seen2 = new Set();
  for (let i = 0; i < 365; i++) {
    const k = S.dayKey(new Date(2027, 0, 1 + i)), d = S.daily(k);
    assert.ok(S.makeLevel(d.theme, d.seed), k);
    seen2.add(d.theme);
  }
  assert.equal(seen2.size, 16, 'from 2027 all 16 themes');
});

test('spotdiff: save and load', () => {
  assert.deepEqual(S.readSave(null), S.blankSave());
  assert.deepEqual(S.readSave('{bad'), S.blankSave());
  assert.deepEqual(S.readSave({ v: 2 }), S.blankSave());
  const sv = S.blankSave(), lv = S.makeLevel('park', 3);
  assert.equal(S.clear(sv, lv, 1000, null), 3);
  assert.equal(sv.next.park, 4);
  assert.equal(sv.best['park-0003'], 3);
  S.clear(sv, lv, lv.par * 3000, null);
  assert.equal(sv.best['park-0003'], 3, 'keeps the best');
  S.clear(sv, S.makeLevel('park', 1), 1000, null);
  assert.equal(sv.next.park, 4, 'an older picture does not move the theme back');
  S.clear(sv, S.makeLevel('cafe', 77), 1000, '2026-12-08');
  assert.equal(sv.days['2026-12-08'], 3);
  assert.equal(sv.next.cafe, undefined, 'the Daily does not move a theme on');
  assert.equal(S.cleared(sv), 3);
  assert.equal(S.cleared(sv, 'park'), 2);
  sv.cur = { code: 'park-0004', day: null, found: [0, 2], t: 12345, wrong: 2, hints: 1 };
  const back = S.readSave(JSON.stringify(sv));
  assert.deepEqual(back, sv);
  // mends bad parts
  const bad = S.readSave({ v: 1, best: { 'park-0003': 2, 'moon-1': 3, 'park-3': 3, 'kitchen-0001': 9 }, next: { park: 5, moon: 2, cafe: -1 }, days: { x: 1, '2026-01-02': 2 },
    cur: { code: 'park-0004', found: [0, 0, 1, 99, 1.5, -1], t: 1e12, wrong: -3, hints: 'x' } });
  assert.deepEqual(bad.best, { 'park-0003': 2 });
  assert.deepEqual(bad.next, { park: 5 });
  assert.deepEqual(bad.days, { '2026-01-02': 2 });
  assert.deepEqual(bad.cur, { code: 'park-0004', day: null, found: [0, 1], t: 864e5, wrong: 0, hints: 0 });
  assert.equal(S.readSave({ v: 1, cur: { code: 'moon-0001', found: [] } }).cur, null);
  const all = S.makeLevel('park', 4).diffs.map((d, i) => i);
  assert.equal(S.readSave({ v: 1, cur: { code: 'park-0004', found: all } }).cur, null, 'a finished picture is not in progress');
});

function loadArt() {
  const ctx = { Math, Object, Array, String, Number, JSON };
  ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'js/vendor/rough.min.js'), 'utf8') + '\nthis.rough = rough;', ctx);
  for (const f of ['spotdiff-looks.js', 'spotdiff-puzzles.js', 'spotdiff.js']) vm.runInContext(fs.readFileSync(path.join(ROOT, 'games/spotdiff', f), 'utf8'), ctx);
  for (const f of ART) vm.runInContext(fs.readFileSync(path.join(ROOT, 'games/spotdiff', f), 'utf8'), ctx);
  return ctx;
}

test('spotdiff: every kind and theme draws; pictures are a fair size', () => {
  const ctx = loadArt(), A = ctx.SpotDiffArt, SD = ctx.SpotDiff;
  for (const k of Object.keys(SD.K)) assert.equal(typeof A.D[k], 'function', 'draws ' + k);
  for (const t of SD.THEME_LIST) assert.equal(typeof A.BG[t], 'function', 'backdrop ' + t);
  for (const t of SD.THEME_LIST) {
    let kb = 0;
    for (let seed = 1; seed <= 10; seed++) {
      const lv = SD.makeLevel(t, seed), L = A.panelSVG(lv, 'L', 'a'), R = A.panelSVG(lv, 'R', 'b');
      assert.ok(/^<svg[\s\S]*<\/svg>$/.test(L) && !/NaN|undefined/.test(L + R), t + seed + ' clean SVG');
      assert.equal((L.match(/class="hit"/g) || []).length, lv.diffs.length);
      assert.notEqual(L.replace(/aria-label="a" data-side="L"/, ''), R.replace(/aria-label="b" data-side="R"/, ''));
      assert.equal(A.panelSVG(lv, 'L', 'a'), L, 'same picture each time');
      kb += (L.length + R.length) / 1024;
    }
    assert.ok(kb / 10 < 220, t + ': ' + (kb / 10).toFixed(0) + ' KB of SVG a level');
  }
});

test('spotdiff: in the menu, Stats and the offline list, small, no outside addresses', () => {
  const Menu = require('../js/menu.js');
  const g = Menu.GAMES.find((x) => x.id === 'spotdiff');
  assert.ok(g && g.group === 'pics' && g.daily && g.name === 'Spot the Difference');
  assert.ok(Menu.DEFAULT_MINE.indexOf('spotdiff') < 0, 'not put in My games');
  assert.deepEqual(g.open(() => ({ v: 1, cur: { code: 'park-0012', found: [1], t: 65000 } })), { code: 'Park 12', time: '01:05' });
  assert.deepEqual(g.open(() => ({ v: 1, cur: { code: 'cafe-0012', day: '2026-12-08', found: [], t: 3000 } })), { code: 'Daily', time: '00:03' });
  assert.equal(g.open(() => ({ v: 1, cur: { code: 'park-0012', found: [], t: 0 } })), null, 'nothing played: no Continue');
  // v1.296.0 a theme in another look: Continue names the look, never the raw code.
  const S = require('../games/spotdiff/spotdiff.js');
  for (const lk of S.LOOK_LIST) {
    const c = S.code('park', 12, lk), o = g.open(() => ({ v: 1, cur: { code: c, found: [1], t: 1000 } }));
    assert.ok(o.code.indexOf('Park 12') === 0 && !/-|\d{4}/.test(o.code), c + ': ' + o.code);
    if (lk !== S.THEMES.park.style) assert.equal(o.code, 'Park 12 ' + S.STYLES[lk].short, c);
  }
  assert.equal(g.open(() => null), null);
  const sw = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
  for (const f of ['', 'index.html', 'spotdiff.css', 'spotdiff.js', 'spotdiff-ui.js'].concat(ART, DATA)) assert.ok(sw.includes(`'./games/spotdiff/${f}'`), 'precached: ' + f);
  assert.ok(sw.includes("'./js/vendor/rough.min.js'"));
  const html = fs.readFileSync(path.join(ROOT, 'games/spotdiff/index.html'), 'utf8');
  assert.ok(html.includes('../../js/vendor/rough.min.js'), 'uses the one vendored Rough.js');
  for (const f of ART.concat(DATA)) assert.ok(html.includes('<script defer src="' + f + '"></script>'), 'loads ' + f);
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'games/spotdiff/looks')).sort(), LOOKS.map((l) => l + '.js').sort(), 'one rule file a new look');
  assert.deepEqual(fs.readdirSync(path.join(ROOT, 'games/spotdiff/art')).sort(), NEW.map((t) => t + '.js').sort(), 'one art file a new theme');
  assert.ok(!fs.existsSync(path.join(ROOT, 'games/spotdiff/rough.min.js')), 'no second copy');
  const stats = fs.readFileSync(path.join(ROOT, 'js', 'stats.js'), 'utf8');
  assert.ok(stats.includes("id: 'spotdiff'"));
  // v1.296.0 Stats lists a best time for every look, and the game's STATS says the same.
  const lv = (S.STATS.levels || []).map((l) => l.id);
  assert.deepEqual(lv, S.LOOK_LIST.concat(['daily']), 'game STATS: every look + Daily');
  for (const lk of S.LOOK_LIST) assert.ok(stats.includes("{ id: '" + lk + "', label: '" + S.STYLES[lk].name + "' }"), 'js/stats.js lists ' + lk);
  const dir = path.join(ROOT, 'games', 'spotdiff');
  let size = 0;
  for (const f of fs.readdirSync(dir).concat(fs.readdirSync(path.join(dir, 'art')).map((a) => 'art/' + a), fs.readdirSync(path.join(dir, 'looks')).map((a) => 'looks/' + a))) {
    if (f === 'art' || f === 'looks') continue;
    const txt = fs.readFileSync(path.join(dir, f), 'utf8');
    size += Buffer.byteLength(txt);
    if (/\.js$/.test(f)) assert.ok(Buffer.byteLength(txt) < 40 * 1024, f + ' under 40 KB');
    if (f !== 'README.md') assert.ok(!/https?:\/\//.test(txt.replace(/'http:\/\/www\.w3\.org\/2000\/svg'/g, '')), f + ' has no outside address');
  }
  assert.ok(size < 200 * 1024, 'size ' + size);
});

// Old codes must open the same pictures after the 8 new themes came (hashes taken on v1.278.0).
const crypto = require('crypto');
const h12 = (x) => crypto.createHash('sha1').update(x).digest('hex').slice(0, 12);
const PIN = {"kitchen-0001": ["9e43d438c27c", "ec9c17e98da6"], "kitchen-0042": ["2bacb20fa12d", "b92f5ccfdd5a"], "kitchen-0777": ["3bd6d5b6f923", "3b53f6466284"], "kitchen-9999": ["434876a3f9f2", "288bdf9160f0"], "park-0001": ["9df58c7ab236", "bdf179c91dc6"], "park-0042": ["a2d10420f4d3", "d111c3924d97"], "park-0777": ["94b277fd2bd8", "c9bb3d632bba"], "park-9999": ["0aa8b3bf0d67", "12e9f733cd14"], "garden-0001": ["37839e1db8b5", "5ad642d1d1de"], "garden-0042": ["60b752841258", "7f5245884f6c"], "garden-0777": ["8f8cb389082a", "1f3aacf72d88"], "garden-9999": ["bf9a1d9bd3a7", "66b4f048adc5"], "playroom-0001": ["dbeafc83d3ff", "32d24f74c605"], "playroom-0042": ["b99ea72f7431", "35bfb4f6f37b"], "playroom-0777": ["4cc7c3d74d5f", "f25f4fa3ccf4"], "playroom-9999": ["dc35a29bba88", "8e53ded18bdd"], "beach-0001": ["e6e582ad6289", "0010d1bbb9d0"], "beach-0042": ["d2468e05754e", "db7ca81b77a8"], "beach-0777": ["3176e4f99259", "36193e66ff35"], "beach-9999": ["ccf7ee68594e", "5dd64c7f234e"], "market-0001": ["9623159310cb", "4562efbcb45c"], "market-0042": ["b2baaa89d6ab", "cbaa8b83fb84"], "market-0777": ["1e5719692fe6", "4676f1d01945"], "market-9999": ["af6238d691ad", "3ce6433fe4b7"], "harbour-0001": ["d7bf89103163", "55de6ccbdb6b"], "harbour-0042": ["5ee3e4e3d27e", "36dbc36ca28f"], "harbour-0777": ["4602a2925677", "2b247a889e38"], "harbour-9999": ["e32913fca4c4", "287592acdaef"], "cafe-0001": ["4df4004bca54", "786db9dc817c"], "cafe-0042": ["98a37683fa38", "fca4674d2d5c"], "cafe-0777": ["dfa06b68c718", "74acedf00873"], "cafe-9999": ["94997f96bc38", "af44caff9072"]};
const PIN300 = {"kitchen": "41fa8330f61f", "park": "872319bfe8ed", "garden": "635ab05b8479", "playroom": "8f2c2bbb5127", "beach": "9e681dc93903", "market": "4f34d2687652", "harbour": "891325ddc4a7", "cafe": "0ba5a9ea3262"};
test('spotdiff: old codes and old Dailies are unchanged (pinned from v1.278.0)', () => {
  const ctx = loadArt(), SD = ctx.SpotDiff, A = ctx.SpotDiffArt;
  for (const code of Object.keys(PIN)) {
    const p = SD.parseCode(code), lv = SD.makeLevel(p.theme, p.seed);
    assert.equal(h12(JSON.stringify(lv)), PIN[code][0], code + ' level');
    assert.equal(h12(A.panelSVG(lv, 'L', 'a') + A.panelSVG(lv, 'R', 'b')), PIN[code][1], code + ' drawing');
  }
  for (const t of Object.keys(PIN300)) {
    let all = '';
    for (let sd = 1; sd <= 300; sd++) all += JSON.stringify(SD.makeLevel(t, sd));
    assert.equal(h12(all), PIN300[t], t + ' seeds 1-300');
  }
  let d = '';
  for (let i = 0; i < 549; i++) { const k = SD.dayKey(new Date(2025, 6, 1 + i)); d += k + JSON.stringify(SD.daily(k)); }
  assert.equal(h12(d), "3165b9c1cffc", 'Dailies 2025-07-01 to 2026-12-31');
});

// The new themes: 200 seeds each. Every difference can be found: the changed thing is big enough, no other
// thing covers it in either picture, it is inside the picture, and the change shows (size, tone, side).
test('spotdiff: new themes, every difference is findable (200 seeds each)', () => {
  const ctx = loadArt(), A = ctx.SpotDiffArt;
  for (const t of NEW) {
    const th = S.THEMES[t], st = S.STYLES[th.style], kinds = new Set();
    th.zones.forEach((z) => z.kinds.forEach((k) => kinds.add(k)));
    assert.ok(kinds.size >= 14, t + ': ' + kinds.size + ' kinds');
    assert.equal(typeof A.BG[t], 'function', t + ' backdrop');
    for (const k of kinds) assert.equal(typeof A.D[k], 'function', t + ': draws ' + k);
    for (let seed = 1; seed <= 200; seed++) {
      const lv = S.makeLevel(t, seed), at = t + '-' + seed;
      assert.ok(lv && lv.diffs.length >= st.diffs[0] && lv.diffs.length <= st.diffs[1], at);
      assert.equal(lv.par, st.par * lv.diffs.length, at + ' par');
      for (const d of lv.diffs) {
        const l = lv.left[d.id], r = lv.right.find((x) => x.id === d.id);
        const sides = [[lv.left, l]].concat(r ? [[lv.right, r]] : []);
        for (const [list, it] of sides) {
          const b = S.box(it);
          assert.ok(b.w * b.h >= st.area * (it === r && d.type === 'resize' && d.f < 1 ? d.f * d.f : 1) - 1e-6, at + ': ' + it.kind + ' big enough');
          assert.ok(b.x >= 3.9 && b.x + b.w <= S.W - 3.9 && b.y >= 1.9 && b.y + b.h <= S.H + 1, at + ': ' + it.kind + ' inside');
          for (const o of list) if (o.id !== it.id) assert.ok(!S.overlap(b, S.box(o)), at + ': ' + it.kind + ' not behind ' + o.kind);
          assert.ok(d.rings.some((q) => { const rb = S.ringBox(q); return rb.x <= b.x && rb.y <= b.y && rb.x + rb.w >= b.x + b.w && rb.y + rb.h >= b.y + b.h; }), at + ': circle covers ' + it.kind);
        }
        if (d.type === 'resize') { assert.ok(d.f === st.grow || d.f === st.shrink, at); assert.ok(!th.zones[l.zone].hang, at + ': hung things keep their size'); }
        if (d.type === 'recolour' && th.style === 'ht') assert.ok(Math.abs(S.STYLES.ht.palette.indexOf(d.col) - S.STYLES.ht.palette.indexOf(l.col)) >= 2, at + ': tone two steps away');
        if (d.type === 'move') assert.ok(Math.abs(r.x - l.x) >= S.box(l).w + 24, at + ': moved far enough');
        if (d.type === 'flip') assert.ok(S.K[l.kind].asym, at + ': flip shows');
      }
    }
  }
});

// All 9999 were checked once when they were made (0 fail); the suite runs every 4th seed to stay quick.
test('spotdiff: the new themes make a level for every 4th seed up to 9999', () => {
  for (const t of NEW) for (let seed = 1; seed <= S.SEEDS; seed += 4) assert.ok(S.makeLevel(t, seed), t + '-' + seed);
});
