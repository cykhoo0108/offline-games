// Pip Hatchery UI, part 7: the Score panel (Cheer track, Shields and Danger, Escapes and Mishaps, attractions,
// the live score by part: tap a row to light it on the map) and the final score screen with Stats.record.
(function (root) {
  'use strict';
  var U = root.HatchUI, H = U.H, Art = U.Art, D = H.D, $ = U.$;

  // Map squares behind a score part (for the light-up).
  function partCells(s, k) {
    var out = [];
    s.b.forEach(function (b) {
      if (b.lost) return;
      if ((k === 'beasts' && b.k === 'pen') || (k === 'builds' && b.k === 'build') || (k === 'cheers' && b.x && b.k !== 'gate')) out = out.concat(b.cells);
    });
    if (k === 'exits') D.EXITS.forEach(function (e, i) { if (s.exits[i]) out.push(H.idx(e.x, e.y)); });
    return out;
  }
  U.cheerHTML = function (s) {
    var h = '';
    for (var r = 0; r < 6; r++) {
      h += '<div class="crw"><span class="rv">' + D.CHEER_ROWS[r] + '</span>';
      for (var c = 1; c <= 5; c++) {
        var n = r * 5 + c, m = D.CHEER_MARKS[n];
        h += '<u class="' + (n <= s.cheer ? 'on' : '') + (m ? ' mk' : '') + '">' + (m ? Art.ic(m, 12) : '') + '</u>';
      }
      h += '</div>';
    }
    return '<div class="cheers" role="img" aria-label="Cheers ' + s.cheer + ' of 30. Marks pay every park day.">' + h + '</div>';
  };
  U.escHTML = function (s) {
    var h = '', n = Math.max(12, s.E);
    for (var i = 1; i <= n; i++) h += '<u class="' + (i <= s.E ? 'on' : '') + (D.MISHAP_AT.indexOf(i) >= 0 ? ' mh' : '') + '">' + (D.MISHAP_AT.indexOf(i) >= 0 ? '!' : '') + '</u>';
    return '<div class="escs" role="img" aria-label="' + s.E + ' escapes. Mishaps at 4, 8 and 12.">' + h + '</div>';
  };
  U.tallyHTML = function (s, lit) {
    var sc = H.score(s);
    return sc.parts.map(function (p) {
      return '<tr class="' + (lit === p.k ? 'lit' : '') + '" data-part="' + p.k + '" tabindex="0"><th scope="row">' + p.label + '</th><td>' + p.pts + '</td></tr>';
    }).join('') + '<tr class="tot"><th scope="row">Total</th><td>' + sc.total + '</td></tr>';
  };
  U.renderScore = function () {
    var s = U.me(), lit = U.sel.part;
    var h = '<h2 class="ph-h">Score <small>' + U.score(s) + ' points</small></h2>';
    h += '<h3 class="sub-h">Cheers <small>' + s.cheer + ' &middot; marks pay every park day</small></h3>' + U.cheerHTML(s);
    h += '<h3 class="sub-h">Shields and danger</h3><p class="sd' + (s.Dg - s.S > s.E ? ' bad' : '') + '">' + Art.ic('S', 18) + ' <b>' + s.S + '</b> shields &middot; ' + Art.ic('D', 18) + ' <b>' + s.Dg + '</b> danger &middot; ' +
      (s.Dg - s.S > s.E ? '<b>' + (s.Dg - s.S - s.E) + '</b> beasts will get out on park day' : 'all covered') + '</p>';
    h += '<h3 class="sub-h">Escapes <small>&minus;1 each; Mishaps at 4, 8, 12</small></h3>' + U.escHTML(s);
    h += '<h3 class="sub-h">Attractions</h3><div class="attrs">' + ['h', 'w', 't'].map(function (k) {
      var n = H.attrCount(s, k), bx = '';
      for (var i = 0; i < D.ATTR[k].max; i++) bx += '<u class="' + (i < n ? 'on' : '') + '"></u>';
      return '<div class="attr">' + Art.ic(k, 20) + '<span><b>' + D.ATTR[k].name + '</b><small>' + D.ATTR[k].pays + '</small></span><span class="cbx">' + bx + '</span></div>';
    }).join('') + '</div>';
    if (s.goals.length) h += '<h3 class="sub-h">Goals <small>+4 each</small></h3><ul class="glist">' + s.goals.map(function (id) {
      var g = D.GOALS.filter(function (x) { return x.id === id; })[0];
      return '<li class="' + (H.goalDone(s, id) ? 'done' : '') + '">' + (H.goalDone(s, id) ? '\u2713 ' : '') + g.text + '</li>';
    }).join('') + '</ul>';
    h += '<h3 class="sub-h">Score now <small>tap a row to light it</small></h3><div class="panel"><table class="tally"><tbody>' + U.tallyHTML(s, lit) + '</tbody></table></div>';
    if (lit) h += U.mapHTML(s, { read: true, light: partCells(s, lit) });
    $('pn-score').innerHTML = h;
  };

  // ---- the final screen ----
  var recorded = null;
  U.renderFinal = function () {
    var G = U.G, res = H.results(G), me = G.sheets[0], sc = H.score(me), solo = G.mode === 'solo';
    var target = H.target(G), won = solo && sc.total >= target;
    U.show('v-final', U.home);
    var top = '<h2>' + (solo ? (won ? 'Target beaten!' : 'So close') : G.mode === 'pass' ? U.esc(res[0].name) + ' wins!' : 'Your park') + '</h2>' +
      '<p class="big">' + (G.mode === 'pass' ? res[0].total : sc.total) + ' <small>points</small></p>' +
      '<p class="rank">' + Art.ic('egg', 22) + ' ' + H.rank(G.mode === 'pass' ? res[0].total : sc.total) + '</p>' +
      (solo ? '<p class="tgt">Target ' + target + (G.starter ? ' (starter park)' : '') + (G.daily ? ' &middot; Today&rsquo;s park' : '') + '</p>' : '') +
      (G.mode === 'player' || G.mode === 'hostplay' ? '<p class="tgt">Read your total out to the table.</p>' : '');
    if (G.mode === 'pass') top += '<ol class="podium">' + res.map(function (r) { return '<li><b>' + U.esc(r.name) + '</b> ' + r.total + '</li>'; }).join('') + '</ol>';
    $('f-top').innerHTML = top;
    var show = G.mode === 'pass' ? G.sheets[res[0].i] : me;
    $('f-tally').innerHTML = U.tallyHTML(show);
    $('f-map').innerHTML = U.mapHTML(show, { read: true });
    if (recorded !== G.code + G.mode + G.r) {
      recorded = G.code + G.mode + G.r;
      if (!G.recorded) {
        G.recorded = true; U.save();
        var best = G.mode === 'pass' ? res[0].total : sc.total;
        U.addBest(G.map, solo, best, won);
        if (solo) { U.set.played = (U.set.played || 0) + 1; U.saveSet(); }
        if (root.Stats) Stats.record('piphatchery', { result: solo ? (won ? 'win' : 'loss') : 'end', level: solo ? 'solo' : G.mode === 'pass' ? 'pass' : 'table', score: best,
          timeMs: G.start ? Date.now() - G.start : 0, daily: !!(G.daily && won), extra: { beasts: H.beastCount(show), daily: G.daily && won ? 1 : 0, table: G.mode === 'player' || G.mode === 'hostplay' ? 1 : 0 } });
        if (root.HatchFx) HatchFx.end(won);
      }
    }
  };
  U.wireScore = function () {
    $('pn-score').addEventListener('click', function (e) {
      var r = e.target.closest('tr[data-part]');
      if (!r) return;
      U.sel.part = U.sel.part === r.dataset.part ? null : r.dataset.part;
      U.renderScore();
    });
    $('pn-score').addEventListener('keydown', function (e) { if ((e.key === 'Enter' || e.key === ' ') && e.target.dataset && e.target.dataset.part) { e.preventDefault(); e.target.click(); } });
    $('f-home').addEventListener('click', function () { U.clearGame(); U.home(); });
    $('f-new').addEventListener('click', function () { U.clearGame(); U.newSetup(); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
