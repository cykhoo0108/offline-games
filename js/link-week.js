// Linked games Phase 3 (v1.227.0, offline-apps-design/linked-games/phase3/NOTES.md): part 2 of OGLink, after js/link.js.
// Pure logic, no DOM. The Weekly Tour (5 tasks a week from the ISO week key, +2 each, +10 for all 5, one re-roll),
// the Passport day streak (any win or finished game; +5 every 7th day; freezes save missed days) and Pip hint tokens
// (bought here, used in Sudoku and the Latin trio). Save fields: og.link.v1 tour, streak, hint, t.hbuy.
// Off pauses all of it: nothing ticks, hints are not used, and turning on again skips the days it was off.
(function (root) {
  'use strict';
  var L = typeof module !== 'undefined' && module.exports ? require('./link.js') : root.OGLink;
  var P = L && L._p;
  if (!P || P.week) return;
  P.week = 1;
  var D = L.DATA, num = P.num, obj = P.obj;
  var DAY = /^\d{4}-\d\d-\d\d$/, WK = /^\d{4}-W\d\d$/;
  var BY_PAGE = {}, TASK = {};
  D.TOUR.forEach(function (t) { (BY_PAGE[t.page] = BY_PAGE[t.page] || []).push(t); TASK[t.id] = t; });

  function utc(d) { var p = d.split('-'); return Date.UTC(+p[0], +p[1] - 1, +p[2]); }
  function days(a, b) { return Math.round((utc(b) - utc(a)) / 864e5); }   // b - a in days
  function add(d, n) { var x = new Date(utc(d) + n * 864e5); var p = function (k) { return (k < 10 ? '0' : '') + k; }; return x.getUTCFullYear() + '-' + p(x.getUTCMonth() + 1) + '-' + p(x.getUTCDate()); }
  // ISO week key of a local day: '2026-W53'. Weeks start on Monday; week 1 holds the year's first Thursday.
  function weekKey(d) {
    var t = new Date(utc(d)), wd = (t.getUTCDay() + 6) % 7;
    t.setUTCDate(t.getUTCDate() - wd + 3);
    var y = t.getUTCFullYear(), w = Math.ceil(((t - Date.UTC(y, 0, 1)) / 864e5 + 1) / 7);
    return y + '-W' + (w < 10 ? '0' : '') + w;
  }
  function daysLeft(d) { return 7 - (new Date(utc(d)).getUTCDay() + 6) % 7; }   // today counts: Monday 7, Sunday 1
  function rng(str) {
    var h = 2166136261;
    for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    return function () { h = (h + 0x6D2B79F5) >>> 0; var x = h; x = Math.imul(x ^ (x >>> 15), x | 1); x ^= x + Math.imul(x ^ (x >>> 7), x | 61); return ((x ^ (x >>> 14)) >>> 0) / 4294967296; };
  }
  // The week's base pick: 5 different pages (a seeded shuffle), one task in each. [{ page, i }]. Same on every phone.
  function pick(w) {
    var r = rng('tour.' + w), pages = D.PAGES.map(function (p) { return p.id; }).filter(function (p) { return BY_PAGE[p]; });
    for (var i = pages.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = pages[i]; pages[i] = pages[j]; pages[j] = t; }
    return pages.slice(0, D.TOUR_N).map(function (p) { return { page: p, i: Math.floor(r() * BY_PAGE[p].length) }; });
  }
  // The 5 tasks of week w; the slot re-rolled this week takes the next task of its page.
  function tasks(w, rr) {
    return pick(w).map(function (b, k) { var pool = BY_PAGE[b.page]; return pool[(b.i + (k === rr ? 1 : 0)) % pool.length]; });
  }
  function freshTour(w) { return { w: w, p: [0, 0, 0, 0, 0], done: [0, 0, 0, 0, 0], rr: -1, all: 0 }; }
  function ensure(s, d) { var w = weekKey(d); if (!s.tour || s.tour.w !== w) s.tour = freshTour(w); return s.tour; }
  function matches(t, statsId, r) {
    if (r.result !== 'win') return false;
    if (t.st && t.st.indexOf(statsId) < 0) return false;
    if (t.pg && !(P.BY_STATS[statsId] && P.BY_STATS[statsId].page === t.pg)) return false;
    if (t.d && !r.daily) return false;
    if (t.x) { var v = +obj(r.extra)[t.x[0]]; if (!(v >= t.x[1] && v <= t.x[2])) return false; }
    return true;
  }
  function dayList(a) { return Array.isArray(a) ? a.filter(function (x, i) { return DAY.test(x) && a.indexOf(x) === i; }).sort().slice(-7) : []; }

  P.EXT.push({
    clean: function (o, s) {
      var t = obj(o.tour);
      if (WK.test(t.w)) {
        var x = freshTour(t.w);
        for (var k = 0; k < 5; k++) { x.p[k] = Math.min(99, num((t.p || [])[k])); x.done[k] = (t.done || [])[k] ? 1 : 0; }
        x.rr = Math.floor(+t.rr) >= 0 && Math.floor(+t.rr) < 5 ? Math.floor(+t.rr) : -1;
        x.all = t.all && x.done.every(Boolean) ? 1 : 0;
        s.tour = x;
      }
      var st = obj(o.streak), n = num(st.n);
      s.streak = { n: n, best: Math.max(n, num(st.best)), last: DAY.test(st.last) ? st.last : '', frz: Math.min(D.FREEZE_MAX, num(st.frz)),
        off: DAY.test(st.off) ? st.off : '', days: dayList(st.days), ice: dayList(st.ice) };
      if (!s.streak.last) s.streak.n = 0;
      s.hint = Math.min(D.HINT_MAX, num(o.hint));
    },
    note: function (s, statsId, r, d, out, res) {
      out.tour = [];
      // The day streak: any win or finished game (a loss never reaches here).
      var st = s.streak;
      if (st.last !== d) {
        var gap = st.last ? days(st.last, d) - 1 : -1;
        if (!st.last) st.n = 1;
        else if (gap === 0) st.n++;
        else if (gap <= st.frz) { st.frz -= gap; for (var m = 1; m <= gap; m++) st.ice.push(add(st.last, m)); st.ice = dayList(st.ice); st.n++; }
        else st.n = 1;
        st.last = d; st.best = Math.max(st.best, st.n); st.days = dayList(st.days.concat([d]));
        if (st.n % D.STREAK_AT === 0) {
          var give = P.pay(s, D.STREAK_PAY, true);
          if (give) { P.log(s, { d: d, g: 'streak', k: 'streak', n: give, w: ['d' + Math.min(st.n, 9999)] }); out.coins += give; }
        }
        out.streak = st.n;
      }
      if (res !== 'win') return;
      var tour = ensure(s, d), list = tasks(tour.w, tour.rr);
      list.forEach(function (t, k) {
        if (tour.done[k] || !matches(t, statsId, r)) return;
        tour.p[k] = Math.min(99, tour.p[k] + 1);
        if (tour.p[k] < (t.n || 1)) return;
        tour.done[k] = 1; P.pay(s, D.TOUR_PAY, false); out.coins += D.TOUR_PAY; out.tour.push(t.id);
        P.log(s, { d: d, g: t.id, k: 'tour', n: D.TOUR_PAY });
      });
      if (!tour.all && tour.done.every(Boolean)) {
        tour.all = 1; P.pay(s, D.TOUR_ALL, false); out.coins += D.TOUR_ALL; out.tourAll = true;
        P.log(s, { d: d, g: 'tour', k: 'tourall', n: D.TOUR_ALL });
      }
    }
  });

  // A spend: checks the switch, the clock and the price, takes the Pennies and logs it. f(s, d) returns a why to refuse.
  function spend(store, now, price, k, g, f) {
    var s = L.read(store), d = L.today(now);
    if (!s.on) return { ok: false, why: 'off' };
    if (!P.roll(s, d)) return { ok: false, why: 'clock' };
    var no = f(s, d, true);
    if (no) return { ok: false, why: no };
    if (s.coins < price) return { ok: false, why: 'coins' };
    s.coins -= price; f(s, d, false);
    P.log(s, { d: d, g: typeof g === 'function' ? g(s) : g, k: k, n: -price });
    return L.write(store, s) ? { ok: true, coins: s.coins, s: s } : { ok: false, why: 'save' };
  }
  // Swaps Tour slot k (not done) for the next task of its page. One a week, D.TOUR_RR Pennies. Its progress starts again.
  function reroll(store, k, now) {
    k = Math.floor(+k);
    if (!(k >= 0 && k < D.TOUR_N)) return { ok: false, why: 'slot' };
    return spend(store, now, D.TOUR_RR, 'reroll', function (s) { return tasks(s.tour.w, k)[k].id; }, function (s, d, check) {
      var t = ensure(s, d);
      if (check) return t.rr >= 0 ? 'used' : t.done[k] ? 'done' : '';
      t.rr = k; t.p[k] = 0;
    });
  }
  function buyFreeze(store, now) {
    return spend(store, now, D.FREEZE, 'freeze', 'streak', function (s, d, check) {
      if (check) return s.streak.frz >= D.FREEZE_MAX ? 'full' : '';
      s.streak.frz++;
    });
  }
  function buyHint(store, now) {
    return spend(store, now, D.HINT, 'hint', 'sudoku', function (s, d, check) {
      if (check) return s.t.hbuy >= D.HINT_BUY ? 'cap' : s.hint >= D.HINT_MAX ? 'full' : '';
      s.hint++; s.t.hbuy++;
    });
  }
  // Uses one Pip hint in a grid game. The game fills the cell and marks the win as helped. { ok, left } or { ok: false, why }.
  function useHint(store, game, now) {
    var s = L.read(store), d = L.today(now);
    if (D.HINT_GAMES.indexOf(game) < 0) return { ok: false, why: 'game' };
    if (!s.on) return { ok: false, why: 'off' };
    if (!s.hint) return { ok: false, why: 'none' };
    s.hint--;
    P.log(s, { d: s.hi && d < s.hi ? s.hi : d, g: game, k: 'usehint', n: 0 });
    return L.write(store, s) ? { ok: true, left: s.hint } : { ok: false, why: 'save' };
  }
  // Pip hints a grid page can use now: 0 when off (the button hides).
  function hints(store) { try { var s = L.read(store); return s.on ? s.hint : 0; } catch (e) { return 0; } }

  // The switch, with the streak paused: off keeps the day; on again moves the last streak day on by the days it was off.
  function setOn(store, on, now) {
    var s = L.read(store), d = L.today(now), st = s.streak;
    if (!on && s.on) st.off = d;
    if (on && !s.on && st.off) {
      var gap = days(st.off, d);
      if (st.last && gap > 0 && days(st.last, d) > 0) { var moved = add(st.last, gap), y = add(d, -1); st.last = moved > y ? y : moved; }
      st.off = '';
    }
    s.on = on ? 1 : 0;
    return L.write(store, s);
  }

  // For the Passport: this week's Tour. { w, num, left, rows: [{ k, id, page, text, go, n, p, done }], done, all, rr, canRr }.
  function weekOf(s, now) {
    var d = L.today(now), w = weekKey(d), t = s.tour && s.tour.w === w ? s.tour : freshTour(w), list = tasks(w, t.rr);
    var rows = list.map(function (x, k) { return { k: k, id: x.id, page: x.page, text: x.text, go: x.go, n: x.n || 1, p: Math.min(x.n || 1, t.p[k]), done: !!t.done[k] }; });
    var n = rows.filter(function (r) { return r.done; }).length;
    return { w: w, num: +w.slice(6), left: daysLeft(d), rows: rows, done: n, all: !!t.all, rr: t.rr, price: D.TOUR_RR, canRr: !!s.on && t.rr < 0 && s.coins >= D.TOUR_RR };
  }
  // For the Passport: the streak now. state: 'today' (won today), 'keep' (win today to go on), 'ice' (freezes will save
  // the missed days), 'lost' (it starts again at 1), 'none'. n is the streak you have (0 when lost). days: the last 7 days.
  function streakOf(s, now) {
    var d = L.today(now), st = s.streak, gap = st.last ? days(st.last, d) - 1 : -1, state, n = st.n;
    if (!st.last || !st.n) { state = 'none'; n = 0; } else if (gap < 0) state = 'today'; else if (gap === 0) state = 'keep';
    else if (!s.on && st.off) state = 'keep'; else if (gap <= st.frz) state = 'ice'; else { state = 'lost'; n = 0; }
    var row = [];
    for (var i = 6; i >= 0; i--) {
      var x = add(d, -i);
      row.push({ d: x, on: st.days.indexOf(x) >= 0, ice: st.ice.indexOf(x) >= 0, now: i === 0 });
    }
    return { n: n, best: st.best, frz: st.frz, max: D.FREEZE_MAX, price: D.FREEZE, state: state, missed: Math.max(0, gap), days: row,
      next: D.STREAK_AT - (n % D.STREAK_AT), pay: D.STREAK_PAY };   // days to the next +5, today counted
  }

  var X = { weekKey: weekKey, daysLeft: daysLeft, tourTasks: tasks, tourMatches: matches, TASK: TASK, reroll: reroll, buyFreeze: buyFreeze,
    buyHint: buyHint, useHint: useHint, hints: hints, setOn: setOn, weekOf: weekOf, streakOf: streakOf, addDays: add };
  Object.keys(X).forEach(function (k) { L[k] = X[k]; });
})(typeof window !== 'undefined' ? window : globalThis);
