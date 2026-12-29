// Simulate (v1.263.0): try digits on a clone of the board. Pure logic (no DOM), loaded by the number-grid games
// (Sudoku, CalcuDoku, Futoshiki, Skyscrapers via js/latin-ui.js, Hidden Sums, Letter Sums) and by
// tests/logic-simulate.test.js. The screens are js/simulate-ui.js.
//
// The game keeps playing on its own fields (S.values / S.notes, S.grid, S.map): while simulating they ARE the clone.
// The real board waits in S.sim.real, its Undo steps in S.sim.history, all inside the game save, so a reload keeps both.
//   enter(S, keys)  copy the fields named in keys into S.sim; the clone starts with no Undo steps.
//   reset(S)        throw the clone away: the real fields and Undo steps come back.
//   submit(S)       the real board comes back too, and the changes the clone made are returned for the game to
//                   apply as if typed now: [{ key, at, from, to }] (at: an index or an object key).
//   check(S)        after loading a save: drops an S.sim that does not fit the game's fields.
(function (root) {
  'use strict';
  var Sim = {};

  function copy(v) {
    if (Array.isArray(v)) return v.slice();
    if (v && typeof v === 'object') { var o = {}; for (var k in v) if (Object.prototype.hasOwnProperty.call(v, k)) o[k] = v[k]; return o; }
    return v;
  }
  function blank(v) { return v == null ? null : v; }   // an object box: missing, undefined and null are all empty

  Sim.on = function (S) { return !!(S && S.sim); };

  Sim.enter = function (S, keys) {
    if (!S || S.sim) return false;
    var real = {};
    keys.forEach(function (k) { real[k] = copy(S[k]); });
    S.sim = { keys: keys.slice(), real: real, history: S.history || [] };
    S.history = [];
    return true;
  };

  function restore(S) {
    var sim = S.sim;
    sim.keys.forEach(function (k) { S[k] = copy(sim.real[k]); });
    S.history = sim.history;
    delete S.sim;
  }

  Sim.reset = function (S) {
    if (!Sim.on(S)) return false;
    restore(S);
    return true;
  };

  // Where two copies of one field differ: array indexes, or object keys (both sides), in order.
  Sim.diff = function (a, b) {
    var out = [], i;
    if (Array.isArray(a) || Array.isArray(b)) {
      a = a || []; b = b || [];
      for (i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) out.push(i);
      return out;
    }
    a = a || {}; b = b || {};
    var seen = {};
    Object.keys(a).concat(Object.keys(b)).forEach(function (k) {
      if (seen[k]) return;
      seen[k] = 1;
      if (blank(a[k]) !== blank(b[k])) out.push(k);
    });
    return out;
  };

  // The clone's changes against the real board, without leaving Simulate.
  Sim.changes = function (S) {
    if (!Sim.on(S)) return [];
    var out = [];
    S.sim.keys.forEach(function (k) {
      var real = S.sim.real[k], clone = S[k];
      Sim.diff(real, clone).forEach(function (at) {
        var obj = !Array.isArray(clone);
        out.push({ key: k, at: at, from: obj ? blank(real[at]) : real[at], to: obj ? blank(clone[at]) : clone[at] });
      });
    });
    return out;
  };

  Sim.submit = function (S) {
    if (!Sim.on(S)) return null;
    var ch = Sim.changes(S);
    restore(S);
    return ch;
  };

  // Fill notes: every empty cell of an n x n board gets each digit 1..n not yet in its row, its column and,
  // with box = [w, h] (Sudoku: [3, 3]), its box. Notes are bit masks, bit d for digit d. A cell with a digit keeps
  // its notes. Returns a new notes array; plain elimination only (no cage, sign or clue logic).
  Sim.fillNotes = function (values, notes, n, box) {
    var out = notes.slice(), r, c, i, d;
    var row = new Array(n).fill(0), col = new Array(n).fill(0), bx = {};
    function bk(i) { return box ? (((i / n) | 0) / box[1] | 0) + ':' + ((i % n) / box[0] | 0) : ''; }
    for (i = 0; i < n * n; i++) {
      d = values[i];
      if (!d) continue;
      r = (i / n) | 0; c = i % n;
      row[r] |= 1 << d; col[c] |= 1 << d;
      if (box) bx[bk(i)] = (bx[bk(i)] || 0) | (1 << d);
    }
    var all = 0;
    for (d = 1; d <= n; d++) all |= 1 << d;
    for (i = 0; i < n * n; i++) {
      if (values[i]) continue;
      r = (i / n) | 0; c = i % n;
      out[i] = all & ~row[r] & ~col[c] & ~(box ? bx[bk(i)] || 0 : 0);
    }
    return out;
  };

  // The real board's Undo steps (a game in progress is one with steps, in Simulate too).
  Sim.history = function (S) { return S ? (S.sim ? S.sim.history : S.history) || [] : []; };

  function sameShape(a, b) {
    if (Array.isArray(a)) return Array.isArray(b) && a.length === b.length;
    return !!a && typeof a === 'object' && !Array.isArray(a) && !!b && typeof b === 'object' && !Array.isArray(b);
  }
  // valid(real): optional, the game's own check of the saved real fields (digit ranges and so on).
  Sim.check = function (S, keys, valid) {
    if (!S || !S.sim) return S;
    var sim = S.sim;
    var ok = sim && Array.isArray(sim.keys) && sim.real && typeof sim.real === 'object' && Array.isArray(sim.history) &&
      keys.length === sim.keys.length && keys.every(function (k, i) { return sim.keys[i] === k && sameShape(S[k], sim.real[k]); }) &&
      (!valid || valid(sim.real));
    if (!ok || S.solved) delete S.sim;
    return S;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = Sim;
  else root.Simulate = Sim;
})(typeof window !== 'undefined' ? window : globalThis);
