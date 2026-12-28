// Pip Swap screens: World 8 The Attic Trunk's lock (v1.237.0, Linked games Phase 7.2; offline-apps-design/linked-games/
// phase7-2/attic/NOTES.md). A gated world (ps-tiers.js W.gate): open by its own route (a World 7 boss beaten, this game's
// own save, Linked games off too) or once Attic Trunk is claimed or bought in the Passport Collection (js/mode-gate.js
// reads og.link.v1; this file never writes it). Locked: the world card shows a lock and the line, and nothing starts.
(function (root) {
  'use strict';
  var ui = root.PipSwapUI, E = ui.E;
  function gate(wi) { var id = E.WORLDS[wi] && E.WORLDS[wi].gate; return id && root.OGModeGate ? root.OGModeGate.state(id) : null; }
  var own = E.gateOpen;
  // the rule's own route, or the Passport
  E.gateOpen = function (sv, w) { if (own(sv, w)) return true; var g = gate(w); return !!(g && g.open); };
  // "Beat a World 7 boss to open it. 0 of 1." (the Passport's words when it has them; "Ready: claim it ..." when it waits there)
  ui.gateLine = function (wi) {
    var g = gate(wi);
    if (g && g.line) return g.line;
    var have = E.WORLDS[wi - 1].boss.some(function (n) { return !!ui.sv.best[n]; }) ? 1 : 0;
    return 'Beat a World ' + wi + ' boss to open it. ' + have + ' of 1.';
  };
})(typeof window !== 'undefined' ? window : globalThis);
