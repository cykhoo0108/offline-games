// Pip Rows screens, part 5: at a table, the Host only phone, and the pieces the table screens share (the code
// card, whose roll, lock chips, rolls so far). Rules: piprows-table.js. Every phone with the code shows the same dice.
(function (root) {
  'use strict';
  var R = root.PipRows, PT = root.PipRowsTable, U = root.PipRowsUI, $ = U.$;

  // The code card. names: the table (host) or null (a player: seat n of size). on: the roller's seat.
  U.tCard = function (code, names, size, on, me, slim) {
    var h = '<span class="code" aria-label="Code ' + code + '">' + code + '</span>';
    if (!names) return h + '<span class="join-l">Seat ' + (me + 1) + ' of ' + size + '</span>';
    h += '<span class="join-l">Join with this code \u00b7 ' + names.length + ' players</span><span class="seats">';
    names.forEach(function (n, i) {
      h += '<span class="' + (i === on ? 'on' : '') + '"><b>' + (i + 1) + '</b>' + U.esc(n) + (i === me ? ' (you)' : '') + '</span>';
    });
    return h + '</span>';
  };
  // PR-01: the check word players type to see this turn's dice ('' on an old save: nothing shown).
  U.tWord = function (X, n) {
    var w = PT.wordAt(X, n);
    return w ? '<span class="cap">Check word</span><b lang="en">' + w.toUpperCase() + '</b><small>Players type it to see the roll.</small>' : '';
  };
  // Whose roll: a name (host) or a seat; "Your roll" on the roller's own phone.
  U.tWho = function (n, names, size, me) {
    var a = PT.roller(n, size), mine = a === me;
    return { mine: mine, html: '<span class="tn">Turn ' + (n + 1) + '</span><span class="who">' + (mine ? 'Your roll' : U.esc(names ? names[a] : 'Seat ' + (a + 1)) + ' rolls') + '</span>' };
  };
  // Lock chips. own: rows this sheet locked itself (shown on, not tappable).
  U.tChips = function (locked, own) {
    var h = '';
    R.ROWS.forEach(function (row, r) {
      var o = own && own[r];
      h += '<button type="button" class="lchip ' + row.k + (o ? ' own' : '') + '" data-lk="' + r + '" aria-pressed="' + !!locked[r] + '"' + (o ? ' aria-disabled="true"' : '') +
        ' aria-label="' + row.name + (locked[r] ? ' locked' + (o ? ' by you' : '') : ' not locked') + '">' + U.LOCK + row.name + '</button>';
    });
    return h;
  };
  // X: the host game or a Host + Play sheet (its dice need the salt, PR-01).
  U.tHist = function (X, n, size, names, max) {
    var h = '<p class="cap">Rolls</p>';
    for (var k = n, j = 0; k >= 0 && j < (max || 8); k--, j++) {
      var d = PT.diceAt(X, k), a = PT.roller(k, size);
      h += '<span class="r' + (j === 0 ? ' now' : '') + '" aria-label="Turn ' + (k + 1) + ': white ' + (d[0] + d[1]) + '">T' + (k + 1) + '<b>' + (d[0] + d[1]) + '</b>' + U.esc(names ? names[a] : 'Seat ' + (a + 1)) + '</span>';
    }
    return h;
  };
  U.tumble = function (el) {
    if (!(root.FX && root.FX.on() && !root.FX.reduced())) return;
    el.classList.remove('rolling'); void el.offsetWidth; el.classList.add('rolling');
    setTimeout(function () { el.classList.remove('rolling'); }, 700);
  };

  U.host = function () {
    var H = U.S.T, d = PT.hostDice(H), n = H.names.length;
    U.show('v-host');
    $('bar-end').textContent = H.shown ? 'Turn ' + (H.n + 1) : 'Host';
    $('h-card').innerHTML = U.tCard(H.code, H.names, n, H.shown ? PT.roller(H.n, n) : -1, -1);
    if (H.shown) { var w = U.tWho(H.n, H.names, n, -1); $('h-turn').innerHTML = w.html; }
    else $('h-turn').innerHTML = '<span class="who">' + U.esc(H.names[0]) + ' rolls first</span>';
    $('h-tray').innerHTML = U.tray(d, H.locked, null);
    $('h-sum').innerHTML = d ? 'White ' + d[0] + ' + ' + d[1] + ' =<b>' + (d[0] + d[1]) + '</b><small>Everyone may cross a ' + (d[0] + d[1]) + '. ' + U.esc(H.names[PT.roller(H.n, n)]) + ' may add one white + one colour too.</small>'
      : 'Players: pick Player, type <b>' + H.code + '</b>, ' + n + ' players and your seat. Each roll shows a check word: say it out loud.';
    $('h-ckw').innerHTML = H.shown && !H.over ? U.tWord(H, H.n) : '';
    $('h-ckw').hidden = !$('h-ckw').innerHTML;
    $('h-hist').innerHTML = H.shown ? U.tHist(H, H.n, n, H.names) : '';
    $('h-hist').hidden = !H.shown;
    $('h-locks').innerHTML = U.tChips(H.locked, null);
    var end = $('h-end');
    end.hidden = !H.over;
    if (H.over) {
      end.innerHTML = '<h2>Game over</h2><p>' + (H.why === 'locks' ? R.ROWS.filter(function (row, r) { return H.locked[r]; }).map(function (row) { return row.name; }).join(' and ') + ' locked' : 'A 4th miss') +
        '</p><p>Everyone: read out your total. The most points wins.</p>';
    }
    $('h-next').textContent = H.over ? 'Not over yet' : H.shown ? 'Next roll' : 'Roll';
    $('h-back').disabled = H.over || !H.shown;
    $('h-over').disabled = H.over;
    $('h-sure').hidden = true;
  };
  function act(fn) { if (fn(U.S.T)) { U.save(); U.host(); return true; } return false; }

  $('h-next').addEventListener('click', function () {
    var H = U.S.T;
    if (H.over) { act(PT.hostResume); return; }
    if (act(PT.hostNext)) U.tumble($('h-tray'));
  });
  $('h-back').addEventListener('click', function () { act(PT.hostBack); });
  $('h-locks').addEventListener('click', function (e) {
    var b = e.target.closest('[data-lk]');
    if (!b) return;
    var r = +b.dataset.lk;
    act(function (H) { return PT.hostLock(H, r); });
    var nb = $('h-locks').querySelector('[data-lk="' + r + '"]');
    if (nb) nb.focus();
    U.toast(R.ROWS[r].name + (U.S.T.locked[r] ? ' locked' : ' open again'));
  });
  $('h-over').addEventListener('click', function () { $('h-sure').hidden = false; $('h-sure-n').focus(); });
  $('h-sure-n').addEventListener('click', function () { $('h-sure').hidden = true; });
  $('h-sure-y').addEventListener('click', function () { act(PT.hostEnd); });
  $('h-new').addEventListener('click', function () { U.setup(); });
})(typeof window !== 'undefined' ? window : globalThis);
