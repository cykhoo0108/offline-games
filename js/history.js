// History (v1.252.0, offline-apps-design/new-ideas/reward-loop/DESIGN.md): when you got what. Pure logic, no DOM: the
// Passport's History tab (js/history-ui.js) and tests/logic-history.test.js use it. Reads, never writes:
//   og.link.v1 (stamps, pages, own, looks, open, fs, hx, hm; js/link.js), og.link.book.v1 f (js/link-book.js) and
//   og.stats.v1 best[level].at (js/stats.js).
// OGHistory.build(link save, book save, stats data) -> { rows: [{ d, k, g, text, sub }] newest first,
//   before: [{ k, g, text, sub }] (things with no day kept: 'Before history'), games: [game ids that have a row] }.
(function (root) {
  'use strict';
  var L = root.OGLink || (typeof require === 'function' ? require('./link.js') : null);
  var S = root.Stats || (typeof require === 'function' ? require('./stats.js') : null);
  var B = function () { return root.OGLinkBook || (typeof require === 'function' ? require('./link-book.js') : null); };
  var DAY = /^\d{4}-\d\d-\d\d$/, MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var WD = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  // Order inside one day (bigger news first).
  var RANK = { page: 0, stamp: 1, fest: 2, season: 3, build: 4, item: 5, look: 6, open: 7, earn: 8, spend: 9, best: 10, link: 11, tour: 12, streak: 13, late: 14, tfree: 15, early: 16 };

  function obj(o) { return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; }
  function gname(g) { return L.BY_ID[g] ? L.BY_ID[g].name : g; }
  function pname(p) { var x = L.DATA.PAGES.filter(function (y) { return y.id === p; })[0]; return x ? x.name : p; }
  function pennies(n) { return n === 1 ? '1 Pip Penny' : n + ' Pip Pennies'; }
  function fmtTime(ms) { var t = Math.floor(ms / 1000), m = Math.floor(t / 60), s = t % 60; return (m < 10 ? '0' : '') + m + ':' + (s < 10 ? '0' : '') + s; }
  function stageText(n, g) {
    var nm = gname(g);
    return n === 2 ? 'Lit up ' + nm + '\u2019s lot' : n === 3 ? 'Raised ' + nm + '\u2019s flag' : 'Built ' + nm + '\u2019s lot';
  }
  // A stats game id to its Passport game (Klondike's Draw 3 and so on share one).
  function linkGame(statsId) { var x = L.BY_STATS[statsId]; return x ? x.id : ''; }

  function build(s, book, stats) {
    s = s || L.fresh(); book = obj(book); stats = obj(stats);
    var rows = [], before = [];
    function add(d, k, g, text, sub) { if (DAY.test(d)) rows.push({ d: d, k: k, g: g || '', text: text, sub: sub || '' }); }
    Object.keys(s.stamps).forEach(function (g) { add(s.stamps[g], 'stamp', g, 'Stamp: ' + gname(g), pname(L.BY_ID[g].page)); });
    Object.keys(s.pages).forEach(function (p) { add(s.pages[p], 'page', '', 'Full Passport page: ' + pname(p), '+' + pennies(L.DATA.PAY.page)); });
    Object.keys(s.own).forEach(function (id) {
      var it = L.CITEM && L.CITEM[id], w = L.WEAR && L.WEAR[id];
      if (it) { var kind = (L.COLLECT.KINDS[it.kind] || 'Item'); add(s.own[id], 'item', L.BY_ID[it.game] ? it.game : '', 'Got ' + it.name, kind + (L.BY_ID[it.game] ? ' \u00b7 ' + gname(it.game) : '')); }
      else if (w) add(s.own[id], 'item', '', 'Got ' + w.name, 'For your Pip');
    });
    Object.keys(s.looks).forEach(function (id) { var x = L.LOOK[id]; add(s.looks[id], 'look', 'piprails', 'Keepsake: ' + (x && x.name || id), 'Pip Rails'); });
    Object.keys(s.open).forEach(function (key) {
      var o = L.DATA.OPENS.filter(function (x) { return x.key === key; })[0];
      if (o) add(s.open[key], 'open', o.game, 'Opened ' + o.name, o.what + ' \u00b7 ' + gname(o.game));
    });
    Object.keys(s.fs).forEach(function (grp) { add(s.fs[grp], 'fest', '', (L.COLLECT && L.COLLECT.FW_NAME[grp] || 'Festival week') + ' sticker', '5 wins in ' + pname(grp)); });
    // hx: Town builds and the firsts the 40-line log forgets.
    s.hx.forEach(function (e) {
      if (e.k === 'build') {
        add(e.d, 'build', e.g, e.n ? stageText(e.n, e.g) : 'Grew ' + gname(e.g) + '\u2019s lot', 'Pip Town');
      } else if (e.k === 'tourall') add(e.d, 'tour', '', 'Weekly Tour: all 5 done', '+' + pennies(e.n));
      else if (e.k === 'streak') add(e.d, 'streak', '', 'Day streak: 7 more days', '+' + pennies(e.n));
      else if (e.k === 'late') add(e.d, 'late', e.g, 'Missed daily won: ' + gname(e.g), 'A late stick');
      else if (e.k === 'tfree') add(e.d, 'tfree', e.g, 'Big win: a free Town stage', gname(e.g));
      else if (e.k === 'season') { var f = L.FESTS && L.FESTS[e.g]; add(e.d, 'season', '', (f ? f.name : 'Festival') + ' done', e.n ? '+' + pennies(e.n) : 'Its pieces are yours'); }
      else if (e.k === 'early') add(e.d, 'early', e.g, 'Bought early in ' + gname(e.g), pennies(-e.n));
    });
    // Town stages built before History came: the stages minus the dated ones that say which stage.
    var old = 0, oldG = {};
    Object.keys(s.town).forEach(function (g) {
      var dated = s.hx.filter(function (e) { return e.k === 'build' && e.g === g; }).length, n = Math.max(0, (s.town[g] || 0) - dated);
      if (n) { old += n; oldG[g] = n; }
    });
    if (old) before.push({ k: 'build', g: '', games: Object.keys(oldG), text: (old === 1 ? '1 Town stage' : old + ' Town stages') + ' built', sub: Object.keys(oldG).map(gname).join(', ') });
    Object.keys(s.hm).forEach(function (k) {
      var n = +k.slice(1), earn = k[0] === 'e', text = (earn ? 'Earned ' : 'Spent ') + pennies(n), sub = earn ? 'In all' : 'In the shops and Pip Town';
      if (s.hm[k] === 'b') before.push({ k: earn ? 'earn' : 'spend', g: '', text: text, sub: sub, n: n });
      else add(s.hm[k], earn ? 'earn' : 'spend', '', text, sub);
    });
    // Links found in the Link Book.
    var f = obj(book.f), BK = B(), byId = {};
    if (BK && Object.keys(f).length) BK.links().forEach(function (x) { byId[x.id] = x; });
    Object.keys(f).forEach(function (id) {
      var x = byId[id]; if (!x) return;
      var to = L.BY_ID[x.to] ? x.to : '';
      add(f[id], 'link', to || (x.from[0] !== 'any' ? x.from[0] : ''), 'Link found: ' + x.name, BK.name(x.from[0]) + ' \u2192 ' + BK.name(x.to));
    });
    // Bests: a day from v1.252.0 on; older ones are counted in Before history.
    var games = obj(stats.games), oldBest = 0, oldBestG = {};
    Object.keys(games).forEach(function (sid) {
      var gm = obj(games[sid]), best = obj(gm.best), def = S && S.get ? S.get(sid) : null, g = linkGame(sid);
      Object.keys(best).forEach(function (lv) {
        var b = obj(best[lv]);
        if (!(b.score > 0) && !(b.timeMs > 0)) return;
        if (!DAY.test(b.at)) { oldBest++; if (g) oldBestG[g] = 1; return; }
        var lab = def && def.levels ? (def.levels.filter(function (x) { return x.id === lv; })[0] || {}).label : '';
        var val = def && def.best === 'time' ? (b.timeMs > 0 ? fmtTime(b.timeMs) : '') : (b.score > 0 ? String(b.score) : '');
        add(b.at, 'best', g, 'New best: ' + (def ? def.name : sid) + (lab ? ' ' + lab : ''), val ? (def && def.best === 'time' ? 'Time ' : 'Score ') + val : '');
      });
    });
    if (oldBest) before.push({ k: 'best', g: '', games: Object.keys(oldBestG), text: (oldBest === 1 ? '1 best score or time' : oldBest + ' best scores and times'), sub: 'Days were not kept then' });
    rows.sort(function (a, b) { return a.d < b.d ? 1 : a.d > b.d ? -1 : (RANK[a.k] || 0) - (RANK[b.k] || 0); });
    var seen = {}, gs = [];
    rows.forEach(function (r) { if (r.g && !seen[r.g]) { seen[r.g] = 1; gs.push(r.g); } });
    before.forEach(function (r) { (r.games || []).forEach(function (g) { if (!seen[g]) { seen[g] = 1; gs.push(g); } }); });
    gs.sort(function (a, b) { return gname(a) < gname(b) ? -1 : 1; });
    return { rows: rows, before: before, games: gs };
  }
  // Rows for one game ('' = all). Before history rows that name several games keep only when one of them is g.
  function filter(h, g) {
    if (!g) return h;
    return { rows: h.rows.filter(function (r) { return r.g === g; }), before: h.before.filter(function (r) { return (r.games || []).indexOf(g) >= 0; }), games: h.games };
  }
  // Day groups: [{ d, label, rows }]. 'Today', 'Yesterday', else 'Mon 21 Dec' (and the year when it is not this year's).
  function days(rows, today) {
    var out = [], by = {};
    rows.forEach(function (r) { if (!by[r.d]) { by[r.d] = { d: r.d, label: label(r.d, today), rows: [] }; out.push(by[r.d]); } by[r.d].rows.push(r); });
    return out;
  }
  function label(d, today) {
    var p = d.split('-'), t = new Date(+p[0], +p[1] - 1, +p[2]);
    if (today) {
      var q = today.split('-'), n = Math.round((new Date(+q[0], +q[1] - 1, +q[2]) - t) / 864e5);
      if (n === 0) return 'Today';
      if (n === 1) return 'Yesterday';
      return WD[t.getDay()] + ' ' + (+p[2]) + ' ' + MON[+p[1] - 1] + (q[0] !== p[0] ? ' ' + p[0] : '');
    }
    return WD[t.getDay()] + ' ' + (+p[2]) + ' ' + MON[+p[1] - 1] + ' ' + p[0];
  }
  var H = { build: build, filter: filter, days: days, label: label, gameName: gname };
  if (typeof module !== 'undefined' && module.exports) module.exports = H;
  else root.OGHistory = H;
})(typeof window !== 'undefined' ? window : globalThis);
