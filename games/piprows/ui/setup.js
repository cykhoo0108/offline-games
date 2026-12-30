// Pip Rows screens, part 2: the setup screen (the At a table / Vs computer / Pass phone switch, bots and skill, names), Daily,
// Enter a code, How to play, and U.begin, which starts a game.
(function (root) {
  'use strict';
  var R = root.PipRows, U = root.PipRowsUI, $ = U.$, doc = root.document;
  var cfg = U.settings();
  var howFrom = 'v-setup';

  var HINT = { host: 'This phone shows the code, whose roll and the dice. Type the table in seat order.',
    hostplay: 'This phone shows the dice and plays seat 1. Type the table in seat order.',
    player: 'Type the code on the host phone, then pick the table size and your seat.' };
  function nameBox() { return cfg.mode === 'table' && cfg.phone !== 'player' ? 't-names' : 'names'; }
  function paint() {
    ['table', 'solo', 'pass'].forEach(function (m) {
      $('m-' + m).classList.toggle('picked', cfg.mode === m);
      $('m-' + m).hidden = cfg.mode !== m;   // v1.251.x: the switch on top picks one; only its box shows
      $('pick-' + m).setAttribute('aria-pressed', String(cfg.mode === m));
    });
    Array.prototype.forEach.call(doc.querySelectorAll('#v-setup [data-k]'), function (b) {
      b.setAttribute('aria-pressed', String(String(cfg[b.dataset.k]) === b.dataset.v));
    });
    Array.prototype.forEach.call(doc.querySelectorAll('#v-setup [data-ph]'), function (b) {
      b.setAttribute('aria-pressed', String(cfg.mode === 'table' && cfg.phone === b.dataset.ph));
    });
    $('ph-hint').textContent = HINT[cfg.phone];
    $('t-join').hidden = cfg.phone !== 'player';
    $('t-names').hidden = cfg.phone === 'player';
    if (doc.activeElement !== $('t-code')) $('t-code').value = cfg.code;
    var st = '';
    for (var k = 1; k <= cfg.size; k++) st += '<button class="btn" type="button" data-k="seat" data-v="' + k + '" aria-pressed="' + (cfg.seat === k) + '">' + k + '</button>';
    $('t-seats').innerHTML = st;
    $('start').textContent = cfg.mode !== 'table' ? 'Start' : cfg.phone === 'player' ? 'Join the table' : 'Start hosting';
    var h = '';
    cfg.names.forEach(function (n, i) {
      h += '<span class="nm"><label class="sr-only" for="nm' + i + '">Player ' + (i + 1) + ' name</label><input id="nm' + i + '" data-nm="' + i + '" maxlength="14" value="' + U.esc(n) + '">' +
        (cfg.names.length > 2 ? '<button type="button" class="btn rm" data-rm="' + i + '" aria-label="Remove ' + U.esc(n) + '">\u00d7</button>' : '') + '</span>';
    });
    if (cfg.names.length < 5) h += '<button type="button" class="btn add" id="add">+ Add</button>';
    $(nameBox() === 'names' ? 't-names' : 'names').innerHTML = '';
    $(nameBox()).innerHTML = h;
    var now = new Date();
    $('daily-d').textContent = now.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][now.getMonth()];
    $('seed-note').textContent = 'Daily code ' + R.dailyCode(now) + ' · Same code, same dice';
  }
  function store() { U.saveSettings(cfg); }

  $('v-setup').addEventListener('click', function (e) {
    var t = e.target.closest('button, section.mode');
    if (!t) return;
    var sec = t.closest('section.mode'), inMode = sec ? sec.dataset.mode : null;
    if (t.dataset.k) {
      var num = ['bots', 'size', 'seat'].indexOf(t.dataset.k) >= 0;
      cfg[t.dataset.k] = num ? +t.dataset.v : t.dataset.v;
      if (t.dataset.k === 'size' && cfg.seat > cfg.size) cfg.seat = cfg.size;
      cfg.mode = inMode; store(); paint(); return;
    }
    if (t.dataset.ph) { cfg.mode = 'table'; cfg.phone = t.dataset.ph; store(); paint(); return; }
    if (t.id === 'add') { cfg.names.push('Player ' + (cfg.names.length + 1)); cfg.mode = inMode; store(); paint(); var ins = doc.querySelectorAll('#' + nameBox() + ' input'); ins[ins.length - 1].select(); return; }
    if (t.dataset.rm) { cfg.names.splice(+t.dataset.rm, 1); store(); paint(); return; }
    if (/^pick-/.test(t.id)) { cfg.mode = t.id.slice(5); store(); paint(); return; }
    if (t.classList.contains('mode') && cfg.mode !== t.dataset.mode) { cfg.mode = t.dataset.mode; store(); paint(); }
  });
  function nameIn(e) {
    var i = e.target.dataset.nm;
    if (i == null) return;
    cfg.names[+i] = e.target.value.slice(0, 14);
    var m = e.currentTarget.id === 'names' ? 'pass' : 'table';
    if (cfg.mode !== m) { cfg.mode = m; paint(); e.target.focus(); }
    store();
  }
  $('names').addEventListener('input', nameIn);
  $('t-names').addEventListener('input', nameIn);
  $('t-code').addEventListener('input', function () {
    cfg.code = $('t-code').value.slice(0, 10); $('t-err').textContent = '';
    if (cfg.mode !== 'table') { cfg.mode = 'table'; paint(); $('t-code').focus(); }
    store();
  });

  // Start a game: code (null: a random one), daily: today's key when it is the daily.
  U.begin = function (code, daily) {
    var players;
    if (cfg.mode === 'table') { beginTable(code); return; }
    if (cfg.mode === 'pass') {
      players = cfg.names.map(function (n, i) { n = String(n || '').trim(); return { name: n || 'Player ' + (i + 1) }; });
    } else {
      players = [{ name: 'You' }];
      for (var i = 1; i <= cfg.bots; i++) players.push({ name: cfg.bots === 1 ? 'Pip bot' : 'Bot ' + i, bot: cfg.skill });
    }
    var G = R.newGame(code || R.randomCode(), players);
    U.S = { G: G, mode: cfg.mode, skill: cfg.mode === 'solo' ? cfg.skill : null, daily: daily || null, undo: [], ux: -1, holder: 0, view: 0, rec: false, last: '' };
    U.save();
    U.play();
  };
  // At a table: Host only, Host + Play (a new code), or Player (the host's code, size and seat).
  function beginTable(code) {
    var PT = root.PipRowsTable, names = cfg.names.map(function (n, i) { n = String(n || '').trim(); return n || 'Player ' + (i + 1); });
    var c = code ? R.parseCode(code) : null;
    if (cfg.phone === 'player') {
      c = c || R.parseCode(cfg.code);
      if (!c) { $('t-err').textContent = 'Type the code on the host phone, like R-40718.'; $('t-code').focus(); return; }
      U.S = { mode: 'player', T: PT.newTable(c.code, { size: cfg.size, seat: cfg.seat - 1 }), undo: [], rec: false, last: '' };
    } else if (cfg.phone === 'hostplay') {
      U.S = { mode: 'hostplay', T: PT.newTable(c ? c.code : R.randomCode(), { names: names, seat: 0 }), undo: [], rec: false, last: '' };
    } else {
      U.S = { mode: 'host', T: PT.newHost(c ? c.code : R.randomCode(), names), undo: [], rec: false, last: '' };
    }
    U.save();
    U.openTable();
  }
  U.setup = function () { cfg = U.settings(); paint(); U.show('v-setup'); $('bar-end').textContent = ''; $('cont').hidden = !U.live(); };
  U.cfg = function () { return cfg; };

  $('start').addEventListener('click', function () { U.begin(null, null); });
  $('cont').addEventListener('click', function () { if (!U.live()) return; if (U.TABLE.indexOf(U.S.mode) >= 0) U.openTable(); else U.play(); });
  // Today's daily, vs the bots (a saved daily of today that is not over goes on).
  U.daily = function () {
    var now = new Date(), S = U.S;
    if (S && S.daily === R.dateKey(now) && !S.G.over) { U.play(); return; }
    if (cfg.mode !== 'solo') { cfg.mode = 'solo'; store(); }
    U.begin(R.dailyCode(now), R.dateKey(now));
  };
  $('daily').addEventListener('click', function () { U.daily(); });
  function how(from) { howFrom = from; U.show('v-how'); $('how-back').focus(); }
  U.how = how;
  $('how-b').addEventListener('click', function () { how('v-setup'); });
  $('how-p').addEventListener('click', function () { how('v-play'); });
  $('how-back').addEventListener('click', function () { U.show(howFrom); });

  // Enter a code
  $('enter').addEventListener('click', function () {
    $('code-err').textContent = ''; $('code-in').value = '';
    $('code-ov').classList.add('show'); $('code-in').focus();
  });
  $('code-x').addEventListener('click', function () { $('code-ov').classList.remove('show'); });
  $('code-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var c = R.parseCode($('code-in').value);
    if (!c) { $('code-err').textContent = 'A code looks like R-40718.'; return; }
    $('code-ov').classList.remove('show');
    U.begin(c.code, null);
  });
})(typeof window !== 'undefined' ? window : globalThis);
