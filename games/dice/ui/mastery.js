// Pip Climb screens: Mastery (v1.231.0, offline-apps-design/linked-games/mastery/DESIGN.md). The cover's Mastery button opens
// a sheet: a block a class (its banner, then each weapon with an L3 tick and an L3+5 tick) and the Climb Tower. Each tick is a
// Pip Town piece (a pennant, a gold trophy, a class banner, the tower). A won run that earns a piece says so in a toast.
// Read only: the pieces come from this game's own record (og.dice.meta.v1 won.w, meta/player.js M.winAdd), read by
// js/link-collect.js own routes, so they work with Linked games off. Looks only: nothing here changes a run.
(function () {
  'use strict';
  var priv = window.DiceUI, L = window.OGLink, A = window.OGMasteryArt, doc = document;
  var btn = doc.getElementById('mastery-open');
  if (!priv || !btn) return;
  if (!L || !L.itemsOf || !A || !L.COLLECT || !L.COLLECT.CLIMB) { btn.hidden = true; return; }
  var CL = L.COLLECT.CLIMB, toast = priv.toast;
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function pieces() { var o = {}; try { L.itemsOf(localStorage, 'dice').forEach(function (x) { if (x.kind !== 'mode') o[x.id] = x; }); } catch (e) { /* never breaks the game */ } return o; }   // v1.234.0: the Echo Tower is a mode, not a piece
  function met(p) { return Object.keys(p).filter(function (k) { return p[k].open; }); }
  function sub() {
    var p = pieces(), n = met(p).length, all = Object.keys(p).length, ready = Object.keys(p).some(function (k) { return p[k].ready; });
    doc.getElementById('mastery-sub').innerHTML = '<b>' + n + '</b> of ' + all + ' Pip Town pieces' + (ready && L.read(localStorage).on ? '<span class="ms-dot" aria-hidden="true"></span>' : '');
    btn.setAttribute('aria-label', 'Mastery: ' + n + ' of ' + all + ' Pip Town pieces' + (ready ? ', new ones to claim' : ''));
  }

  function tick(on, gold, label) { return '<span class="ms-t' + (gold ? ' gold' : '') + (on ? ' on' : '') + '" aria-label="' + label + (on ? ' won' : ' not yet') + '">' + (on ? '\u2713 ' : '') + label + '</span>'; }
  function body() {
    var p = pieces(), n = met(p).length, s = L.read(localStorage), tw = p['dice.tower.climb'], h = '';
    h += '<p class="ms-sum"><b>' + n + ' of ' + Object.keys(p).length + '</b> pieces for your Pip Town. Win L3 with a weapon: its pennant. Win L3+5 or higher (5 threat points or more): its gold trophy.</p>';
    CL.order.forEach(function (c) {
      var k = CL.cls[c], bn = p['dice.banner.' + c], t1 = 0;
      var rows = k.weapons.map(function (w) {
        var a = p['dice.flag.' + w], b = p['dice.trophy.' + w];
        if (a.open) t1++;
        var nm = a.secret ? 'Secret weapon' : CL.names[w], line = a.secret ? 'Open it first' : b.open ? 'Pennant and gold trophy' : a.open ? 'Pennant' : '';
        return '<li><span class="ms-ic">' + (b.open ? A.trophy(w) : A.pennant(a.secret ? 'secret' : w, { off: !a.open })) + '</span><span><b>' + esc(nm) + '</b>' + (line ? '<small>' + line + '</small>' : '') + '</span>' +
          tick(a.open, false, 'L3') + tick(b.open, true, 'L3+5') + '</li>';
      }).join('');
      h += '<section class="ms-cls" aria-label="' + esc(k.name) + '"><h3><span class="ms-ban">' + A.banner(c, { off: !bn.open }) + '</span>' + esc(k.name) +
        '<small>' + (bn.open ? 'Banner up' : 'Banner: ' + t1 + ' of ' + k.weapons.length + ' pennants') + '</small></h3><ul class="ms-list">' + rows + '</ul></section>';
    });
    h += '<div class="ms-tower"><span class="ms-ic">' + A.tower({ off: !tw.open }) + '</span><span><b>Climb Tower</b><small>' + (tw.open ? 'It stands in Pip Town. Title: Climb Master.' : 'A gold trophy with all ' + tw.need + ' weapons: ' + tw.have + ' of ' + tw.need + '. Brings the title Climb Master.') + '</small></span></div>';
    h += '<p class="ms-note">' + (s.on ? 'New pieces wait in your Passport Collection to claim. They stand in Pip Town at once.' : 'Linked games is off. Your pieces still open here and stand in Pip Town.') + ' Looks only: they never change a run.</p>';
    h += '<div class="ms-acts"><a class="btn" href="../../passport/#collection">Collection</a><a class="btn primary" href="../../town/">Pip Town</a></div>';
    return h;
  }
  function dlg() {
    var d = doc.getElementById('mastery');
    if (d) return d;
    d = doc.createElement('dialog');
    d.className = 'ms'; d.id = 'mastery'; d.setAttribute('aria-labelledby', 'ms-h');
    d.innerHTML = '<div class="ms-top"><h2 id="ms-h">Mastery</h2><button type="button" class="btn ms-x" data-close aria-label="Close">\u2715</button></div><div id="ms-body"></div>';
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) d.close(); });
    d.addEventListener('close', function () { sub(); btn.focus(); });
    doc.body.appendChild(d);
    return d;
  }
  btn.addEventListener('click', function () {
    var d = dlg();
    d.querySelector('#ms-body').innerHTML = body();
    if (d.showModal) d.showModal(); else d.setAttribute('open', '');
  });

  // ui/over.js asks before and after a run's win is saved: the pieces open before, then a toast for each new one.
  function words(id) {
    var m = id.split('.'), k = m[1], x = m[2];
    if (k === 'flag') return CL.names[x] + ' pennant';
    if (k === 'trophy') return 'gold ' + CL.names[x] + ' trophy';
    if (k === 'banner') return CL.cls[x].name + ' banner';
    return 'Climb Tower';
  }
  priv.masteryMet = function () { return met(pieces()); };
  priv.masteryToast = function (before) {
    if (!before) return;
    var now = met(pieces()), got = now.filter(function (id) { return before.indexOf(id) < 0; });
    sub();
    if (!got.length) return;
    setTimeout(function () { toast('Mastery: ' + got.map(words).join(', ') + ' for your Pip Town.'); }, 900);
  };
  sub();
  doc.addEventListener('visibilitychange', function () { if (!doc.hidden) sub(); });
})();
