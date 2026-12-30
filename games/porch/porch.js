// Pip Porch rules. Pure logic (no DOM, no storage, no clock): loaded by the page and by tests/logic-porch.test.js.
// A talk: three levels in turn (First Look, Open Up, Look Back), N cards each, a Wild about every 6 cards, then the
// ending card. Skip any card. Pass the phone (2-8 names) in two styles: Pairs (one reads, the next answers) or Group
// (one reads, everyone answers in turn, then the next one reads), or Face to face (2). Categories can be turned off.
// The Solo journal: one Open Up card a day and a note that never leaves the phone (og.porch.journal.v1).
(function (root) {
  'use strict';
  var QD = root.PorchQ || (typeof require === 'function' ? require('./data/questions.js') : null);
  var WD = root.PorchW || (typeof require === 'function' ? require('./data/wilds.js') : null);
  var P = {};
  P.LEVELS = [
    { id: 1, key: 'l1', name: 'First Look', what: 'Guess about them' },
    { id: 2, key: 'l2', name: 'Open Up', what: 'Share about you' },
    { id: 3, key: 'l3', name: 'Look Back', what: 'About this talk' }
  ];
  P.PER = [10, 10, 6];          // cards a level (IDEAS 1.3)
  P.MORE = 3;                   // "A few more" at a level change
  P.WILD_MIN = 3;               // questions since the last Wild before one may come
  P.WILD_MAX = 5;               // ... and when one must
  P.MAX_NAMES = 8;
  P.NAME_LEN = 16;
  P.NOTE_LEN = 2000;
  P.NOTES_MAX = 400;
  P.STAMP_DAYS = 3;             // solo journal days for the Passport stamp
  P.NEED = [20, 20, 12];        // fewer on-category cards than this in a level: it is short, safe topics fill in
  P.FILL = ['fun', 'day', 'kid', 'dream', 'trav'];   // the safe topics that fill a short level, in this order
  P.CATS = QD.CATS;
  var CBY = {}; QD.CATS.forEach(function (c) { CBY[c.k] = c; });
  P.WILDS = WD.W;
  var WBY = {}; WD.W.forEach(function (w) { WBY[w.id] = w; });

  // Seeded numbers (mulberry32): the state keeps r, so a saved talk goes on the same way.
  function rnd(s) {
    var t = (s.r = (s.r + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffle(s, a) {
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd(s) * (i + 1)), x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }

  // The categories a deck shows (Family has no Adults-only ones).
  P.cats = function (deck) { return QD.CATS.filter(function (c) { return deck === 'adults' || !c.adults; }); };
  // A list of category keys that are off, checked: known keys, once each (a trust boundary: it comes from a save).
  P.cleanOff = function (list) {
    return (Array.isArray(list) ? list : []).filter(function (k, i, a) { return typeof k === 'string' && CBY[k] && a.indexOf(k) === i; });
  };
  // The categories that start off in setup (opt-in, like Faith / Christianity): a new save, or one from before the
  // category came, has them off. seen: the opt-in keys a save already knows, so a pick the player made is kept.
  P.OFF_AT_FIRST = QD.CATS.filter(function (c) { return c.off; }).map(function (c) { return c.k; });
  P.firstOff = function (off, seen) {
    off = P.cleanOff(off); seen = Array.isArray(seen) ? seen : [];
    P.OFF_AT_FIRST.forEach(function (k) { if (seen.indexOf(k) < 0 && off.indexOf(k) < 0) off.push(k); });
    return { off: off, seen: P.OFF_AT_FIRST.slice() };
  };
  // The card ids of a level for a deck ('family' | 'adults'), Soft mode and the categories that are off, in data order.
  P.pool = function (lv, deck, soft, off) {
    var out = [];
    off = off || [];
    QD.Q['l' + lv].forEach(function (c, i) {
      if (deck !== 'adults' && c[1].indexOf('a') >= 0) return;
      if (soft && c[1].indexOf('d') >= 0) return;
      if (off.indexOf(c[2]) >= 0) return;
      out.push('l' + lv + '.' + i);
    });
    return out;
  };
  // A level's deck with the off categories: when it is short (under NEED), the safe FILL topics that are off come
  // back, one at a time, until it is not. { ids, have (cards on), fill: [category keys that came back] }.
  P.levelPool = function (lv, deck, soft, off) {
    off = P.cleanOff(off);
    var ids = P.pool(lv, deck, soft, off), have = ids.length, fill = [], left = off.slice();
    for (var i = 0; i < P.FILL.length && ids.length < P.NEED[lv - 1]; i++) {
      var k = P.FILL[i], j = left.indexOf(k);
      if (j < 0) continue;
      left.splice(j, 1); fill.push(k);
      ids = P.pool(lv, deck, soft, left);
    }
    return { ids: ids, have: have, fill: fill };
  };
  // The short levels for a setup: [{ lv, have, fill }] (empty when every level has enough cards).
  P.short = function (deck, soft, off) {
    var out = [];
    for (var lv = 1; lv <= 3; lv++) { var p = P.levelPool(lv, deck, soft, off); if (p.have < P.NEED[lv - 1]) out.push({ lv: lv, have: p.have, fill: p.fill }); }
    return out;
  };
  P.catName = function (k) { return CBY[k] ? CBY[k].name : ''; };
  // Does a card speak as the one who reads it (I, me, my)? Then in Group style the reader listens, the others answer.
  var ME = /\b(I|me|my|mine|myself)\b/;
  P.aboutReader = function (id) { var c = P.card(id); return !!c && !c.wild && (c.lv === 1 || ME.test(c.text)); };
  // A card by id: { id, lv, text, deep, adults } or a Wild { id, wild: true, name, text, kind }; null if unknown.
  P.card = function (id) {
    if (typeof id !== 'string') return null;
    if (WBY[id]) { var w = WBY[id]; return { id: id, wild: true, name: w.name, text: w.text, group: w.group || w.text, kind: w.kind }; }
    var m = /^l([123])\.(\d+)$/.exec(id), c = m && QD.Q['l' + m[1]][+m[2]];
    return c ? { id: id, lv: +m[1], text: c[0], deep: c[1].indexOf('d') >= 0, adults: c[1].indexOf('a') >= 0, cat: c[2] } : null;
  };
  P.endText = function (mode) { return QD.END[mode] || QD.END.pass; };

  function cleanNames(list, mode) {
    var out = [];
    (Array.isArray(list) ? list : []).forEach(function (n) {
      var t = typeof n === 'string' ? n.replace(/\s+/g, ' ').trim().slice(0, P.NAME_LEN) : '';
      if (t && out.length < P.MAX_NAMES) out.push(t);
    });
    var want = mode === 'face' ? 2 : Math.max(2, out.length);
    while (out.length < want) out.push('Player ' + (out.length + 1));
    return out.slice(0, mode === 'face' ? 2 : P.MAX_NAMES);
  }

  // The play style a setup gets when the players did not pick one: Group for 3 or more, Pairs for 2.
  P.autoStyle = function (n) { return n >= 3 ? 'group' : 'pairs'; };
  // A new talk. o: { mode: 'pass' | 'face', style: 'pairs' | 'group', deck: 'family' | 'adults', soft, order, off,
  // names, seed }. Face to face is always Pairs.
  P.newTalk = function (o) {
    o = o || {};
    var mode = o.mode === 'face' ? 'face' : 'pass';
    var s = {
      v: 1, mode: mode, style: mode === 'pass' && o.style === 'group' ? 'group' : 'pairs', deck: o.deck === 'adults' ? 'adults' : 'family',
      soft: o.soft !== false, order: o.order !== false, off: P.cleanOff(o.off),
      names: cleanNames(o.names, mode), r: (o.seed >>> 0) || 1, lv: 1, n: 0, per: P.PER.slice(), seen: 0, answered: 0,
      ask: 0, ans: 1, g: 0, to: -1, decks: {}, p: { 1: 0, 2: 0, 3: 0 }, wilds: [], wp: 0, since: 0, flag: '', card: null,
      pend: '', levels: [1], done: false
    };
    s.wilds = shuffle(s, WD.W.map(function (w) { return w.id; }));
    for (var lv = 1; lv <= 3; lv++) s.decks[lv] = shuffle(s, P.levelPool(lv, s.deck, s.soft, s.off).ids);
    draw(s);
    return s;
  };

  function nextQ(s) {
    var d = s.decks[s.lv];
    if (s.p[s.lv] >= d.length) { shuffle(s, d); s.p[s.lv] = 0; }   // a long talk: the level's cards come round again
    return d[s.p[s.lv]++];
  }
  // The next Wild for this style (Swap and Both answer are Pairs only; Go first and the round ones are Group only).
  function nextW(s) {
    for (var i = 0; i <= s.wilds.length; i++) {
      if (s.wp >= s.wilds.length) { shuffle(s, s.wilds); s.wp = 0; }
      var id = s.wilds[s.wp++], w = WBY[id];
      if (!w.style || w.style === s.style) return id;
    }
    return 'quiet';
  }
  // The next card on the table: the level-change stop, the ending card, a Wild or a question.
  function draw(s) {
    if (s.n >= s.per[s.lv - 1]) {
      if (s.lv < 3) { s.pend = 'level'; s.card = null; return s; }
      s.card = { t: 'end' }; s.pend = ''; return s;
    }
    s.pend = '';
    // A Wild: never the first card of a level, never two in a row, never on the level's last card.
    var left = s.per[s.lv - 1] - s.n;
    var wild = s.n > 0 && left > 1 && !s.flag && s.since >= P.WILD_MIN && (s.since >= P.WILD_MAX || rnd(s) < 0.5);
    if (wild) { s.card = { t: 'w', id: nextW(s) }; s.since = 0; }
    else { s.card = { t: 'q', id: nextQ(s) }; s.since++; }
    s.seen++;
    return s;
  }
  P.draw = draw;

  // Group style: the seats that answer the card on the table, in turn. The others go round from the reader's left;
  // the reader answers last, unless the card is about the reader (First Look, or it says I / me / my), or first after
  // a Go first Wild. A Wild is the reader's alone.
  P.order = function (s) {
    var N = s.names.length, others = [];
    for (var i = 1; i < N; i++) others.push((s.ask + i) % N);
    var c = s.card;
    if (!c || c.t !== 'q') return [s.ask];
    if (s.flag === 'first') return [s.ask].concat(others);
    return P.aboutReader(c.id) ? others : others.concat([s.ask]);
  };
  // Who reads and who answers now. Swap: the answerer is whoever the last one picked (shown as 'Anyone you pick').
  // Group: { group, asker (the reader), order, at, ans (the one answering now), answerer, last, first }.
  P.who = function (s) {
    var both = s.flag === 'both', swap = s.flag === 'swap';
    if (s.style === 'group') {
      var o = P.order(s), at = Math.min(s.g, o.length - 1);
      return { group: true, asker: s.names[s.ask], ask: s.ask, order: o, at: at, ans: o[at], answerer: s.names[o[at]],
        last: at === o.length - 1, first: s.flag === 'first', about: !!s.card && s.card.t === 'q' && P.aboutReader(s.card.id), both: false, swap: false };
    }
    return { asker: s.names[s.ask], answerer: swap ? '' : s.names[s.ans], ask: s.ask, ans: s.ans, both: both, swap: swap };
  };
  // Long press Next: the next card goes to this player (pass the phone, 3+ names). Group: they read the next card.
  P.passTo = function (s, i) {
    if (s.mode !== 'pass' || !(i >= 0 && i < s.names.length) || i === (s.style === 'group' ? s.ask : s.ans)) return false;
    s.to = i; return true;
  };
  function turn(s) {
    var N = s.names.length, nx = s.to >= 0 ? s.to : (s.ans + 1) % N;
    if (s.style === 'group') { s.ask = s.to >= 0 ? s.to : (s.ask + 1) % N; s.g = 0; s.to = -1; s.ans = (s.ask + 1) % N; return; }
    s.ask = s.ans; s.ans = nx === s.ask ? (nx + 1) % N : nx; s.to = -1;
  }
  // Answer done (Next): a question counts, the turn moves on. A Wild does not count and keeps the turn: its act
  // (Both answer, Swap) is for the next card. Returns the state.
  P.next = function (s) {
    if (!s.card || s.done) return s;
    if (s.card.t === 'end') { s.done = true; return s; }
    if (s.card.t === 'w') {
      var w = WBY[s.card.id];
      s.flag = w && (w.kind === 'both' || w.kind === 'swap' || w.kind === 'first') ? w.kind : '';
    } else if (s.style === 'group' && s.g < P.order(s).length - 1) {
      s.g++; return s;          // Group: the same card goes on round the table
    } else {
      s.n++; s.answered++; s.flag = '';
      turn(s);
    }
    return draw(s);
  };
  // Skip: no reason, no count. Another card of the same level for the same people. A skipped Wild gives a question.
  P.skip = function (s) {
    if (!s.card || s.done || s.card.t === 'end') return s;
    s.g = 0;
    if (s.card.t === 'w') { s.card = { t: 'q', id: nextQ(s) }; s.since = 1; }
    else s.card = { t: 'q', id: nextQ(s) };
    s.seen++;
    return s;
  };
  function goLevel(s, lv) {
    s.lv = lv; s.n = 0; s.flag = ''; s.since = 0; s.g = 0;
    if (s.levels.indexOf(lv) < 0) s.levels.push(lv);
    return draw(s);
  }
  // At the level-change stop: start the next level, or a few more cards of this one.
  P.startLevel = function (s) { return s.pend === 'level' ? goLevel(s, s.lv + 1) : s; };
  P.more = function (s) {
    if (s.pend !== 'level') return s;
    s.per[s.lv - 1] = s.n + P.MORE;
    return draw(s);
  };
  // "Next level" any time: straight to the level-change stop (Look Back: to the ending card).
  P.skipLevel = function (s) {
    if (s.done || !s.card && s.pend !== 'level') return s;
    if (s.pend === 'level') return s;
    s.per[s.lv - 1] = s.n; s.flag = ''; s.g = 0;
    return draw(s);
  };
  // Levels in order off: jump to any level (its count starts again).
  P.pick = function (s, lv) {
    if (s.order || s.done || !(lv >= 1 && lv <= 3) || lv === s.lv) return s;
    s.per[lv - 1] = P.PER[lv - 1];
    return goLevel(s, lv);
  };
  // What the end screen shows (and Stats keeps).
  P.summary = function (s) { return { cards: s.answered, seen: s.seen, levels: s.levels.length, people: s.names.length }; };

  // A saved talk, checked (localStorage is a trust boundary). Null when it is not one of ours.
  P.clean = function (o) {
    if (!o || typeof o !== 'object' || o.v !== 1) return null;
    try {
      var s = P.newTalk({ mode: o.mode, style: o.style, deck: o.deck, soft: o.soft, order: o.order, off: o.off, names: o.names, seed: o.r });
      var int = function (x, lo, hi, d) { x = Math.floor(+x); return x >= lo && x <= hi ? x : d; };
      var N = s.names.length;
      s.lv = int(o.lv, 1, 3, 1); s.n = int(o.n, 0, 999, 0); s.seen = int(o.seen, 0, 99999, 0); s.answered = int(o.answered, 0, 99999, 0);
      s.ask = int(o.ask, 0, N - 1, 0); s.ans = int(o.ans, 0, N - 1, 1 % N); s.to = int(o.to, -1, N - 1, -1);
      s.g = int(o.g, 0, N - 1, 0);
      s.since = int(o.since, 0, 99, 0); s.wp = int(o.wp, 0, WD.W.length, 0); s.done = !!o.done;
      s.r = (o.r | 0) || 1;
      if (Array.isArray(o.per) && o.per.length === 3) s.per = o.per.map(function (x, i) { return int(x, 0, 999, P.PER[i]); });
      if (Array.isArray(o.levels)) s.levels = o.levels.filter(function (x, i, a) { return x >= 1 && x <= 3 && a.indexOf(x) === i; });
      if (!s.levels.length) s.levels = [s.lv];
      s.flag = o.flag === 'both' || o.flag === 'swap' || o.flag === 'first' ? o.flag : '';
      for (var lv = 1; lv <= 3; lv++) {
        var ok = P.levelPool(lv, s.deck, s.soft, s.off).ids, d = o.decks && o.decks[lv];
        if (Array.isArray(d) && d.length === ok.length && d.every(function (id) { return ok.indexOf(id) >= 0; })) s.decks[lv] = d.slice();
        s.p[lv] = int(o.p && o.p[lv], 0, s.decks[lv].length, 0);
      }
      if (Array.isArray(o.wilds) && o.wilds.length === WD.W.length && o.wilds.every(function (id) { return WBY[id]; })) s.wilds = o.wilds.slice();
      s.pend = o.pend === 'level' && s.lv < 3 ? 'level' : '';
      var c = o.card;
      if (s.pend) s.card = null;
      else if (c && c.t === 'end') s.card = { t: 'end' };
      else if (c && (c.t === 'q' || c.t === 'w') && P.card(c.id) && !!P.card(c.id).wild === (c.t === 'w')) s.card = { t: c.t, id: c.id };
      else draw(s);
      return s;
    } catch (e) { return null; }
  };

  // ---- Solo journal. j: { v: 1, notes: [{ d, q, t }], days: ['YYYY-MM-DD'], pick: { d, k } }
  var DAY = /^\d{4}-\d{2}-\d{2}$/;
  P.journal = function () { return { v: 1, notes: [], days: [], pick: { d: '', k: 0 } }; };
  P.cleanJournal = function (o) {
    var j = P.journal();
    if (!o || typeof o !== 'object') return j;
    if (Array.isArray(o.notes)) o.notes.forEach(function (n) {
      if (n && DAY.test(n.d) && P.card(n.q) && typeof n.t === 'string' && j.notes.length < P.NOTES_MAX) j.notes.push({ d: n.d, q: n.q, t: n.t.slice(0, P.NOTE_LEN) });
    });
    if (Array.isArray(o.days)) o.days.forEach(function (d) { if (DAY.test(d) && j.days.indexOf(d) < 0) j.days.push(d); });
    j.days.sort();
    if (o.pick && DAY.test(o.pick.d)) j.pick = { d: o.pick.d, k: Math.max(0, Math.min(999, Math.floor(+o.pick.k) || 0)) };
    return j;
  };
  function hash(str) { var h = 2166136261; for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  // The day's card: the same all day on this phone; Pick another moves to the next one. Open Up cards (Family, or all).
  P.dayCard = function (j, d, deck, off) {
    var pool = P.pool(2, deck, false, P.cleanOff(off)), k = j.pick && j.pick.d === d ? j.pick.k : 0;
    var n = j.notes.filter(function (x) { return x.d === d; })[0];
    if (n) return n.q;
    if (!pool.length) pool = P.pool(2, deck, false);
    return pool[(hash(d) + k * 7) % pool.length];
  };
  P.pickAnother = function (j, d) { if (j.pick.d !== d) j.pick = { d: d, k: 0 }; j.pick.k++; return j; };
  // Save today's note (replaces today's), or mark the day done with no note. Returns true when this day makes the
  // journal reach STAMP_DAYS days (the Passport stamp moment).
  function markDay(j, d) {
    if (j.days.indexOf(d) >= 0) return false;
    j.days.push(d); j.days.sort();
    return j.days.length === P.STAMP_DAYS;
  }
  P.saveNote = function (j, d, q, text) {
    var t = String(text == null ? '' : text).slice(0, P.NOTE_LEN).replace(/\s+$/, '');
    j.notes = j.notes.filter(function (x) { return x.d !== d; });
    if (t) { j.notes.push({ d: d, q: q, t: t }); j.notes.sort(function (a, b) { return a.d < b.d ? -1 : a.d > b.d ? 1 : 0; }); }
    if (j.notes.length > P.NOTES_MAX) j.notes = j.notes.slice(-P.NOTES_MAX);
    return markDay(j, d);
  };
  P.noNote = function (j, d) { return markDay(j, d); };
  P.dayDone = function (j, d) { return j.days.indexOf(d) >= 0; };
  P.deleteAll = function (j) { j.notes = []; return j; };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.Porch = P;
})(typeof window !== 'undefined' ? window : globalThis);
