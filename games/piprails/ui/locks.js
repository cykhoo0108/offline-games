// Pip Rails UI, part 3b (v1.229.0, Linked games Phase 5.0): world and map locks at New game step 2. Malaysia Day is
// free. Each other map opens by its own route in this game (solo quests, a Solo game: og.piprails.quests.v1 and
// og.piprails.solo.v1, so old progress counts), or sooner by a link or Pennies in the Passport Collection
// (js/link-collect.js decides; this file only reads it). Only Solo and Host + Play are locked: Host only opens every
// world, Day and Night, and a Player phone plays the host's map (user ruling). A link-route map that is Ready is
// claimed when you choose it. Styles: css/locks.css.
(function (root) {
  'use strict';
  var U = root.RailsUI, $ = U.$;
  U.LOCKED_ROLES = { solo: 1, hostplay: 1 };
  function store() { try { return root.localStorage; } catch (e) { return null; } }
  // The lock on a map for this role: null when open (or the role has no locks), else the Collection item state.
  U.lockOf = function (role, world, side) {
    var L = root.OGLink, st = store();
    if (!U.LOCKED_ROLES[role] || !L || !L.itemOf || !st) return null;
    var x = L.itemOf(st, 'piprails.map.' + (side === 'B' ? world + 'b' : world));
    return x && !x.open ? x : null;
  };
  // Claims a Ready map (a link route met). True when it is open now.
  U.claimMap = function (x) { var L = root.OGLink, st = store(); return !!(x && x.ready && L && st && L.claimItem(st, x.id).ok); };
  function words(x) {
    var r = x.routes.filter(function (q) { return q.own; })[0] || x.routes[0], alt = x.routes.filter(function (q) { return q !== r; })[0];
    var t = r ? r.task + ', ' + r.have + ' of ' + r.need : x.task;
    if (alt) t += '. Or: ' + alt.task;
    else if (x.price) t += '. Or ' + x.price + ' Pennies in the Passport';
    return t + '.';
  }
  U.lockWords = words;
  // Paints the world cards, the Day / Night buttons and Choose for role, the world on show and the side picked.
  U.paintLocks = function (role, world, side) {
    Array.prototype.forEach.call(document.querySelectorAll('#maps [data-map]'), function (b) {
      var w = b.getAttribute('data-map'), xa = U.lockOf(role, w, 'A'), xb = U.lockOf(role, w, 'B'), el = b.querySelector('.wlock');
      if (!el) { el = document.createElement('span'); el.className = 'wlock'; b.querySelector('.bt').appendChild(el); }
      var x = side === 'B' ? xb : xa;
      b.classList.toggle('locked', !!x && !x.ready);
      el.hidden = !xa && !xb;
      var lab = (b.getAttribute('aria-label') || '').replace(/ \[[^\]]*\]$/, '');
      b.setAttribute('aria-label', x ? lab + ' [' + (x.ready ? 'Ready to claim' : 'Locked: ' + words(x)) + ']' : lab);
      el.innerHTML = !xa && !xb ? '' : '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2" fill="currentColor"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" fill="none" stroke="currentColor" stroke-width="2.2"/></svg>' +
        (xa ? (xa.ready ? 'Day: ready to claim' : 'Day locked: ' + xa.have + ' of ' + xa.need) : 'Day open') + ' &middot; ' + (xb ? (xb.ready ? 'Night: ready' : 'Night locked: ' + xb.have + ' of ' + xb.need) : 'Night open');
    });
    if (!world) return;
    Array.prototype.forEach.call(document.querySelectorAll('#side-pick [data-side]'), function (b) {
      var x = U.lockOf(role, world, b.getAttribute('data-side'));
      b.classList.toggle('locked', !!x && !x.ready);
    });
    var cur = U.lockOf(role, world, side), btn = $('b-map'), say = $('map-lock');
    if (!say) { say = document.createElement('p'); say.id = 'map-lock'; say.className = 'map-lock'; say.setAttribute('aria-live', 'polite'); btn.parentNode.insertBefore(say, btn.nextSibling); }
    if (cur && !cur.ready) { btn.disabled = true; btn.textContent = 'Locked'; say.textContent = cur.name + ': ' + words(cur); say.hidden = false; }
    else if (cur) { btn.disabled = false; btn.textContent = 'Claim and choose ' + side; say.textContent = cur.name + ' is ready: a link task opened it.'; say.hidden = false; }
    else { btn.disabled = false; say.hidden = true; say.textContent = ''; }
  };
})(typeof window !== 'undefined' ? window : globalThis);
