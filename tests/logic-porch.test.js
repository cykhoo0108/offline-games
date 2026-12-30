// Pip Porch (games/porch): decks, talk rules, journal, and the Passport's stamp-only rule (js/link.js STAMP_ONLY).
const test = require('node:test');
const assert = require('node:assert/strict');
const P = require('../games/porch/porch.js');
const { Q, CATS, END } = require('../games/porch/data/questions.js');
const { W, QUIET_S } = require('../games/porch/data/wilds.js');

function run(s, guard) {
  const seen = [];
  for (let i = 0; i < (guard || 400) && !s.done; i++) {
    if (s.pend === 'level') { seen.push('LV'); P.startLevel(s); continue; }
    seen.push(s.card.t === 'end' ? 'END' : s.card.id);
    P.next(s);
  }
  return seen;
}

test('decks: well over 100 cards a level per deck, own text, no repeats, tags and categories known', () => {
  const all = new Set(), keys = CATS.map((c) => c.k);
  assert.equal(new Set(keys).size, keys.length);
  for (const k of ['l1', 'l2', 'l3']) {
    const fam = Q[k].filter((c) => !c[1].includes('a')).length;
    assert.ok(fam >= 120 && Q[k].length >= 180, k + ': family ' + fam + ', adults ' + Q[k].length);
    assert.ok(Q[k].filter((c) => !/[ad]/.test(c[1])).length >= 100, k + ': Soft Family over 100');
    for (const [t, tags, cat] of Q[k]) {
      assert.ok(typeof t === 'string' && t.length > 10 && t.length <= 90, 'text ' + t);
      assert.match(tags, /^[ad]*$/, 'tags of ' + t);
      assert.ok(keys.includes(cat), 'category of ' + t);
      if (CATS.find((c) => c.k === cat).adults) assert.ok(tags.includes('a'), 'an Adults category card has a: ' + t);
      if (k === 'l1') assert.match(t, /\b(I|me|my|myself)\b/, 'First Look speaks as the reader: ' + t);
      if (k === 'l2') assert.doesNotMatch(t, /\b(I|me|my|mine|myself)\b/, 'Open Up never speaks as the reader: ' + t);
      assert.ok(!t.includes("'"), 'curly apostrophes: ' + t);
      assert.ok(/[?.]$/.test(t), 'ends with ? or .: ' + t);
      assert.ok(!all.has(t.toLowerCase()), 'repeat: ' + t);
      all.add(t.toLowerCase());
    }
  }
  assert.ok(all.size >= 580);
  // Every category has cards in every level it shows in (Each other: Look Back); Intimacy has many.
  for (const c of CATS) for (let lv = 1; lv <= 3; lv++) {
    if (c.k === 'us' && lv < 3) continue;
    assert.ok(Q['l' + lv].filter((x) => x[2] === c.k).length >= (c.k === 'intim' ? 20 : 6), c.k + ' in l' + lv);
  }
  assert.ok(W.length >= 7 && new Set(W.map((w) => w.id)).size === W.length, 'at least 7 wilds, unique ids');
  for (const w of W) {
    assert.ok(w.name && w.text && ['both', 'swap', 'first', 'quiet', 'plain'].includes(w.kind), w.id);
    assert.ok(!w.style || w.style === 'pairs' || w.style === 'group', w.id);
    // Group style has no 'one who asked': a Wild that names them has its own Group text, or is Pairs only.
    if (w.style !== 'pairs') assert.ok(!/who asked/.test(w.group || w.text), 'group text of ' + w.id);
  }
  assert.equal(QUIET_S, 30);
  for (const m of ['pass', 'face', 'journal']) assert.ok(END[m]);
  // No brand words from other card games.
  const text = JSON.stringify([Q, W, END]).toLowerCase();
  for (const bad of ['strangers', 'perception', 'connection', 'reflection', 'wnrs']) assert.ok(!text.includes(bad), bad);
});

