// Chinese Chess puzzles: the shared page state, the list screen (today's puzzle, one row a type) and the tiles
// screen (one type). The play screen is xiangqi-puzzle-play.js. Save: og.xiangqi.puzzles (xiangqi-puzzle.js clean).
(function () {
  'use strict';
  var XP = window.XiangqiPuzzle, LIST = window.XiangqiPuzzles || [], B = window.XQPBoard, X = window.Xiangqi;
  var KEY = 'og.xiangqi.puzzles', SET_KEY = 'og.xiangqi.settings';
  var $ = function (id) { return document.getElementById(id); };
  var BY = {}; LIST.forEach(function (p) { BY[p.id] = p; });
  var STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>';
  var I = function (d) { return '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + d + '</svg>'; };
  var IC = {
    flame: I('<path d="M12 3c1 3.5 5 5.5 5 10a5 5 0 0 1-10 0c0-2.5 1.5-4 2.5-5 0 2 1 3 2 3 0-3-1-5.5.5-8z"/>'),
    book: I('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2zM4 19V5M8 7h7"/>'),
    shield: I('<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>')
  };
  var DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  var DAY_LINE = { e: 'a gentle one', m: 'a middle one', h: 'a hard one' };

  function load() { try { return XP.clean(JSON.parse(localStorage.getItem(KEY)), BY); } catch (e) { return XP.clean(null); } }
  var U = {
    LIST: LIST, BY: BY, STAR: STAR, IC: IC, save: load(),
    write: function () { try { localStorage.setItem(KEY, JSON.stringify(U.save)); } catch (e) { /* storage full or blocked */ } },
    stars: function (n, cls, label) {
      var h = '';
      for (var i = 0; i < 3; i++) h += '<span class="' + (i < n ? 'on' : 'off') + '">' + STAR + '</span>';
      return '<span class="stars ' + (cls || '') + '" role="img" aria-label="' + (label || n + ' of 3 stars') + '">' + h + '</span>';
    },
    group: function (id) { return XP.GROUPS.filter(function (g) { return g.id === id; })[0]; },
    inGroup: function (id) { return LIST.filter(function (p) { return p.g === id; }); },
    num: function (pz) { return U.inGroup(pz.g).indexOf(pz) + 1; },
    today: function () { return new Date(); },
    days: function () {
      var d = U.today(), y = new Date(d.getFullYear(), d.getMonth(), d.getDate() - 1);
      return { today: XP.dayKey(d), yesterday: XP.dayKey(y) };
    },
    look: function () {
      try { var s = JSON.parse(localStorage.getItem(SET_KEY)); return s && window.XiangqiArt.parseLook(s) || 'trad'; } catch (e) { return 'trad'; }
    },
    esc: function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); },
    screen: function (id) {
      ['list', 'tiles', 'play'].forEach(function (k) { $('scr-' + k).hidden = k !== id; });
      document.body.dataset.screen = id;
      window.scrollTo(0, 0);
    },
    title: function (t, end) { $('title').textContent = t; $('bar-end').innerHTML = end || ''; }
  };
  window.XQPUI = U;

  function glyph(g) {
    if (g.glyph === 'def') return '<span class="gl b" aria-hidden="true">' + IC.shield + '</span>';
    if (g.glyph === 'book') return '<span class="gl" aria-hidden="true">' + IC.book + '</span>';
    return '<span class="gl n' + (g.glyph.length > 1 ? ' s' : '') + '" aria-hidden="true">' + g.glyph + '</span>';
  }

  // ---- 1. the list ----
  U.showList = function () {
    var t = XP.totals(U.save, LIST), d = U.today(), pz = XP.daily(LIST, d), dk = U.days();
    U.title('Puzzles', '<span class="stars one" aria-hidden="true">' + STAR + '</span> <span id="star-total">' + t.stars + '</span><span class="sr-only"> stars</span>');
    var streak = XP.streakNow(U.save, dk.today, dk.yesterday), done = U.save.last === dk.today, g = U.group(pz.g);
    $('today').innerHTML = '<div><p class="k">Today \u00b7 ' + DAYS[d.getDay()] + ' ' + d.getDate() + ' ' + MONTHS[d.getMonth()] + '</p>' +
      '<h2>' + g.name + '</h2><p></p>' +
      '<span class="streak"><span class="fl">' + IC.flame + '</span> ' + (streak ? streak + (streak === 1 ? ' day' : ' days') + ' in a row' : 'Solve it to start a streak') + '</span><br>' +
      '<button class="btn primary" type="button" id="play-today">' + (done ? 'Solved \u00b7 play again' : 'Play today') + '</button></div>' +
      '<div class="mini">' + B.mini(X.parse(pz.fen).board, 'Today\u2019s puzzle') + '</div>';
    $('today').querySelector('p:not(.k)').textContent = (['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'][d.getDay()]) + ': ' + DAY_LINE[pz.tier] + '. Same puzzle on every phone.';
    $('play-today').onclick = function () { U.play(pz, dk.today); };
    $('groups').innerHTML = XP.GROUPS.filter(function (g) { return t.by[g.id].of; }).map(function (g) {
      var b = t.by[g.id], avg = b.done ? Math.round(b.stars / b.done) : 0, pct = Math.round(b.done / b.of * 100);
      return '<button class="tier" type="button" data-g="' + g.id + '">' + glyph(g) +
        '<span class="mid"><span class="nm">' + g.name + '</span><span class="sub">' + g.sub + '</span><span class="bar-p"><i style="width:' + pct + '%"></i></span></span>' +
        '<span class="rt"><span class="cnt">' + b.done + ' / ' + b.of + '</span>' + U.stars(avg, '', b.stars + ' stars') + '<span class="sn">' + b.stars + '</span></span></button>';
    }).join('');
    U.screen('list');
    // v1.246.1 (user report: no way back to Versus): the list's header button is Back, to the Chinese Chess page with
    // the New game box open (?new), so Two players or vs computer is one tap away.
    if (window.OGBack) OGBack.set(U.toGame);
  };
  $('groups').addEventListener('click', function (e) {
    var b = e.target.closest('.tier');
    if (b) U.showTiles(b.dataset.g);
  });

  // ---- 2. one type ----
  var tilesG = '';
  U.showTiles = function (gid) {
    tilesG = gid;
    var g = U.group(gid), list = U.inGroup(gid), t = XP.totals(U.save, LIST).by[gid];
    var nextId = list.filter(function (p) { return U.save.best[p.id] === undefined; })[0];
    U.title(g.name, t.done + ' / ' + t.of);
    $('tiles-sub').textContent = gid === 'def' ? 'Black threatens mate. Find the one move that stops it.' : gid === 'old' ? 'Mates from old books, 1570 on.' :
      'Red to move. Mate in ' + (gid === 'm45' ? '4 or 5' : gid.slice(1)) + '.';
    $('tiles').innerHTML = list.map(function (p, i) {
      var s = U.save.best[p.id];
      return '<button class="tile' + (s === undefined ? ' zero' : '') + (nextId && p.id === nextId.id ? ' next' : '') + '" type="button" data-id="' + p.id + '"' +
        ' aria-label="' + g.name + ' ' + (i + 1) + ', ' + XP.TIER[p.tier] + ', ' + (s === undefined ? 'not solved yet' : s + ' of 3 stars') + '">' +
        '<span class="no">' + (i + 1) + '</span>' + U.stars(s || 0, '', '') + '</button>';
    }).join('');
    U.screen('tiles');
    if (window.OGBack) OGBack.set(function () { U.showList(); });
  };
  U.toGame = function () { location.href = './?new'; };
  U.backFromPlay = function (pz, daily) { if (daily) U.showList(); else U.showTiles(pz.g); };
  $('tiles').addEventListener('click', function (e) {
    var b = e.target.closest('.tile');
    if (b) U.play(BY[b.dataset.id], '');
  });
  U.refreshTiles = function () { if (tilesG && !$('scr-tiles').hidden) U.showTiles(tilesG); };
})();
