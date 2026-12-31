// The "You got" card (v1.252.0, offline-apps-design/new-ideas/reward-loop/DESIGN.md; was the one-line Linked games toast,
// v1.223.0-v1.240.0). After a win it lists everything the win gave in one card, at most 4 rows: the stamp, a full page,
// Pip Pennies (and the balance), a Snap or Spool, a link opened, a Tour task, a look, a missed daily won late, a free
// Town stage, a festival sticker, a red packet. When the balance can pay for a Pip Town stage it says so: the loop is
// win -> stamp -> Pennies -> spend in Town. One button goes where the news is (the same places the old toast went).
// Hears the 'oglink' event js/stats.js sends after OGLink.note. Styles: css/rewards.css. Effects off or reduced motion:
// no slide. On every game page that loads the Passport files (tools/defer-meta.js puts it last).
(function (root) {
  'use strict';
  var U = root.OGLinkUI, doc = root.document;
  if (!U || !doc || !root.addEventListener) return;
  var el = null, timer = 0, BASE = '', MAX = 4, pending = null;
  // The site root from this script's own src ('../../' on a game page). Set before card() builds any href: the
  // first card used to run before build() and sent 'passport/' relative to the game (a 404, v1.283.1).
  function base() {
    var sc = doc.querySelector('script[src$="link-toast.js"]');
    return sc ? sc.getAttribute('src').replace(/js\/link-toast\.js$/, '') : '';
  }
  function build() {
    el = doc.createElement('div');
    el.className = 'ln-toast lt-card' + (here('pippicnic') ? ' lt-pass' : ''); el.setAttribute('role', 'status'); el.hidden = true;
    el.innerHTML = '<div class="lt-top"><b class="lt-h">You got</b><button type="button" class="lt-x" aria-label="Close">\u00d7</button></div>' +
      '<ul class="lt-rows"></ul><p class="lt-spend" hidden></p><a class="btn primary lt-go" href="#">Open</a>';
    el.querySelector('.lt-x').addEventListener('click', hide);
    doc.body.appendChild(el);
  }
  function hide() { if (el) el.hidden = true; clearTimeout(timer); }
  function panelOpen() { return here('pippicnic') && !!doc.querySelector('#panel:not([hidden])'); }
  // Pip Picnic's active slots and tray sit at the bottom where this card normally lands. Put the card above the
  // Active slots heading (and therefore above the tray), cap its height, and let taps through its empty areas
  // (its buttons still work). Other games keep the normal bottom position.
  function place() {
    if (!el) return;
    el.style.bottom = ''; el.style.maxHeight = ''; el.style.overflowY = '';
    if (!here('pippicnic')) return;
    if (panelOpen()) { hide(); return; }
    var slots = doc.getElementById('slots'), head = slots && slots.previousElementSibling;
    var shownHead = head && /\bsec\b/.test(head.className) && head.getClientRects().length;
    var t = shownHead ? head : slots || doc.getElementById('tray');
    var r = t && t.getBoundingClientRect();
    if (!r || r.top <= 0 || r.top >= root.innerHeight) return;
    el.style.bottom = Math.round(root.innerHeight - r.top + 8) + 'px';
    el.style.maxHeight = Math.max(120, Math.round(r.top - 70)) + 'px';
    el.style.overflowY = 'auto';
  }
  function store() { try { return root.localStorage; } catch (e) { return null; } }
  function here(id) { return new RegExp('/games/' + id + '/').test(root.location.pathname); }

  // The rows and the button for one 'oglink' detail. Pure apart from reading the save: rows [{ ic, t, s }], go { href, label }.
  function card(d) {
    var L = root.OGLink, D = L.DATA, rows = [], go = null, s = null, st = store();
    if (!BASE) BASE = base();
    try { s = st ? L.read(st) : null; } catch (e) { s = null; }
    function row(ic, t, sub) { rows.push({ ic: ic, t: t, s: sub || '' }); }
    function goTo(href, label) { if (!go) go = { href: BASE + href, label: label }; }
    var game = L.BY_ID[d.game];
    // The old toast's order decides the button, so it still opens where that news lives.
    var tt = d.tour && d.tour.length && L.TASK ? L.TASK[d.tour[0]] : null;
    var wr = d.wear && d.wear.length && L.WEAR ? L.WEAR[d.wear[0]] : null;
    var op = d.open && d.open.length ? L.OPEN[d.open[0]] : null;
    var item = d.snap || d.spool;
    if (tt && !item && !op) goTo('passport/', 'Open Passport');
    if ((wr || d.late) && !item && !op) goTo(wr ? 'town/#dress' : 'passport/', wr ? 'Open Pip Town' : 'Open Passport');
    if (d.tfree && !item && !op) goTo('town/', 'Open Pip Town');
    if (((d.season && d.season.done) || (d.packet && d.packet.n) || (d.fest && d.fest.got)) && !item && !op) goTo('passport/#collection', 'See Collection');
    if (op) goTo('games/' + op.game + '/', 'Open ' + U.gameName(op.game));
    if (item && !here('pipswap')) goTo('games/pipswap/', 'Open Pip Swap');

    if (d.stamp && game) row(U.stamp(game, 0), 'Stamp: ' + game.name, 'In your Passport');
    if (d.page) row(U.ART.look, 'Full page: ' + (U.PAGE_NAME[d.page] || d.page), '+' + U.plural(D.PAY.page, 'Pip Penny', 'Pip Pennies'));
    if (d.coins) row(U.ART.penny, '+' + U.plural(d.coins, 'Pip Penny', 'Pip Pennies'), s ? 'You have ' + s.coins : '');
    if (item) row(U.ART[d.spool ? 'spool' : 'snap'], (d.snap && d.spool ? '+1 Snap and +1 Spool' : '+1 ' + (d.spool ? 'Spool' : 'Snap')) + ' for Pip Swap', here('pipswap') ? 'Pip Swap takes it.' : 'It waits in Rewards.');
    if (op) row(U.ART.open, op.name + ' is open', op.what + ' in ' + U.gameName(op.game) + '. Buy it there.' + (d.open.length > 1 ? ' +' + (d.open.length - 1) + ' more.' : ''));
    if (tt) row(U.ART.penny, d.tourAll ? 'Weekly Tour done! +' + (D.TOUR_PAY + D.TOUR_ALL) : 'Tour task done: +' + D.TOUR_PAY, tt.text + '.');
    if (wr) row(U.ART.look, 'New look: ' + wr.name, 'For your Pip. Put it on in Pip Town.');
    if (d.late) row(U.ART.look, 'Missed daily won', 'A late stick for ' + (root.OGLinkLate ? root.OGLinkLate.name(d.late) : d.late) + ' in your Passport.');
    if (d.tfree) row(U.ART.look, 'Big win! A free Town stage', 'For ' + U.gameName(d.tfree) + '. Use it in Pip Town.');
    if (d.season && d.season.done) {
      var sx = L.FESTS ? L.FESTS[d.season.id] : null, A8 = root.OGCollectArt8;
      row(A8 ? A8.sticker(d.season.id) : U.ART.look, (sx ? sx.name : 'Festival') + ' done!', d.season.got && d.season.got.length ? 'Its sticker, look and Pip piece are yours.' : '+' + U.plural(d.season.coins || 0, 'Pip Penny', 'Pip Pennies') + ': you have every piece.');
    }
    if (d.packet && d.packet.n) {
      var A9 = root.OGCollectArt8, px = L.FESTS ? L.FESTS[d.packet.id] : null;
      row(A9 && A9.packet ? '<svg viewBox="-8 -9 16 18" aria-hidden="true" class="ca">' + A9.packet(0, 0, 1) + '</svg>' : U.ART.penny, 'Red packet! +' + U.plural(d.packet.n, 'Pip Penny', 'Pip Pennies'), (px ? px.name : 'Festival') + ': one on your first win each day.');
    }
    if (d.fest && d.fest.got) {
      var fn = L.COLLECT ? L.COLLECT.FW_NAME[d.fest.group] : 'Festival week';
      row(root.OGCollectArt ? root.OGCollectArt.sticker(d.fest.group) : U.ART.look, fn + ' sticker won', '5 wins this week. It goes on your Passport.');
    }
    // The loop: what the balance buys in Pip Town now (this game's lot first, else the cheapest).
    var spend = '';
    if (s && L.townNext && s.on) {
      var best = null;
      Object.keys(s.stamps).forEach(function (g) {
        var nx = L.townNext(s, g);
        if (!nx.ok || nx.price > s.coins) return;
        var k = (g === d.game ? -1e6 : 0) + nx.price;
        if (!best || k < best.k) best = { k: k, g: g, nx: nx };
      });
      if (best) {
        var nm = U.gameName(best.g), what = ['', 'build ' + nm + '\u2019s lot', 'light up ' + nm + '\u2019s lot', 'raise ' + nm + '\u2019s flag'][best.nx.stage] || 'build in Pip Town';
        spend = best.nx.price ? 'Enough to ' + what + ' (' + best.nx.price + ')' : 'A free stage waits: ' + what;
        goTo('town/', 'Build in Town');
      }
    }
    if (d.stamp) goTo('passport/#stamps', 'See stamp');
    goTo('passport/#history', 'See History');
    if (rows.length > MAX) { var more = rows.length - (MAX - 1); rows = rows.slice(0, MAX - 1); rows.push({ ic: U.ART.gift, t: '+' + more + ' more', s: 'All of it is in History.' }); }
    return { rows: rows, go: go, spend: spend };
  }

  function show(d) {
    if (panelOpen()) { pending = d; hide(); return; }
    pending = null;
    var c = card(d);
    if (!c.rows.length) return;
    if (!el) build();
    el.querySelector('.lt-rows').innerHTML = c.rows.map(function (r) {
      return '<li><span class="rw-ic">' + r.ic + '</span><span class="lt-t"><b>' + U.esc(r.t) + '</b>' + (r.s ? '<span>' + U.esc(r.s) + '</span>' : '') + '</span></li>';
    }).join('');
    var sp = el.querySelector('.lt-spend'); sp.hidden = !c.spend; sp.textContent = c.spend;
    var a = el.querySelector('.lt-go'); a.href = c.go.href; a.textContent = c.go.label;
    el.hidden = false; el.classList.remove('lt-in'); void el.offsetWidth;
    place();
    if (!U.calm()) el.classList.add('lt-in');
    clearTimeout(timer); timer = setTimeout(hide, 6000 + 1500 * c.rows.length);
  }
  root.addEventListener('oglink', function (e) {
    var d = e.detail || {};
    // After the win panel is up, and after a big-win moment (js/bigwin.js) has gone: never on top of it.
    var tries = 0;
    function later() {
      if (root.BigWin && root.BigWin.up() && tries++ < 40) { setTimeout(later, 300); return; }
      try { show(d); } catch (x) { /* the card never breaks a game */ }
    }
    setTimeout(later, 700);
  });
  // The win/stuck panel is modal for the reward card: queue a card that arrives while it is open, and show it
  // once the panel closes (Play again / Next level / Retry). Other games never set pending.
  (function watchPanel() {
    var p = doc.getElementById('panel');
    if (!p || !root.MutationObserver) return;
    new root.MutationObserver(function () {
      if (!p.hidden && pending) { hide(); return; }
      if (p.hidden && pending) { var d = pending; pending = null; setTimeout(function () { show(d); }, 0); }
    }).observe(p, { attributes: true, attributeFilter: ['hidden'] });
  })();
  root.addEventListener('resize', function () { if (el && !el.hidden) place(); });
  root.OGLinkToast = { card: card, show: show };
})(typeof window !== 'undefined' ? window : globalThis);