test('pools: Family has no Adults card, Soft mode hides deep cards, Open Up has journal cards', () => {
  for (let lv = 1; lv <= 3; lv++) {
    const fam = P.pool(lv, 'family', false), soft = P.pool(lv, 'family', true), ad = P.pool(lv, 'adults', false);
    assert.ok(fam.every((id) => !P.card(id).adults));
    assert.ok(soft.every((id) => !P.card(id).deep && !P.card(id).adults));
    assert.ok(ad.length > fam.length && fam.length > soft.length && soft.length >= 30, `level ${lv}: ${ad.length} ${fam.length} ${soft.length}`);
    assert.ok(ad.some((id) => P.card(id).adults));
  }
  assert.equal(P.card('l9.1'), null); assert.equal(P.card('nope'), null); assert.equal(P.card(5), null);
  assert.equal(P.card('quiet').wild, true);
});

test('a talk: 10 / 10 / 6 questions in level order, wilds spaced, level stops, ending card, done', () => {
  for (let seed = 1; seed <= 60; seed++) {
    const s = P.newTalk({ names: ['A', 'B', 'C'], seed, deck: seed % 2 ? 'family' : 'adults', soft: seed % 3 !== 0 });
    const seq = run(s);
    assert.ok(s.done, 'done ' + seed);
    assert.equal(seq.filter((x) => x === 'LV').length, 2);
    assert.equal(seq[seq.length - 1], 'END');
    const qs = seq.filter((x) => /^l\d/.test(x));
    assert.deepEqual([1, 2, 3].map((l) => qs.filter((x) => x.startsWith('l' + l)).length), [10, 10, 6]);
    assert.equal(new Set(qs).size, qs.length, 'no question twice');
    // Levels in order: every First Look before Open Up before Look Back.
    const lvs = qs.map((x) => +x[1]);
    assert.deepEqual(lvs, lvs.slice().sort());
    // Wilds: never two in a row, never first of a level, at least 4 questions apart.
    let since = 99, prevWild = false, first = true;
    for (const x of seq) {
      if (x === 'LV') { first = true; since = 0; prevWild = false; continue; }
      const w = P.card(x) && P.card(x).wild;
      if (w) { assert.ok(!prevWild && !first && since >= P.WILD_MIN, 'wild spacing ' + seed); since = 0; }
      else since++;
      prevWild = !!w; first = false;
    }
    for (const id of qs) { const c = P.card(id); if (s.deck === 'family') assert.ok(!c.adults); if (s.soft) assert.ok(!c.deep); }
    assert.deepEqual(P.summary(s), { cards: 26, seen: s.seen, levels: 3, people: 3 });
  }
  // About one wild in six cards over many talks.
  let w = 0, all = 0;
  for (let seed = 100; seed < 400; seed++) { const seq = run(P.newTalk({ seed })).filter((x) => x !== 'LV' && x !== 'END'); all += seq.length; w += seq.filter((x) => P.card(x).wild).length; }
  assert.ok(w / all > 0.1 && w / all < 0.22, 'wild share ' + (w / all).toFixed(3));
});

test('turns: one reads, the next answers; passTo; a wild keeps the turn and flags the next card', () => {
  const s = P.newTalk({ names: ['A', 'B', 'C', 'D'], seed: 3 });
  while (s.card.t !== 'q') P.next(s);
  let w = P.who(s);
  assert.equal(w.asker, s.names[s.ask]); assert.equal(w.answerer, s.names[s.ans]); assert.notEqual(s.ask, s.ans);
  const ans = s.ans;
  assert.equal(P.passTo(s, ans), false, 'not to the one answering now');
  const to = (ans + 2) % 4;
  assert.ok(P.passTo(s, to));
  // force a question next
  s.since = 0; P.next(s);
  assert.equal(s.ask, ans); assert.equal(s.ans, to);
  // A wild: find one, check the turn stays and Both answer carries to the next card.
  const t = P.newTalk({ names: ['A', 'B'], seed: 11 });
  for (let i = 0; i < 40 && !(t.card && t.card.t === 'w'); i++) { if (t.pend) P.startLevel(t); else P.next(t); }
  assert.equal(t.card.t, 'w');
  t.card.id = 'both';
  const before = [t.ask, t.ans, t.n];
  P.next(t);
  assert.deepEqual([t.ask, t.ans, t.n], before, 'a wild does not count or move the turn');
  assert.equal(P.who(t).both, true);
  P.next(t);
  assert.equal(t.flag, '');
  // Face to face: two names only.
  const f = P.newTalk({ mode: 'face', names: ['X', 'Y', 'Z'] });
  assert.deepEqual(f.names, ['X', 'Y']);
  assert.equal(P.passTo(f, 0), false);
});

