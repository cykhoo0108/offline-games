// Pip Climb screens: the Echo Tower (v1.234.0, Linked games Phase 7.1, offline-apps-design/linked-games/phase7-1/NOTES.md).
// The cover's Echo Tower card: this week's 5 fights, your best, Climb it (the class and weapon picked on the cover). A run
// with s.echo plays the tower (rules in logic/echo.js): no hero tree, no threats, no pacts, no Pip shop items, no retries.
// Its end pays nothing: only the week's best is kept (og.dice.echo.v1). Gated: open by its own route (a win at Level 2 or
// higher, this game's own save, through js/mode-gate.js) or once claimed or bought in the Passport Collection.
(function () {
  'use strict';
  var priv = window.DiceUI, ui = priv.st, D = priv.D, $ = priv.$, esc = priv.esc, doc = document, ID = 'dice.mode.echo';
  var box = $('echo-box');
  if (!priv || !box) return;
  var KIND = { fight: 'Fight', elite: 'Elite', boss: 'Boss' };
  function read() { var r = null; try { r = localStorage.getItem(D.ECHO_KEY); } catch (e) { r = null; } return D.echoRead(r, D.echoWeek()); }
  function write(rec) { try { localStorage.setItem(D.ECHO_KEY, JSON.stringify(rec)); } catch (e) { /* full or blocked */ } }
  // Open: the shared gate; with no Linked games files, the own route read here (a Level 2+ win on this phone).
  function gate() {
    var g = window.OGModeGate ? OGModeGate.state(ID) : null;
    if (g && (g.open || g.need)) return g;
    var won = priv.lvRead().won;
    return { open: won >= 2, ready: false, have: won >= 2 ? 1 : 0, need: 1, line: won >= 2 ? '' : 'Win 1 run at Level 2 or higher to open it. 0 of 1.' };
  }
  function weekLabel(wk) { var a = wk.split('-'); return 'week of ' + (+a[2]) + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][+a[1] - 1]; }
  function ladder(seed, best) {
    return '<ol class="echo-ladder" aria-label="The 5 fights">' + D.echoRooms(seed).map(function (r, i) {
      var nm = priv.foeName ? priv.foeName(r.foe) : r.foe;
      return '<li class="' + (i < best ? 'won ' : '') + r.kind + '" aria-label="Fight ' + (i + 1) + ': ' + esc(KIND[r.kind] + ', ' + nm) + (i < best ? ', won' : '') + '"><b>' + (i + 1) + '</b>' + KIND[r.kind] + '</li>';
    }).join('') + '</ol>';
  }
  function cover() {
    var g = gate(), wk = D.echoWeek(), rec = read();
    box.classList.toggle('lk', !g.open);
    if (!g.open) {
      box.innerHTML = '<h3>' + lockSvg() + 'Echo Tower <small>locked</small></h3><p class="echo-rule" id="echo-line">' + esc(g.line || 'Win 1 run at Level 2 or higher to open it.') + '</p>' +
        '<p class="echo-rule">5 fights, the same on every phone each week. No hero tree.</p>';
      return;
    }
    var wp = priv.wpPick(), seed = D.echoSeed(wk);
    box.innerHTML = '<h3>' + art() + 'Echo Tower <small>' + weekLabel(wk) + '</small></h3>' +
      '<p class="echo-rule">5 fights, the same on every phone this week. No hero tree, no pacts, no retries.</p>' + ladder(seed, rec.best) +
      '<div class="echo-go"><small id="echo-best">Best this week: <b>' + rec.best + ' of 5</b>' + (rec.weeks ? ' \u00b7 towers cleared: ' + rec.weeks : '') + '</small>' +
      '<button class="btn primary" id="echo-climb" type="button">Climb it <span class="sub">' + esc(D.weapon(wp).name) + '</span></button></div>';
    $('echo-climb').onclick = function () { climb(wp); };
  }
  function art() { var A = window.OGCollectArt71; return A ? '<span class="echo-art" aria-hidden="true">' + A.ART[ID]() + '</span>' : ''; }
  function lockSvg() { return '<svg class="echo-lk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>'; }
  function climb(wp) {
    if (!gate().open) return;
    var live = priv.live();
    if (live && !window.confirm('Climb the Echo Tower? Your run ' + ui.S.code + ' will be lost.')) return;
    if (live) priv.recHook(function () { return priv.DS.quit(priv.REC, ui.S); });
    ui.S = D.newEcho(D.echoWeek(), wp, Date.now());   // no hero tree, no threats, no shop items: never applyMeta
    ui.mapSel = 0;
    priv.save();
    ui.lastTick = Date.now();
    priv.render();
    window.scrollTo(0, 0);
  }
  // The run is over: the week's best only. No Pips, no Stats run, no level opens, no Mastery, no results row.
  priv.echoFinish = function (s) {
    if (s.recorded) return;
    s.recorded = true;
    var rec = read(), was = rec.best;
    write(D.echoAdd(rec, s));
    s.echoBest = rec.best; s.echoNew = rec.best > was;
  };
  priv.echoOver = function (s) {
    var n = D.echoWon(s), o = s.over;
    $('ov-banner').innerHTML = 'Echo Tower<small>' + (o.won ? 'All 5 fights won!' : (s.fight ? 'The ' + esc(priv.foeName ? priv.foeName(s.fight.foe) : s.fight.foe) + ' won' : 'The climb ended') + ' at fight ' + Math.min(5, n + 1) + '.') + '</small>';
    $('ov-score').textContent = n + ' of 5';
    $('ov-score').nextElementSibling.textContent = 'Fights won';
    $('ov-rows').innerHTML = '<li><span>Best this week</span><span><b>' + (s.echoBest != null ? s.echoBest : n) + ' of 5</b>' + (s.echoNew ? ' (new)' : '') + '</span></li>' +
      '<li><span>Time</span><span class="muted">' + D.mmss(s.elapsed) + '</span></li>';
    $('ov-pips').hidden = false;
    $('ov-pips').innerHTML = '<span class="muted">No Pips in the tower. A new tower each Monday.</span>';
    $('ov-next').hidden = true; $('ov-retrybox').hidden = true;
    $('over').classList.add('echoov');   // css/echo.css: no code table, share or Same code again (a tower is not a run code)
    var b = $('ov-echo'); b.hidden = false;
    b.onclick = function () { ui.S = null; climb(s.weapon); };
  };
  priv.echoCover = cover;
  priv.echoClear = function () { $('over').classList.remove('echoov'); var b = $('ov-echo'); if (b) b.hidden = true; var sc = $('ov-score'); if (sc && sc.nextElementSibling) sc.nextElementSibling.textContent = 'Score'; };
  cover();
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden && !$('cover').hidden) cover(); });
})();
