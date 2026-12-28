// Pip Rails UI: Long Trip (v1.234.0, Linked games Phase 7.1, offline-apps-design/linked-games/phase7-1/NOTES.md). Solo only:
// a world's Day map (leg 1), then its Night map (leg 2) with the same pencil, one score. Each leg is also a Solo game of
// its own (its quests, its best, its games: ui/sheet.js as always). The trip best a world: og.piprails.trip.v1
// (R.tripRec, logic/progress.js). Gated: open by its own route (4 quests on each of 2 worlds, this game's own save) or
// once claimed or bought in the Passport Collection (js/mode-gate.js); the world's Day and Night maps must be open too.
// Host only, Host + Play and Player never see it.
(function (root) {
  'use strict';
  var U = root.RailsUI, R = U.R, $ = U.$, ID = 'piprails.mode.trip';
  U.TKEY = 'og.piprails.trip.v1';
  var LOCK = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>';
  var TRAIN = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="2.5" y="5" width="9" height="13" rx="1.5" fill="#f6efd8" stroke="currentColor" stroke-width="1.5"/><rect x="12.5" y="5" width="9" height="13" rx="1.5" fill="#2f3f6a" stroke="currentColor" stroke-width="1.5"/><path d="M4.5 15l3-5 3 2 4-4 3 2 3-4" fill="none" stroke="#e0533f" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  U.tripRec = function () { return R.tripRec(U.get(U.TKEY)); };
  // The mode: the shared gate, or (no Linked games files) the own route read here.
  function gate() {
    var g = root.OGModeGate ? root.OGModeGate.state(ID) : null;
    if (g && (g.open || g.need)) return g;
    var q = U.questRec(), nw = 0;
    ['my', 'wilds', 'shores', 'realms', 'vale'].forEach(function (w) { if (R.questCount(q, w)[0] >= 4) nw++; });
    return { open: nw >= 2, have: Math.min(2, nw), need: 2, line: nw >= 2 ? '' : '4 quests on each of 2 worlds to open it. ' + Math.min(2, nw) + ' of 2.' };
  }
  function mapsOpen(w) { return !U.lockOf || (!U.lockOf('solo', w, 'A') && !U.lockOf('solo', w, 'B')); }
  U.tripCan = function (w) { return gate().open && mapsOpen(w); };
  // A tap on the Long Trip button: true when it may toggle; else it says why.
  U.tripTap = function (w) {
    if (U.tripCan(w)) return true;
    var l = $('trip-line'); if (l) { l.classList.remove('hit'); void l.offsetWidth; l.classList.add('hit'); }
    return false;
  };
  U.paintTrip = function (role, w) {
    var el = $('trip-pick'), p = U.setupPick();
    if (!el) return;
    el.hidden = role !== 'solo';
    if (role !== 'solo' || !w) return;
    var g = gate(), ok = g.open && mapsOpen(w);
    if (!ok && p.trip) p.trip = false;
    var b = U.tripRec().worlds[w], line = !g.open ? g.line || 'Long Trip opens after 4 quests on each of 2 worlds.' : !ok ? 'Open this world\u2019s Day and Night maps first.' : 'Day, then Night, same pencil. One score.' + (b ? ' Best ' + b.best + '.' : '');
    el.innerHTML = '<button class="btn wide tripb' + (ok ? '' : ' lk') + '" type="button" data-trip="1" aria-pressed="' + (ok && p.trip) + '"' + (ok ? '' : ' aria-disabled="true"') + '>' + (ok ? TRAIN : LOCK) + 'Long Trip' + (b && ok ? ' <small>best ' + b.best + '</small>' : '') + '</button>' +
      '<p class="trip-line" id="trip-line">' + U.esc(line) + '</p>';
    if (p.trip && ok) $('b-map').textContent = 'Choose trip';
  };

  // ---- the end of a leg ----
  function box() {
    var el = $('end-trip');
    if (!el) { el = document.createElement('div'); el.id = 'end-trip'; el.className = 'endtrip'; $('end-quests').parentNode.insertBefore(el, $('end-quests')); }
    return el;
  }
  var showEnd = U.showEnd;
  U.showEnd = function () {
    showEnd.apply(this, arguments);
    var G = U.G, el = box();
    el.hidden = !(G && G.trip && G.sheet);
    $('end-new').classList.add('primary');
    if (el.hidden) return;
    var T = G.trip, total = R.finalScore(G.sheet, true).total, w = T.w, nm = U.esc(R.MAPS[w].name);
    if (T.s.length < T.leg) { T.s.push(total); if (T.leg === 2) { var rec = U.tripRec(); T.nb = R.tripAdd(rec, w, T.s[0] + T.s[1]); U.put(U.TKEY, rec); } U.save(); }
    var d = T.s[0], n = T.leg === 2 ? T.s[1] : null, best = U.tripRec().worlds[w];
    el.innerHTML = '<h3>Long Trip &middot; ' + nm + '</h3><div class="legs"><div class="lg d">Day<b>' + d + '</b>leg 1</div><div class="lg n' + (n == null ? ' todo' : '') + '">Night<b>' + (n == null ? '?' : n) + '</b>leg 2</div></div>' +
      (n == null ? '<p class="tot">Trip so far: ' + d + '</p><button class="btn primary wide" type="button" id="b-leg2">Leg 2: Night</button>' :
        '<p class="tot" id="trip-total">Trip: ' + (d + n) + '</p><p class="muted">' + (T.nb ? 'A new Long Trip best on ' + nm + '!' : 'Best on ' + nm + ': ' + (best ? best.best : d + n) + '.') + '</p>');
    $('end-h').textContent = T.leg === 1 ? 'Leg 1 done: ' + d : 'Long Trip: ' + (d + n);
    if (n == null) { $('end-new').classList.remove('primary'); $('b-leg2').onclick = leg2; }
  };
  // Leg 2: the world's Night map, the same pencil and goals rule, a new deck.
  function leg2() {
    var G1 = U.G, T = G1.trip, mapId = R.mapOf(T.w, 'B');
    U.useMap(mapId);
    var vale = R.DATA.rule === 'stairs', st = vale ? U.set.stairs : undefined, goals = G1.goalsOn ? R.dealGoals() : [];
    var H = R.newHost(null, st);
    U.G = { v: 1, map: mapId, role: 'solo', first: G1.first, goalsOn: G1.goalsOn, goals: goals, board: false,
      sheet: R.newSheet(G1.first, goals, { stairs: st, open: H.open }), host: H, start: Date.now(), recorded: false, scores: [],
      trip: { w: T.w, leg: 2, s: T.s.slice(0, 1) } };
    U.save();
    U.show(U.playView());
    U.refresh();
    if (U.toast) U.toast('Long Trip, leg 2: the Night map.');
  }
})(typeof window !== 'undefined' ? window : globalThis);