test('skip: no count, same people, another card; a skipped wild gives a question', () => {
  const s = P.newTalk({ names: ['A', 'B'], seed: 5 });
  const id = s.card.id, n = s.n, who = [s.ask, s.ans];
  P.skip(s);
  assert.notEqual(s.card.id, id); assert.equal(s.n, n); assert.deepEqual([s.ask, s.ans], who);
  s.card = { t: 'w', id: 'swap' }; P.skip(s);
  assert.equal(s.card.t, 'q');
  // A long talk with many skips wraps its level deck.
  for (let i = 0; i < 200; i++) P.skip(s);
  assert.equal(s.card.t, 'q'); assert.equal(s.n, n);
});

test('levels: next level any time, a few more, pick with order off, end via Look Back', () => {
  const s = P.newTalk({ seed: 9 });
  P.next(s); P.skipLevel(s);
  assert.equal(s.pend, 'level');
  P.more(s);
  assert.equal(s.pend, ''); assert.equal(s.per[0], s.n + P.MORE);
  P.skipLevel(s); P.startLevel(s);
  assert.equal(s.lv, 2); assert.equal(s.n, 0);
  P.skipLevel(s); P.startLevel(s); P.skipLevel(s);
  assert.equal(s.card.t, 'end');
  P.next(s); assert.equal(s.done, true);
  const o = P.newTalk({ seed: 2, order: false });
  P.pick(o, 3); assert.equal(o.lv, 3); assert.deepEqual(o.levels, [1, 3]);
  const k = P.newTalk({ seed: 2 }); P.pick(k, 3); assert.equal(k.lv, 1, 'order on: no pick');
});

test('clean: a saved talk goes on the same; junk is refused or repaired', () => {
  const s = P.newTalk({ names: ['Maya', 'Sam', 'Ana'], seed: 77, deck: 'adults', soft: false });
  for (let i = 0; i < 7; i++) P.next(s);
  const c = P.clean(JSON.parse(JSON.stringify(s)));
  assert.deepEqual(c, s);
  assert.deepEqual(run(c), run(s));
  assert.equal(P.clean(null), null); assert.equal(P.clean({ v: 2 }), null);
  const bad = P.clean({ v: 1, names: ['<b>x</b>'.repeat(9), 3, ''], lv: 9, ask: 99, card: { t: 'q', id: 'quiet' }, decks: { 1: ['zz'] } });
  assert.equal(bad.lv, 1); assert.ok(bad.names.every((n) => n.length <= P.NAME_LEN)); assert.ok(bad.ask < bad.names.length);
  assert.ok(bad.card && P.card(bad.card.id) && bad.card.t === (P.card(bad.card.id).wild ? 'w' : 'q'));
  assert.equal(bad.decks[1].length, P.pool(1, 'family', true).length);
});

test('journal: a card a day, pick another, notes, days and the stamp day, delete all, clean', () => {
  const j = P.journal();
  const a = P.dayCard(j, '2026-12-28', 'family');
  assert.equal(P.dayCard(j, '2026-12-28', 'family'), a, 'same all day');
  assert.ok(P.card(a).lv === 2 && !P.card(a).adults);
  P.pickAnother(j, '2026-12-28');
  assert.notEqual(P.dayCard(j, '2026-12-28', 'family'), a);
  assert.equal(P.saveNote(j, '2026-12-26', 'l2.1', 'one'), false);
  assert.equal(P.saveNote(j, '2026-12-26', 'l2.1', 'one again'), false, 'the same day twice is one day');
  assert.equal(j.notes.length, 1); assert.equal(j.notes[0].t, 'one again');
  assert.equal(P.noNote(j, '2026-12-27'), false);
  assert.equal(P.saveNote(j, '2026-12-28', P.dayCard(j, '2026-12-28', 'family'), 'x'.repeat(5000)), true, '3rd day');
  assert.equal(j.notes[1].t.length, P.NOTE_LEN);
  assert.equal(P.dayCard(j, '2026-12-28', 'family'), j.notes[1].q, 'a saved day keeps its card');
  assert.equal(P.noNote(j, '2026-12-29'), false, 'only the 3rd day is the stamp day');
  const c = P.cleanJournal(JSON.parse(JSON.stringify(j)));
  assert.deepEqual(c, j);
  assert.deepEqual(P.cleanJournal({ notes: [{ d: 'x', q: 'l2.1', t: 'a' }, { d: '2026-01-01', q: 'nope', t: 'a' }, { d: '2026-01-01', q: 'l2.1', t: 5 }], days: ['bad', 7] }), P.journal());
  P.deleteAll(j); assert.equal(j.notes.length, 0); assert.equal(j.days.length, 4, 'days stay (no text)');
});

