// Pip Atlas UI, part 3: New game. Step 1 + 2 on one page (this phone's mode, the mappers, the map, the game code),
// step 3 the goals the code deals (and the solo target). Start makes the game.
(function (root) {
  'use strict';
  var U = root.AtlasUI, A = U.A, Art = U.Art, D = A.D, $ = U.$, I = Art.ICON;
  var MODES = [
    ['solo', 'Solo', 'Beat the target score. Moles dig in by themselves.'],
    ['pass', 'Pass the phone', '2 to 4 mappers, one map each. Hand it on after each card.'],
    ['host', 'Host', 'This phone flips the cards for the table.'],
    ['player', 'Player', 'Draw on this phone. Type in the host\u2019s code.']
  ];
  var st = { code: null, typed: '', daily: false };
  U.setupState = st;

  U.newSetup = function (daily) {
    st.daily = !!daily;
    if (daily) {
      var d = A.dailyCode(root.Stats ? Stats.dayKey() : new Date().toISOString().slice(0, 10));
      st.code = d.code; st.mode = 'solo'; st.map = d.map;
      dealStep();
      return;
    }
    st.code = A.randomCode(); st.typed = '';
    st.mode = st.map = null;
    $('st-1').hidden = false; $('st-3').hidden = true;
    steps([1, 2]);
    render();
    U.show('v-setup', U.home);
  };
  function steps(on) { Array.prototype.forEach.call(document.querySelectorAll('#v-setup [data-step]'), function (s) { s.classList.toggle('on', on.indexOf(+s.getAttribute('data-step')) >= 0); }); }

  function render() {
    var m = U.set.mode;
    $('modes').innerHTML = MODES.map(function (x) {
      var on = x[0] === m;
      return '<button class="btn mode' + (on ? ' on' : '') + '" type="button" data-mode="' + x[0] + '" aria-pressed="' + on + '"><span class="ic">' + I[x[0]] + '</span><span><b>' + x[1] + '</b><small>' + x[2] + '</small></span>' + (on ? '<span class="tick">' + I.tick + '</span>' : '') + '</button>';
    }).join('');
    $('mappers').hidden = m !== 'pass';
    $('names').innerHTML = U.set.names.map(function (n, i) { return '<button class="chip namechip" type="button" data-name="' + i + '">' + U.esc(n) + '</button>'; }).join('');
    $('b-add').hidden = U.set.names.length >= 4;
    $('maps').innerHTML = ['A', 'B'].map(function (k) {
      var M = D.MAPS[k], on = U.set.map === k;
      return '<button class="btn mapbtn' + (on ? ' on' : '') + '" type="button" data-map="' + k + '" aria-pressed="' + on + '">' + Art.map(A.newGrid(k), k, { label: M.name }) + '<b>' + k + ' &middot; ' + M.name + '</b><small>' + M.sub + '</small></button>';
    }).join('');
    var seed = $('seed');
    if (m === 'player') {
      seed.innerHTML = '<label for="code-in">Host&rsquo;s game code<br><small>Pick the same map as the host.</small></label><span class="codein">ATL-<input id="code-in" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" value="' + U.esc(st.typed) + '" aria-label="The 4 digits of the host\u2019s code"></span>';
      $('code-in').addEventListener('input', function (e) { st.typed = e.target.value.replace(/\D/g, '').slice(0, 4); e.target.value = st.typed; okBtn(); });
    } else {
      seed.innerHTML = '<span>Game code<br><small>' + (m === 'host' ? 'Players type this to join.' : 'The same code deals the same game.') + '</small></span><code id="code-show">' + st.code + '</code>' +
        '<button class="btn small" id="b-recode" type="button" aria-label="Deal another code">New</button>';
      $('b-recode').addEventListener('click', function () { st.code = A.randomCode(); $('code-show').textContent = st.code; });
    }
    okBtn();
  }
  function okBtn() { var b = $('b-deal'); b.disabled = U.set.mode === 'player' && !A.cleanCode(st.typed); }

  function dealStep() {
    if (!st.daily) { st.mode = U.set.mode; st.map = U.set.map; U.saveSet(); }
    var code = st.mode === 'player' ? A.cleanCode(st.typed) : st.code;
    if (!code) { U.toast('Type the 4 digits of the host\u2019s code'); return; }
    st.code = code;
    var deal = A.deal(code), map = st.map, m = st.mode;
    $('st-1').hidden = true; $('st-3').hidden = false;
    steps([3]);
    $('daily-tag').hidden = !st.daily;
    $('goals-intro').innerHTML = (st.daily ? '<b>Today&rsquo;s map</b> &middot; ' : '') + 'Code <b>' + code + '</b> &middot; ' + D.MAPS[map].name + '. Each season scores 2 of these.';
    $('dealt').innerHTML = 'ABCD'.split('').map(function (k) {
      var id = deal.goals[k], when = D.SEASONS.filter(function (S) { return S.goals.indexOf(k) >= 0; }).map(function (S) { return S.name; }).join(' + ');
      return '<div class="goal big on"><b><em>' + k + '</em>' + A.goalName(id, map) + '</b><span>' + A.goalText(id, map) + '</span><small>' + when + '</small></div>';
    }).join('');
    $('target-line').innerHTML = m === 'solo' ? 'Solo target: <b>' + A.target(map, deal.goals) + '</b> ' + I.star : m === 'host' ? 'Read the goals out, or show this screen to the table.' : '';
    U.show('v-setup', st.daily ? U.home : function () { U.newSetupBack(); });
  }
  U.newSetupBack = function () { $('st-1').hidden = false; $('st-3').hidden = true; steps([1, 2]); render(); U.show('v-setup', U.home); };

  U.startGame = function () {
    U.G = A.newGame({ mode: st.mode, code: st.code, map: st.map, names: U.set.names, daily: st.daily, now: Date.now() });
    U.go();
    if (U.fxStart) U.fxStart();
  };

  U.wireSetup = function () {
    $('modes').addEventListener('click', function (e) { var b = e.target.closest('[data-mode]'); if (!b) return; U.set.mode = b.getAttribute('data-mode'); render(); });
    $('maps').addEventListener('click', function (e) { var b = e.target.closest('[data-map]'); if (!b) return; U.set.map = b.getAttribute('data-map'); render(); });
    var editing = -1;
    $('names').addEventListener('click', function (e) {
      var b = e.target.closest('[data-name]'); if (!b) return;
      editing = +b.getAttribute('data-name'); $('name-in').value = U.set.names[editing]; $('name-del').hidden = U.set.names.length <= 2; U.open('namebox');
    });
    $('b-add').addEventListener('click', function () {
      if (U.set.names.length >= 4) return;
      editing = U.set.names.length; U.set.names.push('Mapper ' + (editing + 1)); $('name-in').value = U.set.names[editing]; $('name-del').hidden = false; U.open('namebox'); $('name-in').select();
    });
    function nameOk() {
      var v = $('name-in').value.replace(/\s+/g, ' ').trim().slice(0, 12);
      if (editing >= 0 && v) U.set.names[editing] = v;
      U.close('namebox'); render();
    }
    $('name-ok').addEventListener('click', nameOk);
    $('name-in').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); nameOk(); } });
    $('name-del').addEventListener('click', function () { if (U.set.names.length > 2 && editing >= 0) U.set.names.splice(editing, 1); U.close('namebox'); render(); });
    $('b-deal').addEventListener('click', dealStep);
    $('b-setup-back').addEventListener('click', function () { if (st.daily) U.home(); else U.newSetupBack(); });
    $('b-start').addEventListener('click', U.startGame);
  };
})(typeof window !== 'undefined' ? window : globalThis);
