// Pip Porch rules. Pure logic (no DOM, no storage, no clock): loaded by the page and by tests/logic-porch.test.js.
// A talk: three levels in turn (First Look, Open Up, Look Back), N cards each, a Wild about every 6 cards, then the
// ending card. Skip any card. Pass the phone (2-8 names: one asks, the next answers) or Face to face (2).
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

  // The card ids of a level for a deck ('family' | 'adults') and Soft mode, in data order.
  P.pool = function (lv, deck, soft) {
    var out = [];
    QD.Q['l' + lv].forEach(function (c, i) {
      if (deck !== 'adults' && c[1].indexOf('a') >= 0) return;
      if (soft && c[1].indexOf('d') >= 0) return;
      out.push('l' + lv + '.' + i);
    });
    return out;
  };
  // A card by id: { id, lv, text, deep, adults } or a Wild { id, wild: true, name, text, kind }; null if unknown.
  P.card = function (id) {
    if (typeof id !== 'string') return null;
    if (WBY[id]) { var w = WBY[id]; return { id: id, wild: true, name: w.name, text: w.text, kind: w.kind }; }
    var m = /^l([123])\.(\d+)$/.exec(id), c = m && QD.Q['l' + m[1]][+m[2]];
    return c ? { id: id, lv: +m[1], text: c[0], deep: c[1].indexOf('d') >= 0, adults: c[1].indexOf('a') >= 0 } : null;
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

  // A new talk. o: { mode: 'pass' | 'face', deck: 'family' | 'adults', soft, order, names, seed }.
  P.newTalk = function (o) {
    o = o || {};
    var mode = o.mode === 'face' ? 'face' : 'pass';
    var s = {
      v: 1, mode: mode, deck: o.deck === 'adults' ? 'adults' : 'family', soft: o.soft !== false, order: o.order !== false,
      names: cleanNames(o.names, mode), r: (o.seed >>> 0) || 1, lv: 1, n: 0, per: P.PER.slice(), seen: 0, answered: 0,
      ask: 0, ans: 1, to: -1, decks: {}, p: { 1: 0, 2: 0, 3: 0 }, wilds: [], wp: 0, since: 0, flag: '', card: null,
      pend: '', levels: [1], done: false
    };
    s.wilds = shuffle(s, WD.W.map(function (w) { return w.id; }));
    for (var lv = 1; lv <= 3; lv++) s.decks[lv] = shuffle(s, P.pool(lv, s.deck, s.soft));
    draw(s);
    return s;
  };

  function nextQ(s) {
    var d = s.decks[s.lv];
    if (s.p[s.lv] >= d.length) { shuffle(s, d); s.p[s.lv] = 0; }   // a long talk: the level's cards come round again
    return d[s.p[s.lv]++];
  }
  function nextW(s) {
    if (s.wp >= s.wilds.length) { shuffle(s, s.wilds); s.wp = 0; }
    return s.wilds[s.wp++];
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

  // Who reads and who answers now. Swap: the answerer is whoever the last one picked (shown as 'Anyone you pick').
  P.who = function (s) {
    var both = s.flag === 'both', swap = s.flag === 'swap';
    return { asker: s.names[s.ask], answerer: swap ? '' : s.names[s.ans], ask: s.ask, ans: s.ans, both: both, swap: swap };
  };
  // Long press Next: the next card goes to this player (pass the phone, 3+ names).
  P.passTo = function (s, i) {
    if (s.mode !== 'pass' || !(i >= 0 && i < s.names.length) || i === s.ans) return false;
    s.to = i; return true;
  };
  function turn(s) {
    var N = s.names.length, nx = s.to >= 0 ? s.to : (s.ans + 1) % N;
    s.ask = s.ans; s.ans = nx === s.ask ? (nx + 1) % N : nx; s.to = -1;
  }
  // Answer done (Next): a question counts, the turn moves on. A Wild does not count and keeps the turn: its act
  // (Both answer, Swap) is for the next card. Returns the state.
  P.next = function (s) {
    if (!s.card || s.done) return s;
    if (s.card.t === 'end') { s.done = true; return s; }
    if (s.card.t === 'w') {
      var w = WBY[s.card.id];
      s.flag = w && (w.kind === 'both' || w.kind === 'swap') ? w.kind : '';
    } else {
      s.n++; s.answered++; s.flag = '';
      turn(s);
    }
    return draw(s);
  };
  // Skip: no reason, no count. Another card of the same level for the same people. A skipped Wild gives a question.
  P.skip = function (s) {
    if (!s.card || s.done || s.card.t === 'end') return s;
    if (s.card.t === 'w') { s.card = { t: 'q', id: nextQ(s) }; s.since = 1; }
    else s.card = { t: 'q', id: nextQ(s) };
    s.seen++;
    return s;
  };
  function goLevel(s, lv) {
    s.lv = lv; s.n = 0; s.flag = ''; s.since = 0;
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
    s.per[s.lv - 1] = s.n; s.flag = '';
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
      var s = P.newTalk({ mode: o.mode, deck: o.deck, soft: o.soft, order: o.order, names: o.names, seed: o.r });
      var int = function (x, lo, hi, d) { x = Math.floor(+x); return x >= lo && x <= hi ? x : d; };
      var N = s.names.length;
      s.lv = int(o.lv, 1, 3, 1); s.n = int(o.n, 0, 999, 0); s.seen = int(o.seen, 0, 99999, 0); s.answered = int(o.answered, 0, 99999, 0);
      s.ask = int(o.ask, 0, N - 1, 0); s.ans = int(o.ans, 0, N - 1, 1 % N); s.to = int(o.to, -1, N - 1, -1);
      s.since = int(o.since, 0, 99, 0); s.wp = int(o.wp, 0, WD.W.length, 0); s.done = !!o.done;
      s.r = (o.r | 0) || 1;
      if (Array.isArray(o.per) && o.per.length === 3) s.per = o.per.map(function (x, i) { return int(x, 0, 999, P.PER[i]); });
      if (Array.isArray(o.levels)) s.levels = o.levels.filter(function (x, i, a) { return x >= 1 && x <= 3 && a.indexOf(x) === i; });
      if (!s.levels.length) s.levels = [s.lv];
      s.flag = o.flag === 'both' || o.flag === 'swap' ? o.flag : '';
      for (var lv = 1; lv <= 3; lv++) {
        var ok = P.pool(lv, s.deck, s.soft), d = o.decks && o.decks[lv];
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
  P.dayCard = function (j, d, deck) {
    var pool = P.pool(2, deck, false), k = j.pick && j.pick.d === d ? j.pick.k : 0;
    var n = j.notes.filter(function (x) { return x.d === d; })[0];
    if (n) return n.q;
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
