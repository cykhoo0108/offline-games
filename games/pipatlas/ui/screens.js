// Pip Atlas UI, part 5: Pass the phone, Moles dug in, Season end (the tally, tap a row to light it) and the final score.
(function (root) {
  'use strict';
  var U = root.AtlasUI, A = U.A, Art = U.Art, D = A.D, $ = U.$, I = Art.ICON;

  // ---- pass the phone ----
  U.renderHand = function () {
    var G = U.G, p = G.turn, id = A.card(G);
    U.show('v-hand');
    $('hand-icon').innerHTML = I.pass;
    $('hand-h').textContent = 'Hand the phone to ' + G.names[p];
    $('hand-p').innerHTML = A.season(G).name + ', card ' + (G.k + 1) + ': <b>' + A.CARD[id].name + '</b>. ' + (p ? 'Everyone draws the same card on their own map.' : 'A new card.');
    $('b-hand').textContent = 'I\u2019m ' + G.names[p] + ': show my map';
    $('b-hand-undo').hidden = !A.canUndo(G);
  };

  // ---- moles ----
  U.renderMole = function () {
    var G = U.G, id = A.card(G), c = A.CARD[id], p = G.mode === 'pass' ? U.moleP || 0 : 0;
    U.show('v-mole');
    $('m-status').innerHTML = U.status(G, p);
    $('m-alert').innerHTML = U.cardHTML(id, 66) + '<div><h2>' + c.name + '!</h2><p>Moles dig in from the corner. Pip draws them for you.</p><span class="arrow">' + c.say + '</span></div>';
    var g = A.grid(G, p), dug = (G.dug && G.dug[p]) || [], glow = A.moleCost(g);
    $('m-map').innerHTML = Art.map(g, G.map, { ink: dug, glow: glow, label: 'Moles dug in. ' + glow.length + ' empty squares next to them.' });
    $('m-pen').innerHTML = glow.length ? '<b>&minus;' + glow.length + ' &#9733; each season</b> while these ' + glow.length + ' dashed squares stay empty. Fill around the moles.' : 'No empty square next to a mole: no cost.';
    $('m-hint').innerHTML = G.mode === 'pass' ? 'The moles dig into every map the same way. ' + G.maps.map(function (M, i) { return '<button class="chip namechip' + (i === p ? ' on' : '') + '" type="button" data-mp="' + i + '" aria-pressed="' + (i === p) + '">' + U.esc(G.names[i]) + '</button>'; }).join(' ') : G.mode === 'player' ? 'Every phone with this code digs the same way.' : '';
    if (U.fxMole) U.fxMole(dug);
  };

  // ---- season end ----
  var hl = null;   // the lit tally row
  U.renderSeason = function () {
    var G = U.G, si = G.si, S = D.SEASONS[si], n = G.maps.length, p = Math.min(U.seasonP || 0, n - 1);
    U.show('v-season');
    var nx = D.SEASONS[si + 1];
    $('s-banner').innerHTML = '<span class="leaf l">' + I.leaf + '</span><span class="leaf r">' + I.leaf + '</span><h2>' + S.name + ' ends</h2><p>Goals ' + S.goals[0] + ' and ' + S.goals[1] + ' score now.</p>';
    $('s-boxes').innerHTML = U.seasonsRow(G.maps[p].sc, si);
    var tabs = $('s-tabs');
    tabs.hidden = n < 2;
    tabs.innerHTML = n < 2 ? '' : G.maps.map(function (M, i) { return '<button class="btn tab" type="button" data-sp="' + i + '" aria-pressed="' + (i === p) + '">' + U.esc(G.names[i]) + ' <b>' + A.total(G, i) + '</b></button>'; }).join('');
    var M = G.maps[p], g = M.g.split(''), T = A.tally(g, G.map, G.goals, si, M.cc), cp = A.coinParts(g, G.map, M.cc), mc = A.moleCost(g);
    var rows = T.goals.map(function (r) { return { k: r.k, cells: r.cells, html: '<td><span class="gk">' + r.k + '</span>' + A.goalName(r.id, G.map) + '<small>' + A.goalText(r.id, G.map) + '</small></td><td>' + r.stars + I.star + '</td>' }; });
    rows.push({ k: 'coin', cells: cp.stones.concat(cp.marks), html: '<td><span class="coin gc"></span>Coins<small>1 star each, every season (' + cp.stones.length + ' stones, ' + cp.marks.length + ' landmarks, ' + cp.cards + ' cards)</small></td><td>' + T.coins + I.star + '</td>' });
    rows.push({ k: 'mole', cells: mc, neg: true, html: '<td><span class="gk mk">M</span>Moles<small>Empty squares next to a mole</small></td><td>' + (T.moles ? '&minus;' + T.moles : '0') + '</td>' });
    $('s-tally').innerHTML = rows.map(function (r) {
      return '<tr class="hrow' + (r.neg ? ' neg' : '') + (hl === r.k ? ' lit' : '') + '" data-hl="' + r.k + '" tabindex="0" role="button" aria-pressed="' + (hl === r.k) + '">' + r.html + '</tr>';
    }).join('') + '<tr class="sum"><td>' + S.name + '</td><td><span id="s-sum">' + T.total + '</span>' + I.star + '</td></tr>';
    var lit = hl ? (rows.filter(function (r) { return r.k === hl; })[0] || { cells: [] }).cells : T.goals[0].cells.concat(T.goals[1].cells);
    $('s-map').innerHTML = Art.map(g, G.map, { lit: hl === 'mole' ? [] : lit, glow: hl === 'mole' ? lit : [], label: 'Map with the scored squares outlined' });
    $('b-season').innerHTML = nx ? 'Next: ' + nx.name + ' &middot; goals ' + nx.goals[0] + ' + ' + nx.goals[1] : 'See the final score';
    $('b-s-undo').hidden = !A.canUndo(G);
    U.say(S.name + ' ends. ' + (n > 1 ? G.names[p] + ': ' : '') + T.total + ' stars.');
    if (U.fxSeason && !U.seasonSeen) { U.seasonSeen = true; U.fxSeason(T.total); }
  };
  U.seasonNext = function () { hl = null; U.seasonSeen = false; U.seasonP = 0; A.seasonOk(U.G); U.go(); };

  // ---- final ----
  U.renderFinal = function () {
    var G = U.G, board = A.board(G), n = G.maps.length, p = U.finalP == null ? board[0].p : U.finalP, t = A.total(G, p);
    U.record();
    U.show('v-final');
    var who = n > 1 ? U.esc(G.names[p]) + '\u2019s atlas is done' : 'Your atlas is done', tline = '', nr = A.nextRank(t);
    if (G.mode === 'solo') tline = '<p class="target">Solo target ' + G.target + ': ' + (t >= G.target ? '<b>beaten by ' + (t - G.target) + '</b>' : '<span class="miss">' + (G.target - t) + ' short</span>') + '</p>';
    $('f-top').innerHTML = I.trophy + '<h2>' + who + '</h2><p class="big"><span id="f-total">' + t + '</span>' + I.star.replace(/16/g, '30') + '</p><span class="rank">' + A.rank(t) + '</span>' + tline;
    $('f-boxes').innerHTML = U.seasonsRow(G.maps[p].sc, -1);
    var map = Art.map(A.grid(G, p), G.map, { label: (n > 1 ? G.names[p] + '\u2019s' : 'Your') + ' finished map' });
    $('f-split').className = n > 1 ? 'splitmap' : 'onemap';
    $('f-split').innerHTML = n > 1 ? '<div class="panel"><table class="tally board"><tbody>' + board.map(function (r, i) {
      return '<tr class="' + (r.p === p ? 'me' : '') + '" data-fp="' + r.p + '" tabindex="0" role="button"><td>' + (i + 1) + ' ' + U.esc(r.name) + '</td><td>' + r.total + '</td></tr>';
    }).join('') + '</tbody></table><p class="note">Tap a name to see the map.</p></div><div>' + map + '</div>' : map;
    var b = U.bests()[G.map] || {};
    $('f-hint').textContent = (nr ? 'Next rank: ' + nr[1] + ' at ' + nr[0] + '. ' : 'The top rank. ') + (G.mode === 'solo' && b.solo ? 'Your best solo here: ' + b.solo + '.' : '');
  };
  // Stats and bests, once a game.
  U.record = function () {
    var G = U.G;
    if (!G || G.recorded || G.phase !== 'over') return;
    G.recorded = true;
    var best = A.board(G)[0], p = G.mode === 'pass' ? best.p : 0, t = A.total(G, p), M = G.maps[p], g = M.g.split('');
    var won = G.mode === 'solo' && t >= G.target;
    U.addBest(G.map, G.mode, t, won);
    if (root.Stats) Stats.record('pipatlas', { result: G.mode === 'solo' ? (won ? 'win' : 'loss') : 'end', level: G.mode === 'solo' ? 'solo' : 'all', score: t,
      timeMs: G.start ? Date.now() - G.start : 0, daily: !!(G.daily && won), extra: { coins: A.coinParts(g, G.map, M.cc).total, targets: won ? 1 : 0, daily: G.daily && won ? 1 : 0 } });
    U.save();
    if (U.fxFinal) U.fxFinal(won);
  };

  U.wireScreens = function () {
    $('b-hand').addEventListener('click', function () { A.handOk(U.G); U.go(); });
    $('b-hand-undo').addEventListener('click', U.undoDraw);
    $('b-mole').addEventListener('click', function () { U.moleP = 0; A.moleOk(U.G); U.go(); });
    $('m-hint').addEventListener('click', function (e) { var b = e.target.closest('[data-mp]'); if (b) { U.moleP = +b.getAttribute('data-mp'); U.renderMole(); } });
    $('s-tabs').addEventListener('click', function (e) { var b = e.target.closest('[data-sp]'); if (b) { U.seasonP = +b.getAttribute('data-sp'); hl = null; U.renderSeason(); } });
    function hlRow(e) { var r = e.target.closest('[data-hl]'); if (!r) return; var k = r.getAttribute('data-hl'); hl = hl === k ? null : k; U.renderSeason(); var nr = document.querySelector('#s-tally [data-hl="' + k + '"]'); if (nr) nr.focus(); }
    $('s-tally').addEventListener('click', hlRow);
    $('s-tally').addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); hlRow(e); } });
    $('b-season').addEventListener('click', U.seasonNext);
    $('b-s-undo').addEventListener('click', function () { hl = null; U.seasonSeen = false; U.undoDraw(); });
    $('f-split').addEventListener('click', function (e) { var r = e.target.closest('[data-fp]'); if (r) { U.finalP = +r.getAttribute('data-fp'); U.renderFinal(); } });
    $('f-new').addEventListener('click', function () { U.clearGame(); U.finalP = null; U.newSetup(); });
    $('f-home').addEventListener('click', function () { U.clearGame(); U.finalP = null; U.home(); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
