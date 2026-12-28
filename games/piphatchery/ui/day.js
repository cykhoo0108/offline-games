// Pip Hatchery UI, part 8: park day steps on the Dice panel. What came in (huts, Whirlies, stalls, Keepers), the
// tour (traced on Park, or skipped), then Cheer marks, the danger check, Mishaps, and Next.
(function (root) {
  'use strict';
  var U = root.HatchUI, H = U.H, Art = U.Art, D = H.D;

  function srcName(src) {
    if (src === 'h') return 'Snack Huts'; if (src === 'w') return 'Whirlies'; if (src === 't') return 'Trinket Stall roll';
    return (H.KEEPER[src] || H.BUILD[src] || { name: src }).name;
  }
  U.dayHTML = function () {
    var G = U.G, s = U.me(), P = s.park, h = '<p class="say">' + Art.ic('gate', 22) + ' <b>' + D.SEASONS[H.season(G.r)] + ' park day</b>' + (G.mode === 'pass' ? ' &middot; ' + U.esc(s.name) : '') + '</p>';
    h += '<ul class="got">' + (P.got.length ? P.got.map(function (x) { return '<li><span>' + U.esc(srcName(x.src)) + '</span>' + U.goodsHTML(x.g, 16) + '</li>'; }).join('') : '<li class="none">No income yet. Huts, Whirlies, stalls and Keepers pay here.</li>') + '</ul>';
    if (P.step === 'tour') {
      var best = H.bestTour(s, 0.5), v = best ? H.tourValue(s, best) : null;
      h += '<p class="hint">' + (best ? 'Walk a tour from the Gate. The best one now: +' + v.cheer + ' Cheers' + (v.exit >= 0 ? ', Exit ' + D.EXITS[v.exit].v : '') + '.' : 'No tour yet: no path from the Gate reaches a building or an exit.') + '</p>';
      h += '<div class="row"><button class="btn" type="button" id="dy-skip">' + (best ? 'Skip the tour' : 'No tour') + '</button>' + (best ? '<button class="btn primary grow" type="button" id="dy-tour">Tour on Park</button>' : '') + '</div>';
      return h;
    }
    var f = P.fin || {}, t = P.tour;
    h += '<ul class="got">' + (t ? '<li><span>Tour</span>+' + t.cheer + ' ' + Art.ic('cheer', 16) + (t.exit >= 0 ? ' &middot; Exit ' + D.EXITS[t.exit].v + ' circled' : '') + '</li>' : '<li><span>Tour</span>none</li>') +
      (f.marks && Object.keys(f.marks).length ? '<li><span>Cheer marks</span>' + U.goodsHTML(f.marks, 16) + '</li>' : '') +
      '<li class="' + (f.esc ? 'bad' : '') + '"><span>Danger check</span>' + (f.esc ? f.esc + ' beast' + (f.esc > 1 ? 's' : '') + ' got out!' : 'all safe') + '</li></ul>';
    if (P.step === 'mishap') {
      var opts = H.mishapOptions(s);
      h += '<div class="mishap" role="group" aria-label="Pick a Mishap"><p class="say bad">' + Art.ic('D', 20) + ' <b>Mishap!</b> Pick one you can fully do.</p>' +
        (opts.length ? D.MISHAPS.filter(function (m) { return opts.indexOf(m.id) >= 0; }).map(function (m) {
          return '<button class="btn wide" type="button" data-mish="' + m.id + '"><b>' + m.name + '</b><span class="sub">' + m.text + '</span></button>';
        }).join('') : '<button class="btn wide" type="button" data-mish="none">Nothing to lose. Lucky!</button>') + '</div>';
      return h;
    }
    var last = H.season(G.r) >= D.SEASONS.length - 1;
    var nextTxt = G.mode === 'pass' && G.cur < G.sheets.length - 1 ? 'Next keeper' : last ? 'Final score' : 'Next: ' + D.SEASONS[H.season(G.r) + 1];
    h += '<button class="btn primary confirm" type="button" id="dy-next">' + nextTxt + '</button>';
    return h;
  };
  U.dayClick = function (t) {
    var G = U.G, s = U.me();
    if (t.id === 'dy-tour') { U.sel = { trace: s.P === 0, tour: ['b0'] }; U.renderPark(); U.jump('park', s.P ? 'Lay your paths, then trace the tour' : 'Trace the tour from the Gate'); return; }
    if (t.id === 'dy-skip') { U.act(function () { return H.parkTour(G, null); }); return; }
    if (t.dataset.mish) {
      var id = t.dataset.mish;
      if (id === 'pen') {
        var pens = D.BEASTS.filter(function (b) { return H.penOk(s, b.id); });
        if (pens.length > 1) { U.choose('Which pen breaks?', 'Its beasts run off and stop scoring.', pens.map(function (b) { return { label: b.name + ' (' + s.bz[b.id].live + ')', v: b.id }; }), function (k) { U.act(function () { return H.parkMishap(G, 'pen', k); }); if (root.HatchFx) HatchFx.mishap(); }); return; }
      }
      U.act(function () { return H.parkMishap(G, id === 'none' ? 'pen' : id); });
      if (root.HatchFx) HatchFx.mishap();
      return;
    }
    if (t.id === 'dy-next') { if (!H.parkDone(G)) return; U.undo = []; U.sel = {}; U.flash(''); U.pane = 0; U.go(); }
  };
})(typeof window !== 'undefined' ? window : globalThis);
