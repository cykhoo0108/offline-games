// Pip Rows screens, part 2: the setup screen (Solo vs computer or Pass the phone, bots and skill, names), Daily,
// Enter a code, How to play, and U.begin, which starts a game.
(function (root) {
  'use strict';
  var R = root.PipRows, U = root.PipRowsUI, $ = U.$, doc = root.document;
  var cfg = U.settings();
  var howFrom = 'v-setup';

  function paint() {
    ['solo', 'pass'].forEach(function (m) {
      $('m-' + m).classList.toggle('picked', cfg.mode === m);
      $('pick-' + m).setAttribute('aria-pressed', String(cfg.mode === m));
    });
    Array.prototype.forEach.call(doc.querySelectorAll('#v-setup [data-k]'), function (b) {
      b.setAttribute('aria-pressed', String(String(cfg[b.dataset.k]) === b.dataset.v));
    });
    var h = '';
    cfg.names.forEach(function (n, i) {
      h += '<span class="nm"><label class="sr-only" for="nm' + i + '">Player ' + (i + 1) + ' name</label><input id="nm' + i + '" data-nm="' + i + '" maxlength="14" value="' + U.esc(n) + '">' +
        (cfg.names.length > 2 ? '<button type="button" class="btn rm" data-rm="' + i + '" aria-label="Remove ' + U.esc(n) + '">\u00d7</button>' : '') + '</span>';
    });
    if (cfg.names.length < 5) h += '<button type="button" class="btn add" id="add">+ Add</button>';
    $('names').innerHTML = h;
    var now = new Date();
    $('daily-d').textContent = now.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][now.getMonth()];
    $('seed-note').textContent = 'Daily code ' + R.dailyCode(now) + ' · Same code, same dice';
  }
  function store() { U.saveSettings(cfg); }

  $('v-setup').addEventListener('click', function (e) {
    var t = e.target.closest('button, section.mode');
    if (!t) return;
    if (t.dataset.k) { cfg[t.dataset.k] = t.dataset.k === 'bots' ? +t.dataset.v : t.dataset.v; cfg.mode = 'solo'; store(); paint(); return; }
    if (t.id === 'add') { cfg.names.push('Player ' + (cfg.names.length + 1)); cfg.mode = 'pass'; store(); paint(); var ins = doc.querySelectorAll('#names input'); ins[ins.length - 1].select(); return; }
    if (t.dataset.rm) { cfg.names.splice(+t.dataset.rm, 1); store(); paint(); return; }
    if (t.id === 'pick-solo' || t.id === 'pick-pass') { cfg.mode = t.id === 'pick-solo' ? 'solo' : 'pass'; store(); paint(); return; }
    if (t.classList.contains('mode') && cfg.mode !== t.dataset.mode) { cfg.mode = t.dataset.mode; store(); paint(); }
  });
  $('names').addEventListener('input', function (e) {
    var i = e.target.dataset.nm;
    if (i == null) return;
    cfg.names[+i] = e.target.value.slice(0, 14);
    cfg.mode = 'pass';
    $('m-pass').classList.add('picked'); $('m-solo').classList.remove('picked');
    $('pick-pass').setAttribute('aria-pressed', 'true'); $('pick-solo').setAttribute('aria-pressed', 'false');
    store();
  });

  // Start a game: code (null: a random one), daily: today's key when it is the daily.
  U.begin = function (code, daily) {
    var players;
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
  U.setup = function () { cfg = U.settings(); paint(); U.show('v-setup'); $('bar-end').textContent = ''; };
  U.cfg = function () { return cfg; };

  $('start').addEventListener('click', function () { U.begin(null, null); });
  // Today's daily, vs the bots (a saved daily of today that is not over goes on).
  U.daily = function () {
    var now = new Date(), S = U.S;
    if (S && S.daily === R.dateKey(now) && !S.G.over) { U.play(); return; }
    if (cfg.mode === 'pass') { cfg.mode = 'solo'; store(); }
    U.begin(R.dailyCode(now), R.dateKey(now));
  };
  $('daily').addEventListener('click', function () { U.daily(); });
  function how(from) { howFrom = from; U.show('v-how'); $('how-back').focus(); }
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