test('Passport: Pip Porch gives a stamp only, never Pennies; journal from the 3rd day; the Two players page', () => {
  const L = require('../js/link.js'), D = require('../js/link-data.js');
  const mem = () => { const m = {}; return { getItem: (k) => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: (k) => { delete m[k]; } }; };
  const now = new Date(2026, 11, 28, 10);
  assert.ok(D.STAMP_ONLY.includes('porch') && L.BY_ID.porch && L.BY_ID.porch.page === 'two');
  let st = mem();
  assert.equal(L.note(st, 'porch', { result: 'end', level: 'journal', days: 1, extra: { journal: 1 } }, now), null);
  assert.equal(L.read(st).stamps.porch, undefined);
  const o = L.note(st, 'porch', { result: 'end', level: 'journal', days: 3, extra: { journal: 1 } }, now);
  assert.ok(o && o.stamp && o.coins === 0);
  assert.equal(L.read(st).coins, 0);
  st = mem();
  const t = L.note(st, 'porch', { result: 'end', level: 'pass', extra: { cards: 26, talks: 1 } }, now);
  assert.ok(t.stamp); assert.equal(t.coins, 0);
  assert.equal(L.note(st, 'porch', { result: 'end', level: 'pass', extra: { cards: 26, talks: 1 } }, now), null, 'once');
  const s = L.read(st);
  assert.equal(s.coins, 0); assert.equal(s.life, 0); assert.deepEqual(s.t.win, []);
  assert.equal(s.log.filter((e) => e.k === 'stamp' && e.g === 'porch' && e.n === 0).length, 1);
  // The Two players page is full without the Pip Porch stamp.
  st = mem();
  const two = L.PAGE_OF.two.filter((id) => id !== 'porch');
  let page = '';
  two.forEach((id) => { const r = L.note(st, id, { result: 'win', extra: {} }, now); if (r && r.page) page = r.page; });
  assert.equal(page, 'two');
});

test('categories: off ones never drawn, per level; Adults cards never in Family; short levels fill with safe topics', () => {
  const keys = CATS.map((c) => c.k);
  assert.deepEqual(P.cats('family').map((c) => c.k), keys.filter((k) => k !== 'love' && k !== 'intim'));
  assert.equal(P.cats('adults').length, CATS.length);
  assert.deepEqual(P.cleanOff(['fun', 'fun', 'nope', 3, 'intim']), ['fun', 'intim']);
  // Family never has an Adults card, whatever is on.
  for (const off of [[], ['fun', 'day'], keys.filter((k) => k !== 'love'), keys.filter((k) => k !== 'intim')]) {
    for (let lv = 1; lv <= 3; lv++) for (const soft of [true, false]) {
      const p = P.levelPool(lv, 'family', soft, off);
      assert.ok(p.ids.every((id) => !P.card(id).adults && !CATS.find((c) => c.k === P.card(id).cat).adults), 'family ' + off + ' l' + lv);
    }
  }
  // An off category is never in a talk's decks when its level has enough cards.
  for (let seed = 1; seed <= 30; seed++) {
    const off = ['intim', 'hard', 'work'];
    const s = P.newTalk({ names: ['A', 'B', 'C'], seed, deck: 'adults', soft: false, off });
    const qs = run(s).filter((x) => /^l\d/.test(x));
    assert.equal(qs.length, 26);
    assert.ok(qs.every((id) => !off.includes(P.card(id).cat)), 'no off category ' + seed);
    for (let lv = 1; lv <= 3; lv++) assert.ok(s.decks[lv].every((id) => !off.includes(P.card(id).cat)));
  }
  assert.deepEqual(P.short('adults', false, ['intim']), []);
  // Only Family on: every level is short; safe topics come back, never other off ones.
  const only = keys.filter((k) => k !== 'fam');
  const sh = P.short('family', true, only);
  assert.deepEqual(sh.map((x) => x.lv), [1, 2, 3]);
  for (const x of sh) {
    const p = P.levelPool(x.lv, 'family', true, only);
    assert.ok(x.fill.length >= 1 && x.fill.every((k) => P.FILL.includes(k)));
    assert.ok(p.ids.length >= P.NEED[x.lv - 1], 'filled l' + x.lv);
    assert.ok(x.have < P.NEED[x.lv - 1] && x.have === P.pool(x.lv, 'family', true, only).length);
    assert.ok(p.ids.every((id) => P.card(id).cat === 'fam' || x.fill.includes(P.card(id).cat)), 'only fam and fill');
  }
  // Family with every category off: the safe topics fill in; a talk still plays.
  const all = P.newTalk({ seed: 4, off: keys });
  assert.ok(run(all).filter((x) => /^l\d/.test(x)).length === 26 && all.done);
  // The journal draws from on categories (Open Up).
  const j = P.journal();
  assert.notEqual(P.card(P.dayCard(j, '2026-12-29', 'family', keys.filter((k) => k !== 'fun'))).cat, undefined);
  assert.equal(P.card(P.dayCard(j, '2026-12-29', 'adults', keys.filter((k) => k !== 'intim'))).cat, 'intim');
});

