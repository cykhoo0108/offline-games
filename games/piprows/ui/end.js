// Pip Rows screens, part 4: the end screen (who won, the row table, every player's total), Stats.record once a game,
// Play again / Same dice code / See sheets.
(function (root) {
  'use strict';
  var R = root.PipRows, U = root.PipRowsUI, $ = U.$;
  var showing = 0;

  function record() {
    var S = U.S, G = S.G;
    if (S.rec || !root.Stats) return;
    S.rec = true;
    var win = R.winners(G), me = G.players[0];
    try {
      if (S.mode === 'pass') {
        Stats.record('piprows', { result: 'end', level: 'table', score: R.score(G.players[win[0]]), extra: { table: 1, turns: G.n + 1 } });
      } else {
        var won = win.indexOf(0) >= 0, ex = { turns: G.n + 1, locks: me.lk.reduce(function (s, x) { return s + x; }, 0), misses: me.miss };
        ex['win_' + S.skill] = won ? 1 : 0;
        if (S.daily) ex.daily = 1;
        Stats.record('piprows', { result: won ? 'win' : 'loss', level: S.skill, score: R.score(me), daily: !!S.daily && S.daily === R.dateKey() && won, extra: ex });
      }
    } catch (e) { /* stats never break the game */ }
    U.save();
  }
  function table(pi) {
    var G = U.S.G, p = G.players[pi], h = '<caption>' + U.esc(U.S.mode === 'solo' && pi === 0 ? 'Your sheet' : p.name + '\u2019s sheet') + '</caption><thead><tr><th scope="col">Row</th><th scope="col">Crosses</th><th scope="col">Points</th></tr></thead><tbody>';
    R.ROWS.forEach(function (row, r) {
      h += '<tr><td><span class="sw" style="background:var(--' + row.k + ')"></span>' + row.name + '</td><td>' + p.x[r].length + (p.lk[r] ? ' + lock' : '') + '</td><td>' + R.rowPoints(p, r) + '</td></tr>';
    });
    h += '<tr><td>Misses</td><td>' + p.miss + '</td><td class="' + (p.miss ? 'neg' : '') + '">' + (p.miss ? '\u2212' + p.miss * R.MISS : '0') + '</td></tr>';
    h += '<tr class="total"><td>Total</td><td></td><td>' + R.score(p) + '</td></tr></tbody>';
    $('tally').innerHTML = h;
    $('end-players').innerHTML = U.players(G, pi, false);
    showing = pi;
  }
  U.end = function () {
    var S = U.S, G = S.G;
    record();
    U.show('v-end');
    $('cover').hidden = true;
    $('bar-end').textContent = 'Game over';
    var rank = R.ranking(G), win = R.winners(G);
    var h;
    if (win.length > 1) h = 'A tie';
    else if (S.mode === 'solo') h = win[0] === 0 ? 'You win' : U.name(win[0]) + ' wins';
    else h = G.players[win[0]].name + ' wins';
    $('end-h').textContent = h;
    var why = R.endReason(G), sub;
    if (why === 'locks') sub = R.ROWS.filter(function (row, r) { return G.locked[r]; }).map(function (row) { return row.name; }).join(' and ') + ' locked';
    else sub = G.players.filter(function (p) { return p.miss >= R.MAX_MISS; }).map(function (p) { return U.name(G.players.indexOf(p)); }).join(' and ') + ' took a 4th miss';
    sub += ' · ' + rank.map(function (e) { return e.score; }).slice(0, 2).join(' to ');
    $('end-p').textContent = sub;
    table(S.mode === 'solo' ? 0 : win[0]);
    if (U.fx) U.fx.end(win.indexOf(0) >= 0 && S.mode === 'solo');
  };
  $('end-players').addEventListener('click', function (e) { var b = e.target.closest('[data-pl]'); if (b) table(+b.dataset.pl); });
  $('again').addEventListener('click', function () { U.setupFrom(U.S); U.begin(null, null); });
  $('same').addEventListener('click', function () { var c = U.S.G.code, d = U.S.daily; U.setupFrom(U.S); U.begin(c, d && d === R.dateKey() ? d : null); });
  $('sheets').addEventListener('click', function () { U.peek(showing); });
  $('setup-b').addEventListener('click', function () { U.setup(); });
  // Play again keeps the same table: mode, bots, skill and names as the game just played.
  U.setupFrom = function (S) {
    var c = U.cfg();
    c.mode = S.mode;
    if (S.mode === 'solo') { c.bots = S.G.players.length - 1; c.skill = S.skill; }
    else c.names = S.G.players.map(function (p) { return p.name; });
    U.saveSettings(c);
  };
})(typeof window !== 'undefined' ? window : globalThis);
