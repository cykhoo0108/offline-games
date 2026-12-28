// Linked games Phase 7 (v1.233.0, offline-apps-design/linked-games/phase7/NOTES.md): the lock on a gated mode, read by
// its game (Chess Shuffled start, Sudoku Cross, Nonogram Pip pack). Reads og.link.v1 and the game's own record through
// OGLink.itemOf (js/link-collect.js); never writes. A mode is open by its own route (the game's own save, works with
// Linked games off), or once claimed or bought in the Passport Collection.
//   OGModeGate.state('sudoku.mode.cross') -> { open, ready, have, need, task, line }
(function (root) {
  'use strict';
  function store() { try { return root.localStorage; } catch (e) { return null; } }
  function state(id) {
    var L = root.OGLink, x = null;
    try { x = L && L.itemOf && store() ? L.itemOf(store(), id) : null; } catch (e) { x = null; }
    if (!x) return { open: false, ready: false, have: 0, need: 0, task: '', line: '' };
    var own = x.routes.filter(function (r) { return r.own; })[0] || { have: 0, need: 0, task: x.task };
    var line = x.open ? '' : x.ready ? 'Ready: claim it in your Passport Collection.' : own.task + ' to open it. ' + own.have + ' of ' + own.need + '.';
    return { open: !!x.open, ready: !!x.ready, have: own.have, need: own.need, task: own.task, line: line, name: x.name };
  }
  root.OGModeGate = { state: state };
})(typeof window !== 'undefined' ? window : globalThis);
