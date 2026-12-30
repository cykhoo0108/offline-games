// Pip Picnic tray and active slots (v2): DOM only. The tray is columns of tiles (the front one is a button);
// the slot row shows each active tile with its ants left and whether it eats or waits. Reads no rules.
(function (root) {
  'use strict';
  var Art = root.PicnicArt, T = {};

  function tileHTML(c, n, pal, word) {
    return '<span class="face">' + Art.antSVG + '<b>' + n + '</b></span><span class="st">' + word + '</span>';
  }
  function paint(el, col) { el.style.setProperty('--c', col); }

  // slots: [{ c, n, id, state: 'eat' | 'wait' }], cap: slot count. opts: { shake, fly: id, from: DOMRect }.
  T.slots = function (box, slots, cap, pal, opts) {
    opts = opts || {};
    box.innerHTML = ''; box.style.setProperty('--n', cap);
    for (var k = 0; k < cap; k++) {
      var t = slots[k], d = document.createElement('div');
      if (!t) { d.className = 'slot'; d.textContent = 'free'; d.setAttribute('aria-label', 'Free slot'); box.appendChild(d); continue; }
      var p = pal[t.c], wait = t.state === 'wait';
      d.className = 'tile in-slot ' + (wait ? 'wait' : 'eat') + (wait && opts.shake ? ' shake' : '');
      d.dataset.id = t.id; d.dataset.c = t.c; paint(d, p[0]);
      d.innerHTML = tileHTML(t.c, t.n, pal, wait ? '<i class="zz" aria-hidden="true"></i>waits' : 'eats');
      d.setAttribute('role', 'img');
      d.setAttribute('aria-label', p[1] + ' tile, ' + t.n + ' ants, ' + (wait ? 'waiting: its blocks are walled in' : 'eating'));
      box.appendChild(d);
    }
    if (opts.fly != null && opts.from) T.fly(box.querySelector('[data-id="' + opts.fly + '"]'), opts.from);
  };

  // tray: columns of { c, n }; at: front index per column. opts: { hint: column, onPick(k), small: fewer next chips }.
  T.tray = function (box, tray, at, pal, opts) {
    opts = opts || {};
    box.innerHTML = ''; box.style.setProperty('--n', tray.length);
    var keep = opts.small ? 3 : 4;
    tray.forEach(function (col, k) {
      var c = document.createElement('div'), rest = col.slice(at[k]);
      c.className = 'col' + (rest.length ? '' : ' empty');
      if (!rest.length) { c.textContent = 'empty'; box.appendChild(c); return; }
      var f = document.createElement('button'), t = rest[0], p = pal[t.c];
      f.type = 'button'; f.className = 'tile front' + (opts.hint === k ? ' hinted' : ''); f.dataset.col = k; f.dataset.c = t.c;
      paint(f, p[0]); f.innerHTML = tileHTML(t.c, t.n, pal, p[1]);
      f.title = p[1] + ', ' + t.n + ' ants (' + (k + 1) + ')';
      f.setAttribute('aria-label', 'Column ' + (k + 1) + ': ' + p[1] + ' tile, ' + t.n + ' ants' + (rest.length > 1 ? ', ' + (rest.length - 1) + ' more behind' : ''));
      f.addEventListener('click', function () { if (opts.onPick) opts.onPick(k); });
      c.appendChild(f);
      if (rest.length > 1) { // what comes next: a row of small chips, front first
        var row = document.createElement('div'); row.className = 'nexts'; row.setAttribute('aria-hidden', 'true');
        rest.slice(1, 1 + keep).forEach(function (x) {
          var n = document.createElement('span'); n.className = 'next'; paint(n, pal[x.c][0]); n.textContent = x.n; n.title = pal[x.c][1] + ', ' + x.n + ' ants';
          row.appendChild(n);
        });
        if (rest.length > 1 + keep) { var m = document.createElement('span'); m.className = 'more'; m.textContent = '+' + (rest.length - 1 - keep); row.appendChild(m); }
        c.appendChild(row);
      }
      box.appendChild(c);
    });
  };

  T.frontRect = function (box, k) { var b = box.querySelector('[data-col="' + k + '"]'); return b ? b.getBoundingClientRect() : null; };

  // The placed tile flies from the tray to its slot (FLIP). Skipped under reduced motion.
  T.fly = function (el, from) {
    if (!el || !from || T.calm()) return;
    var to = el.getBoundingClientRect();
    el.style.transition = 'none';
    el.style.transform = 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px)';
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.transition = 'transform .32s cubic-bezier(.2,.8,.25,1)'; el.style.transform = ''; }); });
  };
  T.calm = function () { return false; };

  root.PicnicTray = T;
})(typeof window !== 'undefined' ? window : globalThis);
