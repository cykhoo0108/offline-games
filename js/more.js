// The shared More sheet (v1.251.0): at most 4 buttons sit under a board; the rest live here, in the same
// order in every game. A page marks each moved button with data-more="<slot>" and the row that gets the More
// button with data-more-row. Buttons are moved, not copied, so their ids and handlers keep working.
// Order: New, Restart, Daily, Enter #, Random, Share, the game's own options (page order), Learn / How, Effects.
// Styles: css/common.css (.more-*). See offline-apps-design/new-ideas/small-screen/DESIGN.md.
(function () {
  'use strict';
  var ORDER = ['new', 'restart', 'daily', 'code', 'random', 'share', 'opt', 'learn', 'fx'];
  var items = Array.prototype.slice.call(document.querySelectorAll('[data-more]'));
  var row = document.querySelector('[data-more-row]');
  if (!items.length || !row) return;

  var rank = function (b) { var i = ORDER.indexOf(b.getAttribute('data-more')); return i < 0 ? ORDER.indexOf('opt') : i; };
  items = items.map(function (b, i) { return { b: b, i: i }; })
    .sort(function (x, y) { return rank(x.b) - rank(y.b) || x.i - y.i; })
    .map(function (x) { return x.b; });

  var btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'more-btn';
  btn.className = 'btn more-btn';
  btn.setAttribute('aria-haspopup', 'dialog');
  btn.setAttribute('aria-expanded', 'false');
  btn.setAttribute('aria-controls', 'more-sheet');
  btn.innerHTML = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="5" cy="12" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="12" r="2"/></svg> More';
  row.appendChild(btn);
  function fitRow() {   // a grid row (repeat(3, 1fr) and so on) gets one column a button, More included
    if (getComputedStyle(row).display.indexOf('grid') < 0) return;
    var n = Array.prototype.filter.call(row.children, function (c) { return !c.hidden && !c.hasAttribute('data-more'); }).length;
    row.style.gridTemplateColumns = 'repeat(' + n + ', minmax(0, 1fr))';
  }

  var sheet = document.createElement('div');
  sheet.id = 'more-sheet';
  sheet.className = 'more-sheet';
  sheet.hidden = true;
  sheet.innerHTML = '<div class="more-panel" role="dialog" aria-modal="true" aria-labelledby="more-title">' +
    '<div class="more-head"><h2 id="more-title">More</h2><button type="button" class="btn more-close">Close</button></div>' +
    '<div class="more-list"></div></div>';
  var list = sheet.querySelector('.more-list');
  var parents = [];
  items.forEach(function (b) {
    if (parents.indexOf(b.parentNode) < 0) parents.push(b.parentNode);
    b.classList.add('more-item');
    if (!/^(BUTTON|SELECT)$/.test(b.tagName)) b.classList.add('more-wide');   // a group (label + buttons) takes a whole line
    list.appendChild(b);
  });
  // A row left with no buttons (only text or nothing) is hidden, so no empty gap stays under the board.
  parents.forEach(function (p) {
    if (p && p !== document.body && !p.querySelector('button, select, a, input')) p.classList.add('more-gone');
  });
  document.body.appendChild(sheet);
  fitRow();

  function isOpen() { return !sheet.hidden; }
  function open() {
    sheet.hidden = false;
    btn.setAttribute('aria-expanded', 'true');
    document.documentElement.classList.add('more-open');
    var first = list.querySelector('button:not([disabled]):not([hidden]), select');
    if (first) first.focus();
  }
  function close(back) {
    if (!isOpen()) return;
    sheet.hidden = true;
    btn.setAttribute('aria-expanded', 'false');
    document.documentElement.classList.remove('more-open');
    if (back !== false) btn.focus();
  }
  btn.addEventListener('click', function () { if (isOpen()) close(); else open(); });
  sheet.querySelector('.more-close').addEventListener('click', function () { close(); });
  sheet.addEventListener('click', function (e) { if (e.target === sheet) close(); });
  // A toggle (aria-pressed) or a select stays open so you see it flip; any other item closes the sheet
  // first (capture phase), then its own handler runs and may open its own dialog.
  list.addEventListener('click', function (e) {
    var b = e.target.closest('button');
    if (!b || b.hasAttribute('aria-pressed') || b.hasAttribute('data-more-keep')) return;
    close(false);
  }, true);
  // While open, the sheet owns the keys: a game's own keys (digits, Enter = Check, P = pause) wait.
  window.addEventListener('keydown', function (e) {
    if (!isOpen()) return;
    e.stopPropagation();
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); close(); return; }
    if (e.key === 'Tab') {   // keep focus inside the sheet
      var f = Array.prototype.filter.call(sheet.querySelectorAll('button, select, a[href], input'), function (x) { return !x.disabled && x.offsetParent; });
      if (!f.length) return;
      var i = f.indexOf(document.activeElement);
      if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && (i < 0 || i === f.length - 1)) { e.preventDefault(); f[0].focus(); }
    }
  }, true);
  window.MoreSheet = { open: open, close: close, isOpen: isOpen };
})();
