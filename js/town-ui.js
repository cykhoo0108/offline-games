// The Pip Town page (v1.228.0, Linked games Phase 4, offline-apps-design/linked-games/phase4/). Your Pip on a hill,
// then one street a Passport page with one lot a game. A lot opens a sheet: Build (needs the stamp), Light up
// (5 play days), Raise the flag (12), each for Pennies. The Wardrobe sheet puts hats, coats and badges on your Pip.
// Rules: js/link-town.js. Art: js/town-art.js. Styles: css/town.css. Light only. Effects off or reduced motion: no motion.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, A = root.OGTownArt, doc = root.document;
  if (!L || !L.townOf || !U || !A || !doc.getElementById('tw')) return;
  var $ = function (id) { return doc.getElementById(id); };
  var D = L.DATA, st = U.store(), cur = null, slot = 'hat';
  var SLOT_NAME = { hat: 'Hats', coat: 'Coats', badge: 'Badges' };
  $('tw-coin').innerHTML = U.ART.penny;
  $('tw-sky').innerHTML = A.SKY;

  function say(t) { $('tw-say').textContent = t; }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function art(lot, kind, stage) { return A.building(kind, stage, Object.assign(A.colours(lot.i, lot.glyph), { ready: lot.stamp })); }
  // The short line under a lot.
  function line(l) {
    if (l.stage === 3) return '\u2605 Flag up';
    if (!l.stamp) return 'No stamp yet';
    var n = l.next;
    if (n.why === 'days') return l.pd + ' of ' + n.days + ' days';
    return n.name.split(' ')[0] + ' \u00b7 ' + (n.free ? 'Free' : n.price);
  }

  function draw() {
    var s = L.read(st), t = L.townOf(s);
    $('tw-n').textContent = String(s.coins);
    $('tw-me').innerHTML = A.pip(L.wearOf(s), { wave: true, title: 'Your Pip' + wornWords(s) });
    $('tw-count').textContent = t.built + ' of ' + t.all + ' built' + (t.flags ? ' \u00b7 ' + plural(t.flags, 'flag', 'flags') : '') + (t.ready && s.on ? ' \u00b7 ' + t.ready + ' ready' : '');
    $('tw-off').hidden = !!s.on;
    var fr = L.townFree ? L.townFree(s) : null, fe = $('tw-free');   // v1.230.0 a big win's free stage
    if (fe) { fe.hidden = !fr; fe.textContent = fr ? 'Free stage for ' + fr.name + ': a big win gave it. Its lot says Free.' : ''; }
    var box = $('tw-streets');
    box.textContent = '';
    t.streets.forEach(function (sr) {
      var sec = doc.createElement('section'), ul = doc.createElement('ul');
      sec.className = 'tw-street tw-k-' + sr.kind;
      sec.setAttribute('aria-labelledby', 'tw-h-' + sr.page);
      sec.innerHTML = '<h2 class="tw-sn"><span class="tw-sign" id="tw-h-' + sr.page + '">' + U.esc(sr.name) + ' Street</span><small>' + sr.built + ' of ' + sr.lots.length + ' built</small></h2>';
      ul.className = 'tw-lots';
      sr.lots.forEach(function (l) {
        var li = doc.createElement('li'), b = doc.createElement('button');
        b.type = 'button'; b.className = 'tw-lot tw-l' + l.stage + (l.next.ok && s.coins >= l.next.price && s.on ? ' tw-can' : '') + (l.next.free ? ' tw-free' : '');
        b.dataset.game = l.id;
        b.setAttribute('aria-label', l.name + ': ' + stageWords(l, sr));
        b.innerHTML = '<span class="tw-art">' + art(l, sr.kind, l.stage) + '</span><b>' + U.esc(l.name) + '</b><span class="tw-ln">' + U.esc(line(l)) + '</span>';
        b.addEventListener('click', function () { openLot(l.id); });
        li.appendChild(b); ul.appendChild(li);
      });
      sec.appendChild(ul); box.appendChild(sec);
    });
    if (root.OGTownClimb) root.OGTownClimb.draw(box, st);   // v1.231.0 the Climb Yard (js/town-climb.js), under Adventure Street
  }
  function wornWords(s) {
    var w = L.wearOf(s), names = D.SLOTS.map(function (k) { return w[k] && L.WEAR[w[k]] ? L.WEAR[w[k]].name : ''; }).filter(Boolean);
    return names.length ? ', wearing ' + names.join(', ') : '';
  }
  function stageWords(l, sr) {
    if (l.stage === 3) return sr.kname + ', lit, flag up';
    if (l.stage === 2) return sr.kname + ', lit. ' + nextWords(l);
    if (l.stage === 1) return sr.kname + ', built. ' + nextWords(l);
    return (l.stamp ? 'an empty lot, ready to build. ' : 'an empty lot. ') + nextWords(l);
  }
  function nextWords(l) {
    var n = l.next;
    if (n.why === 'top') return 'Fully grown.';
    if (n.why === 'stamp') return 'Win a game of ' + l.name + ' to get its stamp, then build here.';
    if (n.why === 'days') return n.name + ' after ' + n.days + ' play days: ' + l.pd + ' so far.';
    return n.free ? n.name + ', free: a big win gave it.' : n.name + ' for ' + n.price + ' Pennies.';
  }

  // ---- The lot sheet
  function find(g) {
    var s = L.read(st), t = L.townOf(s), hit = null;
    t.streets.forEach(function (sr) { sr.lots.forEach(function (l) { if (l.id === g) hit = { l: l, sr: sr, s: s }; }); });
    return hit;
  }
  function openLot(g) {
    cur = g; fillLot();
    $('tw-lot-say').textContent = '';
    var d = $('tw-lot');
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
  }
  function fillLot() {
    var x = find(cur);
    if (!x) return;
    var l = x.l, n = l.next, go = $('tw-lot-go');
    $('tw-lot-h').textContent = l.name + ' ' + x.sr.kname;
    $('tw-lot-art').innerHTML = art(l, x.sr.kind, l.stage);
    $('tw-lot-st').textContent = stageWords(l, x.sr);
    var dd = $('tw-lot-days');
    dd.hidden = !(n.days && l.stamp && n.why !== 'top');
    if (!dd.hidden) {
      var k = Math.min(l.pd, n.days);
      dd.innerHTML = '<span class="tw-bar" aria-hidden="true"><i style="width:' + Math.round(k / n.days * 100) + '%"></i></span><span>' + k + ' of ' + n.days + ' play days</span>';
    }
    go.hidden = n.why === 'top' || n.why === 'stamp';
    go.textContent = n.name + ' \u00b7 ' + (n.free ? 'Free' : n.price);   // v1.230.0 a big win's free stage
    go.disabled = !n.ok || x.s.coins < n.price || !x.s.on;
    go.setAttribute('aria-label', n.free ? n.name + ', free from a big win' : n.name + ' for ' + n.price + ' Pip Pennies' + (x.s.coins < n.price ? '. You have ' + x.s.coins + '.' : ''));
    $('tw-lot-play').href = '../games/' + l.id + '/';
    $('tw-lot-play').textContent = 'Play ' + l.name;
  }
  $('tw-lot-go').addEventListener('click', function () {
    var r = L.build(st, cur, new Date()), x;
    if (!r.ok) { $('tw-lot-say').textContent = r.why === 'coins' ? 'Not enough Pennies yet.' : r.why === 'off' ? 'Linked games is off.' : 'Not yet.'; fillLot(); return; }
    x = find(cur);
    var words = r.stage === 1 ? 'Built!' : r.stage === 2 ? 'Lit up!' : 'Flag up!';
    $('tw-lot-say').textContent = words + ' ' + x.l.name + ' ' + x.sr.kname + '. ' + plural(r.coins, 'Penny', 'Pennies') + ' left.';
    say(words);
    draw(); fillLot();
    pop($('tw-lot-art'), r.stage);
    var lot = doc.querySelector('.tw-lot[data-game="' + cur + '"]');
    if (lot) pop(lot, r.stage);
  });
  // A small celebration: the building rises from the ground with a dust puff; a flag runs up its pole.
  function pop(el, stage) {
    if (U.calm()) return;
    el.classList.remove('tw-pop', 'tw-pop1', 'tw-pop2', 'tw-pop3'); void el.offsetWidth;
    el.classList.add('tw-pop', 'tw-pop' + stage);
    setTimeout(function () { el.classList.remove('tw-pop', 'tw-pop' + stage); }, 1200);
    if (root.FX && root.FX.burst) { try { root.FX.burst(el, stage === 3 ? 14 : 10); } catch (e) { /* effects are extra */ } }
  }

  // ---- The wardrobe
  function openWard() {
    slot = slot || 'hat'; fillWard();
    $('tw-ward-say').textContent = '';
    var d = $('tw-ward');
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
  }
  function fillWard() {
    var s = L.read(st), list = L.wardrobe(s), w = L.wearOf(s), tabs = $('tw-tabs');
    $('tw-try').innerHTML = A.pip(w, { wave: true, title: 'Your Pip' + wornWords(s) }) + '<p>' + U.esc(plural(s.coins, 'Penny', 'Pennies')) + '</p>';
    tabs.textContent = '';
    D.SLOTS.forEach(function (k) {
      var b = doc.createElement('button'), own = list.filter(function (x) { return x.slot === k && x.own; }).length, all = list.filter(function (x) { return x.slot === k; }).length;
      b.type = 'button'; b.className = 'tw-tab'; b.id = 'tw-tab-' + k; b.setAttribute('role', 'tab');
      b.setAttribute('aria-selected', String(k === slot)); b.tabIndex = k === slot ? 0 : -1;
      b.innerHTML = SLOT_NAME[k] + ' <span>' + own + '/' + all + '</span>';
      b.addEventListener('click', function () { slot = k; fillWard(); $('tw-tab-' + k).focus(); });
      b.addEventListener('keydown', function (e) {
        var i = D.SLOTS.indexOf(slot), j = e.key === 'ArrowRight' ? i + 1 : e.key === 'ArrowLeft' ? i - 1 : -9;
        if (j === -9) return;
        e.preventDefault(); slot = D.SLOTS[(j + 3) % 3]; fillWard(); $('tw-tab-' + slot).focus();
      });
      tabs.appendChild(b);
    });
    var ul = $('tw-items');
    ul.setAttribute('aria-labelledby', 'tw-tab-' + slot);
    ul.textContent = '';
    list.filter(function (x) { return x.slot === slot; }).forEach(function (x) {
      var li = doc.createElement('li'), look = {}; look[slot] = x.id;
      li.className = 'tw-item' + (x.own ? ' own' : x.ready ? ' ready' : ' locked') + (x.on ? ' on' : '');
      var sub = x.own ? (x.on ? 'Wearing' : 'Yours') : x.ready ? 'Earned! ' + x.task + '.' : x.price ? x.price + ' Pennies' : x.task + (x.need > 1 ? '. ' + x.have + ' of ' + x.need : '');
      li.innerHTML = '<span class="tw-ia">' + A.pip(look) + '</span><span class="tw-it"><b>' + U.esc(x.name) + '</b><span>' + U.esc(sub) + '</span></span>';
      var b = doc.createElement(x.own || x.ready || x.price || !x.go ? 'button' : 'a');
      if (x.own) { b.textContent = x.on ? 'Take off' : 'Wear'; b.className = 'btn' + (x.on ? '' : ' primary'); }
      else if (x.ready) { b.textContent = 'Claim'; b.className = 'btn primary'; b.disabled = !s.on; }
      else if (x.price) { b.textContent = 'Buy \u00b7 ' + x.price; b.className = 'btn primary'; b.disabled = !s.on || s.coins < x.price; }
      else if (x.go) { b.textContent = 'Go'; b.className = 'btn'; b.href = '../games/' + x.go + '/'; b.setAttribute('aria-label', 'Go to ' + U.gameName(x.go)); }
      else { b.textContent = x.have + '/' + x.need; b.className = 'btn'; b.disabled = true; }
      if (b.tagName === 'BUTTON') b.type = 'button';
      b.addEventListener('click', function () { act(x); });
      li.appendChild(b); ul.appendChild(li);
    });
  }
  function act(x) {
    if (x.go && !x.own && !x.price && !x.ready) return;   // the Go link
    var msg;
    if (x.own) { L.wear(st, x.slot, x.on ? '' : x.id); msg = x.on ? x.name + ' off.' : 'Your Pip wears the ' + x.name + '.'; }
    else {
      var r = x.ready ? L.claimWear(st, x.id, new Date()) : L.buyWear(st, x.id, new Date());
      if (!r.ok) { $('tw-ward-say').textContent = r.why === 'coins' ? 'Not enough Pennies yet.' : r.why === 'off' ? 'Linked games is off.' : 'Could not get it.'; return; }
      L.wear(st, x.slot, x.id); msg = (x.ready ? 'Yours: the ' : 'Bought the ') + x.name + '. Your Pip wears it.';
    }
    $('tw-ward-say').textContent = msg;
    fillWard(); draw();
    if (!U.calm()) { var p = $('tw-try').querySelector('.tw-pip'); if (p) { p.classList.add('tw-hop'); setTimeout(function () { p.classList.remove('tw-hop'); }, 700); } }
  }
  $('tw-dress').addEventListener('click', openWard);
  Array.prototype.forEach.call(doc.querySelectorAll('.tw-sheet'), function (d) {
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) d.close ? d.close() : d.removeAttribute('open'); });
  });
  // A link with #dress opens the wardrobe (the Home card's Pip).
  draw();
  if (root.location && root.location.hash === '#dress') openWard();
  root.addEventListener('pageshow', draw);
  root.addEventListener('storage', function (e) { if (e.key === L.KEY) draw(); });
})(typeof window !== 'undefined' ? window : globalThis);
