// Pip Hatchery UI, part 1: shared state (window.HatchUI), saves, settings, screens, the strip, the 5 swipe panels
// (dots, tabs, keys, scroll-snap), overlays and small pieces. Later parts add one panel or screen each.
(function (root) {
  'use strict';
  var U = root.HatchUI = {};
  var H = U.H = root.Hatch, Art = U.Art = root.HatchArt, D = H.D;
  U.KEY = 'og.piphatchery.v1';
  U.SET = 'og.piphatchery.settings.v1';
  U.BEST = 'og.piphatchery.best.v1';
  U.$ = function (id) { return document.getElementById(id); };
  U.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  U.MODES = { solo: 'Solo', pass: 'Pass the phone', hostplay: 'Host + Play', host: 'Host only', player: 'Player' };
  U.PANES = [{ id: 'dice', name: 'Dice' }, { id: 'park', name: 'Park' }, { id: 'lab', name: 'Lab' }, { id: 'crew', name: 'Crew' }, { id: 'score', name: 'Score' }];

  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked: play on */ } }
  U.get = get; U.put = put;

  // Settings: last mode, map, names, table size and seat, Auto-jump.
  U.set = (function () {
    var s = get(U.SET) || {}, names = Array.isArray(s.names) ? s.names.filter(function (n) { return typeof n === 'string' && n.trim(); }).slice(0, 4) : [];
    return { mode: U.MODES[s.mode] ? s.mode : 'solo', map: s.map === 'B' ? 'B' : 'A', names: names.length >= 2 ? names : ['Ana', 'Ben'],
      size: s.size >= 2 && s.size <= 4 ? s.size : 2, seat: s.seat >= 1 && s.seat <= 4 ? s.seat : 1, jump: s.jump !== false, played: s.played || 0 };
  })();
  U.saveSet = function () { put(U.SET, U.set); };

  // The game (logic/game.js) and the host board (logic/table.js) on this phone.
  U.G = null; U.HOST = null;
  // A game still on its goals screen is not saved yet (nothing is played; a ?daily look leaves no Continue).
  // The guided round (U.learn, ui/learn.js) is never saved.
  U.save = function () { if (U.learn) return; if ((U.G && U.G.phase !== 'goals') || U.HOST) put(U.KEY, { v: 1, G: U.G, host: U.HOST, seen: U.seen }); };
  U.load = function () {
    var s = get(U.KEY);
    if (!s || s.v !== 1) return;
    U.G = s.G && H.valid(s.G) ? s.G : null;
    U.HOST = s.host && H.hostValid(s.host) ? s.host : null;
    U.seen = s.seen == null ? null : s.seen;
  };
  U.clearGame = function () { U.G = null; U.HOST = null; U.seen = null; U.undo = []; try { localStorage.removeItem(U.KEY); } catch (e) { /* ignore */ } };
  // Undo: whole-game snapshots, taken before each change, back to the start of this player's step.
  U.undo = [];
  U.snap = function () { U.undo.push(JSON.stringify({ G: U.G, host: U.HOST })); if (U.undo.length > 40) U.undo.shift(); };
  U.back = function () {
    var s = U.undo.pop();
    if (!s) return false;
    var o = JSON.parse(s); U.G = o.G; U.HOST = o.host; U.sel = {};
    U.go();
    return true;
  };
  U.act = function (fn) { U.snap(); var ok = fn(); if (ok === false) { U.undo.pop(); return false; } U.go(); return true; };

  U.bests = function () { var b = get(U.BEST); return b && typeof b === 'object' ? b : {}; };
  U.addBest = function (map, solo, total, won) {
    var b = U.bests(), m = b[map] = b[map] && typeof b[map] === 'object' ? b[map] : {}, k = solo ? 'solo' : 'all';
    if (!(m[k] >= total)) m[k] = total;
    if (won) b.wins = (b.wins || 0) + 1;
    put(U.BEST, b);
  };

  // ---- screens ----
  var VIEWS = ['v-home', 'v-setup', 'v-goals', 'v-play', 'v-hand', 'v-host', 'v-final', 'v-how'];
  U.view = 'v-home';
  U.show = function (id, backFn) {
    U.view = id;
    VIEWS.forEach(function (v) { var el = U.$(v); if (el) el.hidden = v !== id; });
    document.body.classList.toggle('in-play', id === 'v-play');
    if (root.OGBack) { if (backFn) OGBack.set(backFn); else OGBack.clear(); }
    if (id !== 'v-play') window.scrollTo(0, 0);
  };
  U.sel = {};   // what this phone is doing now: { place: q, ghost, path, tour: [nodes], picks }
  U.seen = null;
  // Who acts now: { seat, sheet } (pass: the drafter in the draft).
  U.active = function () {
    var G = U.G;
    if (!G) return null;
    if (G.mode === 'pass' && G.phase === 'draft') { var seat = H.drafter(G); return { seat: seat, s: H.sheetOfSeat(G, seat) }; }
    var s = G.phase === 'turns' || G.phase === 'park' ? H.curSheet(G) : G.sheets[0];
    return { seat: s.seat, s: s };
  };
  U.me = function () { var a = U.active(); return a ? a.s : null; };
  // The screen for the game's phase.
  U.go = function () {
    if (U.hostSync) U.hostSync();
    U.save();
    if (U.HOST && !U.G) { U.renderHost(); return; }
    var G = U.G;
    if (!G) { U.home(); return; }
    if (G.phase === 'goals') { U.renderGoals(); return; }
    if (G.phase === 'over') { U.renderFinal(); return; }
    if (G.mode === 'pass') {
      var a = U.active(), key = G.phase + ':' + a.seat + ':' + G.r;
      if (U.seen !== key) { U.renderHand(a, key); return; }
    }
    U.renderPlay();
  };

  // ---- the play view: strip, dots, panels, tabs ----
  U.pane = 0;
  U.renderPlay = function () {
    if (U.view !== 'v-play') { U.show('v-play', U.home); }
    U.renderStrip();
    U.renderDice(); U.renderPark(); U.renderLab(); U.renderCrew(); U.renderScore();
    U.renderTabs();
    U.toPane(U.pane, true);
  };
  U.badges = function () {
    var G = U.G, s = U.me(), w = s && s.rs ? H.waiting(s) : null, b = [false, false, false, false, false];
    if (!G || !s) return b;
    b[0] = G.phase === 'draft' || w === 'gain' || w === 'job' || (G.phase === 'park' && s.park && s.park.step !== 'tour');
    b[1] = s.place.length > 0 || (G.phase === 'park' && s.park && s.park.step === 'tour');
    b[2] = w === 'hatch';
    b[3] = H.HOME_IDS.concat(s.keepers, s.builds).some(function (id) { return H.canPay(s, id); });
    return b;
  };
  U.renderTabs = function () {
    var b = U.badges();
    U.$('tabs').innerHTML = U.PANES.map(function (p, i) {
      return '<button type="button" role="tab" id="tab-' + p.id + '" aria-controls="pn-' + p.id + '" aria-selected="' + (i === U.pane) + '" data-pane="' + i + '">' +
        Art.ic(p.id, 22) + '<span>' + p.name + '</span>' + (b[i] && i !== U.pane ? '<i class="badge" aria-label="something to do"></i>' : '') + '</button>';
    }).join('');
    U.$('dots').innerHTML = U.PANES.map(function (p, i) { return '<i class="' + (i === U.pane ? 'on' : '') + (b[i] ? ' do' : '') + '"></i>'; }).join('');
  };
  var reduce = function () { return root.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; };
  U.toPane = function (i, quiet) {
    i = Math.max(0, Math.min(U.PANES.length - 1, i));
    var moved = i !== U.pane;
    U.pane = i;
    var t = U.$('track');
    var smooth = !quiet && !reduce() && !(root.FX && !FX.on());
    if (t && Math.abs(t.scrollLeft - i * t.clientWidth) > 1) { U.autoScroll = Date.now() + (smooth ? 600 : 120); t.scrollTo({ left: i * t.clientWidth, behavior: smooth ? 'smooth' : 'auto' }); }
    Array.prototype.forEach.call(document.querySelectorAll('.pane'), function (p, k) { p.setAttribute('aria-hidden', String(k !== i)); p.inert = k !== i; });
    if (moved) U.renderTabs();
  };
  U.jump = function (id, msg) {
    var i = U.PANES.map(function (p) { return p.id; }).indexOf(id);
    if (U.set.jump && i >= 0) U.toPane(i);
    if (msg) U.flash(msg);
  };
  U.flash = function (msg) {
    var b = U.$('banner');
    if (!b) return;
    b.textContent = msg; b.hidden = !msg;
  };
  U.score = function (s) { return H.score(s).total; };
  U.renderStrip = function () {
    var G = U.G, s = U.me(), sn = D.SEASONS[H.season(G.r)], rd = (G.r % D.ROUNDS) + 1;
    var step = G.phase === 'draft' ? 'Draft' : G.phase === 'park' ? 'Park day' : ({ gain: 'Gain', job: 'Jobs', hatch: 'Hatch', place: 'Place' }[H.waiting(s)] || 'Done?');
    var bad = s.Dg - s.S > s.E, places = s.place.map(function (p) { return p.indexOf('build:') === 0 ? 'b' : p; });
    var pl = '';
    if (places.length || (G.phase === 'turns' && s.P > 0)) {
      pl = '<button type="button" class="chip place" id="st-place" aria-label="To place: ' + (s.P ? s.P + ' paths ' : '') + s.place.map(H.nameOf).join(', ') + '"><small>To place</small><span>' +
        (s.P ? '<b>' + s.P + '</b>' + Art.ic('path', 14) : '') + places.slice(0, 2).map(function (k) { return Art.ic(k === 'b' ? 'build' : k, 14); }).join('') + '</span></button>';
    }
    U.$('strip').innerHTML =
      '<div class="when"><b>' + sn + ' &middot; Round ' + rd + ' of 2</b><span>' + (G.mode === 'pass' || G.mode === 'player' || G.mode === 'hostplay' ? U.esc(s.name) + ' &middot; ' : '') + step + '</span></div>' +
      '<span class="chip" aria-label="' + s.C + ' coins">' + Art.ic('C', 16) + '<b>' + s.C + '</b></span>' +
      '<button type="button" class="chip pair' + (bad ? ' bad' : '') + '" id="st-danger" aria-label="' + s.S + ' shields, ' + s.Dg + ' danger, ' + s.E + ' escapes">' + Art.ic('S', 15) + '<b>' + s.S + '</b><span class="sl">/</span>' + Art.ic('D', 15) + '<b>' + s.Dg + '</b></button>' +
      pl + '<span class="chip pts" aria-label="Score ' + U.score(s) + '"><small>score</small><b>' + U.score(s) + '</b></span>';
  };

  // ---- messages and overlays ----
  var tt = 0;
  U.toast = function (msg) {
    var t = U.$('toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(function () { t.textContent = ''; t.classList.remove('show'); }, 2200);
  };
  U.say = function (msg) { var s = U.$('say'); if (s) { s.textContent = ''; setTimeout(function () { s.textContent = msg; }, 30); } };
  U.open = function (id) { var o = U.$(id); if (o) { o.classList.add('show'); var f = o.querySelector('input, button:not([disabled])'); if (f) f.focus(); } };
  U.close = function (id) { var o = U.$(id); if (o) o.classList.remove('show'); };
  U.isOpen = function (id) { var o = U.$(id); return !!(o && o.classList.contains('show')); };
  // A choice sheet: opts [{ label, html?, v }]; fn(v).
  U.choose = function (title, text, opts, fn) {
    U.$('pick-h').textContent = title; U.$('pick-p').textContent = text || '';
    U.$('pick-opts').innerHTML = opts.map(function (o, i) { return '<button class="btn' + (o.primary ? ' primary' : '') + '" type="button" data-i="' + i + '"' + (o.off ? ' disabled' : '') + '>' + (o.html || U.esc(o.label)) + '</button>'; }).join('') +
      '<button class="btn" type="button" data-i="-1">Cancel</button>';
    U.$('pick-opts').onclick = function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      U.close('pick');
      var i = +b.dataset.i;
      if (i >= 0) fn(opts[i].v);
    };
    U.open('pick');
  };

  // ---- small pieces ----
  U.goodsHTML = function (g, size) {
    return Object.keys(g || {}).filter(function (k) { return g[k]; }).map(function (k) {
      var n = g[k];
      return '<span class="gd">' + (n > 1 ? '<b>' + n + '</b>' : '') + Art.ic(k === 'cheer' ? 'cheer' : k, size || 16) + '</span>';
    }).join('');
  };
  U.goodsText = function (g) {
    return Object.keys(g || {}).filter(function (k) { return g[k]; }).map(function (k) { var nm = k === 'cheer' ? 'Cheer' : k === 'D' ? 'danger' : D.GOODS[k] ? D.GOODS[k].name : k; return g[k] + ' ' + nm; }).join(', ');
  };
  U.faceText = function (f) {
    var t = f.or ? U.goodsText(f.or[0]) + ' or ' + U.goodsText(f.or[1]) : f.any ? 'any 1 thing' : U.goodsText(f.g);
    return t + (f.d ? ', ' + f.d + ' danger' : '');
  };
  U.dieLabel = function (die) { return H.DIE[die.d].name + ': ' + U.faceText(H.face(die)); };
})(typeof window !== 'undefined' ? window : globalThis);
