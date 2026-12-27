// Pip Swap items (v1.184.0, offline-apps-design/pipswap-items): the item table, the bag in the save (sv.items), and using
// an item on a game. Rules only, no DOM; runs in the page (window.PipSwapItems, after pipswap.js) and in Node (tests).
// One row an item; a new item is one more row (plus its art in items-ui.js).
// when: 'play' (in a level, before the end) and/or 'out' (on the Out of moves panel: it brings the level back).
// Levels only, never the Daily. Pip Farm's Trade fills the bag through js/mail.js (box 'pipswap'); stars never count the
// moves an item added (PipSwap.starLeft, S.bought). v1.223.0: Snap and Spool (Linked games) are placed on a square.
(function (root) {
  'use strict';
  var E = typeof module === 'object' && module.exports ? require('./pipswap.js') : root.PipSwap;
  var MAX = 999;
  var ITEMS = [
    { id: 'moves3', name: '+3 Moves', short: '+3', about: 'Adds 3 moves to this level. Stars still count from the level\u2019s own moves.',
      when: ['play', 'out'], mail: 'pipswap',
      use: function (S) { S.moves += 3; S.bought = (S.bought || 0) + 3; } },
    // v1.223.0 Linked games (offline-apps-design/linked-games): won in Maths dailies, claimed in the Passport (js/link.js),
    // posted to their own mail boxes. place: tap the item, then a plain button; it turns into that special. A placed one
    // never counts to a Make order (only S.made does). Not on a boss's first try.
    { id: 'snap', name: 'Snap', short: 'Snap', about: 'Tap it, then a plain button: that button turns into a Snap (clears the 3 \u00d7 3 around it when you swipe it).',
      when: ['play'], mail: 'pipswapsnap', place: true,
      put: function (S, i) { S.p[i] = E.make(E.kind(S.p[i]), E.SNAP); } },
    { id: 'spool', name: 'Spool', short: 'Spool', about: 'Tap it, then a plain button: that button turns into a Spool (swap it with a button: every button of that kind goes).',
      when: ['play'], mail: 'pipswapspool', place: true,
      put: function (S, i) { S.p[i] = E.make(0, 4); } }
  ];
  function itemOf(id) { for (var i = 0; i < ITEMS.length; i++) if (ITEMS[i].id === id) return ITEMS[i]; return null; }
  // The bag from a save (its JSON text or the parsed object): known ids only, whole counts 1-999. Anything else: empty.
  function readBag(raw) {
    var s = null, bag = {};
    try { s = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { s = null; }
    var it = s && s.items;
    if (it && typeof it === 'object' && !Array.isArray(it)) ITEMS.forEach(function (x) {
      var n = +it[x.id]; if (isFinite(n) && n >= 1) bag[x.id] = Math.min(MAX, Math.floor(n));
    });
    return bag;
  }
  function count(sv, id) { return (sv && sv.items && sv.items[id]) || 0; }
  // Adds n of an item to the bag (capped). Returns how many went in.
  function add(sv, id, n) {
    if (!itemOf(id) || !(n >= 1)) return 0;
    sv.items = sv.items || {};
    var was = count(sv, id); sv.items[id] = Math.min(MAX, was + Math.floor(n));
    return sv.items[id] - was;
  }
  // 'play', 'out' or '' (not now): a level in play, or one lost because the moves ran out (not a bobbin).
  function time(S) { return !S || S.id === 'daily' ? '' : !S.over ? 'play' : S.over === 'lost' && S.why !== 'bobbin' ? 'out' : ''; }
  // A boss's first try stays clean (DESIGN Q4): sv.bt counts the tries started of each boss (ui/core.js begin).
  function bossFirst(sv, S) { return !!(S && S.id !== 'daily' && E.isBoss && E.isBoss(S.id) && !((sv && sv.bt && sv.bt[S.id]) > 1)); }
  function canUse(sv, S, id) { var it = itemOf(id), t = time(S); return !!(it && t && it.when.indexOf(t) >= 0 && count(sv, id) > 0 && !(it.place && bossFirst(sv, S))); }
  // A square a Snap or Spool can go on: a plain button, not knotted, no bobbin, not under lint, mildew or a glass lid.
  function canPlace(S, i) {
    if (!S || !S.mask[i]) return false;
    var v = S.p[i];
    return v >= 0 && v === E.base(v) && E.kind(v) >= 0 && !E.special(v) && !(S.lint && S.lint[i]) && !(S.mold && S.mold[i]) && !(S.lid && S.lid[i]);
  }
  // Puts a Snap or Spool on square i: one from the bag, no move spent. Returns true when placed.
  function place(sv, S, id, i) {
    var it = itemOf(id);
    if (!it || !it.place || !canUse(sv, S, id) || !canPlace(S, i)) return false;
    sv.items[id]--; if (!sv.items[id]) delete sv.items[id];
    it.put(S, i);
    S.placed = (S.placed || 0) + 1;
    S.usedItems = S.usedItems || {}; S.usedItems[id] = (S.usedItems[id] || 0) + 1;
    sv.iused = sv.iused || {}; sv.iused[id] = 1;
    return true;
  }
  // Boss tries and the items used once (the "New" tag goes): small save fields, read strictly.
  function readExtra(raw) {
    var s = null, o = { bt: {}, iused: {} };
    try { s = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { s = null; }
    if (!s) return o;
    if (s.bt && typeof s.bt === 'object') for (var k in s.bt) { var n = +s.bt[k]; if (E.level(+k) && E.isBoss(+k) && n >= 1) o.bt[k] = Math.min(999, Math.floor(n)); }
    if (s.iused && typeof s.iused === 'object') ITEMS.forEach(function (x) { if (s.iused[x.id]) o.iused[x.id] = 1; });
    return o;
  }
  // A boss try started (not a resume): one more in sv.bt.
  function started(sv, S) { if (!S || S.id === 'daily' || !E.isBoss(S.id)) return; sv.bt = sv.bt || {}; sv.bt[S.id] = Math.min(999, (sv.bt[S.id] || 0) + 1); }
  // The items that fit now and are in the bag.
  function usable(sv, S) { return ITEMS.filter(function (it) { return !it.place && canUse(sv, S, it.id); }); }
  // Takes one from the bag and does its effect; on the Out of moves panel the level goes on. Returns true when used.
  function use(sv, S, id) {
    var it = itemOf(id);
    if (!canUse(sv, S, id) || it.place) return false;
    sv.items[id]--; if (!sv.items[id]) delete sv.items[id];
    var back = !!S.over;
    if (back) { S.over = null; S.stars = 0; S.why = null; }
    it.use(S);
    if (back && !E.legalMoves(S).length) E.shuffle(S);   // the last move's no-swap check was skipped when the moves ran out
    S.usedItems = S.usedItems || {}; S.usedItems[id] = (S.usedItems[id] || 0) + 1;
    return true;
  }
  // Takes the mail Pip Farm sent (each item's box, once) into the bag. Returns { id: n } of what came.
  function takeMail(sv, store, mail) {
    var got = {};
    if (!mail || !store) return got;
    ITEMS.forEach(function (it) {
      if (!it.mail) return;
      var n = 0; try { n = mail.take(store, it.mail); } catch (e) { n = 0; }
      if (n) got[it.id] = add(sv, it.id, n);
    });
    return got;
  }

  var I = { ITEMS: ITEMS, MAX: MAX, itemOf: itemOf, readBag: readBag, count: count, add: add, time: time, canUse: canUse,
    usable: usable, use: use, takeMail: takeMail, bossFirst: bossFirst, canPlace: canPlace, place: place, readExtra: readExtra, started: started };
  if (typeof module === 'object' && module.exports) module.exports = I;
  else root.PipSwapItems = I;
})(typeof window !== 'undefined' ? window : this);
