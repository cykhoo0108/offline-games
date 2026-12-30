// Pip Atlas UI, part 1: the shared state (window.AtlasUI), saves, settings, screens, overlays, small pieces.
(function (root) {
  'use strict';
  var U = root.AtlasUI = {};
  var A = U.A = root.Atlas, Art = U.Art = root.AtlasArt, D = A.D;
  U.KEY = 'og.pipatlas.v1';
  U.SET = 'og.pipatlas.settings.v1';
  U.BEST = 'og.pipatlas.best.v1';
  U.$ = function (id) { return document.getElementById(id); };
  U.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  U.MODES = { solo: 'Solo', pass: 'Pass the phone', host: 'Host', player: 'Player' };

  function get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }
  function put(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage full or blocked: play on */ } }
  U.get = get; U.put = put;

  // Settings: the last mode, map and mapper names picked.
  U.set = (function () {
    var s = get(U.SET) || {}, names = Array.isArray(s.names) ? s.names.filter(function (n) { return typeof n === 'string' && n.trim(); }).slice(0, 4) : [];
    return { mode: U.MODES[s.mode] ? s.mode : 'solo', map: D.MAPS[s.map] ? s.map : 'A', names: names.length >= 2 ? names : ['Ana', 'Ben'] };
  })();
  U.saveSet = function () { put(U.SET, U.set); };

  // The game (logic/game.js), and on this phone: who is looking (pass), the tally tab, the place step.
  U.G = null;
  U.save = function () { if (U.G) put(U.KEY, U.G); };
  U.loadGame = function () { var G = A.load(get(U.KEY)); return G; };
  U.clearGame = function () { U.G = null; try { localStorage.removeItem(U.KEY); } catch (e) { /* ignore */ } };

  // Bests: { A: { solo, all }, B: {...}, wins: n } on this phone.
  U.bests = function () { var b = get(U.BEST); return b && typeof b === 'object' ? b : {}; };
  U.addBest = function (map, mode, total, won) {
    var b = U.bests(), m = b[map] = b[map] && typeof b[map] === 'object' ? b[map] : {}, k = mode === 'solo' ? 'solo' : 'all';
    if (!(m[k] >= total)) m[k] = total;
    if (won) b.wins = (b.wins || 0) + 1;
    put(U.BEST, b);
  };

  // ---- screens ----
  var VIEWS = ['v-home', 'v-setup', 'v-play', 'v-hand', 'v-mole', 'v-season', 'v-host', 'v-final', 'v-how'];
  U.view = 'v-home';
  U.show = function (id, backFn) {
    if (U.view !== id) Array.prototype.forEach.call(document.querySelectorAll('.flycoin'), function (c) { c.remove(); });
    U.view = id;
    VIEWS.forEach(function (v) { var el = U.$(v); if (el) el.hidden = v !== id; });
    if (!backFn && id !== 'v-home') backFn = U.playBack;   // a game screen: Back goes Home, where Continue picks it up
    if (window.OGBack) { if (backFn) OGBack.set(backFn); else OGBack.clear(); }
    window.scrollTo(0, 0);
  };
  U.playBack = function () { ['menu', 'ask', 'namebox'].forEach(U.close); U.save(); U.home(); };
  // The screen for the game's phase.
  U.go = function () {
    var G = U.G;
    if (!G) { U.home(); return; }
    U.save();
    if (G.mode === 'host') { if (G.phase === 'over') U.renderHostEnd(); else U.renderHost(); return; }
    if (G.phase === 'card') U.renderPlay();
    else if (G.phase === 'hand') U.renderHand();
    else if (G.phase === 'mole') U.renderMole();
    else if (G.phase === 'season') U.renderSeason();
    else U.renderFinal();
  };

  // ---- messages ----
  var tt = 0;
  U.toast = function (msg) {
    var t = U.$('toast');
    if (!t) return;
    t.textContent = msg; t.classList.add('show');
    clearTimeout(tt); tt = setTimeout(function () { t.textContent = ''; t.classList.remove('show'); }, 2200);
  };
  U.say = function (msg) { var s = U.$('say'); if (s) { s.textContent = ''; setTimeout(function () { s.textContent = msg; }, 30); } };

  // ---- overlays ----
  U.open = function (id) { var o = U.$(id); if (o) { o.classList.add('show'); var f = o.querySelector('input, button:not([disabled])'); if (f) f.focus(); } };
  U.close = function (id) { var o = U.$(id); if (o) o.classList.remove('show'); };
  U.isOpen = function (id) { var o = U.$(id); return !!(o && o.classList.contains('show')); };

  // ---- small pieces ----
  U.p = function () { return U.G ? U.G.turn : 0; };   // the mapper on this phone now
  U.whose = function (G, p) { return G.mode === 'pass' ? U.esc(G.names[p]) + '\u2019s map' : G.mode === 'player' ? 'Player' : ''; };
  U.timePips = function (G) {
    var S = A.season(G), used = A.timeUsed(G), id = A.card(G), next = id && G.phase !== 'season' ? A.CARD[id].time : 0, s = '';
    if (G.phase === 'season') { used = S.time; next = 0; }
    for (var i = 0; i < S.time; i++) s += '<u class="' + (i < used ? 'on' : i < used + next ? 'next' : '') + '"></u>';
    return '<span class="time" role="img" aria-label="Time used ' + Math.min(used, S.time) + ' of ' + S.time + '">' + s + '</span>';
  };
  U.coins = function (G, p) { var M = G.maps[p]; return A.coinParts(M.g.split(''), G.map, M.cc).total; };
  U.status = function (G, p) {
    var S = A.season(G);
    return '<span class="chip season"><i style="background:' + S.tint + '"></i>' + S.name + '</span>' + U.timePips(G) +
      (p != null && U.whose(G, p) ? '<span class="chip">' + U.whose(G, p) + '</span>' : '') +
      (p != null ? '<span class="chip push" id="coinchip" aria-label="' + U.coins(G, p) + ' coins"><span class="coin"></span>' + U.coins(G, p) + '</span>' : '');
  };
  U.goals = function (G, lit) {
    var on = lit == null ? A.season(G).goals : lit;
    return 'ABCD'.split('').map(function (k) {
      var id = G.goals[k];
      return '<div class="goal' + (on.indexOf(k) >= 0 ? ' on' : '') + '"><b><em>' + k + '</em>' + A.goalName(id, G.map) + '</b><span>' + A.goalText(id, G.map) + '</span></div>';
    }).join('');
  };
  // Which goals a land helps (for the land buttons): 'goal A', 'goals A + B', or ''.
  U.helps = function (G, land) {
    var ks = 'ABCD'.split('').filter(function (k) { var g = A.GOAL[G.goals[k]]; return g.land === land || (g.id === 'wet' && land === 'a'); });
    return ks.length ? 'goal' + (ks.length > 1 ? 's ' : ' ') + ks.join(' + ') : '';
  };
  U.cardHTML = function (id, size, free) {
    var c = A.CARD[id], lands = (free ? D.DRAW : c.lands).split('').map(function (t) { return Art.chip(t, 20); }).join('');
    var shape = free ? [[0, 0]] : c.s;
    return '<div class="card' + (c.mole ? ' mole' : '') + '" role="img" aria-label="Card: ' + c.name + ', time ' + c.time + '"><div class="top"><span>' + c.name + '</span><span>' + Art.ICON.hourglass + c.time + '</span></div>' +
      '<div class="art">' + Art.shape(shape, c.mole ? 'm' : null, size) + '</div><div class="lands">' + lands + '</div>' +
      (c.coin ? '<span class="corner"><span class="coin"></span></span>' : '') + '</div>';
  };
  U.seasonsRow = function (vals, now) {
    return D.SEASONS.map(function (S, i) {
      return '<div class="sbox' + (i === now ? ' now' : '') + '">' + S.name + '<b>' + (vals[i] == null ? '&ndash;' : vals[i]) + '</b></div>';
    }).join('');
  };
  U.openMenu = function () { U.$('m-code').textContent = U.G && U.G.phase !== 'over' ? 'Game code ' + U.G.code + ' \u00b7 ' + D.MAPS[U.G.map].name : ''; U.open('menu'); };
})(typeof window !== 'undefined' ? window : globalThis);
