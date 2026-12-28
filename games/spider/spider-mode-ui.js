// Spider screens: the Red & Black mode button and its lock (Linked games Phase 7.2, item spider.mode.two,
// offline-apps-design/linked-games/phase7-2/spider/NOTES.md). The rules are in spider-mode.js; spider-ui.js plays it.
// The mode is open by its own route (3 Spider wins at 2 or 4 suits, this game's Stats), or once claimed or bought in
// the Passport Collection (js/mode-gate.js reads og.link.v1; this file never writes it).
(function (root) {
  'use strict';
  var ID = 'spider.mode.two', NEED = 3, NAME = 'Red & Black';
  var LOCK = '<svg class="ic lk-ic" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
  // The own route read here when the shared gate is missing: wins at 2 or 4 suits (Stats sums.w2; an older save
  // with a 2- or 4-suit best counts as 1, as js/link-collect.js does).
  function ownHave() {
    var st = root.Stats && root.Stats.summary ? root.Stats.summary('spider') : null;
    if (!st) return 0;
    var w2 = +(st.sums && st.sums.w2) || 0, old = st.best && (st.best.s2 || st.best.s4) ? 1 : 0;
    return Math.min(Math.max(w2, old), NEED);
  }
  function gate() { return root.OGModeGate ? root.OGModeGate.state(ID) : null; }
  function open() { var g = gate(); return !!(g && g.open) || ownHave() >= NEED; }
  function line() {
    var g = gate();
    if (open()) return '';
    if (g && g.line) return g.line;
    return 'Win 3 Spider games at 2 or 4 suits to open it. ' + ownHave() + ' of ' + NEED + '.';
  }
  // Draw the button and the line under the levels row.
  function render(btn, lineEl, on) {
    var o = open();
    btn.innerHTML = (o ? '' : LOCK) + '<span>' + NAME + '</span>';
    btn.classList.toggle('lk', !o);
    btn.setAttribute('aria-pressed', String(!!on && o));
    btn.setAttribute('aria-label', o ? NAME + ': runs move and go home in alternating colours' : NAME + ', locked. ' + line());
    lineEl.textContent = o ? '' : NAME + ' (new rule): ' + line();
    lineEl.hidden = o;
  }
  function shake(lineEl) { lineEl.classList.remove('hit'); void lineEl.offsetWidth; lineEl.classList.add('hit'); }
  root.SpiderModeUI = { ID: ID, NAME: NAME, open: open, line: line, render: render, shake: shake };
})(typeof window !== 'undefined' ? window : globalThis);
