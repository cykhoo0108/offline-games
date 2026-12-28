// Pip Hatchery UI, part 6: the Crew panel. 3 Home Keepers, the 3 dealt Keepers and the 3 Big Builds, each with
// coin boxes: tap to pay a coin in. Hired ones show their power; a finished Big Build waits to be placed on Park.
(function (root) {
  'use strict';
  var U = root.HatchUI, H = U.H, Art = U.Art, D = H.D, $ = U.$;

  function boxes(s, id) {
    var n = H.costOf(id), paid = s.pay[id] || 0, h = '';
    for (var i = 0; i < n; i++) h += '<u class="' + (i < paid ? 'on' : '') + '"></u>';
    return '<span class="cbx" aria-hidden="true">' + h + '</span>';
  }
  function nowText(g) { var t = U.goodsText(g); return t ? 'Now: ' + t : ''; }
  function row(s, id, kind) {
    var K = H.KEEPER[id] || H.BUILD[id], done = s.hired[id] || s.built[id], can = H.canPay(s, id), paid = s.pay[id] || 0;
    var placed = H.BUILD[id] && H.placedBuild(s, id), waits = H.BUILD[id] && s.built[id] && !placed && s.place.indexOf('build:' + id) >= 0;
    var state = done ? (H.BUILD[id] ? (placed ? 'Built' : waits ? 'Place it on Park' : 'No room: no points') : 'Hired') : paid + ' of ' + K.cost;
    var art = kind === 'build' ? Art.shapeMini(K.shape, 22) : Art.keeper(id, 30);
    var pts = kind === 'home' ? '2 pts' : kind === 'keeper' ? '3 pts' : K.text;
    return '<button type="button" class="crow k-' + kind + (done ? ' done' : '') + '" data-pay="' + id + '"' + (can ? '' : ' aria-disabled="true"') +
      ' aria-label="' + U.esc(K.name + ', ' + state + '. ' + (K.text || '') + '. ' + nowText(K.now) + (can ? '. Tap to pay 1 coin' : '')) + '">' +
      '<span class="cart">' + art + '</span><span class="ctext"><b>' + U.esc(K.name) + '</b><small>' + U.esc(kind === 'build' ? nowText(K.now) : (K.text + ' each park day')) + '</small></span>' +
      '<span class="cside">' + (done ? '<em>' + state + '</em>' : boxes(s, id)) + '<small>' + U.esc(pts) + '</small></span></button>';
  }
  U.renderCrew = function () {
    var s = U.me(), h = '<h2 class="ph-h">Crew <small>' + Art.ic('C', 14) + ' ' + s.C + ' to pay</small></h2>';
    h += '<h3 class="sub-h">Home Keepers <small>3 coins, 2 pts</small></h3><div class="homes">' + H.HOME_IDS.map(function (id) { return row(s, id, 'home'); }).join('') + '</div>';
    h += '<h3 class="sub-h">Keepers <small>3 pts each</small></h3>' + s.keepers.map(function (id) { return row(s, id, 'keeper'); }).join('');
    if (s.builds.length) h += '<h3 class="sub-h">Big Builds</h3>' + s.builds.map(function (id) { return row(s, id, 'build'); }).join('');
    else h += '<p class="note">Starter park: no Big Builds this game.</p>';
    h += '<p class="note">Pay a coin at a time. Coins and spare paths: 5 kept at the end of a round.</p>';
    $('pn-crew').innerHTML = h;
  };
  U.wireCrew = function () {
    $('pn-crew').addEventListener('click', function (e) {
      var t = e.target.closest('[data-pay]');
      if (!t) return;
      var s = U.me(), id = t.dataset.pay;
      if (!U.G || U.G.phase === 'draft') { U.toast('Pay after the draft.'); return; }
      if (!H.canPay(s, id)) { U.toast(s.hired[id] || s.built[id] ? 'Done already.' : 'No coins to pay.'); return; }
      U.act(function () { return H.pay(s, id); });
      if (s.hired[id] || s.built[id]) { if (root.HatchFx) HatchFx.hire(); U.say((H.KEEPER[id] || H.BUILD[id]).name + (s.hired[id] ? ' hired' : ' finished')); }
      if (s.built[id] && s.place.length) U.jump('park', 'Place: ' + H.nameOf(s.place[0]));
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
