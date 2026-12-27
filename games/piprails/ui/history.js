// Pip Rails UI: the card history (v1.222.0) and the Simpang cue. Every phone can look back at the cards of this round
// and the rounds before, in order (R.history): a row under the card (Player, Flip + play, Solo) that opens the whole
// history, and on a Host only phone a big strip under Flip (the newest card biggest). A Simpang gets a banner that
// says what to do, and the map marks each stop of the line a stretch may leave from (U.forkStops, drawn by U.drawMap).
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, A = U.A, $ = U.$;

  function label(id) { return (R.card(id).kind === 'express' ? 'Express ' : 'Local ') + R.cardName(id); }
  function mini(id, cls, n) {
    return '<span class="hc' + (cls ? ' ' + cls : '') + (R.card(id).t === 'branch' ? ' fk' : '') + '" role="listitem" aria-label="' + (n ? n + ': ' : '') + U.esc(label(id)) + '">' + A.cardSvg(R.card(id), 'cardart') + (n ? '<i aria-hidden="true">' + n + '</i>' : '') + '</span>';
  }
  function rounds(X) { return R.history(X); }

  // The row on the play screen: this round's cards so far in order (the newest ringed), and All rounds.
  U.histRowHTML = function (X) {
    var hs = rounds(X), now = hs[hs.length - 1] || [], r = hs.length;
    var cards = now.length ? now.map(function (id, i) { return mini(id, i === now.length - 1 ? 'now' : '', 0); }).join('') : '<span class="none">No card yet</span>';
    return '<span class="hl">Round ' + r + '</span><span class="hcs" role="list" aria-label="Cards this round, in order">' + cards + '</span><span class="all">History</span>';
  };
  U.histRowLabel = function (X) {
    var hs = rounds(X), now = hs[hs.length - 1] || [];
    return 'Card history. This round: ' + (now.length ? now.map(label).join(', ') : 'no card yet') + '. Open the history of every round';
  };

  // The whole history, a round a row (the newest round first).
  function listHTML(X) {
    var hs = rounds(X), out = '';
    for (var r = hs.length - 1; r >= 0; r--) {
      var L = hs[r], now = r === hs.length - 1 && !(Array.isArray(X.deck) ? X.over : X.phase === 'over');
      out += '<div class="hround' + (now ? ' cur' : '') + '"><p class="hrh"><b>Round ' + (r + 1) + '</b>' + (now ? ' &middot; now' : '') + ' <span>' + L.length + ' card' + (L.length === 1 ? '' : 's') + '</span></p>' +
        '<div class="hcs" role="list" aria-label="Round ' + (r + 1) + ' cards, in order">' + (L.length ? L.map(function (id, i) { return mini(id, now && i === L.length - 1 ? 'now' : '', i + 1); }).join('') : '<span class="none">No card yet</span>') + '</div></div>';
    }
    return out || '<p class="none">No card yet.</p>';
  }
  U.openHistory = function () {
    var G = U.G;
    if (!G) return;
    $('hist-list').innerHTML = listHTML(G.sheet || G.host);
    U.open('hist');
  };

  // Host only: the cards so far in order under Flip, the newest biggest; the rounds before in a small row each.
  U.hostHistHTML = function (H) {
    var hs = rounds(H), out = '';
    var now = H.over ? null : hs[hs.length - 1];
    if (now) {
      out += '<h3>Cards so far, in order <span>Round ' + hs.length + '</span></h3><div class="hcs big" role="list" aria-label="Cards this round, in order">' +
        (now.length ? now.map(function (id, i) { return mini(id, i === now.length - 1 ? 'now' : '', i + 1); }).join('') : '<span class="none">No card yet. Flip the first one.</span>') + '</div>';
    }
    var past = now ? hs.slice(0, -1) : hs;
    for (var r = past.length - 1; r >= 0; r--) {
      out += '<div class="hold"><b>Round ' + (r + 1) + '</b><span class="hcs" role="list" aria-label="Round ' + (r + 1) + ' cards, in order">' + past[r].map(function (id) { return mini(id, '', 0); }).join('') + '</span></div>';
    }
    return out;
  };

  // The Simpang banner. where: 'host' (Host only: tell the table), 'wait' (a Player tapped it: tap the next card),
  // 'play' (this card's stretch may leave from any stop of the line).
  U.forkHTML = function (where) {
    var nm = U.esc(R.DATA.switchName), art = A.cardSvg(R.card('Ls'), 'cardart');
    var say = where === 'host' ? 'Everyone: this stretch may leave from <b>any stop</b> of your line.'
      : where === 'wait' ? 'Tap the next card. It may leave from <b>any stop</b> of your line.'
        : where === 'flip' ? 'Flip the next card. Its stretch may leave from <b>any stop</b> of your line.'
          : 'Leave from <b>any stop</b> of your line: the ones with a <b class="yb">Y</b>.';
    return '<span class="fart" aria-hidden="true">' + art + '</span><span class="ftx"><b class="fname">' + nm + '!</b> ' + say + '</span>';
  };
  // The stops a Simpang stretch may leave from: those with a move for this card (or, before the card, every stop of the line).
  U.forkStops = function (S, ms) {
    if (!S || !S.branch || S.phase !== 'play') return [];
    var out = [], seen = {};
    (S.card ? ms.map(function (m) { return m.from; }) : R.lineStops(S, S.round)).forEach(function (s) { if (!seen[s]) { seen[s] = 1; out.push(s); } });
    return out;
  };

  U.wireHistory = function () {
    $('p-hist').addEventListener('click', U.openHistory);
    $('hist-x').addEventListener('click', function () { U.close('hist'); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
