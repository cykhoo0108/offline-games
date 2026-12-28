// Home menu, Linked games Phase 8 (v1.239.0, offline-apps-design/linked-games/phase8/NOTES.md): while a seasonal festival
// runs (Kite, Rain, Lantern or Snow Week; v1.240.0 Chinese New Year), a banner in its colours above the festival week strip (its task, n of m, days
// left, the three pieces it gives; a tap opens the Collection) and a small drawing in the top bar. Linked games off, no
// festival, or the clock behind the latest day seen: both hide. Rules: js/link-fest.js; art: js/collect-art8.js;
// styles: css/fest-season.css. Looks only.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, A = root.OGCollectArt, A8 = root.OGCollectArt8, doc = root.document;
  if (!L || !L.festSeason || !U || !A || !A8 || !doc || !doc.getElementById('fsn')) return;
  var $ = function (id) { return doc.getElementById(id); };
  function bar(n, of) { var s = '<span class="fw-bar" aria-hidden="true">'; for (var i = 0; i < of; i++) s += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return s + '</span>'; }
  function draw() {
    var st = U.store(), f = L.festSeason(st), x = f.now, card = $('fsn'), deco = $('fsd');
    var show = !!(f.on && !f.clock && x);
    card.hidden = !show; deco.hidden = !show;
    doc.documentElement.classList.toggle('fsn-on', show);
    if (!show) return;
    var c = A8.COL[x.id];
    card.style.setProperty('--fsc', c[0]); card.style.setProperty('--fsl', c[1]);
    card.setAttribute('data-fest', x.id);
    $('fsn-st').innerHTML = A8.sticker(x.id);
    $('fsn-n').textContent = x.name;
    var left = x.left + (x.left === 1 ? ' day' : ' days') + ' left';
    var grp = x.k && !x.done ? ' &middot; ' + Math.min(x.groups, x.k) + ' of ' + x.k + ' groups' : '';
    // v1.240.0 Chinese New Year: today's red packet (the first win of the day).
    var pk = x.pkt ? ' &middot; ' + (x.packet ? 'Red packet opened today' : 'Red packet: +' + x.pkt + ' on your first win today') : '';
    $('fsn-s').innerHTML = x.done ? 'Done this year! Every piece is yours. &middot; ' + left + pk :
      U.esc(x.what.charAt(0).toUpperCase() + x.what.slice(1)) + '. ' + bar(x.have, x.need) + ' ' + x.have + ' of ' + x.need + grp + ' &middot; ' + left + pk;
    $('fsn-g').innerHTML = x.items.concat([x.wear]).map(function (id) { return '<i>' + A.of(id) + '</i>'; }).join('');
    card.setAttribute('aria-label', x.name + (x.done ? ': done this year, every piece is yours. ' : ': ' + x.what + ', ' + x.have + ' of ' + x.need + '. ') + left + '.' + (x.pkt ? (x.packet ? ' Red packet opened today.' : ' A red packet on your first win today.') : '') + ' Open the Collection.');
    deco.innerHTML = A8.deco(x.id);
    deco.classList.toggle('calm', U.calm());   // Effects off or reduced motion: still
  }
  draw();
  root.addEventListener('pageshow', draw);
  root.addEventListener('storage', function (e) { if (e.key === L.KEY) draw(); });
  root.addEventListener('focus', draw);
  var sw = $('ln-toggle'); if (sw) sw.addEventListener('click', function () { setTimeout(draw, 0); });
})(typeof window !== 'undefined' ? window : globalThis);
