// Early modes on a game page (v1.230.0, Linked games Phase 5.1, offline-apps-design/linked-games/phase5-1/NOTES.md P1).
// Bug Path (a challenge at 2 stars), Pip Parade (Hard before the boss win) and Pip Swap (the boss gate before level 15)
// call this; the rules are in js/link-collect.js (buyEarly, earlyHas). The game decides when it may be offered (its own
// save); this file only reads and buys. Without js/link.js nothing is offered and nothing opens early.
//   OGEarly.has('bugpath', 4)    OGEarly.offer('bugpath') -> { price, on, coins, can } | null    OGEarly.buy('bugpath', 4) -> { ok, say }
(function (root) {
  'use strict';
  function L() { return root.OGLink && root.OGLink.buyEarly ? root.OGLink : null; }
  function store() { try { return root.localStorage; } catch (e) { return null; } }
  function has(game, key) { var l = L(), st = store(); return !!(l && st && l.earlyHas(st, game, key)); }
  function offer(game) {
    var l = L(), st = store(), m = l && l.CMODE ? l.CMODE[game] : null;
    if (!m || !st) return null;
    var s = l.read(st);
    return { price: m.price, on: !!s.on, coins: s.coins, can: !!s.on && s.coins >= m.price, name: m.name };
  }
  var SAY = { off: 'Turn on Linked games to open it early.', coins: 'Not enough Pip Pennies yet.', clock: 'Check the date on this phone.', own: 'Already open.' };
  function buy(game, key) {
    var l = L(), st = store();
    if (!l || !st) return { ok: false, say: 'Not on this phone.' };
    var r = l.buyEarly(st, game, key);
    return { ok: r.ok, coins: r.coins, say: r.ok ? 'Opened early. ' + r.coins + ' Pennies left.' : SAY[r.why] || 'Can not open it now.' };
  }
  // The words on the button: 'Open it early · 30'.
  function label(o, what) { return (what || 'Open it early') + ' \u00b7 ' + o.price; }
  root.OGEarly = { has: has, offer: offer, buy: buy, label: label };
})(typeof window !== 'undefined' ? window : globalThis);
