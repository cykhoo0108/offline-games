// Home menu, Linked games Phase 4 (v1.228.0, offline-apps-design/linked-games/phase4/): the Pip Town card under the
// Rewards card. Your Pip in its look, the newest buildings in a strip, how many are built and ready, and Visit. Shows
// once you have a stamp and Linked games is on. The art is light in both themes (it sits in its own sky window).
// Rules: js/link-town.js; art: js/town-art.js; styles: css/town-card.css.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, A = root.OGTownArt, doc = root.document;
  if (!L || !L.townOf || !U || !A || !doc || !doc.getElementById('twc')) return;
  var $ = function (id) { return doc.getElementById(id); };
  function draw() {
    var s = L.read(U.store()), card = $('twc');
    card.hidden = !s.on || !Object.keys(s.stamps).length;
    if (card.hidden) return;
    var t = L.townOf(s), list = L.recent(s, 4);
    $('twc-pip').innerHTML = A.pip(L.wearOf(s), { wave: true });
    $('twc-row').innerHTML = list.length ? list.map(function (b) { return '<span class="twc-b">' + A.building(b.kind, b.stage, A.colours(b.i, b.glyph)) + '</span>'; }).join('')
      : '<span class="twc-b">' + A.building('tower', 0, Object.assign(A.colours(0, '+'), { ready: true })) + '</span>';
    $('twc-n').textContent = t.built + ' of ' + t.all + ' built';
    $('twc-r').textContent = t.ready ? U.plural(t.ready, 'lot', 'lots') + ' ready to build or grow' : t.built ? 'Play more days to grow them' : 'Build your first lot';
    card.setAttribute('aria-label', 'Pip Town: ' + t.built + ' of ' + t.all + ' built' + (t.ready ? ', ' + t.ready + ' ready' : ''));
  }
  draw();
  root.addEventListener('pageshow', draw);
  root.addEventListener('storage', function (e) { if (e.key === L.KEY) draw(); });
  root.addEventListener('focus', draw);
})(typeof window !== 'undefined' ? window : globalThis);
