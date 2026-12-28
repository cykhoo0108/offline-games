// Pip Hatchery UI, part 5: the Lab panel. Leaf, Fang and Star tracks, the 6 beasts (recipe, count, pen), Hatch,
// Done hatching, and Swap (2 coins for 1 Fang, Path or Shield).
(function (root) {
  'use strict';
  var U = root.HatchUI, H = U.H, Art = U.Art, D = H.D, $ = U.$;

  function track(s, k, name) {
    var h = '';
    for (var i = 0; i < D.SPARK_CAP; i++) h += '<u class="' + (i < s[k] ? 'on' : '') + '"></u>';
    return '<div class="trk k' + k + '" role="img" aria-label="' + name + ' ' + s[k] + ' of ' + D.SPARK_CAP + '">' + Art.ic(k, 18) + '<span class="boxes">' + h + '</span><b>' + s[k] + '</b></div>';
  }
  U.renderLab = function () {
    var s = U.me(), G = U.G, rs = s.rs, live = rs && rs.hatch > 0;
    var h = '<h2 class="ph-h">Lab' + (live ? ' <small class="go">Hatch: ' + rs.hatch + ' left</small>' : '') + '</h2>';
    h += '<div class="trks">' + track(s, 'L', 'Leaf') + track(s, 'F', 'Fang') + track(s, 'X', 'Star') + '</div>';
    h += '<p class="note">A Star stands in for a missing Leaf or Fang.' + (H.hasEggLab(s) ? ' Egg Lab: 1 less Leaf.' : '') + '</p>';
    h += '<div class="bcards">' + D.BEASTS.map(function (b) {
      var z = s.bz[b.id], c = live ? H.canHatch(s, b.id) : { ok: false }, need = H.recipe(s, b.id), boxes = '';
      for (var i = 0; i < D.MAX_KIND; i++) boxes += '<u class="' + (i < z.n ? 'on' : '') + '"></u>';
      var pen = H.penOk(s, b.id) ? 'pen ' + b.pen[0] + '&times;' + b.pen[1] : z.n ? 'pen lost' : 'new pen ' + b.pen[0] + '&times;' + b.pen[1];
      return '<div class="bcard sz-' + b.size + '"><div class="bart">' + Art.beast(b.id, 46) + '</div><div class="binfo"><b>' + b.name + '</b>' +
        '<span class="rec" aria-label="needs ' + U.goodsText(need) + '">' + U.goodsHTML(need, 14) + '</span>' +
        '<span class="bx" aria-label="' + z.n + ' of 4 hatched">' + boxes + '</span>' +
        '<small>' + b.pts + ' pts &middot; +' + b.cheer + ' Cheer' + (b.danger ? ' &middot; ' + b.danger + ' danger' : '') + ' &middot; ' + pen + '</small></div>' +
        (live ? '<button class="btn sm hat" type="button" data-hatch="' + b.id + '"' + (c.ok ? '' : ' disabled') + ' aria-label="Hatch ' + b.name + (c.ok ? '' : ': ' + c.why) + '">Hatch</button>' : '') + '</div>';
    }).join('') + '</div>';
    if (live) h += '<button class="btn primary confirm" type="button" id="lb-done">Done hatching</button>';
    h += '<h3 class="sub-h">Swap <small>2 coins for 1</small></h3><div class="ctrl">' + ['F', 'P', 'S'].map(function (k) {
      return '<button class="btn" type="button" data-swap="' + k + '"' + (s.C >= 2 && G.phase !== 'draft' ? '' : ' disabled') + ' aria-label="Swap 2 coins for 1 ' + D.GOODS[k].name + '">' + Art.ic('C', 14) + Art.ic('C', 14) + ' &rarr; ' + Art.ic(k, 18) + '</button>';
    }).join('') + '</div>';
    $('pn-lab').innerHTML = h;
  };
  U.wireLab = function () {
    $('pn-lab').addEventListener('click', function (e) {
      var t = e.target.closest('button');
      if (!t || t.disabled) return;
      var s = U.me();
      if (t.dataset.hatch) {
        var kind = t.dataset.hatch, c = H.canHatch(s, kind);
        if (!c.ok) { U.toast(c.why); return; }
        if (c.pen) { U.sel = { pen: kind }; U.renderPark(); U.jump('park', 'Place the ' + H.BEAST[kind].name + ' pen'); return; }
        U.act(function () { return H.hatch(s, kind); });
        if (root.HatchFx) HatchFx.hatch(kind);
        return;
      }
      if (t.id === 'lb-done') { U.act(function () { H.endHatch(s); return true; }); U.flash(''); U.jump('dice'); return; }
      if (t.dataset.swap) { var k = t.dataset.swap; U.act(function () { return H.swap(s, k); }); }
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
