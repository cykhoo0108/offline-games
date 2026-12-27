// The Pip hint button (v1.227.0, Linked games Phase 3) for the grids with no Hint of their own: Sudoku (sudoku-ui.js)
// and the Latin trio (js/latin-ui.js). A token bought in the Pip Passport fills one right digit; the game marks that
// win as helped. The row shows only with tokens held and Linked games on, and the game's can() says no in a daily,
// a Challenge, a solved or paused puzzle. Rules: js/link-week.js (OGLink.hints, useHint). Styles: css/link-hint.css.
//   var h = OGLinkHint.mount({ game: 'sudoku', can: fn, fill: fn -> cell element or null, say: fn(text) }); h.refresh();
(function (root) {
  'use strict';
  var doc = root.document;
  var PENNY = '<svg viewBox="0 0 24 24" aria-hidden="true" class="ln-penny"><circle cx="12" cy="12" r="10.5" fill="#d9a63a" stroke="#7a5a1c" stroke-width="1.6"/><circle cx="12" cy="12" r="2.6" fill="#3a2a10"/></svg>';
  function store() { try { return root.localStorage; } catch (e) { return null; } }
  function mount(o) {
    var L = root.OGLink, row = doc.getElementById('ln-hint-row'), btn = doc.getElementById('ln-hint');
    var none = { refresh: function () {} };
    if (!L || !L.useHint || !row || !btn) return none;
    function left() { return L.hints(store()); }
    function refresh() {
      var n = left();
      row.hidden = !n || !o.can();
      btn.innerHTML = PENNY + 'Pip hint <b>' + n + '</b>';
      btn.setAttribute('aria-label', 'Pip hint: fill one right digit. ' + n + ' left. The puzzle then counts as helped.');
    }
    btn.addEventListener('click', function () {
      if (!left() || !o.can()) { refresh(); return; }
      var cell = o.fill();
      if (!cell) { o.say('Nothing to fill.'); refresh(); return; }
      var r = L.useHint(store(), o.game);
      o.say(r.ok ? 'A Pip hint filled one digit. ' + (r.left ? r.left + ' left.' : 'That was your last one.') + ' This puzzle counts as helped.' : 'Could not use a Pip hint.');
      if (cell.classList) {
        cell.classList.add('ln-hinted');
        setTimeout(function () { cell.classList.remove('ln-hinted'); }, 1100);
      }
      refresh();
    });
    root.addEventListener('pageshow', refresh);
    refresh();
    return { refresh: refresh };
  }
  // The cell a hint fills: the picked one when it is empty or wrong, else the open cell with the most filled cells
  // among its peers (the easiest to see). values, solution, fixed: arrays; peers(i): the indexes that share a line.
  function target(sel, values, solution, fixed, peers) {
    var open = function (i) { return !fixed[i] && values[i] !== solution[i]; };
    if (sel != null && sel >= 0 && open(sel)) return sel;
    var best = -1, most = -1;
    for (var i = 0; i < values.length; i++) {
      if (!open(i)) continue;
      var n = 0; peers(i).forEach(function (p) { if (values[p]) n++; });
      if (n > most) { most = n; best = i; }
    }
    return best;
  }
  var H = { mount: mount, target: target };
  if (typeof module !== 'undefined' && module.exports) module.exports = H;
  else root.OGLinkHint = H;
})(typeof window !== 'undefined' ? window : globalThis);
