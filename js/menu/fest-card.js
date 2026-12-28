// Home menu, Linked games Phase 5.0 (v1.229.0, offline-apps-design/linked-games/phase5/NOTES.md P6, P10): the festival
// week strip under the Rewards card (this week's group: its first wins pay double, the week sticker's n of 5, days left;
// a tap opens the Collection) and the pinned item's line with Go. Linked games off hides both. Also the once-only back
// pay of link facts from Stats (js/link-collect.js backPay), on the first Home visit after the update.
// Rules: js/link-collect.js; art: js/collect-art.js; styles: css/fest-card.css.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, A = root.OGCollectArt, doc = root.document;
  if (!L || !L.festNow || !U || !A || !doc || !doc.getElementById('fw')) return;
  var $ = function (id) { return doc.getElementById(id); };
  var NAME = {}; L.DATA.PAGES.forEach(function (p) { NAME[p.id] = p.name; });
  try { L.backPay(U.store()); } catch (e) { /* never breaks Home */ }
  function bar(n, of) { var s = '<span class="fw-bar" aria-hidden="true">'; for (var i = 0; i < of; i++) s += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return s + '</span>'; }
  function draw() {
    var st = U.store(), f = L.festNow(st), card = $('fw'), pin = $('fw-pin');
    card.hidden = !f.on;
    pin.hidden = true;
    if (!f.on) return;
    card.style.setProperty('--fwc', A.STICKER[f.group][0]);
    $('fw-st').innerHTML = A.sticker(f.group);
    $('fw-st').className = 'fw-st' + (f.got ? ' got' : '');
    $('fw-n').textContent = f.name;
    var left = f.left + (f.left === 1 ? ' day' : ' days') + ' left';
    $('fw-s').innerHTML = 'First wins in ' + U.esc(NAME[f.group]) + ' pay double. ' + (f.got ? 'Sticker won!' : 'Sticker ' + bar(f.have, f.need) + ' ' + f.have + ' of ' + f.need) + ' &middot; ' + left;
    card.setAttribute('aria-label', f.name + ': first wins in ' + NAME[f.group] + ' pay double. ' + (f.got ? 'Week sticker won. ' : 'Week sticker ' + f.have + ' of ' + f.need + '. ') + left + '. Open the Collection.');
    var x = f.pin ? (/^fest\./.test(f.pin) ? null : L.itemOf(st, f.pin)) : null;
    if (x && !x.open) {
      var r = x.ready ? null : x.routes.filter(function (q) { return !q.met; })[0];
      pin.hidden = false;
      pin.href = x.ready ? 'passport/#collection' : 'games/' + ((r && r.go) || x.game) + '/';
      pin.innerHTML = A.of(x.id) + '<span>Pinned: <b>' + U.esc(x.name) + '</b>, ' + (x.ready ? 'ready to claim' : (r ? r.have + ' of ' + r.need : '')) + '</span><span>' + (x.ready ? 'Claim' : 'Go') + '</span>';
      pin.setAttribute('aria-label', 'Pinned: ' + x.name + ', ' + (x.ready ? 'ready to claim' : r ? r.task + ', ' + r.have + ' of ' + r.need : ''));
    }
  }
  draw();
  root.addEventListener('pageshow', draw);
  root.addEventListener('storage', function (e) { if (e.key === L.KEY) draw(); });
  root.addEventListener('focus', draw);
  var sw = $('ln-toggle'); if (sw) sw.addEventListener('click', function () { setTimeout(draw, 0); });
})(typeof window !== 'undefined' ? window : globalThis);
