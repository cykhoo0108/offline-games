// Linked games hub (v1.223.0, offline-apps-design/linked-games/DESIGN.md section 7). Pure logic, no DOM: the page,
// js/stats.js and node tests (tests/logic-link.test.js) use it. One key, og.link.v1, owned by the Passport:
//   { v: 1, on, coins, life, day, hi, t: today's tally, stamps, dsticks, pages, wait: items to claim, iseq, hid, seq, seen, log }
// Games never call it: js/stats.js hands every Stats.record to OGLink.note, which pays Pip Pennies, lands stamps and
// puts Snaps and Spools in the Rewards box (wait). Claim posts them to the og.mail.v1 boxes (js/mail.js), and Pip Swap
// takes them with its own code, so no game writes another game's save. Pennies and stamps land at once.
// Every reader is strict: a bad field reads as empty. A clock set back pays nothing until it passes the latest day seen.
(function (root) {
  'use strict';
  var D = root.OGLinkData || (typeof require === 'function' ? require('./link-data.js') : null);
  var Mail = function () { return root.OGMail || (typeof require === 'function' ? require('./mail.js') : null); };
  var KEY = 'og.link.v1', DAY = /^\d{4}-\d\d-\d\d$/, MAXN = 1e6;
  var BY_STATS = {}, BY_ID = {}, PAGE_OF = {};
  D.GAMES.forEach(function (g) {
    var o = { id: g[0], page: g[1], name: g[2], glyph: g[3] };
    BY_ID[o.id] = o; (g[4] || [o.id]).forEach(function (s) { BY_STATS[s] = o; });
    (PAGE_OF[o.page] = PAGE_OF[o.page] || []).push(o.id);
  });
  var ITEM = {}; D.ITEMS.forEach(function (it) { ITEM[it.id] = it; });

  function today(d) { d = d || new Date(); var p = function (n) { return (n < 10 ? '0' : '') + n; }; return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); }
  function num(x) { x = +x; return isFinite(x) && x > 0 ? Math.min(MAXN, Math.floor(x)) : 0; }
  function ids(a, ok) { return Array.isArray(a) ? a.filter(function (x, i) { return ok(x) && a.indexOf(x) === i; }) : []; }
  function isGame(x) { return typeof x === 'string' && !!BY_ID[x]; }
  function isPage(x) { return typeof x === 'string' && !!PAGE_OF[x]; }
  function obj(o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  function tally(t) {
    t = obj(t);
    return { coins: Math.min(D.CAP, num(t.coins)), win: ids(t.win, isGame), daily: ids(t.daily, isGame), cat3: ids(t.cat3, isPage),
      snap: t.snap ? 1 : 0, spool: t.spool ? 1 : 0, buy: Math.min(D.BUY_CAP, num(t.buy)) };
  }
  function fresh() {
    return { v: 1, on: 1, coins: 0, life: 0, day: '', hi: '', t: tally(), stamps: {}, dsticks: {}, pages: {}, wait: {}, iseq: 0, hid: null, seq: 0, seen: 0, log: [] };
  }
  // The save, cleaned: unknown ids drop, bad numbers read as 0. Another v or junk starts fresh.
  function clean(o) {
    var s = fresh();
    if (!o || typeof o !== 'object' || o.v !== 1) return s;
    s.on = o.on === 0 ? 0 : 1;
    s.coins = num(o.coins); s.life = Math.max(num(o.life), s.coins);
    s.day = DAY.test(o.day) ? o.day : ''; s.hi = DAY.test(o.hi) ? o.hi : s.day;
    s.t = tally(o.t);
    var st = obj(o.stamps); Object.keys(st).forEach(function (g) { if (isGame(g) && DAY.test(st[g])) s.stamps[g] = st[g]; });
    var ds = obj(o.dsticks); Object.keys(ds).forEach(function (g) { var a = ids(ds[g], function (d) { return DAY.test(d); }).slice(-D.STICKS); if (isGame(g) && a.length) s.dsticks[g] = a; });
    var pg = obj(o.pages); Object.keys(pg).forEach(function (p) { if (isPage(p) && DAY.test(pg[p])) s.pages[p] = pg[p]; });
    var w = obj(o.wait); D.ITEMS.forEach(function (it) { var n = num(w[it.id]); if (n) s.wait[it.id] = Math.min(999, n); });
    s.seq = num(o.seq); s.iseq = Math.min(s.seq, num(o.iseq)); s.seen = Math.min(s.seq, num(o.seen));
    var h = obj(o.hid); if (DAY.test(h.d)) s.hid = { s: Math.min(s.seq, num(h.s)), d: h.d };
    if (Array.isArray(o.log)) s.log = o.log.filter(function (e) {
      return e && typeof e === 'object' && num(e.s) && num(e.s) <= s.seq && DAY.test(e.d) && typeof e.k === 'string' && /^[a-z0-9]{1,8}$/.test(e.k) && isFinite(+e.n);
    }).map(function (e) {
      var x = { s: num(e.s), d: e.d, k: e.k, n: Math.round(+e.n) };
      if (typeof e.g === 'string' && /^[a-z0-9-]{1,16}$/.test(e.g)) x.g = e.g;
      if (Array.isArray(e.w)) x.w = e.w.filter(function (y) { return typeof y === 'string' && /^[a-z0-9]{1,8}$/.test(y); }).slice(0, 4);
      return x;
    }).slice(-D.LOG_MAX);
    return s;
  }
  function read(store) { var o = null; try { o = JSON.parse(store.getItem(KEY)); } catch (e) { o = null; } return clean(o); }
  function write(store, s) { try { store.setItem(KEY, JSON.stringify(s)); return true; } catch (e) { return false; } }
  function log(s, e) { s.seq++; e.s = s.seq; s.log.push(e); if (s.log.length > D.LOG_MAX) s.log = s.log.slice(-D.LOG_MAX); return e; }
  // Moves the tally to day d. False when the clock is behind the latest day seen (nothing pays).
  function roll(s, d) {
    if (s.hi && d < s.hi) return false;
    if (s.day !== d) { s.day = d; s.t = tally(); }
    s.hi = d;
    return true;
  }
  function pay(s, n, capped) {
    var give = capped ? Math.max(0, Math.min(n, D.CAP - s.t.coins)) : n;
    if (capped) s.t.coins += give;
    s.coins = Math.min(MAXN, s.coins + give); s.life = Math.min(MAXN, s.life + give);
    return give;
  }
  function addWait(s, id, d, why) { s.wait[id] = Math.min(999, (s.wait[id] || 0) + 1); var e = log(s, { d: d, k: id, n: 1, w: [why] }); s.iseq = e.s; }

  // One Stats.record. Returns what it paid ({ coins, stamp, page, snap, spool, game }) or null (off, a loss, clock back, unknown game).
  function note(store, statsId, r, now) {
    r = r || {};
    var g = BY_STATS[statsId], res = r.result === 'win' ? 'win' : r.result === 'loss' ? 'loss' : 'end';
    if (!g || res === 'loss' || !store) return null;
    var s = read(store);
    if (!s.on) return null;
    var d = today(now);
    if (!roll(s, d)) return null;
    var out = { game: g.id, coins: 0, stamp: false, page: '', snap: 0, spool: 0, daily: false }, why = [], c = 0, n;
    if (!s.stamps[g.id]) {
      s.stamps[g.id] = d; pay(s, D.PAY.stamp, false); out.stamp = true; out.coins += D.PAY.stamp;
      log(s, { d: d, g: g.id, k: 'stamp', n: D.PAY.stamp });
      var pg = g.page, all = PAGE_OF[pg].every(function (id) { return s.stamps[id]; });
      if (all && !s.pages[pg]) { s.pages[pg] = d; pay(s, D.PAY.page, false); out.page = pg; out.coins += D.PAY.page; log(s, { d: d, g: pg, k: 'page', n: D.PAY.page }); }
    }
    if (s.t.win.indexOf(g.id) < 0) { s.t.win.push(g.id); n = pay(s, D.PAY.first, true); if (n) { c += n; why.push('first'); } }
    if (r.daily && res === 'win' && s.t.daily.indexOf(g.id) < 0) {
      out.daily = true;
      s.t.daily.push(g.id);
      var sticks = s.dsticks[g.id] || (s.dsticks[g.id] = []);
      if (sticks.indexOf(d) < 0) { sticks.push(d); s.dsticks[g.id] = sticks.slice(-D.STICKS); }
      n = pay(s, D.PAY.daily, true); if (n) { c += n; why.push('daily'); }
      var inPage = s.t.daily.filter(function (id) { return BY_ID[id].page === g.page; }).length;
      if (inPage >= 3 && s.t.cat3.indexOf(g.page) < 0) { s.t.cat3.push(g.page); n = pay(s, D.PAY.cat3, true); if (n) { c += n; why.push('cat3'); } }
      if (g.page === D.MATHS) {
        if (!s.t.snap) { s.t.snap = 1; addWait(s, 'snap', d, g.id); out.snap = 1; }
        if (inPage >= D.SPOOL_AT && !s.t.spool) { s.t.spool = 1; addWait(s, 'spool', d, 'three'); out.spool = 1; }
      }
    }
    if (c) { log(s, { d: d, g: g.id, k: 'coin', n: c, w: why }); out.coins += c; }
    if (!out.coins && !out.snap && !out.spool && !out.daily) { write(store, s); return null; }
    return write(store, s) ? out : null;
  }

  function waiting(s) { var n = 0; D.ITEMS.forEach(function (it) { n += s.wait[it.id] || 0; }); return n; }
  // The Home Rewards card shows when items wait, unless x hid it today and no item came since.
  function cardShown(s, now) {
    if (!s.on || !waiting(s)) return false;
    return !(s.hid && s.hid.d === today(now) && s.iseq <= s.hid.s);
  }
  // x: hides the card for now. Nothing is lost; it comes back with a new item, or the next day.
  function hide(store, now) { var s = read(store); s.hid = { s: s.iseq, d: today(now) }; return write(store, s); }
  // Posts n of an item to its game's mail box, then saves s. A failed save takes the mail back, so nothing pays twice.
  function post(store, s, box, n) {
    var M = Mail(), was = null;
    if (!M) return false;
    try { was = store.getItem(M.KEY); } catch (e) { was = null; }
    if (!M.send(store, box, n)) return false;
    if (write(store, s)) return true;
    try { if (was == null) store.removeItem(M.KEY); else store.setItem(M.KEY, was); } catch (e) { /* nothing more to do */ }
    return false;
  }
  // Claims waiting items: id ('snap', 'spool'), 'all', or a game id ('pipswap': what waits for it). Returns { id: n }.
  function claim(store, which, now) {
    var got = {}, s = read(store);
    D.ITEMS.forEach(function (it) {
      if (which !== 'all' && which !== it.id && which !== it.game) return;
      var n = s.wait[it.id] || 0;
      if (!n) return;
      var t = clean(JSON.parse(JSON.stringify(s)));
      delete t.wait[it.id];
      log(t, { d: today(now), g: it.id, k: 'claim', n: n });
      if (!waiting(t)) t.seen = t.seq;
      if (post(store, t, it.box, n)) { got[it.id] = n; s = t; }
    });
    return got;
  }
  function markSeen(store) { var s = read(store); s.seen = s.seq; return write(store, s); }
  // Rows for the Rewards card, newest first: items waiting (Claim), then Pennies and stamps since it was last cleared (Added).
  function rows(s) {
    var out = [];
    D.ITEMS.forEach(function (it) {
      var n = s.wait[it.id] || 0;
      if (!n) return;
      var last = null;
      for (var i = s.log.length - 1; i >= 0; i--) if (s.log[i].k === it.id) { last = s.log[i]; break; }
      out.push({ kind: 'item', id: it.id, n: n, s: last ? last.s : 0, why: last && last.w ? last.w[0] : '' });
    });
    out.sort(function (a, b) { return b.s - a.s; });
    for (var j = s.log.length - 1; j >= 0; j--) {
      var e = s.log[j];
      if (e.s <= s.seen) break;
      if (e.k === 'coin' || e.k === 'stamp' || e.k === 'page') out.push({ kind: e.k, g: e.g, n: e.n, s: e.s, why: e.w ? e.w.join(',') : '' });
    }
    return out;
  }
  // The Passport shop: Pennies for a Pip Swap item, posted to its mail box. { ok, why: 'off' | 'cap' | 'coins' | 'mail' }.
  function buy(store, id, now) {
    var it = null; D.SHOP.forEach(function (x) { if (x.id === id) it = x; });
    var s = read(store), d = today(now);
    if (!it) return { ok: false, why: 'item' };
    if (!s.on) return { ok: false, why: 'off' };
    if (!roll(s, d)) return { ok: false, why: 'clock' };
    if (s.t.buy >= D.BUY_CAP) return { ok: false, why: 'cap' };
    if (s.coins < it.price) return { ok: false, why: 'coins' };
    s.coins -= it.price; s.t.buy++;
    log(s, { d: d, g: it.id, k: 'buy', n: -it.price });
    return post(store, s, it.box, 1) ? { ok: true, coins: s.coins, left: D.BUY_CAP - s.t.buy } : { ok: false, why: 'mail' };
  }
  // The Configuration switch. Off: nothing new comes in; coins, stamps and waiting items stay.
  function setOn(store, on) { var s = read(store); s.on = on ? 1 : 0; return write(store, s); }
  function isOn(store) { try { return read(store).on === 1; } catch (e) { return true; } }
  // Today's numbers for the Passport (a tally from an older day reads as 0).
  function todayOf(s, now) {
    var d = today(now), t = s.day === d ? s.t : tally();
    var maths = t.daily.filter(function (id) { return BY_ID[id].page === D.MATHS; }).length;
    return { coins: t.coins, cap: D.CAP, maths: maths, snap: t.snap, spool: t.spool, buys: D.BUY_CAP - t.buy };
  }

  var OGLink = { KEY: KEY, DATA: D, BY_ID: BY_ID, BY_STATS: BY_STATS, PAGE_OF: PAGE_OF, ITEM: ITEM, today: today, fresh: fresh, clean: clean,
    read: read, write: write, note: note, waiting: waiting, cardShown: cardShown, hide: hide, claim: claim, markSeen: markSeen, rows: rows,
    buy: buy, setOn: setOn, isOn: isOn, todayOf: todayOf };
  if (typeof module !== 'undefined' && module.exports) module.exports = OGLink;
  else root.OGLink = OGLink;
})(typeof window !== 'undefined' ? window : globalThis);
