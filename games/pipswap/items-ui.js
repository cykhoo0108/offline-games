// Pip Swap items UI (v1.184.0, offline-apps-design/pipswap-items): the item buttons by the goals, the Bag row on the
// level card, "Use +3 Moves" on the Out of moves panel, and the toast when mail lands. Rules are in items.js.
// v1.223.0 Linked games: Snap and Spool (won in Maths dailies, from the Passport). Tap one by the goals, then a plain
// button: it turns into that special (ui/board.js sends the tap here). Opening Pip Swap claims what waits for it in the
// Rewards box (OGLink.claim), then takes the mail. Light mode only (an art-heavy game).
// ui/core.js makes one with PSItemsUI(ctx); ctx gives what it needs from the play screen:
//   state(), save() (the bag object), persist(), busy(), calm(), levelMoves(), say(t), toast(t), tag(t),
//   refresh() (HUD, stars, grid, board after a use), afterOut() (focus and hint when a used item ends the panel),
//   recordEnd() (count the loss), overlay (the end panel element).
(function (root) {
  'use strict';
  var I = root.PipSwapItems;
  var ART = {
    moves3: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" fill="#f0c060" stroke="#7a6a40" stroke-width="2"/><circle cx="18" cy="18" r="12.5" fill="none" stroke="#7a6a40" stroke-width="1.4" stroke-dasharray="2 2.4"/><text x="18" y="23.5" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="15" fill="#3a2f12">+3</text></svg>',
    snap: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" fill="#2f6fc0" stroke="#173a66" stroke-width="2"/><circle cx="18" cy="18" r="6.5" fill="#e4e4de" stroke="#4d4d48" stroke-width="1.2"/><circle cx="18" cy="18" r="3" fill="#9d9d96"/><circle cx="16" cy="16" r="1.2" fill="#fff"/><g stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M24.4 11.6l2.4-2.4M11.6 11.6 9.2 9.2M24.4 24.4l2.4 2.4M11.6 24.4l-2.4 2.4"/></g></svg>',
    spool: '<svg viewBox="0 0 36 36" aria-hidden="true"><ellipse cx="18" cy="32" rx="10" ry="2" fill="rgba(0,0,0,.18)"/><rect x="10.5" y="8" width="15" height="4" fill="#d8433b"/><rect x="10.5" y="12" width="15" height="4" fill="#e6ad1f"/><rect x="10.5" y="16" width="15" height="4" fill="#3f9a4f"/><rect x="10.5" y="20" width="15" height="4" fill="#2f6fc0"/><rect x="10.5" y="24" width="15" height="4" fill="#8a4fb8"/><ellipse cx="18" cy="7" rx="11" ry="3.2" fill="#c99a62" stroke="#6e4a22" stroke-width="1.2"/><ellipse cx="18" cy="29" rx="11" ry="3.2" fill="#c99a62" stroke="#6e4a22" stroke-width="1.2"/><ellipse cx="18" cy="7" rx="2.2" ry="1" fill="#6e4a22"/></svg>'
  };
  var GET = {
    moves3: 'Get more in Pip Farm (Trade, 1 a day).',
    snap: 'Get Snaps: win a Maths daily.',
    spool: 'Get Spools: 3 Maths dailies in a day.'
  };
  function linkOn() { try { return !root.OGLink || root.OGLink.isOn(localStorage); } catch (e) { return true; } }

  function PSItemsUI(ctx) {
    var bar = document.getElementById('items'), useBtn = document.getElementById('ov-use');
    // A level lost on moves with an item that can bring it back: the loss is counted only when the panel is left.
    var pending = false;
    var placing = '';   // 'snap' or 'spool' while the next square tap places it
    var fresh = {};     // items that just came in the mail: their bag tiles pop once

    // On open: claim what waits for Pip Swap in the Passport's Rewards box, then take the mail into this game's own save.
    function takeMail() {
      var got = {}, st = null;
      try { st = localStorage; } catch (e) { st = null; }
      try { if (st && root.OGLink) root.OGLink.claim(st, 'pipswap'); } catch (e) { /* the Passport never breaks the game */ }
      got = I.takeMail(ctx.save(), st, root.OGMail);
      var ids = Object.keys(got);
      if (!ids.length) return;
      ctx.persist();
      ids.forEach(function (id) { fresh[id] = 1; });
      var list = function (a) { return a.map(function (id) { return got[id] + ' ' + (got[id] === 1 ? I.itemOf(id).name : I.itemOf(id).name + 's'); }).join(' and '); };
      var farm = ids.filter(function (id) { return id === 'moves3'; }), pass = ids.filter(function (id) { return id !== 'moves3'; });
      var n = ids.reduce(function (t, id) { return t + got[id]; }, 0), words = [];
      if (farm.length) words.push('Pip Farm sent ' + got.moves3 + ' \u00d7 +3 Moves.');
      if (pass.length) words.push('From your Passport: ' + list(pass) + '.');
      setTimeout(function () { ctx.toast(words.join(' ') + ' ' + (n === 1 ? 'It is' : 'They are') + ' in your bag.'); }, 300);
    }
    // The bag on the level card: a tile an item (display only), a New tag until the first use, and how to get more.
    function bagLine(n) {
      var sv = ctx.save(), boss = n && ctx.isBoss && ctx.isBoss(n), first = boss && !((sv.bt && sv.bt[n]) >= 1);
      var on = linkOn(), show = I.ITEMS.filter(function (it) { return it.id === 'moves3' || on || I.count(sv, it.id); });
      var tiles = show.map(function (it) {
        var c = I.count(sv, it.id), nw = it.place && c && !(sv.iused && sv.iused[it.id]);
        return '<li class="bt' + (c ? '' : ' none') + (fresh[it.id] && !ctx.calm() ? ' got' : '') + '" data-item="' + it.id + '">' + (nw ? '<span class="new">New</span>' : '') +
          '<span class="n">' + c + '</span>' + ART[it.id] + '<b>' + it.name + '</b><span class="sr-only">: ' + c + ' in the bag.</span></li>';
      }).join('');
      fresh = {};
      var places = show.filter(function (it) { return it.place && I.count(sv, it.id); });
      var how = places.length ? '<p class="bhow">In the level: tap ' + places.map(function (it) { return it.name; }).join(' or ') + ', then a plain button. It turns into ' + (places.length > 1 ? 'that one' : 'a ' + places[0].name) + '.' + (first ? ' Not on a boss\u2019s first try.' : '') + '</p>' : '';
      var get = on ? GET.snap + ' ' + GET.spool : 'Bag: get +3 Moves in Pip Farm.';
      return '<div class="bag" id="lc-bag"><p class="bl">Bag: take into the level</p><ul class="btiles">' + tiles + '</ul>' + how + '<p class="bget muted">' + get + '</p></div>';
    }
    // A button an item by the goals (levels only; the Daily has none). Snap and Spool show only when you have one.
    function build() {
      var S = ctx.state(), sv = ctx.save();
      bar.innerHTML = '';
      if (bar.parentNode) bar.parentNode.classList.remove('imany');
      if (!S || S.id === 'daily') return;
      I.ITEMS.forEach(function (it) {
        var n = I.count(sv, it.id);
        if (it.place && !n) return;
        var b = document.createElement('button');
        b.type = 'button'; b.className = 'itm' + (n ? '' : ' none') + (placing === it.id ? ' on' : ''); b.dataset.item = it.id;
        if (it.place) b.setAttribute('aria-pressed', String(placing === it.id));
        b.setAttribute('aria-label', n ? (it.place ? 'Place ' : 'Use ') + it.name + ', ' + n + ' left. ' + it.about : it.name + ': none. ' + GET[it.id]);
        b.innerHTML = ART[it.id] + '<span class="n" aria-hidden="true">' + n + '</span>';
        bar.appendChild(b);
      });
      if (bar.parentNode) bar.parentNode.classList.toggle('imany', bar.children.length > 1);   // 2-3 items: a slimmer HUD (items.css)
    }
    function stopPlacing(words) {
      if (!placing) return false;
      placing = ''; build(); ctx.refresh();
      if (words) ctx.say(words);
      return true;
    }
    function use(id) {
      var S = ctx.state(), sv = ctx.save(), it = I.itemOf(id);
      if (!S || !it || ctx.busy()) return;
      if (S.id === 'daily') { ctx.say('Items are for levels, not the Daily.'); return; }
      if (!I.count(sv, id)) { ctx.say('No ' + it.name + '. ' + GET[id]); ctx.toast('No ' + it.name + '. ' + GET[id]); return; }
      if (it.place) {
        if (placing === id) { stopPlacing(it.name + ': put away.'); return; }
        if (S.over) return;
        if (I.bossFirst(sv, S)) { ctx.say('Not on a boss\u2019s first try. Use it from the next try.'); ctx.toast('Snaps and Spools: not on a boss\u2019s first try.'); return; }
        placing = id; build(); ctx.refresh();
        ctx.say('Tap a plain button: it turns into a ' + it.name + '. Tap ' + it.name + ' again or press Esc to stop.');
        return;
      }
      var wasOver = !!S.over;
      if (!I.use(sv, S, id)) return;
      pending = false;
      if (wasOver) ctx.overlay.classList.remove('show');
      ctx.persist(); ctx.refresh(); build();
      var b = bar.querySelector('[data-item="' + id + '"]');
      if (b && !ctx.calm()) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
      ctx.tag(it.name);
      ctx.say(it.name + ': ' + S.moves + ' moves left. Stars still count from the level\u2019s own ' + ctx.levelMoves() + ' moves.');
      if (wasOver) ctx.afterOut();
    }
    // A square tap while placing. Returns true when the tap was used here (placed or refused).
    function placeAt(i) {
      if (!placing) return false;
      var S = ctx.state(), sv = ctx.save(), it = I.itemOf(placing);
      if (!S || S.over || ctx.busy()) return true;
      if (!I.place(sv, S, placing, i)) { ctx.say('Pick a plain button: not a hole, lint, mildew, a knot, a bobbin, a lid or a special.'); return true; }
      placing = '';
      ctx.persist(); ctx.placed(i); build();
      ctx.tag(it.name + '!');
      ctx.say('A ' + it.name + ' is on the board. ' + (it.id === 'snap' ? 'Swipe it to fire it.' : 'Swap it with a button: every button of that kind goes.') + ' It does not count to a Make order.');
      return true;
    }
    bar.addEventListener('click', function (e) { var b = e.target.closest('[data-item]'); if (b) use(b.dataset.item); });
    useBtn.addEventListener('click', function () { use(this.dataset.item); });

    // After a move ends the level: true when the loss waits for the panel (an item can bring it back).
    function holdLoss() { var S = ctx.state(); pending = !!(S && S.over === 'lost' && I.usable(ctx.save(), S).length); return pending; }
    // Leaving the panel (Map, Again, Esc, Back) without using one counts the loss.
    function settle() { if (pending) { pending = false; ctx.recordEnd(); } }
    function reset() { pending = false; placing = ''; }
    // A new try (not a resume): a boss counts it, so its first try stays clean.
    function started() { I.started(ctx.save(), ctx.state()); }
    // The Out of moves panel: the item button first. Returns the item offered, or null.
    function panel() {
      var S = ctx.state(), use1 = S && S.over === 'lost' ? I.usable(ctx.save(), S)[0] : null;
      useBtn.hidden = !use1;
      if (use1) { useBtn.innerHTML = ART[use1.id] + '<span>Use ' + use1.name + ' (' + I.count(ctx.save(), use1.id) + ' left)</span>'; useBtn.dataset.item = use1.id; }
      return use1 || null;
    }
    return { takeMail: takeMail, bagLine: bagLine, build: build, use: use, holdLoss: holdLoss, settle: settle, reset: reset, panel: panel, button: useBtn,
      placing: function () { return placing; }, placeAt: placeAt, cancel: function () { return stopPlacing('Put away.'); }, started: started,
      canPlace: function (i) { return I.canPlace(ctx.state(), i); } };
  }
  root.PSItemsUI = PSItemsUI;
  root.PSItemsUI.ART = ART;
})(window);