test('Group style: one reads, everyone answers round the table, then the next one reads', () => {
  assert.equal(P.autoStyle(2), 'pairs'); assert.equal(P.autoStyle(3), 'group'); assert.equal(P.autoStyle(8), 'group');
  assert.equal(P.newTalk({ mode: 'face', style: 'group' }).style, 'pairs');
  const s = P.newTalk({ names: ['A', 'B', 'C', 'D'], seed: 21, style: 'group' });
  assert.equal(s.style, 'group');
  let readers = [], cards = 0;
  for (let i = 0; i < 400 && !s.done; i++) {
    if (s.pend === 'level') { P.startLevel(s); continue; }
    if (s.card.t !== 'q') { P.next(s); continue; }
    const id = s.card.id, w = P.who(s), r = s.ask, steps = [];
    readers.push(r);
    // The others go round from the reader's left; the reader answers last unless the card is about them.
    const want = [1, 2, 3].map((k) => (r + k) % 4).concat(P.aboutReader(id) || s.flag === 'first' ? [] : [r]);
    if (s.flag === 'first') want.unshift(r);
    assert.deepEqual(w.order, want, 'order for ' + id);
    if (P.card(id).lv === 1 && s.flag !== 'first') assert.ok(!w.order.includes(r), 'First Look: the reader listens');   // Go first: the reader goes first
    if (P.card(id).lv === 2 && s.flag !== 'first') assert.equal(w.order[w.order.length - 1], r, 'Open Up: the reader answers last');
    const n = s.n;
    for (let k = 0; k < want.length; k++) {
      assert.equal(s.card.id, id, 'same card round the table'); steps.push(P.who(s).ans);
      assert.equal(P.who(s).last, k === want.length - 1);
      P.next(s);
    }
    assert.deepEqual(steps, want);
    if (!s.done && s.pend !== 'level' && s.lv === P.card(id).lv) assert.equal(s.n, n + 1, 'a card counts once');
    cards++;
  }
  assert.ok(s.done); assert.equal(s.answered, 26);
  // The phone goes to the next reader round the table.
  for (let i = 1; i < readers.length; i++) assert.equal(readers[i], (readers[i - 1] + 1) % 4);
  // Pass to: picks the next reader. Skip: a new card, from the first answerer again.
  const t = P.newTalk({ names: ['A', 'B', 'C'], seed: 5, style: 'group' });
  while (t.card.t !== 'q') P.next(t);
  assert.equal(P.passTo(t, t.ask), false);
  const to = (t.ask + 2) % 3; assert.ok(P.passTo(t, to));
  P.next(t); assert.equal(t.g, 1); P.skip(t); assert.equal(t.g, 0);
  while (t.ask !== to) { if (t.pend) P.startLevel(t); else P.next(t); }
  assert.equal(t.ask, to);
  // Wilds: Swap and Both answer are Pairs only; Go first, One word round, Look left are Group only.
  const seen = { pairs: new Set(), group: new Set() };
  for (let seed = 1; seed < 200; seed++) for (const style of ['pairs', 'group']) {
    for (const x of run(P.newTalk({ names: ['A', 'B', 'C'], seed, style }))) if (P.card(x) && P.card(x).wild) seen[style].add(x);
  }
  for (const w of W) {
    if (w.style !== 'group') assert.ok(seen.pairs.has(w.id), 'pairs gets ' + w.id); else assert.ok(!seen.pairs.has(w.id));
    if (w.style !== 'pairs') assert.ok(seen.group.has(w.id), 'group gets ' + w.id); else assert.ok(!seen.group.has(w.id));
  }
  // Go first: the reader answers the next card first, then the others.
  const g = P.newTalk({ names: ['A', 'B', 'C'], seed: 8, style: 'group' });
  g.card = { t: 'w', id: 'first' }; P.next(g);
  while (g.card.t !== 'q') P.skip(g);
  assert.equal(P.who(g).order[0], g.ask); assert.equal(P.who(g).order.length, 3);
  // A saved Group talk goes on the same.
  const h = P.newTalk({ names: ['A', 'B', 'C', 'D', 'E'], seed: 31, style: 'group', off: ['fun'], deck: 'adults' });
  for (let i = 0; i < 9; i++) P.next(h);
  const c = P.clean(JSON.parse(JSON.stringify(h)));
  assert.deepEqual(c, h); assert.deepEqual(run(c), run(h));
  // An old save (no style, no off) is a Pairs talk with every category on.
  const old = JSON.parse(JSON.stringify(P.newTalk({ seed: 3 }))); delete old.style; delete old.off; delete old.g;
  const o = P.clean(old); assert.equal(o.style, 'pairs'); assert.deepEqual(o.off, []);
});

