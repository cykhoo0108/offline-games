// Pip Hatchery rules, part 7: the host phone at a table. It is the draft board: the pool of each round (from the
// code and the table size), whose pick (snake order), the picks so far, the left-over die, Back one. It keeps no
// sheet (Host + Play keeps seat 1's sheet in a normal game next to it). Pure.
(function (root) {
  'use strict';
  var H = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Hatch;

  H.hostNew = function (code, size, names, map) {
    size = Math.max(2, Math.min(4, size || 2));
    var n = (names || []).slice(0, size);
    for (var i = n.length; i < size; i++) n.push('Seat ' + (i + 1));
    return { v: 1, code: H.codeOk(code) ? code : H.randomCode(), size: size, names: n.map(function (x) { return String(x).slice(0, 12); }),
      map: map === 'B' ? 'B' : 'A', r: 0, picks: [], hist: [], over: false };
  };
  H.hostSeed = function (h) { return H.seedOf(h.code); };
  H.hostPool = function (h) { return H.pool(H.hostSeed(h), h.r, h.size); };
  H.hostOrder = function (h) { return H.order(h.r, h.size); };
  // The seat to pick now, or null when every seat has its 2 dice.
  H.hostWho = function (h) { var o = H.hostOrder(h); return h.picks.length < o.length ? o[h.picks.length] : null; };
  H.hostPick = function (h, i) {
    if (h.over || H.hostWho(h) === null || !(i >= 0 && i < H.poolSize(h.size)) || h.picks.indexOf(i) >= 0) return false;
    h.picks.push(i);
    return true;
  };
  // Back one: undo the last pick, or go back into the last round when none is picked yet.
  H.hostBack = function (h) {
    if (h.picks.length) { h.picks.pop(); return true; }
    if (h.r > 0 && h.hist.length) { h.r--; h.picks = h.hist.pop(); h.over = false; return true; }
    return false;
  };
  H.hostLeft = function (h) {
    if (H.hostWho(h) !== null) return -1;
    for (var i = 0; i < H.poolSize(h.size); i++) if (h.picks.indexOf(i) < 0) return i;
    return -1;
  };
  // The dice a seat took this round (indexes into the pool).
  H.hostTaken = function (h, seat) {
    var o = H.hostOrder(h), out = [];
    h.picks.forEach(function (i, k) { if (o[k] === seat) out.push(i); });
    return out;
  };
  H.hostNext = function (h) {
    if (H.hostWho(h) !== null || h.over) return false;
    h.hist.push(h.picks); h.picks = [];
    if (h.r + 1 >= H.ROUNDS) { h.over = true; return true; }
    h.r++;
    return true;
  };
  H.hostValid = function (h) { return !!(h && h.v === 1 && H.codeOk(h.code) && h.size >= 2 && h.size <= 4 && Array.isArray(h.picks) && h.r >= 0 && h.r < H.ROUNDS); };

  if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(typeof window !== 'undefined' ? window : globalThis);
