// Simulate screens (v1.263.0), shared by the number-grid games: the Simulate button left of the timer, and the
// Simulating bar that takes the info row's place with the two exits. The rules are js/simulate.js; each game says
// what entering, Reset and Submit do. Styles: css/simulate.css. Design: offline-apps-design/new-ideas/simulate/.
//   SimulateUI.mount({ main, info, timer, can(), active(), enter(), reset(), submit(), fill() }) -> { refresh() }
//   fill (games with notes): the Fill notes button, in the More sheet (js/more.js, so load this before it), shown only in Simulate.
//   The game calls refresh() from its render(). main gets the class 'simulating' (board edge, clone digits, dimmed tools).
(function () {
  'use strict';
  var ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round">' +
    '<rect x="3" y="3" width="13" height="13" rx="1" stroke-dasharray="3 2.5"/><rect x="8" y="8" width="13" height="13" rx="1"/></svg>';

  function mount(o) {
    var go = document.createElement('button');
    go.type = 'button';
    go.id = 'sim-go';
    go.className = 'btn sim-go';
    go.title = 'Try digits on a copy of the board: no mistakes, nothing checked';
    go.innerHTML = ICON + '<span>Simulate</span>';
    o.timer.parentNode.insertBefore(go, o.timer);
    o.timer.parentNode.classList.add('has-sim');

    var bar = document.createElement('div');
    bar.id = 'sim-bar';
    bar.className = 'sim-bar';
    bar.hidden = true;
    bar.setAttribute('role', 'region');
    bar.setAttribute('aria-label', 'Simulating');
    bar.innerHTML = '<div class="sim-t"><b><span class="sim-dot" aria-hidden="true"></span>Simulating</b>' +
      '<small>Free tries, not checked \u00b7 <span class="sim-time"></span></small></div>' +
      '<button type="button" id="sim-reset" class="btn sim-reset" aria-label="Reset the clone">' +
      '<span class="sim-long">Reset the clone</span><span class="sim-short" aria-hidden="true">Reset</span></button>' +
      '<button type="button" id="sim-submit" class="btn sim-submit" aria-label="Submit to board">' +
      '<span class="sim-long">Submit to board</span><span class="sim-short" aria-hidden="true">Submit</span></button>';
    o.info.parentNode.insertBefore(bar, o.info.nextSibling);
    var timeEl = bar.querySelector('.sim-time');
    var live = document.createElement('p');
    live.className = 'sim-live';
    live.setAttribute('aria-live', 'polite');
    bar.parentNode.insertBefore(live, bar.nextSibling);

    var fillBtn = null, row = o.main.querySelector('[data-more-row]');
    if (o.fill && row) {
      fillBtn = document.createElement('button');
      fillBtn.type = 'button';
      fillBtn.id = 'sim-fill';
      fillBtn.className = 'btn sim-fill';
      fillBtn.setAttribute('data-more', 'opt');
      fillBtn.title = 'Simulate: note every digit each empty square can still take (row, column' + (o.fillBox ? ', box' : '') + ')';
      fillBtn.textContent = 'Fill notes';
      fillBtn.hidden = true;
      row.appendChild(fillBtn);
      fillBtn.addEventListener('click', function () {
        if (!o.active()) return;
        live.textContent = o.fill() || 'Notes filled.';
      });
    }
    var was = null;
    function copyTime() { timeEl.textContent = o.timer.textContent; }
    new MutationObserver(copyTime).observe(o.timer, { childList: true, characterData: true, subtree: true });

    function refresh() {
      var on = !!o.active();
      o.main.classList.toggle('simulating', on);
      bar.hidden = !on;
      o.info.classList.toggle('sim-off', on);
      go.disabled = !o.can();
      if (fillBtn) fillBtn.hidden = !on;
      copyTime();
      if (was !== null && was !== on) live.textContent = on ? 'Simulating: free tries on a copy of the board.' : '';
      was = on;
    }
    go.addEventListener('click', function () {
      if (!o.can() || o.active()) return;
      o.enter();
      document.getElementById('sim-submit').focus();
    });
    bar.querySelector('#sim-reset').addEventListener('click', function () {
      if (!o.active()) return;
      o.reset();
      live.textContent = 'Clone reset. Back to your board.';
      go.focus();
    });
    bar.querySelector('#sim-submit').addEventListener('click', function () {
      if (!o.active()) return;
      var msg = o.submit();
      live.textContent = msg || 'Submitted to your board.';
      go.focus();
    });
    return { refresh: refresh, say: function (t) { live.textContent = t; } };
  }

  window.SimulateUI = { mount: mount };
})();
