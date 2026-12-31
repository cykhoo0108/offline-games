// Pip Rows screens, part 1: the shared state (U.S), save and settings, views, and the drawing helpers
// (dice, the sheet, the players strip). Later parts: ui/setup.js, ui/play.js, ui/end.js, ui/start.js.
(function (root) {
  'use strict';
  var R = root.PipRows, doc = root.document;
  var U = root.PipRowsUI = {};
  var KEY = 'og.piprows.v1', SET = 'og.piprows.settings';
  U.KEY = KEY; U.SET = SET;
  var TABLE = ['host', 'hostplay', 'player'];
  U.TABLE = TABLE;
  U.$ = function (id) { return doc.getElementById(id); };
  var $ = U.$;
  // U.S: the live state. { G, mode: 'solo' | 'pass', skill, daily: 'YYYY-MM-DD' | null, undo: [G json], ux: who may undo,
  //   holder: seat holding the phone (pass mode), view: seat whose sheet is shown, rec: stats written, last: last turn's words }
  U.S = null;

  U.save = function () {
    try { if (U.S) localStorage.setItem(KEY, JSON.stringify(U.S)); else localStorage.removeItem(KEY); } catch (e) { /* storage full or blocked */ }
  };
  U.load = function () {
    var s = null, PT = root.PipRowsTable;
    try { s = JSON.parse(localStorage.getItem(KEY)); } catch (e) { s = null; }
    // At a table: S.T is the host game or this phone's sheet (piprows-table.js); no S.G.
    if (s && TABLE.indexOf(s.mode) >= 0) {
      if (!PT || !PT.valid(s.T) || (s.mode === 'host') !== (s.T.k === 'host') || (s.mode === 'hostplay') !== !!s.T.names) return null;
      if (!Array.isArray(s.undo)) s.undo = [];
      return s;
    }
    if (!s || !R.valid(s.G)) return null;
    if (!Array.isArray(s.undo)) s.undo = [];
    s.mode = s.mode === 'pass' ? 'pass' : 'solo';
    return s;
  };
  U.settings = function () {
    var o = null;
    try { o = JSON.parse(localStorage.getItem(SET)); } catch (e) { o = null; }
    o = o && typeof o === 'object' ? o : {};
    var names = Array.isArray(o.names) ? o.names.filter(function (n) { return typeof n === 'string'; }).slice(0, 5) : [];
    while (names.length < 2) names.push('Player ' + (names.length + 1));
    var size = [2, 3, 4, 5].indexOf(o.size) >= 0 ? o.size : 3;
    return { mode: ['pass', 'table'].indexOf(o.mode) >= 0 ? o.mode : 'solo', bots: [1, 2, 3].indexOf(o.bots) >= 0 ? o.bots : 2,
      skill: R.SKILLS.indexOf(o.skill) >= 0 ? o.skill : 'fair', names: names,
      phone: TABLE.indexOf(o.phone) >= 0 ? o.phone : 'player', size: size, seat: o.seat >= 1 && o.seat <= size ? o.seat | 0 : 1,
      code: typeof o.code === 'string' ? o.code.slice(0, 10) : '' };
  };
  U.saveSettings = function (o) { try { localStorage.setItem(SET, JSON.stringify(o)); } catch (e) { /* ignore */ } };

  U.show = function (id) {
    ['v-setup', 'v-play', 'v-end', 'v-how', 'v-host', 'v-table'].forEach(function (v) { $(v).hidden = v !== id; });
    U.cur = id;
    U.arm(id);
    root.scrollTo && root.scrollTo(0, 0);
  };
  // The header's Back: the setup screen is this game's home (Exit there); How to play goes where it came from; a game
  // screen goes to the setup, saved, where Continue picks it up. ui/start.js arms it again once js/app.js has run.
  U.arm = function (id) {
    if (!root.OGBack) return;
    if (id === 'v-setup') OGBack.clear();
    else if (id === 'v-how') OGBack.set(function () { $('how-back').click(); });
    else OGBack.set(U.toSetup);
  };
  U.toSetup = function () {
    ['peek', 'code-ov'].forEach(function (o) { $(o).classList.remove('show'); });
    $('cover').hidden = true;
    U.save(); U.setup();
  };
  U.live = function () { var S = U.S; return !!S && (TABLE.indexOf(S.mode) >= 0 ? !S.T.over : !S.G.over); };
  var tt = 0;
  U.toast = function (msg) {
    var el = $('toast');
    el.textContent = msg;
    clearTimeout(tt);
    tt = setTimeout(function () { el.textContent = ''; }, 2600);
  };
  U.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  U.isBot = function (i) { return !!U.S.G.players[i].bot && U.S.mode === 'solo'; };
  U.name = function (i) { return U.S.mode === 'solo' && i === 0 ? 'You' : U.S.G.players[i].name; };

  // ---- drawing ----
  var PIPS = { 1: [[50, 50]], 2: [[28, 28], [72, 72]], 3: [[26, 26], [50, 50], [74, 74]],
    4: [[28, 28], [72, 28], [28, 72], [72, 72]], 5: [[26, 26], [74, 26], [50, 50], [26, 74], [74, 74]],
    6: [[28, 24], [72, 24], [28, 50], [72, 50], [28, 76], [72, 76]] };
  var DIE = ['white', 'white', 'berry', 'sun', 'leaf', 'sky'];
  U.DIE = DIE;
  U.LOCK = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  U.UNDO = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/></svg>';
  U.die = function (k, v, extra) {
    var h = '<span class="die' + (k === 'white' ? '' : ' c ' + k) + (extra ? ' ' + extra : '') + '" role="img" aria-label="' + (k === 'white' ? 'White' : R.ROWS[DIE.indexOf(k) - 2].name) + ' ' + v + (extra && extra.indexOf('out') >= 0 ? ', out' : '') + '">';
    (PIPS[v] || []).forEach(function (p) { h += '<i style="left:' + p[0] + '%;top:' + p[1] + '%"></i>'; });
    return h + '</span>';
  };
  // The tray: dice of the turn (or blanks before a roll). lit: die indexes to ring.
  U.tray = function (dice, locked, lit) {
    var h = '';
    for (var i = 0; i < 6; i++) {
      if (i === 2) h += '<span class="gap"></span>';
      var out = i >= 2 && locked[i - 2];
      if (!dice) h += '<span class="die blank' + (out ? ' out' : '') + '" aria-hidden="true"></span>';
      else h += U.die(DIE[i], dice[i], (lit && lit.indexOf(i) >= 0 ? 'lit' : '') + (out ? ' out' : ''));
    }
    return h;
  };
  // One sheet. opt: { lit: [[idx...] x4], nw: { r, i } just crossed, missNew, foot, tap: rows can be tapped }
  U.sheet = function (G, pi, opt) {
    opt = opt || {};
    var p = G.players[pi], h = '';
    R.ROWS.forEach(function (row, r) {
      var xs = p.x[r], lastI = R.last(p, r), lit = (opt.lit && opt.lit[r]) || [];
      var rowLocked = G.locked[r] || p.lk[r];
      h += '<div class="row ' + row.k + (rowLocked ? ' locked' : '') + (lit.length && opt.tap ? ' tap' : '') + '" data-r="' + r + '" role="group" aria-label="' + row.name + ' row, ' + R.crosses(p, r) + ' crosses' + (G.locked[r] ? ', locked' : '') + '">';
      for (var i = 0; i < R.BOXES; i++) {
        var v = R.value(r, i), c = 'box', x = xs.indexOf(i) >= 0, on = lit.indexOf(i) >= 0;
        if (x) c += ' x'; else if (i < lastI) c += ' past';
        if (on) c += ' lit';
        if (opt.nw && opt.nw.r === r && opt.nw.i === i) c += ' new';
        var lab = row.name + ' ' + v + (x ? ', crossed' : i < lastI ? ', gone' : '');
        if (on && opt.tap) h += '<button type="button" class="' + c + '" data-r="' + r + '" data-i="' + i + '" aria-label="Cross ' + row.name + ' ' + v + '">' + v + '</button>';
        else h += '<span class="' + c + '" aria-label="' + lab + '">' + v + '</span>';
      }
      h += '<span class="box lock' + (p.lk[r] ? ' x done' : '') + '" aria-label="' + row.name + ' lock' + (p.lk[r] ? ', crossed' : '') + '">' + U.LOCK + '</span>';
      if (G.locked[r]) h += '<span class="stamp' + (opt.stampNew === r ? ' new' : '') + '">LOCKED</span>';
      h += '</div>';
    });
    var miss = p.miss + (opt.missNew ? 1 : 0);
    h += '<div class="foot"><div class="misses" aria-label="Misses: ' + miss + ' of 4">Misses';
    for (var k = 0; k < R.MAX_MISS; k++) h += '<span class="miss' + (k < miss ? ' x' : '') + (opt.missNew && k === miss - 1 ? ' new' : '') + '" aria-hidden="true"></span>';
    h += '</div><span class="arrow">' + (opt.foot || 'Cross left to right') + '</span></div>';
    return h;
  };
  // The players strip: name, score, who rolls. sel: the seat being shown.
  U.players = function (G, sel, live) {
    var h = '';
    G.players.forEach(function (p, i) {
      var me = U.S.mode === 'solo' ? i === 0 : i === sel;
      var rolls = live && G.turn && !G.over && G.a === i;
      h += '<button type="button" class="pl' + (me ? ' me' : '') + (rolls ? ' roll' : '') + (i === sel && !me ? ' sel' : '') + '" data-pl="' + i + '" aria-label="' + U.esc(U.name(i)) + ', ' + R.score(p) + ' points' + (rolls ? ', rolls' : '') + '. Show sheet">' +
        '<span class="nmx">' + U.esc(U.name(i)) + (rolls ? ' <span class="turn">· rolls</span>' : '') + (p.miss ? ' <span class="mx">' + '\u00d7'.repeat(p.miss) + '</span>' : '') + '</span><b>' + R.score(p) + '</b></button>';
    });
    return h;
  };
  // A read-only sheet in the Peek box.
  U.peek = function (pi) {
    var G = U.S.G;
    $('peek-h').textContent = U.S.mode === 'solo' && pi === 0 ? 'Your sheet' : G.players[pi].name + '\u2019s sheet';
    $('peek-sheet').innerHTML = U.sheet(G, pi, { foot: R.score(G.players[pi]) + ' points' });
    $('peek-p').textContent = R.ROWS.map(function (row, r) { return row.name + ' ' + R.crosses(G.players[pi], r); }).join(' · ') + ' crosses';
    $('peek').classList.add('show');
    $('peek-x').focus();
  };
})(typeof window !== 'undefined' ? window : globalThis);
