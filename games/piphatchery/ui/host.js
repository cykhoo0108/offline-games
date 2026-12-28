// Pip Hatchery UI, part 10: the host phone, the table's draft board. Code, whose pick (snake order, big), the
// pool (tap the die the person took), picks so far, the left-over die, Back one, Next round, history.
// Host only shows it alone; Host + Play shows it on the Dice panel during the draft.
(function (root) {
  'use strict';
  var U = root.HatchUI, H = U.H, Art = U.Art, D = H.D, $ = U.$;

  U.hostBoard = function (inPlay) {
    var h = U.HOST, pool = H.hostPool(h), who = H.hostWho(h), order = H.hostOrder(h), left = H.hostLeft(h);
    var takenBy = {};
    h.picks.forEach(function (i, k) { takenBy[i] = order[k]; });
    var out = '<p class="say big">' + D.SEASONS[H.season(h.r)] + ' &middot; Round ' + (h.r + 1) + ' of 6 &middot; ' +
      (who !== null ? '<b class="seatc s' + who + '">' + U.esc(h.names[who]) + '</b> picks' : 'All picked') + '</p>';
    if (who !== null && h.picks.length + 1 < order.length) out += '<p class="note">then ' + U.esc(h.names[order[h.picks.length + 1]]) + ' &middot; ' + Art.ic('egg', 14) + ' ' + U.esc(h.names[order[0]]) + ' started</p>';
    out += '<div class="pool host">' + pool.map(function (die, i) {
      var by = takenBy[i];
      return U.dieBtn(die, i, { off: by != null || who === null, on: i === left, cls: i === left ? 'left' : '', tag: by != null ? U.esc(h.names[by]) : i === left ? 'Left over' : String(i + 1) });
    }).join('') + '</div>';
    var so = h.names.map(function (n, seat) {
      var t = H.hostTaken(h, seat);
      return '<li><b>' + U.esc(n) + ':</b> ' + (t.length ? t.map(function (i) { return H.DIE[pool[i].d].name; }).join(', ') : '&ndash;') + '</li>';
    }).join('');
    out += '<ul class="picks">' + so + '</ul>';
    if (left >= 0) out += '<p class="lo">Left over: <b>' + U.esc(U.dieLabel(pool[left])) + '</b>. Everyone gains it, danger too.</p>';
    out += '<div class="row actions"><button class="btn" type="button" id="h-back"' + (h.picks.length || h.r ? '' : ' disabled') + '>Back one</button>';
    if (left >= 0) out += inPlay ? '<button class="btn primary grow" type="button" id="h-mine">Play my sheet</button>' :
      '<button class="btn primary grow" type="button" id="h-next">' + (h.r + 1 >= H.ROUNDS ? 'Game over' : H.isParkDay(h.r) ? 'Park day, then round ' + (h.r + 2) : 'Next round') + '</button>';
    out += '</div>';
    if (H.isParkDay(h.r) && left >= 0) out += '<p class="note">After this round: park day. Everyone tours on their own phone.</p>';
    return out;
  };
  U.renderHost = function () {
    var h = U.HOST;
    U.show('v-host', U.home);
    $('h-code').textContent = h.code;
    $('h-map').textContent = D.MAPS[h.map].name + ' \u00b7 ' + h.size + ' players';
    if (h.over) {
      $('h-board').innerHTML = '<div class="panel"><h2>Game over</h2><p>Everyone reads out their total. Most points wins; a tie goes to more beasts.</p>' +
        '<div class="row actions"><button class="btn" type="button" id="h-back">Back one</button><button class="btn primary grow" type="button" id="h-done">Home</button></div></div>';
    } else $('h-board').innerHTML = U.hostBoard(false);
    $('h-hist').innerHTML = h.hist.map(function (p, r) { return '<span class="hchip">R' + (r + 1) + '</span>'; }).join('');
  };
  function click(e) {
    var t = e.target.closest('button');
    if (!t || t.disabled || !U.HOST) return;
    var h = U.HOST;
    if (t.dataset.die != null && !isNaN(+t.dataset.die)) { U.act(function () { return H.hostPick(h, +t.dataset.die); }); if (root.HatchFx) HatchFx.pick(); return; }
    if (t.id === 'h-back') {
      if (U.G && U.G.phase !== 'draft') { U.toast('Undo on your sheet first.'); return; }
      U.act(function () { return H.hostBack(h); }); return;
    }
    if (t.id === 'h-next') { U.act(function () { return H.hostNext(h); }); if (root.HatchFx) HatchFx.roll(); return; }
    if (t.id === 'h-done') { U.clearGame(); U.home(); return; }
    if (t.id === 'h-mine') {
      var mine = H.hostTaken(h, U.G.sheets[0].seat), left = H.hostLeft(h);
      U.act(function () { return H.tablePick(U.G, mine, left); });
    }
  }
  // Host + Play: when this phone's game opens the next draft, the board moves on with it.
  U.hostSync = function () {
    var G = U.G, h = U.HOST;
    if (!G || !h || G.mode !== 'hostplay') return;
    while (G.phase === 'draft' && h.r < G.r && H.hostLeft(h) >= 0) H.hostNext(h);
  };
  U.wireHost = function () {
    $('v-host').addEventListener('click', click);
    $('pn-dice').addEventListener('click', function (e) { if (U.G && U.G.mode === 'hostplay' && U.G.phase === 'draft') click(e); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
