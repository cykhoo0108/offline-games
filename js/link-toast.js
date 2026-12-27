// Linked games toast (v1.223.0) on the Maths game pages: a Maths daily won shows "+1 Snap for Pip Swap" (the 3rd
// different one "+1 Spool"), the Pennies line and Open (to Pip Swap, which claims it on open). Ignoring it is fine:
// the item waits in the Rewards box. Hears the 'oglink' event js/stats.js sends after OGLink.note. Styles: css/rewards.css.
(function (root) {
  'use strict';
  var U = root.OGLinkUI, doc = root.document;
  if (!U || !doc || !root.addEventListener) return;
  var el = null, timer = 0, BASE = '';
  function build(base) {
    BASE = base;
    el = doc.createElement('div');
    el.className = 'ln-toast'; el.setAttribute('role', 'status'); el.hidden = true;
    el.innerHTML = '<span class="rw-ic"></span><span class="lt-t"><b></b><span></span></span><a class="btn primary" href="' + base + 'games/pipswap/">Open</a><button type="button" class="lt-x" aria-label="Close">\u00d7</button>';
    el.querySelector('.lt-x').addEventListener('click', hide);
    doc.body.appendChild(el);
  }
  function hide() { if (el) el.hidden = true; clearTimeout(timer); }
  function show(d) {
    var item = d.spool ? 'spool' : 'snap';
    if (!el) build(root.document.querySelector('script[src$="link-toast.js"]').getAttribute('src').replace(/js\/link-toast\.js$/, ''));
    el.querySelector('a').href = BASE + 'games/pipswap/';
    // v1.226.0 Phase 2: something opened for another game (a Pip Climb pact, a Bug Path box): its name and Open to that game.
    var op = d.open && d.open.length ? root.OGLink.OPEN[d.open[0]] : null;
    if (op) {
      el.querySelector('.rw-ic').innerHTML = U.ART.open;
      el.querySelector('b').textContent = op.name + ' is open';
      el.querySelector('.lt-t span').textContent = op.what + ' in ' + U.gameName(op.game) + '. Buy it there.' + (d.open.length > 1 ? ' +' + (d.open.length - 1) + ' more.' : '');
      el.querySelector('a').href = BASE + 'games/' + op.game + '/';
      el.hidden = false; el.classList.remove('lt-in'); void el.offsetWidth;
      if (!U.calm()) el.classList.add('lt-in');
      clearTimeout(timer); timer = setTimeout(hide, 9000);
      return;
    }
    el.querySelector('.rw-ic').innerHTML = U.ART[item];
    el.querySelector('b').textContent = (d.snap && d.spool ? '+1 Snap and +1 Spool' : '+1 ' + (item === 'spool' ? 'Spool' : 'Snap')) + ' for Pip Swap';
    el.querySelector('.lt-t span').textContent = d.coins ? '+' + U.plural(d.coins, 'Pip Penny', 'Pip Pennies') + (d.stamp ? ' and a new stamp' : '') + '.' : 'It waits in Rewards.';
    el.hidden = false;
    el.classList.remove('lt-in'); void el.offsetWidth;
    if (!U.calm()) el.classList.add('lt-in');
    clearTimeout(timer); timer = setTimeout(hide, 7000);
  }
  root.addEventListener('oglink', function (e) {
    var d = e.detail || {};
    if (!d.snap && !d.spool && !(d.open && d.open.length)) return;
    setTimeout(function () { show(d); }, 700);   // after the win panel is up
  });
})(typeof window !== 'undefined' ? window : globalThis);
