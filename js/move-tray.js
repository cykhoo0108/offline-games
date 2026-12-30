// Move tray (SP-01, SS-01), shared by Spider and Free Cells. On a phone where a column is under 44 px wide,
// a tap on a column opens a full-width row at the foot of the screen with that column's cards that can move,
// each a 48 x 56 px button. A tap there plays that card with the game's own tap move. Drag and keys skip it.
// It reads the game's card elements (.pc with .rk and .su use), so it needs no rules of its own.
(function (root) {
  'use strict';
  var MIN = 44;
  function make(opts) {
    // opts: { pick(c) -> true when the card moved, label: 'Column' }
    var el = document.createElement('div'), title = document.createElement('p'), row = document.createElement('div'), x = document.createElement('button');
    var sel = null, back = null;
    el.className = 'mtray'; el.hidden = true;
    el.setAttribute('role', 'group');
    title.className = 'mt-title'; title.id = 'mt-title';
    el.setAttribute('aria-labelledby', 'mt-title');
    row.className = 'mt-row';
    x.className = 'btn mt-x'; x.type = 'button'; x.textContent = 'Close';
    var head = document.createElement('div');
    head.className = 'mt-head';
    head.appendChild(title); head.appendChild(x);
    el.appendChild(head); el.appendChild(row);
    document.body.appendChild(el);

    function close() {
      if (el.hidden) return;
      el.hidden = true;
      row.textContent = '';
      if (sel) sel.classList.remove('mt-sel');
      sel = null;
      document.body.classList.remove('mt-open');
    }
    // colEl: the column on the board; name: 'Column 3'; cards: [{ c, el }] from the bottom-most that can move to the top.
    function open(colEl, name, cards) {
      close();
      back = document.activeElement;
      sel = colEl;
      if (sel) sel.classList.add('mt-sel');
      title.textContent = name + (cards.length > 1 ? ': tap a card to move it' : ': tap the card to move it');
      cards.forEach(function (it, i) {
        var b = document.createElement('button'), src = it.el, use = src.querySelector('.su use');
        var n = cards.length - i, nm = src.dataset.name || src.getAttribute('aria-label') || '';
        b.type = 'button'; b.dataset.c = it.c;
        b.className = 'mt-card' + (src.classList.contains('red') ? ' red' : '');
        b.setAttribute('aria-label', n > 1 ? 'Move ' + nm + ' and the ' + (n - 1) + ' on it' : 'Move ' + nm);
        b.innerHTML = '<span class="mt-rk"></span><svg class="mt-su" aria-hidden="true"><use href="' + (use ? use.getAttribute('href') : '') + '"/></svg>' +
          (n > 1 ? '<span class="mt-n">' + n + ' cards</span>' : '');
        b.querySelector('.mt-rk').textContent = (src.querySelector('.rk') || {}).textContent || '';
        b.addEventListener('click', function () { if (opts.pick(it.c)) close(); });
        row.appendChild(b);
      });
      el.hidden = false;
      document.body.classList.add('mt-open');
      var last = row.lastChild;
      if (last) last.focus({ preventScroll: true });
    }
    x.addEventListener('click', function () { close(); if (back && back.focus) back.focus({ preventScroll: true }); });
    // Escape closes the tray first, before the game sees the key.
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !el.hidden) { e.stopPropagation(); e.preventDefault(); close(); }
    }, true);
    return {
      // True when a column this wide is too narrow to tap: use the tray.
      on: function (lane) { return lane > 0 && lane < MIN; },
      open: open,
      close: close,
      shown: function () { return !el.hidden; },
      el: el
    };
  }
  root.MoveTray = { make: make, MIN: MIN };
})(typeof window !== 'undefined' ? window : globalThis);
