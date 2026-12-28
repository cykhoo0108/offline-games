// Linked games Phase 8 (v1.239.0, offline-apps-design/linked-games/phase8/NOTES.md): part 5 of OGLink, after
// js/link-collect.js. Pure logic, no DOM (the store is passed in). Four seasonal festivals a year on fixed local dates
// (js/collect-data.js FESTS): while one runs, wins count toward its task (at most FEST_DAY a day); done, its sticker, its
// look and its Pip item are yours at once. Done again in a later year with all three owned: FEST_PAY Pennies.
// Out of season a look or Pip item is in the shop at FEST_X times its price; while its festival runs it is not.
// Clock: wins count only through link.js note, which pays nothing on a day before the latest day seen (Phase 1), and
// the Home banner hides then. Linked games off: nothing counts, the shop and banner wait, owned pieces stay.
// v1.240.0 Chinese New Year (offline-apps-design/linked-games/cny/DESIGN.md): a festival on dates from a table (x.dates,
// x.len days, cut the day before another festival starts), task 'days' (wins on n days), and a red packet: x.pkt Pennies
// on the first win of each of its days, outside the day cap. The Festival Book needs C.BOOK_N festivals, not all.
// Save fields: og.link.v1 fz (this festival's task: { id, y, n, g, d, dn, p: the last red packet day }), fy ({ id: the last year its task was done }).
(function (root) {
  'use strict';
  var L = typeof module !== 'undefined' && module.exports ? require('./link.js') : root.OGLink;
  var P = L && L._p;
  if (!P || !P.collect || P.fest) return;
  P.fest = 1;
  var C = L.COLLECT, D = L.DATA, num = P.num, obj = P.obj;
  var FE = {}; C.FESTS.forEach(function (x) { FE[x.id] = x; });
  var Y = /^\d{4}$/;

  function parts(d) { var a = d.split('-'); return { y: +a[0], m: +a[1], day: +a[2] }; }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function dayOf(y, x, n) { return y + '-' + pad(x.m) + '-' + pad(n); }
  function utc(d) { var p = parts(d); return Date.UTC(p.y, p.m - 1, p.day); }
  function add(d, n) { var t = new Date(utc(d) + n * 864e5); return t.getUTCFullYear() + '-' + pad(t.getUTCMonth() + 1) + '-' + pad(t.getUTCDate()); }
  // Festival x's days in year y: { start, end } or null (a dated festival with no date that year). A dated one ends the
  // day before a fixed festival that starts inside it (Chinese New Year 2034 and 2045 meet Kite Week).
  function win(x, y) {
    if (!x.dates) return { start: dayOf(y, x, x.from), end: dayOf(y, x, x.to) };
    if (!x.dates[y]) return null;
    var st = y + '-' + x.dates[y], end = add(st, x.len - 1);
    C.FESTS.forEach(function (f) { if (f.dates) return; var o = dayOf(y, f, f.from); if (o > st && o <= end) end = add(o, -1); });
    return { start: st, end: end };
  }
  // The festival running on local day d: { fest, y, left (days, today counts), start, end } or null.
  function festAt(d) {
    var y = parts(d).y, out = null;
    C.FESTS.forEach(function (x) {
      var w = win(x, y);
      if (!out && w && d >= w.start && d <= w.end) out = { fest: x, y: y, left: Math.round((utc(w.end) - utc(d)) / 864e5) + 1, start: w.start, end: w.end };
    });
    return out;
  }
  // Festival id's days now or next from day d: { start, end } or null (no date in the table).
  function festWhen(id, d) {
    var x = FE[id], y = parts(d).y, w = x && win(x, y);
    if (w && w.end >= d) return w;
    return x ? win(x, y + 1) : null;
  }
  // The next festival to start after day d: { fest, start }.
  function festNext(d) {
    var p = parts(d), best = null;
    [p.y, p.y + 1].forEach(function (y) { C.FESTS.forEach(function (x) { var w = win(x, y); if (w && w.start > d && (!best || w.start < best.start)) best = { fest: x, start: w.start }; }); });
    return best;
  }
  function running(id, d) { var a = festAt(d); return !!a && a.fest.id === id; }
  // This year's progress on festival id: { have, need, done (this year) }.
  function prog(s, id, d) {
    var x = FE[id], y = parts(d).y, cur = s.fz.id === id && s.fz.y === y;
    return { have: s.fy[id] === y ? x.n : cur ? Math.min(s.fz.n, x.n) : 0, need: x.n, done: s.fy[id] === y, groups: cur ? s.fz.g.length : 0 };
  }
  // link-collect.js route { fest } and link-town.js need { fest }: [have, need]. Met once its task was done in any year.
  P.festRoute = function (f, id) { var x = FE[id]; if (!x) return [0, 1]; if (f.s.fy[id]) return [x.n, x.n]; return [prog(f.s, id, f.d).have, x.n]; };
  // The shop price of a festival look or Pip item on day d: 0 while its festival runs, else FEST_X times its price.
  P.festPrice = function (it, d) { return !it.fest || !it.price ? it.price || 0 : running(it.fest, d || L.today()) ? 0 : it.price * C.FEST_X; };
  // Festival Book: [festivals with a piece open or owned (at most BOOK_N), BOOK_N].
  P.festBook = function (f, isOpen) {
    var n = 0, need = C.BOOK_N || C.FESTS.length;
    C.FESTS.forEach(function (x) { if (x.items.some(function (id) { return isOpen(f, id); }) || f.s.own[x.wear]) n++; });
    return [Math.min(n, need), need];
  };
  // Does this win count toward the task? Updates s.fz.
  function count(s, x, g, r) {
    var z = s.fz, i = z.g.indexOf(x.task === 'games' ? g.id : g.page);
    if (x.task === 'days') { if (z.g.indexOf(z.d) >= 0) return false; z.g.push(z.d); z.n = z.g.length; return true; }
    if (x.task === 'groups') {
      var fresh = i < 0, room = z.n < x.n - Math.max(0, x.k - z.g.length);
      if (!fresh && !room && z.g.length < x.k) return false;
      if (fresh) z.g.push(g.page);
      z.n++; return true;
    }
    if (x.task === 'daily') { if (!r.daily) return false; z.n++; return true; }
    if (x.task === 'pages') { if (x.pages.indexOf(g.page) < 0) return false; z.n++; return true; }
    if (x.task === 'games') { if (i >= 0) return false; z.g.push(g.id); z.n = z.g.length; return true; }
    return false;
  }
  // The task done: every piece not owned yet lands; all owned already: FEST_PAY Pennies.
  function finish(s, x, y, d, out) {
    s.fy[x.id] = y;
    var got = x.items.concat([x.wear]).filter(function (id) { if (s.own[id]) return false; s.own[id] = d; return true; });
    out.season.done = true; out.season.got = got;
    if (!got.length) { var n = P.pay(s, C.FEST_PAY, false); out.coins += n; out.season.coins = n; P.log(s, { d: d, g: x.id, k: 'season', n: n }); }
    else P.log(s, { d: d, g: x.id, k: 'season', n: 0 });
  }

  P.EXT.push({
    clean: function (o, s) {
      var z = obj(o.fz), fy = obj(o.fy), x = FE[z.id];
      s.fz = { id: '', y: 0, n: 0, g: [], d: '', dn: 0, p: '' };
      if (x && Y.test(String(z.y))) {
        var ok = x.task === 'games' ? function (k) { return !!L.BY_ID[k]; } : x.task === 'days' ? function (k) { return /^\d{4}-\d\d-\d\d$/.test(k); } :
          function (k) { return D.PAGES.some(function (p) { return p.id === k; }); };
        var g = Array.isArray(z.g) ? z.g.filter(function (k, i, a) { return typeof k === 'string' && ok(k) && a.indexOf(k) === i; }) : [];
        s.fz = { id: x.id, y: +z.y, n: Math.min(x.n, num(z.n)), g: g.slice(0, 16), d: /^\d{4}-\d\d-\d\d$/.test(z.d) ? z.d : '', dn: Math.min(C.FEST_DAY, num(z.dn)), p: /^\d{4}-\d\d-\d\d$/.test(z.p) ? z.p : '' };
      }
      s.fy = {}; C.FESTS.forEach(function (f) { if (Y.test(String(fy[f.id]))) s.fy[f.id] = +fy[f.id]; });
    },
    note: function (s, statsId, r, d, out, res) {
      if (res !== 'win') return;
      var a = festAt(d), g = P.BY_STATS[statsId];
      if (!a || !g) return;
      var x = a.fest;
      if (s.fz.id !== x.id || s.fz.y !== a.y) s.fz = { id: x.id, y: a.y, n: 0, g: [], d: '', dn: 0, p: '' };
      if (s.fz.d !== d) { s.fz.d = d; s.fz.dn = 0; }
      // v1.240.0 the red packet: the first win of each of its days, also once the task is done.
      if (x.pkt && s.fz.p !== d) { s.fz.p = d; var k = P.pay(s, x.pkt, false); out.coins += k; out.packet = { id: x.id, n: k }; P.log(s, { d: d, g: x.id, k: 'coin', n: k, w: ['packet'] }); }
      if (s.fy[x.id] === a.y) return;
      if (s.fz.dn >= C.FEST_DAY) return;
      if (!count(s, x, g, r)) return;
      s.fz.dn++;
      out.season = { id: x.id, have: Math.min(s.fz.n, x.n), need: x.n };
      if (s.fz.n >= x.n) finish(s, x, a.y, d, out);
    }
  });

  // For Home and the Collection. { on, clock (the clock is behind the latest day seen), now: { id, name, what, left, start,
  // end, have, need, done, items, wear } or null, next: { id, name, start }, list: [{ id, name, m, from, to, now, done, year }] }.
  function festSeason(store, now) {
    var s = L.read(store), d = L.today(now), a = festAt(d), clock = !!s.hi && d < s.hi, nx = festNext(d), cur = null;
    if (a) {
      var p = prog(s, a.fest.id, d);
      cur = { id: a.fest.id, name: a.fest.name, what: a.fest.what, left: a.left, start: a.start, end: a.end, have: p.have, need: p.need, done: p.done,
        groups: p.groups, k: a.fest.k || 0, items: a.fest.items.slice(), wear: a.fest.wear, go: a.fest.go,
        pkt: a.fest.pkt || 0, packet: !!a.fest.pkt && s.fz.id === a.fest.id && s.fz.y === a.y && s.fz.p === d };
    }
    return { on: !!s.on, clock: clock, now: cur, next: nx ? { id: nx.fest.id, name: nx.fest.name, start: nx.start } : null,
      book: C.BOOK_N || C.FESTS.length,
      list: C.FESTS.map(function (x) { var w = festWhen(x.id, d); return { id: x.id, name: x.name, m: x.m, from: x.from, to: x.to, start: w ? w.start : '', end: w ? w.end : '', dated: !!x.dates,
        what: x.what, now: !!a && a.fest.id === x.id, year: s.fy[x.id] || 0, items: x.items.slice(), wear: x.wear, pkt: x.pkt || 0 }; }) };
  }
  var X = { festAt: festAt, festNext: festNext, festWhen: festWhen, festSeason: festSeason, festPrice: P.festPrice, FESTS: FE };
  Object.keys(X).forEach(function (k) { L[k] = X[k]; });
})(typeof window !== 'undefined' ? window : globalThis);