test('Faith / Christianity: opt-in (off at first, a pick is kept), Family-safe, enough cards on its own', () => {
  const keys = CATS.map((c) => c.k);
  assert.equal(keys.indexOf('faith'), keys.indexOf('bel') + 1, 'right after Beliefs & Values');
  assert.equal(P.catName('faith'), 'Faith / Christianity');
  assert.deepEqual(P.OFF_AT_FIRST, ['faith'], 'only Faith starts off');
  assert.ok(P.cats('family').some((c) => c.k === 'faith'));
  // A new save, or an old one with no seen list, has Faith off; other picks stay.
  assert.deepEqual(P.firstOff(undefined, undefined), { off: ['faith'], seen: ['faith'] });
  assert.deepEqual(P.firstOff(['fun'], undefined).off, ['fun', 'faith']);
  // Once the save knows Faith, the player's pick is kept: on stays on, off stays off.
  assert.deepEqual(P.firstOff([], ['faith']).off, []);
  assert.deepEqual(P.firstOff(['faith', 'kid'], ['faith']).off, ['faith', 'kid']);
  assert.deepEqual(P.firstOff(['nope', 5], 'x').off, ['faith'], 'a bad save is cleaned');
  // Never Adults-only; Faith alone fills every level without topping up, even Soft Family.
  const only = keys.filter((k) => k !== 'faith');
  for (let lv = 1; lv <= 3; lv++) {
    assert.ok(Q['l' + lv].filter((c) => c[2] === 'faith').every((c) => !c[1].includes('a')), 'no a tag l' + lv);
    const p = P.levelPool(lv, 'family', true, only);
    assert.ok(p.have >= P.NEED[lv - 1] && p.fill.length === 0, 'l' + lv + ' Faith alone: ' + p.have);
  }
  assert.deepEqual(P.short('family', true, only), []);
  const s = P.newTalk({ seed: 9, off: only });
  const qs = run(s).filter((x) => /^l\d/.test(x));
  assert.equal(qs.length, 26); assert.ok(qs.every((id) => P.card(id).cat === 'faith'));
  assert.equal(P.card(P.dayCard(P.cleanJournal(null), '2026-12-30', 'family', only)).cat, 'faith', 'journal: Faith only');
});
