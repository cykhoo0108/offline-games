// Pip Atlas UI, part 6: the Host phone. It flips the cards for the table and shows the goals; it draws nothing.
// Every Player phone with the same code and map goes through the same cards, so the table just keeps pace.
(function (root) {
  'use strict';
  var U = root.AtlasUI, A = U.A, Art = U.Art, D = A.D, $ = U.$, I = Art.ICON;

  U.renderHost = function () {
    var G = U.G, id = A.card(G), S = A.season(G);
    U.show('v-host');
    $('h-status').innerHTML = U.status(G, null);
    $('h-code').textContent = G.code;
    $('h-mapname').textContent = G.map + ' \u00b7 ' + D.MAPS[G.map].name;
    $('h-goals').innerHTML = U.goals(G);
    var box = $('h-card'), next = $('h-next');
    if (G.phase === 'season') {
      var nx = D.SEASONS[G.si + 1];
      box.innerHTML = '<div class="banner"><span class="leaf l">' + I.leaf + '</span><span class="leaf r">' + I.leaf + '</span><h2>' + S.name + ' ends</h2><p>Everyone: score goals ' + S.goals[0] + ' + ' + S.goals[1] + ' on your phone.</p></div>';
      next.textContent = nx ? 'Start ' + nx.name : 'End the game';
    } else {
      var c = A.CARD[id];
      box.innerHTML = '<p class="lbl">' + S.name + ' &middot; card ' + (G.k + 1) + '</p>' + U.cardHTML(id, 110) +
        (c.mole ? '<p class="hsay"><b>' + c.name + '!</b> Every phone digs the moles in for you: ' + c.say + '.</p>'
          : '<p class="hsay">Draw it as ' + c.lands.split('').map(function (t) { return '<b>' + D.LANDS[t].name + '</b>'; }).join(' or ') + '.' + (c.coin ? ' It pays 1 coin.' : '') + ' No room: 1 square of any land.</p>');
      next.textContent = 'Flip next card';
    }
    $('h-back').disabled = !A.canUndo(G);
    U.say(G.phase === 'season' ? S.name + ' ends' : 'Card: ' + A.CARD[id].name);
  };
  U.wireHost = function () {
    $('h-next').addEventListener('click', function () {
      var G = U.G;
      if (G.phase === 'season') { A.seasonOk(G); if (G.phase === 'over') { U.save(); U.renderHostEnd(); return; } }
      else if (G.phase === 'mole') A.moleOk(G);
      else A.hostNext(G);
      U.save(); U.renderHost();
      if (U.fxFlip) U.fxFlip($('h-card').querySelector('.card'));
    });
    $('h-back').addEventListener('click', function () { if (A.undo(U.G)) { U.save(); U.renderHost(); } });
  };
  // A host's game ends with no score of its own.
  U.renderHostEnd = function () {
    var G = U.G;
    if (!G.recorded) { G.recorded = true; U.save(); }
    U.show('v-final');
    $('f-top').innerHTML = I.trophy + '<h2>The atlas is done</h2><p class="target">Everyone: read out your total. The most stars wins.</p>';
    $('f-boxes').innerHTML = ''; $('f-split').innerHTML = ''; $('f-hint').textContent = 'Code ' + G.code + ' \u00b7 ' + D.MAPS[G.map].name;
  };
})(typeof window !== 'undefined' ? window : globalThis);
