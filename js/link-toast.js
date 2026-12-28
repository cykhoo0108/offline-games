// Linked games toast (v1.223.0) on the Maths game pages (v1.227.0: also a Weekly Tour task done; v1.228.0: a new Pip look, a missed daily won; v1.229.0: a festival week sticker): a Maths daily won shows "+1 Snap for Pip Swap" (the 3rd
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
    // v1.227.0 Phase 3: a Weekly Tour task done (and no item or open to show): its words, +2 (+10 for all 5), Open to the Passport.
    var L = root.OGLink, tt = d.tour && d.tour.length && !d.snap && !d.spool && !(d.open && d.open.length) ? L.TASK[d.tour[0]] : null;
    if (tt) {
      el.querySelector('.rw-ic').innerHTML = U.ART.penny;
      el.querySelector('b').textContent = d.tourAll ? 'Weekly Tour done! +' + (L.DATA.TOUR_PAY + L.DATA.TOUR_ALL) : 'Tour task done: +' + L.DATA.TOUR_PAY;
      el.querySelector('.lt-t span').textContent = tt.text + '.';
      el.querySelector('a').href = BASE + 'passport/';
      el.hidden = false; el.classList.remove('lt-in'); void el.offsetWidth;
      if (!U.calm()) el.classList.add('lt-in');
      clearTimeout(timer); timer = setTimeout(hide, 7000);
      return;
    }
    // v1.228.0 Phase 4: a new look for your Pip (Open: Pip Town's wardrobe), or a missed daily won late (Open: the Passport).
    var wr = !d.snap && !d.spool && !(d.open && d.open.length) && d.wear && d.wear.length && L.WEAR ? L.WEAR[d.wear[0]] : null;
    if (wr || (d.late && !d.snap && !d.spool && !(d.open && d.open.length))) {
      el.querySelector('.rw-ic').innerHTML = U.ART.look;
      el.querySelector('b').textContent = wr ? 'New look: ' + wr.name : 'Missed daily won';
      el.querySelector('.lt-t span').textContent = wr ? 'For your Pip. Put it on in Pip Town.' : 'A late stick for ' + (root.OGLinkLate ? root.OGLinkLate.name(d.late) : d.late) + ' in your Passport.';
      el.querySelector('a').href = BASE + (wr ? 'town/#dress' : 'passport/');
      el.hidden = false; el.classList.remove('lt-in'); void el.offsetWidth;
      if (!U.calm()) el.classList.add('lt-in');
      clearTimeout(timer); timer = setTimeout(hide, 7000);
      return;
    }
    // v1.230.0 Phase 5.1: a big win gave this game's Pip Town lot a free next stage. Open: Pip Town.
    if (d.tfree && !d.snap && !d.spool && !(d.open && d.open.length)) {
      el.querySelector('.rw-ic').innerHTML = U.ART.look;
      el.querySelector('b').textContent = 'Big win! A free Town stage';
      el.querySelector('.lt-t span').textContent = 'For ' + U.gameName(d.tfree) + '. Use it in Pip Town.';
      el.querySelector('a').href = BASE + 'town/';
      el.hidden = false; el.classList.remove('lt-in'); void el.offsetWidth;
      if (!U.calm()) el.classList.add('lt-in');
      clearTimeout(timer); timer = setTimeout(hide, 7000);
      return;
    }
    // v1.239.0 Phase 8: a seasonal festival's task done (js/link-fest.js): its pieces are yours (or Pennies, all owned).
    if (d.season && d.season.done && !d.snap && !d.spool && !(d.open && d.open.length)) {
      var sx = L.FESTS ? L.FESTS[d.season.id] : null, A8 = root.OGCollectArt8;
      el.querySelector('.rw-ic').innerHTML = A8 ? A8.sticker(d.season.id) : U.ART.look;
      el.querySelector('b').textContent = (sx ? sx.name : 'Festival') + ' done!';
      el.querySelector('.lt-t span').textContent = d.season.got && d.season.got.length ? 'Its sticker, look and Pip piece are yours.' : '+' + U.plural(d.season.coins || 0, 'Pip Penny', 'Pip Pennies') + ': you have every piece.';
      el.querySelector('a').href = BASE + 'passport/#collection';
      el.hidden = false; el.classList.remove('lt-in'); void el.offsetWidth;
      if (!U.calm()) el.classList.add('lt-in');
      clearTimeout(timer); timer = setTimeout(hide, 8000);
      return;
    }
    // v1.240.0 Chinese New Year: the day's red packet (its first win of the day). Open: the Collection.
    if (d.packet && d.packet.n && !d.snap && !d.spool && !(d.open && d.open.length) && !(d.fest && d.fest.got)) {
      var A9 = root.OGCollectArt8, px = L.FESTS ? L.FESTS[d.packet.id] : null;
      el.querySelector('.rw-ic').innerHTML = A9 && A9.packet ? '<svg viewBox="-8 -9 16 18" aria-hidden="true" class="ca">' + A9.packet(0, 0, 1) + '</svg>' : U.ART.penny;
      el.querySelector('b').textContent = 'Red packet! +' + U.plural(d.packet.n, 'Pip Penny', 'Pip Pennies');
      el.querySelector('.lt-t span').textContent = (px ? px.name : 'Festival') + ': one on your first win each day.';
      el.querySelector('a').href = BASE + 'passport/#collection';
      el.hidden = false; el.classList.remove('lt-in'); void el.offsetWidth;
      if (!U.calm()) el.classList.add('lt-in');
      clearTimeout(timer); timer = setTimeout(hide, 6000);
      return;
    }
    // v1.229.0 Phase 5.0: the festival week sticker won (5 wins in the week's group). Open: the Collection.
    if (d.fest && d.fest.got && !d.snap && !d.spool && !(d.open && d.open.length)) {
      var fn = L.COLLECT ? L.COLLECT.FW_NAME[d.fest.group] : 'Festival week';
      el.querySelector('.rw-ic').innerHTML = root.OGCollectArt ? root.OGCollectArt.sticker(d.fest.group) : U.ART.look;
      el.querySelector('b').textContent = fn + ' sticker won';
      el.querySelector('.lt-t span').textContent = '5 wins this week. It goes on your Passport.';
      el.querySelector('a').href = BASE + 'passport/#collection';
      el.hidden = false; el.classList.remove('lt-in'); void el.offsetWidth;
      if (!U.calm()) el.classList.add('lt-in');
      clearTimeout(timer); timer = setTimeout(hide, 7000);
      return;
    }
    // v1.226.0 Phase 2: something opened for another game (a Pip Climb pact, a Bug Path box): its name and Open to that game.
    var op = d.open && d.open.length ? root.OGLink.OPEN[d.open[0]] : null;
    if (op) {
      el.querySelector('.rw-ic').innerHTML = U.ART.open;
      el.querySelector('b').textContent = op.name + ' is open';
      el.querySelector('.lt-t span').textContent = op.what + ' in ' + U.gameName(op.game) + '. Buy it there.' + (d.open.length > 1 ? ' +' + (d.open.length - 1) + ' more.' : '') + (d.tfree ? ' Big win: a free Town stage too.' : '');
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
    if (!d.snap && !d.spool && !(d.open && d.open.length) && !(d.tour && d.tour.length) && !(d.wear && d.wear.length) && !d.late && !(d.fest && d.fest.got) && !(d.season && d.season.done) && !d.tfree && !(d.packet && d.packet.n)) return;
    setTimeout(function () { show(d); }, 700);   // after the win panel is up
  });
})(typeof window !== 'undefined' ? window : globalThis);
