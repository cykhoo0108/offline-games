// Pip Rails UI, part 6b: Solo progress on the world chooser (offline-apps-design/rails-progress), Solo only.
// Each world card gets a block: Quests as 8 segments and n/8, the best Solo score of map A (Day) and B (Night) with its
// band (6 pips, one a band, the map's own bands), Solo games on the world, and a gold crown once all 8 quests are done.
// The Day / Night buttons show that map's best. Numbers from R.worldProgress (logic/progress.js); a finished Solo game
// is added by U.soloRecord (ui/sheet.js). The Solo quests button still opens the list.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, $ = U.$;
  U.SKEY = 'og.piprails.solo.v1';
  U.soloRec = function () { return R.soloRec(U.get(U.SKEY)); };
  // a finished Solo game on map id: kept a map (games and best)
  U.soloRecord = function (id, total) { var r = U.soloRec(); R.soloAdd(r, id, total); U.put(U.SKEY, r); };
  var CROWN = '<svg class="wcrown" viewBox="0 0 40 30" aria-hidden="true"><path d="M3 26 L6 8 L14 17 L20 4 L26 17 L34 8 L37 26 Z" fill="#f0c060" stroke="#7a5600" stroke-width="2" stroke-linejoin="round"/><circle cx="20" cy="20" r="2.6" fill="#a33a2f"/></svg>';
  function bar(n, of, cls) { var s = '<span class="' + cls + '" aria-hidden="true">'; for (var i = 0; i < of; i++) s += i < n ? '<i class="on"></i>' : '<i></i>'; return s + '</span>'; }
  function mapRow(sd, m) {
    return '<span class="tl">' + sd + ' &middot; ' + U.SIDE_INFO[sd][0] + '</span><span class="bd">' + bar(m.band ? m.band.i + 1 : 0, 6, 'pips' + (sd === 'B' ? ' n' : '')) +
      '<span class="wbn">' + (m.band ? m.band.name : 'No score yet') + '</span></span><span class="tc" data-best="' + sd + '">' + (m.band ? m.best : '&ndash;') + '</span>';
  }
  U.progressHTML = function (P) {
    var q = P.quests;
    return CROWN.replace('class="wcrown"', 'class="wcrown"' + (P.all ? '' : ' hidden')) +
      '<span class="wp-h">' + (P.all ? '<span class="wall">All quests done</span>' : 'Solo progress') + (P.old ? '' : '<span class="gm">' + P.games + (P.games === 1 ? ' game' : ' games') + '</span>') + '</span>' +
      '<span class="wp-g"><span class="tl">Quests</span>' + bar(q[0], q[1], 'qseg') + '<span class="tc qc' + (P.all ? ' full' : '') + '">' + q[0] + '/' + q[1] + '</span>' +
      mapRow('A', P.maps.A) + mapRow('B', P.maps.B) + '</span>' +
      (P.old ? '<span class="wp-n">Best scores and games count from now on.</span>' : '');
  };
  U.progressWords = function (P) {
    function m(sd) { var x = P.maps[sd]; return 'Map ' + sd + ', ' + U.SIDE_INFO[sd][0] + ': ' + (x.band ? 'best ' + x.best + ', ' + x.band.name : 'no score yet') + '.'; }
    return 'Solo: quests ' + P.quests[0] + ' of ' + P.quests[1] + ' done' + (P.all ? ', all done' : '') + '. ' + m('A') + ' ' + m('B') +
      (P.old ? '' : ' ' + P.games + (P.games === 1 ? ' Solo game.' : ' Solo games.'));
  };
  // The world cards and the Day / Night buttons; solo false hides it all (quests and bests are a Solo thing).
  U.paintProgress = function (solo) {
    var qr = U.questRec(), sr = U.soloRec();
    Array.prototype.forEach.call(document.querySelectorAll('#maps [data-map]'), function (b) {
      var w = b.getAttribute('data-map'), el = b.querySelector('.wprog'), card = b.closest('.wcard'), P = R.worldProgress(qr, sr, w);
      if (!el) return;
      if (!b.hasAttribute('data-label')) b.setAttribute('data-label', b.getAttribute('aria-label'));
      el.hidden = !solo;
      if (solo) el.innerHTML = U.progressHTML(P);
      card.classList.toggle('qall', solo && P.all);
      b.setAttribute('aria-label', b.getAttribute('data-label') + (solo ? ' ' + U.progressWords(P) : ''));
    });
    var qb = $('b-quests'); if (qb) qb.hidden = !solo;
    U.paintSideBest(solo, U.carMapId ? U.carMapId() : R.worldOf(R.MAP_ID));
  };
  U.paintSideBest = function (solo, world) {
    var P = R.worldProgress(U.questRec(), U.soloRec(), world);
    Array.prototype.forEach.call(document.querySelectorAll('#side-pick [data-side]'), function (b) {
      var sd = b.getAttribute('data-side'), m = P.maps[sd], best = b.querySelector('.sbest'), desc = b.querySelector('.sdesc');
      if (!best) return;
      if (!b.hasAttribute('data-label')) b.setAttribute('data-label', b.getAttribute('aria-label'));
      best.hidden = !solo; desc.hidden = solo;
      best.innerHTML = m.band ? 'Best <em>' + m.best + '</em>' : 'No score yet';
      b.setAttribute('aria-label', b.getAttribute('data-label') + (solo ? (m.band ? ' Best Solo score ' + m.best + ', ' + m.band.name + '.' : ' No Solo score yet.') : ''));
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
