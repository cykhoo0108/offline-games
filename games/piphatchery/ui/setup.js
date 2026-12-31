// Pip Hatchery UI, part 9: home, the setup (This phone is: Solo, Pass the phone, Host + Play, Host only, Player;
// names, table size and seat, map, code), Today's park, the solo goals, the Hand the phone screen.
(function (root) {
  'use strict';
  var U = root.HatchUI, H = U.H, Art = U.Art, D = H.D, $ = U.$;
  var st = { daily: false, code: null };
  var HINT = {
    solo: 'Just you and Pip. Pip blocks 2 dice and 2 jobs each round. Beat the target.',
    pass: 'One phone, 2 to 4 keepers. Draft in turn, then each plays their sheet.',
    hostplay: 'This phone lies in the middle and shows the dice. Everyone taps their pick here. You play seat 1 on it too.',
    host: 'This phone lies in the middle and shows the dice. Everyone taps their pick here.',
    player: 'Type the code on the host phone, the table size and your seat. Tap the dice you took.'
  };

  U.home = function () {
    ['menu', 'ask', 'pick', 'namebox'].forEach(U.close);   // Back (or the phone's back) from a screen with one open
    U.show('v-home');
    var G = U.G && U.G.phase !== 'over' ? U.G : null, live = G || (U.HOST && !U.G);
    $('b-cont').hidden = !live;
    if (G) $('cont-sub').textContent = U.MODES[G.mode] + ' \u00b7 ' + D.SEASONS[H.season(G.r)] + ' \u00b7 ' + D.MAPS[G.map].name;
    else if (live) $('cont-sub').textContent = 'Host only \u00b7 Round ' + (U.HOST.r + 1) + ' of 6';
    var b = U.bests(), rows = [];
    ['A', 'B'].forEach(function (k) {
      var m = b[k] || {};
      if (m.solo) rows.push('<li><span>' + D.MAPS[k].name + ', solo</span><b>' + m.solo + '</b></li>');
      if (m.all) rows.push('<li><span>' + D.MAPS[k].name + ', with friends</span><b>' + m.all + '</b></li>');
    });
    if (b.wins) rows.push('<li><span>Solo targets beaten</span><b>' + b.wins + '</b></li>');
    $('bests').innerHTML = rows.length ? rows.join('') : '<li class="none">No games yet</li>';
    var done = root.Stats && Stats.dailyDone && Stats.dailyDone('piphatchery');
    $('daily-sub').textContent = done ? 'Done today \u2713 \u00b7 play again' : 'Solo, the same code for everyone';
    $('b-jump').setAttribute('aria-pressed', String(U.set.jump));
  };

  function paint() {
    var m = U.set.mode;
    $('modes').innerHTML = Object.keys(U.MODES).map(function (k) {
      return '<button class="btn mode" type="button" data-mode="' + k + '" aria-pressed="' + (k === m) + '">' + Art.ic('m-' + k, 26) + '<span>' + U.MODES[k] + '</span></button>';
    }).join('');
    $('mode-hint').textContent = HINT[m];
    var named = m === 'pass' || m === 'host' || m === 'hostplay';
    $('names-box').hidden = !named;
    if (named) {
      $('names').innerHTML = U.set.names.map(function (n, i) { return '<button class="btn nm" type="button" data-nm="' + i + '">' + U.esc(n) + '</button>'; }).join('') +
        (U.set.names.length < 4 ? '<button class="btn add" type="button" id="b-add">+ Add</button>' : '');
    }
    $('join-box').hidden = m !== 'player';
    if (m === 'player') {
      $('sizes').innerHTML = [2, 3, 4].map(function (n) { return '<button class="btn sm" type="button" data-size="' + n + '" aria-pressed="' + (U.set.size === n) + '">' + n + '</button>'; }).join('');
      var sts = '';
      for (var k = 1; k <= U.set.size; k++) sts += '<button class="btn sm" type="button" data-seat="' + k + '" aria-pressed="' + (U.set.seat === k) + '">' + k + '</button>';
      $('seats').innerHTML = sts;
    }
    $('maps').innerHTML = ['A', 'B'].map(function (k) {
      return '<button class="btn map-pick" type="button" data-map="' + k + '" aria-pressed="' + (U.set.map === k) + '">' + Art.mapMini(k) + '<span>' + D.MAPS[k].name + '</span></button>';
    }).join('');
    $('seed').innerHTML = m === 'player' ? '<span>The host phone shows the code and the map.</span>' : 'Game code <b>' + U.esc(st.code) + '</b> <button class="btn sm" type="button" id="b-recode">New code</button>';
    $('b-start').textContent = m === 'player' ? 'Join the table' : m === 'host' ? 'Start hosting' : m === 'solo' ? 'Next: goals' : 'Start';
  }
  U.newSetup = function (daily) {
    U.clearGame();
    st.daily = !!daily;
    if (daily) {
      var d = H.dailyCode(root.Stats && Stats.dayKey ? Stats.dayKey() : H.dateKey());
      U.G = H.newGame({ mode: 'solo', code: d.code, map: d.map, daily: true, names: ['You'] });
      U.G.start = Date.now();
      U.renderGoals();
      return;
    }
    st.code = H.randomCode();
    paint();
    U.show('v-setup', U.home);
  };
  function start() {
    var m = U.set.mode, names = U.set.names;
    U.saveSet();
    if (m === 'player') {
      var code = H.cleanCode($('join-code').value);
      if (!code) { U.toast('Type the 4 digits of the host\u2019s code.'); $('join-code').focus(); return; }
      U.G = H.newGame({ mode: 'player', code: code, map: U.set.map, size: U.set.size, seat: U.set.seat - 1, names: ['Seat ' + U.set.seat] });
    } else if (m === 'host') {
      U.HOST = H.hostNew(st.code, names.length, names, U.set.map);
    } else if (m === 'hostplay') {
      U.HOST = H.hostNew(st.code, names.length, names, U.set.map);
      U.G = H.newGame({ mode: 'hostplay', code: st.code, map: U.set.map, size: names.length, seat: 0, names: [names[0]] });
    } else if (m === 'pass') {
      U.G = H.newGame({ mode: 'pass', code: st.code, map: U.set.map, names: names });
    } else {
      U.G = H.newGame({ mode: 'solo', code: st.code, map: U.set.map, starter: !(U.set.played > 0), names: ['You'] });
      if (U.G) U.G.start = Date.now();
      U.renderGoals();
      return;
    }
    if (U.G) U.G.start = Date.now();
    U.undo = []; U.pane = 0; U.sel = {}; U.seen = null;
    U.go();
  }

  // ---- solo goals: pick 3 of 5 ----
  var picked = [];
  U.renderGoals = function () {
    var G = U.G;
    U.show('v-goals', U.home);
    $('daily-tag').hidden = !G.daily;
    $('goals-intro').innerHTML = (G.daily ? '<b>Today&rsquo;s park</b> &middot; ' : '') + 'Code <b>' + G.code + '</b> &middot; ' + D.MAPS[G.map].name + (G.starter ? ' &middot; starter park (easy Keepers, no Big Builds)' : '') + '. Each goal met: +4.';
    $('goals').innerHTML = G.deal.goals.map(function (id) {
      var g = D.GOALS.filter(function (x) { return x.id === id; })[0];
      return '<button class="btn goal" type="button" data-goal="' + id + '" aria-pressed="' + (picked.indexOf(id) >= 0) + '">' + g.text + '</button>';
    }).join('');
    $('target-line').innerHTML = 'Target: <b>' + H.target(G) + '</b> points. Ranks: ' + D.RANKS.map(function (r) { return r.name + (r.at ? ' ' + r.at : ''); }).join(', ') + '.';
    $('b-goals').disabled = picked.length !== 3;
  };

  // ---- pass the phone ----
  U.renderHand = function (a, key) {
    var G = U.G, s = a.s;
    U.undo = [];
    U.show('v-hand', U.home);
    $('hand-icon').innerHTML = Art.beast(D.BEASTS[s.seat % 6].id, 64);
    $('hand-h').textContent = 'Hand the phone to ' + s.name;
    $('hand-p').textContent = G.phase === 'draft' ? 'Pick a die.' : G.phase === 'park' ? 'Your park day.' : 'Gain your dice and do your jobs.';
    $('b-hand').textContent = 'I am ' + s.name;
    $('b-hand').onclick = function () { U.seen = key; U.pane = 0; U.sel = {}; U.go(); };
  };

  U.wireSetup = function () {
    $('v-setup').addEventListener('click', function (e) {
      var t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.mode) { U.set.mode = t.dataset.mode; U.saveSet(); paint(); return; }
      if (t.dataset.map) { U.set.map = t.dataset.map; U.saveSet(); paint(); return; }
      if (t.dataset.size) { U.set.size = +t.dataset.size; if (U.set.seat > U.set.size) U.set.seat = U.set.size; U.saveSet(); paint(); return; }
      if (t.dataset.seat) { U.set.seat = +t.dataset.seat; U.saveSet(); paint(); return; }
      if (t.id === 'b-recode') { st.code = H.randomCode(); paint(); return; }
      if (t.id === 'b-add') { U.set.names.push('Keeper ' + (U.set.names.length + 1)); U.saveSet(); paint(); return; }
      if (t.dataset.nm != null) { nameEdit(+t.dataset.nm); return; }
      if (t.id === 'b-start') start();
    });
    $('v-goals').addEventListener('click', function (e) {
      var t = e.target.closest('button');
      if (!t) return;
      if (t.dataset.goal) {
        var k = picked.indexOf(t.dataset.goal);
        if (k >= 0) picked.splice(k, 1); else if (picked.length < 3) picked.push(t.dataset.goal); else U.toast('Pick 3. Tap one to drop it.');
        U.renderGoals(); return;
      }
      if (t.id === 'b-goals-back') { picked = []; if (U.G && U.G.daily) { U.clearGame(); U.home(); } else { U.clearGame(); U.newSetup(); } return; }
      if (t.id === 'b-goals' && picked.length === 3) { H.pickGoals(U.G, picked.slice()); picked = []; U.undo = []; U.pane = 0; U.sel = {}; U.go(); }
    });
    var edit = -1;
    function nameEdit(i) { edit = i; $('name-in').value = U.set.names[i]; $('name-del').disabled = U.set.names.length <= 2; U.open('namebox'); $('name-in').select(); }
    $('name-ok').addEventListener('click', function () { var v = $('name-in').value.trim(); if (v && edit >= 0) U.set.names[edit] = v.slice(0, 12); U.saveSet(); U.close('namebox'); paint(); });
    $('name-in').addEventListener('keydown', function (e) { if (e.key === 'Enter') $('name-ok').click(); });
    $('name-del').addEventListener('click', function () { if (U.set.names.length > 2 && edit >= 0) U.set.names.splice(edit, 1); U.saveSet(); U.close('namebox'); paint(); });
  };
})(typeof window !== 'undefined' ? window : globalThis);
