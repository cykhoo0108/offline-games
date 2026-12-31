// Grid Zoom (v1.269.0): the phone Zoom for the number-grid games (Sudoku, CalcuDoku, Futoshiki, Skyscrapers,
// Hidden Sums). When a square would be under 44 px, a Zoom button shows by the timer; on, the squares are 46 px
// and the board pans inside its own place on the page (drag, or two fingers), so the number keys and tools never
// move. The selected square scrolls into view (arrow keys, hints, Undo). Under 34 px a one-time tip suggests it,
// on a line under the board when the number keys still fit the first screen (v1.275.1).
// The choice is kept per game in og.gridzoom.v1 (1 on, 0 off). Styles: css/grid-zoom.css. Review fix SUD-01 etc.
//   var z = GridZoom.mount({ id, content, sel, cell, host?, apply? })
//     content: the board (or Hidden Sums' sheet); it is wrapped in a .gz-view that clips and pans.
//     sel: CSS for the selected square ('.cell.sel'); cell: CSS for one square ('.cell').
//       (v1.291: sel may be a function that returns the square to keep in view, or null.)
//     host: where the button goes (default: the timer's row, first); apply(on, k): a game that sizes its own
//     squares (Hidden Sums) sets them; the default sets --gz-w (the zoomed board edge, px) for css/grid-zoom.css.
//   keys?: CSS for the number keys the tip must not push off the first screen (default #pad).
//   z.update(): measure again (the game calls it after it builds a board); z.on(): zoomed now.
// v1.291 (map games: Gomoku, Hem In, Codewords, Pip Atlas, Pip Hatchery): pinch?: true lets two fingers spread on the
//   board to zoom in and pinch to zoom out (a tap right after is dropped, so it places nothing). The zoomed view is
//   never wider than its parent's box (Codewords' board sits in a sideways pan strip). Both off by default, so the
//   number-grid games are as before.
(function () {
  'use strict';
  var KEY = 'og.gridzoom.v1', MIN = 44, TARGET = 46, SUGGEST = 34;
  var ICON = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" ' +
    'stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4M8 11h6"/><path class="gz-plus" d="M11 8v6"/></svg>';

  function prefs() { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } }
  function keep(id, v) {
    var p = prefs();
    p[id] = v;
    try { localStorage.setItem(KEY, JSON.stringify(p)); } catch (e) { /* storage full or blocked */ }
  }
  function still() { return window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches; }

  function mount(o) {
    var content = o.content, id = o.id;
    var view = document.createElement('div');
    view.className = 'gz-view';
    content.parentNode.insertBefore(view, content);
    view.appendChild(content);

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'btn gz-btn';
    btn.hidden = true;
    btn.setAttribute('aria-pressed', 'false');
    btn.title = 'Bigger squares: drag the board to move it';
    btn.innerHTML = ICON + '<span>Zoom</span>';
    var host = o.host || (document.getElementById('timer') || {}).parentNode;
    if (host) { host.insertBefore(btn, host.firstChild); host.classList.add('has-gz'); }

    // The one-time tip: on its own line just under the board (never over a square), two plain choices, never forced.
    var tip = document.createElement('div');
    tip.className = 'gz-tip';
    tip.hidden = true;
    tip.setAttribute('role', 'note');
    tip.innerHTML = '<span>Small squares?</span><button type="button" class="btn primary gz-yes">Zoom in</button>' +
      '<button type="button" class="btn gz-no">No thanks</button>';
    view.parentNode.insertBefore(tip, view.nextSibling);
    var tipShut = false;
    var keys = o.keys ? document.querySelector(o.keys) : document.getElementById('pad');
    function keysEnd() { return keys ? keys.getBoundingClientRect().bottom + (window.scrollY || 0) : 0; }
    // v1.275.1: the tip is a line under the board, so it shows only when the number keys stay on the first screen
    // with it (or are below it anyway). Once seen, closing it keeps its room for the visit: the keys never jump.
    function tipFit(want, keepRoom) {
      if (!want) {   // shown: it goes, its room stays while the board still has a Zoom
        if (!tip.hidden && keepRoom) tip.classList.add('gz-spent');
        else { tip.hidden = true; tip.classList.remove('gz-spent'); }
        return;
      }
      tip.classList.remove('gz-spent');
      tip.hidden = true;
      var without = keysEnd();
      tip.hidden = false;
      tip.hidden = !(!keys || keysEnd() <= innerHeight + 1 || without > innerHeight + 1);
    }

    var zoomed = false, natural = 0;
    function cellPx() { var c = content.querySelector(o.cell); return c ? c.getBoundingClientRect().width : 0; }

    function apply(on, k, w) {
      if (o.apply) { o.apply(on, k); return; }
      if (on) content.style.setProperty('--gz-w', Math.ceil(w) + 'px');
      else content.style.removeProperty('--gz-w');
    }
    function update() {
      // 1. The natural size: zoom off, as the page lays it out.
      var keepX = view.scrollLeft, keepY = view.scrollTop;
      view.classList.remove('gz-on');
      view.style.width = view.style.height = '';
      apply(false, 1, 0);
      natural = cellPx();
      var r = content.getBoundingClientRect();
      var can = natural > 0 && natural < MIN, pref = prefs()[id];
      btn.hidden = !can;
      view.classList.toggle('gz-pinch', !!o.pinch && can);
      zoomed = can && pref === 1;
      tipFit(can && natural < SUGGEST && pref == null && !tipShut, can);
      btn.setAttribute('aria-pressed', String(zoomed));
      if (!zoomed) return;
      // 2. Zoomed: the view keeps the natural footprint; the board inside grows to TARGET squares.
      // never wider than the parent's box (Codewords' 13 x 13 is wider than its pan strip at 320)
      var room = view.parentNode && view.parentNode.clientWidth;
      view.style.width = (room ? Math.min(r.width, room) : r.width) + 'px';
      view.style.height = r.height + 'px';
      view.classList.add('gz-on');
      var k = TARGET / natural;
      apply(true, k, r.width * k);
      var got = cellPx();
      if (!o.apply && got > 0 && got < MIN) apply(true, k, r.width * k * (TARGET / got));   // fixed edges (borders, gaps)
      view.scrollLeft = keepX; view.scrollTop = keepY;
      reveal(true);
    }
    // The selected square into view, with a little room round it. A smooth scroll still on its way counts as
    // done (aim), so a second key press mid-scroll does not stop it short; 700 ms on, a last check lands it.
    var aim = null, aimT = 0;
    function reveal(now) {
      if (!zoomed) return;
      var s = typeof o.sel === 'function' ? o.sel() : content.querySelector(o.sel);
      if (!s) return;
      var v = view.getBoundingClientRect(), b = s.getBoundingClientRect(), pad = 8;
      var bx = aim ? aim[0] : view.scrollLeft, by = aim ? aim[1] : view.scrollTop;
      var cx = b.left - v.left - view.clientLeft + view.scrollLeft, cy = b.top - v.top - view.clientTop + view.scrollTop;
      var w = view.clientWidth, h = view.clientHeight, x = bx, y = by;
      if (cx < bx + pad) x = cx - pad;
      else if (cx + b.width > bx + w - pad) x = cx + b.width - w + pad;
      if (cy < by + pad) y = cy - pad;
      else if (cy + b.height > by + h - pad) y = cy + b.height - h + pad;
      x = Math.max(0, Math.min(x, view.scrollWidth - w));
      y = Math.max(0, Math.min(y, view.scrollHeight - h));
      if (Math.abs(x - view.scrollLeft) < 1 && Math.abs(y - view.scrollTop) < 1) return;
      if (now || still() || !view.scrollTo) { aim = null; view.scrollLeft = x; view.scrollTop = y; return; }
      aim = [x, y];
      clearTimeout(aimT);
      // v1.275.1: then check it got there. A smooth scroll cut short (a focus scroll, a busy phone) left the
      // selected square half out of view, with nothing to move it on (gate: Futoshiki stopped at 23, 7).
      aimT = setTimeout(function () { aim = null; reveal(true); }, 700);
      view.scrollTo({ left: x, top: y, behavior: 'smooth' });
    }
    function set(on) {
      keep(id, on ? 1 : 0);
      tipShut = true;
      update();
    }

    btn.addEventListener('click', function () { set(!zoomed); });
    tip.querySelector('.gz-yes').addEventListener('click', function () { set(true); });
    tip.querySelector('.gz-no').addEventListener('click', function () { set(false); });
    // A tap on the board closes the tip for now (it comes back next visit until a choice is made); its room stays.
    content.addEventListener('click', function () { if (!tip.hidden && !tipShut) { tipShut = true; tipFit(false, true); } });

    // Pinch (opt-in): spread two fingers to zoom in, pinch them to zoom out. app.js already stops the page's own
    // pinch on a .no-zoom board; css gives the view touch-action pan-x pan-y. The click a pinch may leave is dropped.
    var pinched = 0;
    if (o.pinch) {
      var d0 = 0, two = false;
      var gap = function (t) { return Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY); };
      view.addEventListener('touchstart', function (e) {
        if (e.touches.length < 2) return;
        two = true;
        d0 = btn.hidden ? 0 : gap(e.touches);
      }, { passive: true });
      view.addEventListener('touchmove', function (e) {
        if (!d0 || e.touches.length !== 2) return;
        var k = gap(e.touches) / d0;
        if ((k > 1.2 && !zoomed) || (k < 0.83 && zoomed)) { d0 = 0; set(!zoomed); }
      }, { passive: true });
      var lift = function (e) { if (e.touches.length < 2) d0 = 0; if (!e.touches.length && two) { two = false; pinched = Date.now(); } };
      view.addEventListener('touchend', lift, { passive: true });
      view.addEventListener('touchcancel', lift, { passive: true });
      // the click a two-finger touch leaves behind is not a tap on the board
      view.addEventListener('click', function (e) { if (Date.now() - pinched < 450) { e.stopPropagation(); e.preventDefault(); } }, true);
    }

    // Renders change the selected square's class: follow it.
    var queued = 0;
    if (window.MutationObserver) {
      new MutationObserver(function () {
        if (!zoomed || queued) return;
        queued = requestAnimationFrame(function () { queued = 0; reveal(false); });
      }).observe(content, { subtree: true, attributes: true, attributeFilter: ['class'] });
    }
    // The keys may be built after mount: measure the tip's room again once the page has loaded.
    if (document.readyState !== 'complete') window.addEventListener('load', function () { update(); }, { once: true });
    var resized = 0;
    window.addEventListener('resize', function () {
      cancelAnimationFrame(resized);
      resized = requestAnimationFrame(update);
    });

    // Simulate (js/simulate-ui.js) hides the info row behind its bar: the button rides in the bar meanwhile.
    var main = document.querySelector('main');
    function follow() {
      var bar = document.getElementById('sim-bar');
      var inBar = !!(bar && main.classList.contains('simulating'));
      var to = inBar ? bar : host;
      if (!inBar && !host.isConnected) return;   // v1.291: a game that redraws its host puts the button back itself (Pip Hatchery)
      if (!to || btn.parentNode === to) return;
      if (inBar) bar.insertBefore(btn, bar.querySelector('.btn'));
      else host.insertBefore(btn, host.firstChild);
    }
    if (main && host && window.MutationObserver) new MutationObserver(follow).observe(main, { attributes: true, attributeFilter: ['class'] });

    return { update: update, on: function () { return zoomed; }, natural: function () { return natural; }, reveal: reveal, set: set, view: view, btn: btn, tip: tip,
      pinched: function () { return Date.now() - pinched < 450; } };
  }

  window.GridZoom = { mount: mount, KEY: KEY, MIN: MIN, TARGET: TARGET, SUGGEST: SUGGEST };
})();
