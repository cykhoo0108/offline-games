// Pip Picnic tray and active slots (v3): DOM only. The slot row shows each active tile with its ants left and whether
// it eats or waits, plus any extra slots still locked in the tray (greyed, with a lock). The tray is one grid: every
// cell is a button (a tile, an extra slot) or a plain cell (rock, empty, no cell). Open tiles are full colour; closed
// ones are dimmed and still show colour, except mystery tiles ('?'). Tray tiles carry no number (v3.1): only the tile
// in a slot counts its ants down. Ice, locks, keys and chains are marks.
// Reads no rules: play.js hands in each cell's status from Picnic.status().
(function (root) {
  'use strict';
  var Art = root.PicnicArt, T = {};
  var SHAPE = { 1: 'circle', 2: 'triangle' };
  var ICON = {
    key: function (k) {
      var h = k === 2 ? '<path d="M5 2 9 9H1z" fill="currentColor"/>' : '<circle cx="5" cy="5.5" r="3.6" fill="currentColor"/>';
      return '<svg class="mk key" viewBox="0 0 22 11" aria-hidden="true">' + h + '<path d="M9 5.5h12M17 5.5v4M20 5.5v3" stroke="currentColor" stroke-width="2" fill="none" stroke-linecap="round"/></svg>';
    },
    lock: function (k) {
      var h = k === 2 ? '<path d="M8 8.5 11.5 15h-7z" fill="#fffdf8"/>' : '<circle cx="8" cy="11.5" r="2.6" fill="#fffdf8"/>';
      return '<svg class="mk lock" viewBox="0 0 16 18" aria-hidden="true"><path d="M4 7V5a4 4 0 0 1 8 0v2" stroke="currentColor" stroke-width="2.2" fill="none"/><rect x="1.5" y="7" width="13" height="10.5" rx="2.5" fill="currentColor"/>' + h + '</svg>';
    },
    blanket: '<svg class="mk blanket" viewBox="0 0 24 20" aria-hidden="true"><path d="M2 5 12 1l10 4-10 4z" fill="#d8413a"/><path d="M2 5v9l10 5V9z" fill="#f28cb4"/><path d="M22 5v9l-10 5V9z" fill="#b8323a"/>' +
      '<path d="M4.5 7.5 9.5 10M4.5 11l5 2.5M14.5 10l5-2.5M14.5 13.5l5-2.5" stroke="#fffdf8" stroke-width="1.3"/></svg>'
  };
  T.ICON = ICON;

  function tileHTML(c, n, word) {
    return '<span class="face">' + Art.antSVG + '<b>' + n + '</b></span><span class="st">' + word + '</span>';
  }
  function paint(el, col) { el.style.setProperty('--c', col); }

  // slots: [{ c, n, id, state: 'eat' | 'wait' }], cap: slot count, extra: extra slots still in the tray.
  // opts: { shake, fly: id, from: DOMRect, opened: true (an extra slot just unlocked) }.
  T.slots = function (box, slots, cap, pal, opts, extra) {
    opts = opts || {}; extra = extra || 0;
    box.innerHTML = ''; box.style.setProperty('--n', cap + extra);
    for (var k = 0; k < cap + extra; k++) {
      var t = slots[k], d = document.createElement('div');
      if (k >= cap) { d.className = 'slot locked'; d.innerHTML = ICON.lock(0) + '<span>spare</span>'; d.setAttribute('aria-label', 'Spare slot, locked: take the blanket tile to open it'); box.appendChild(d); continue; }
      if (!t) {
        d.className = 'slot' + (opts.opened && k === cap - 1 ? ' opened' : ''); d.textContent = 'free'; d.setAttribute('aria-label', 'Free slot'); box.appendChild(d); continue;
      }
      var p = pal[t.c], wait = t.state === 'wait';
      d.className = 'tile in-slot ' + (wait ? 'wait' : 'eat') + (wait && opts.shake ? ' shake' : '');
      d.dataset.id = t.id; d.dataset.c = t.c; paint(d, p[0]);
      d.innerHTML = tileHTML(t.c, t.n, wait ? '<i class="zz" aria-hidden="true"></i>waits' : 'eats');
      d.setAttribute('role', 'img');
      d.setAttribute('aria-label', p[1] + ' tile, ' + t.n + ' ants, ' + (wait ? 'waiting: its blocks are walled in' : 'eating'));
      box.appendChild(d);
    }
    if (opts.fly != null && opts.from) T.fly(box.querySelector('[data-id="' + opts.fly + '"]'), opts.from);
  };

  // The grid. g: cell values (Picnic state .g), grid: the parsed tray (tiles), st: status per cell, pal.
  // opts: { hint: cell, onPick(i), pitch: px }.
  T.tray = function (box, grid, g, st, pal, opts) {
    opts = opts || {};
    box.innerHTML = ''; box.style.setProperty('--w', grid.w);
    if (opts.pitch) box.style.setProperty('--pitch', opts.pitch + 'px');
    for (var i = 0; i < g.length; i++) {
      var s = st[i], v = g[i], el;
      if (s === 'none' || s === 'rock' || s === 'empty') {
        el = document.createElement('div'); el.className = 'gc ' + s;
        if (s === 'rock') { el.setAttribute('role', 'img'); el.setAttribute('aria-label', 'Rock'); }
        box.appendChild(el); continue;
      }
      var t = grid.tiles[v], open = s === 'open', shown = !t.mys || s !== 'closed';
      el = document.createElement('button'); el.type = 'button'; el.dataset.cell = i;
      el.className = 'gc gt ' + s + (opts.hint === i ? ' hinted' : '') + (t.x ? ' extra' : '') + (!shown ? ' mys' : '') +
        (t.ice && s === 'frozen' && opts.cracks && opts.cracks[i] ? ' cracked' : '') + (t.ice ? ' ice' : '') + (t.link ? ' link' : '');
      var label;
      if (t.x) { el.innerHTML = ICON.blanket; label = 'Spare slot blanket'; }
      else if (!shown) { el.innerHTML = '<b>?</b>'; label = 'Mystery tile'; }
      else {
        paint(el, pal[t.c][0]); el.dataset.c = t.c;
        el.innerHTML = (t.key ? ICON.key(t.key) : '') + (t.lock ? ICON.lock(t.lock) : '');
        if (t.link) el.innerHTML += '<i class="chain" aria-hidden="true"></i>';
        label = pal[t.c][1] + ' tile' + (t.key ? ', key ' + SHAPE[t.key] : '') + (t.lock ? ', locked ' + SHAPE[t.lock] : '') + (t.link ? ', linked to the right' : '');
      }
      label += s === 'open' ? '' : s === 'closed' ? ', closed' : s === 'frozen' ? ', frozen' : ', locked';
      el.setAttribute('aria-label', label + ' (row ' + (Math.floor(i / grid.w) + 1) + ')');
      if (!open) el.setAttribute('aria-disabled', 'true');
      (function (k) { el.addEventListener('click', function () { if (opts.onPick) opts.onPick(k); }); })(i);
      box.appendChild(el);
    }
  };

  T.cellRect = function (box, i) { var b = box.querySelector('[data-cell="' + i + '"]'); return b ? b.getBoundingClientRect() : null; };
  T.shakeCell = function (box, i) {
    var b = box.querySelector('[data-cell="' + i + '"]');
    if (!b || T.calm()) return;
    b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake');
    setTimeout(function () { b.classList.remove('shake'); }, 600);
  };

  // The placed tile flies from the tray to its slot (FLIP). Skipped under reduced motion.
  T.fly = function (el, from) {
    if (!el || !from || T.calm()) return;
    var to = el.getBoundingClientRect();
    el.style.transition = 'none';
    el.style.transform = 'translate(' + (from.left - to.left) + 'px,' + (from.top - to.top) + 'px) scale(' + (from.width / Math.max(1, to.width)).toFixed(2) + ')';
    requestAnimationFrame(function () { requestAnimationFrame(function () { el.style.transition = 'transform .32s cubic-bezier(.2,.8,.25,1)'; el.style.transform = ''; }); });
  };
  T.calm = function () { return false; };

  root.PicnicTray = T;
})(typeof window !== 'undefined' ? window : globalThis);
