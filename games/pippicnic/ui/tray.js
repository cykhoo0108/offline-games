// Pip Picnic tray and active slots (v4): DOM only. The slot row shows each active tile with its ants left, a progress
// bar (how much of a big tile has been eaten) and whether it eats or waits, plus any extra slots still locked in the
// tray (greyed, with a lock). The tray is a queue of 3-5 columns: the front card is the button and shows its colour
// and ant count; the next 1-2 cards are small dimmed look-ahead tiles with their counts; any cards behind those
// are hidden behind a "+N" count. Only the front is tappable. A linked pair is one double-width card.
// Reads no rules: play.js hands in each column's front status from Picnic.status().
(function (root) {
  'use strict';
  var Art = root.PicnicArt, G = root.PicnicGrid, T = {};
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

  function tileHTML(c, n, word, total) {
    var pct = total > 0 ? Math.max(0, Math.min(100, Math.round(100 * (total - n) / total))) : 0;
    return '<span class="face">' + Art.antSVG + '<b>' + n + '</b></span><span class="st">' + word + '</span>' +
      '<span class="prog" aria-hidden="true"><i style="width:' + pct + '%"></i></span>';
  }
  function paint(el, col) { el.style.setProperty('--c', col); }

  // slots: [{ c, n, total, id, state: 'eat' | 'wait' }], cap: slot count, extra: extra slots still in the tray.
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
      var p = pal[t.c], wait = t.state === 'wait', total = t.total == null ? t.n : t.total, eaten = Math.max(0, total - t.n);
      d.className = 'tile in-slot ' + (wait ? 'wait' : 'eat') + (wait && opts.shake ? ' shake' : '');
      d.dataset.id = t.id; d.dataset.c = t.c; d.dataset.total = total; d.dataset.left = t.n; paint(d, p[0]);
      d.innerHTML = tileHTML(t.c, t.n, wait ? '<i class="zz" aria-hidden="true"></i>waits' : 'eats', total);
      d.setAttribute('role', 'progressbar');
      d.setAttribute('aria-valuemin', '0'); d.setAttribute('aria-valuemax', String(total)); d.setAttribute('aria-valuenow', String(eaten));
      d.setAttribute('aria-valuetext', t.n + ' of ' + total + ' ants left, ' + eaten + ' blocks eaten');
      d.setAttribute('aria-label', p[1] + ' tile, ' + t.n + ' of ' + total + ' ants left, ' + eaten + ' blocks eaten, ' +
        (wait ? 'waiting: its blocks are walled in' : 'eating'));
      box.appendChild(d);
    }
    if (opts.fly != null && opts.from) T.fly(box.querySelector('[data-id="' + opts.fly + '"]'), opts.from);
  };

  function cardLabel(t, pal) {
    if (t.x) return 'Spare slot blanket';
    if (t.tiles.length > 1) return pal[t.tiles[0].c][1] + ' tile, ' + t.tiles[0].n + ' ants + ' + pal[t.tiles[1].c][1] + ' tile, ' + t.tiles[1].n + ' ants, linked: one tap, two slots';
    var u = t.tiles[0];
    return pal[u.c][1] + ' tile, ' + u.n + ' ants' + (t.key ? ', key ' + SHAPE[t.key] : '') + (t.lock ? ', locked ' + SHAPE[t.lock] : '');
  }
  // Every face-up tile carries its ant count. A pair has one count on each half; a blanket has none.
  function countHTML(t) {
    if (t.x) return '';
    if (t.tiles.length > 1) return '<span class="nums"><b class="num">' + t.tiles[0].n + '</b><b class="num">' + t.tiles[1].n + '</b></span>';
    return '<b class="num">' + t.tiles[0].n + '</b>';
  }
  function cardFace(t, pal) {
    if (t.x) return ICON.blanket;
    var h = '';
    if (t.tiles.length > 1) h += '<i class="chain" aria-hidden="true"></i>';
    if (t.key) h += ICON.key(t.key);
    if (t.lock) h += ICON.lock(t.lock);
    return h;
  }

  // The queue. g: head depth per column (Picnic state .g), grid: the parsed tray, st: status per column, pal.
  // opts: { hint: column, onPick(column) }. Only the front of each column is a button. Behind it, LOOK_AHEAD small
  // dimmed tiles show the next counts; anything further is hidden behind "+N". Look-ahead tiles carry no tap target.
  var LOOK_AHEAD = 2;
  T.tray = function (box, grid, g, st, pal, opts) {
    opts = opts || {};
    box.innerHTML = ''; box.style.setProperty('--w', grid.w);
    for (var c = 0; c < grid.w; c++) {
      var col = document.createElement('div'); col.className = 'qcol'; col.dataset.qcol = c;
      var look = G.look(grid, g, c, LOOK_AHEAD), t = look.front, s = st[c];
      if (!t) {
        var empty = document.createElement('div'); empty.className = 'gc empty qempty';
        empty.setAttribute('role', 'img'); empty.setAttribute('aria-label', 'Column ' + (c + 1) + ' is empty');
        col.appendChild(empty); box.appendChild(col); continue;
      }
      var open = s === 'open', el = document.createElement('button'); el.type = 'button'; el.dataset.col = c;
      el.className = 'gc gt ' + s + (opts.hint === c ? ' hinted' : '') + (t.x ? ' extra' : '') +
        (t.ice ? ' ice' : '') + (t.tiles.length > 1 ? ' pair' : '');
      if (t.x) el.innerHTML = ICON.blanket;
      else if (t.tiles.length > 1) {
        paint(el, pal[t.tiles[0].c][0]); el.style.setProperty('--c2', pal[t.tiles[1].c][0]);
        el.dataset.c = t.tiles[0].c;
        el.innerHTML = cardFace(t, pal) + countHTML(t);
      } else {
        paint(el, pal[t.tiles[0].c][0]); el.dataset.c = t.tiles[0].c;
        el.innerHTML = cardFace(t, pal) + countHTML(t);
      }
      var behind = grid.cols[c].length - g[c] - 1;
      // The front's accessible name carries the colour, ant count, column and depth. Frozen/locked fronts stay
      // out of the tab order (tabindex -1), so Tab visits only cards the player can actually take.
      var label = cardLabel(t, pal) + (s === 'frozen' ? ', frozen' : s === 'locked' ? ', locked' : '') +
        ', column ' + (c + 1) + ', ' + (behind ? behind + (behind === 1 ? ' card' : ' cards') + ' behind' : 'no cards behind') +
        (look.hidden ? ', ' + look.hidden + ' hidden' : '');
      el.setAttribute('aria-label', label);
      el.tabIndex = open ? 0 : -1;
      if (!open) el.setAttribute('aria-disabled', 'true');
      (function (k) { el.addEventListener('click', function () { if (opts.onPick) opts.onPick(k); }); })(c);
      col.appendChild(el);
      look.peek.forEach(function (pt, j) {
        var pk = document.createElement('div'), cls = 'gc qpeek';
        pk.dataset.peek = j + 1;
        pk.dataset.depth = pt.depth;
        if (pt.x) { cls += ' extra'; pk.innerHTML = ICON.blanket; }
        else if (pt.tiles.length > 1) {
          cls += ' pair';
          pk.style.setProperty('--c', pal[pt.tiles[0].c][0]); pk.style.setProperty('--c2', pal[pt.tiles[1].c][0]);
          pk.innerHTML = countHTML(pt);
        } else {
          pk.style.setProperty('--c', pal[pt.tiles[0].c][0]);
          pk.innerHTML = countHTML(pt);
        }
        pk.className = cls;
        pk.setAttribute('role', 'img');
        pk.setAttribute('aria-label', (j === 0 ? 'Next' : 'After next') + ', column ' + (c + 1) + ': ' + cardLabel(pt, pal));
        col.appendChild(pk);
      });
      if (look.hidden > 0) {
        var left = document.createElement('span'); left.className = 'qleft'; left.textContent = '+' + look.hidden;
        left.setAttribute('role', 'img');
        left.setAttribute('aria-label', look.hidden + ' more ' + (look.hidden === 1 ? 'tile' : 'tiles') + ' hidden in column ' + (c + 1));
        col.appendChild(left);
      }
      box.appendChild(col);
    }
  };

  T.cellRect = function (box, c) { var b = box.querySelector('.gt[data-col="' + c + '"]'); return b ? b.getBoundingClientRect() : null; };
  T.shakeCell = function (box, c) {
    var b = box.querySelector('.gt[data-col="' + c + '"]');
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