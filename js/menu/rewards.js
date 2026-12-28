// Home menu, Linked games (v1.223.0, offline-apps-design/linked-games): the coin chip left of Search (Pip Pennies, a red
// badge with the items to claim), the Passport row in ☰ (the same badge), the Rewards card under Continue and the
// Linked games switch in Configuration. Rules: js/link.js; the list: js/link-ui.js; styles: css/rewards.css.
// The card shows only when items wait. Its x hides it for now (OGLink.hide): it comes back when a new item comes, or the
// next day if items still wait; the chip and the ☰ row open the Passport, which has the Rewards at its top. Nothing is
// lost on x. Switch off: the chip, badge, row and card hide, and nothing new comes in.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, doc = root.document;
  if (!L || !U || !doc || !doc.getElementById('ln-chip')) return;
  var $ = function (id) { return doc.getElementById(id); };
  var chip = $('ln-chip'), card = $('rw'), ul = $('rw-list'), sw = $('ln-toggle'), BADGE = 'og.link.badge';
  $('ln-chip').querySelector('.ln-coin').innerHTML = U.ART.penny;
  card.querySelector('.rw-gift').innerHTML = U.ART.gift;

  function say(t) { $('rw-say').textContent = t; }
  function draw(first) {
    var st = U.store(), s = L.read(st), on = s.on === 1, n = L.waiting(s);
    chip.hidden = !on; $('m-pass').hidden = !on;
    var was = +(sessionGet(BADGE) || 0);
    $('ln-coins').textContent = String(s.coins);
    [$('ln-badge'), $('m-pass-n')].forEach(function (b) { b.hidden = !n; b.textContent = n ? String(n) : ''; });
    chip.setAttribute('aria-label', 'Pip Passport: ' + U.plural(s.coins, 'Pip Penny', 'Pip Pennies') + (n ? ', ' + U.plural(n, 'reward', 'rewards') + ' to claim' : ''));
    $('m-pass').setAttribute('aria-label', 'Passport' + (n ? ', ' + U.plural(n, 'reward', 'rewards') + ' to claim' : ''));
    // A new item since this tab last looked: the badge pops (the gift lands).
    if (on && n > was && !U.calm()) { chip.classList.remove('ln-bump'); void chip.offsetWidth; chip.classList.add('ln-bump'); }
    sessionSet(BADGE, String(n));
    var show = on && L.cardShown(s);
    if (show) {
      var wasHidden = card.hidden;
      U.list(ul, { max: 4, more: 'passport/', say: say, onChange: function () { draw(false); }, onClaim: function () { chip.classList.add('ln-tick'); } });
      $('rw-n').textContent = String(n);
      card.hidden = false;
      if (wasHidden && !first && !U.calm()) card.classList.add('rw-in');
    } else card.hidden = true;
    sw.setAttribute('aria-pressed', String(on));
    sw.textContent = 'Linked games: ' + (on ? 'On' : 'Off');
  }
  function sessionGet(k) { try { return root.sessionStorage.getItem(k); } catch (e) { return null; } }
  function sessionSet(k, v) { try { root.sessionStorage.setItem(k, v); } catch (e) { /* private mode */ } }

  $('rw-x').addEventListener('click', function () {
    L.hide(U.store());
    card.hidden = true;
    say('Rewards hidden for now. They wait in the Passport.');
    chip.focus();
  });
  $('rw-all').addEventListener('click', function () {
    U.claim('all', ul, { say: say, onChange: function () { draw(false); if (card.hidden) chip.focus(); } }, null);
  });
  sw.addEventListener('click', function () {
    var on = sw.getAttribute('aria-pressed') !== 'true';
    L.setOn(U.store(), on);
    draw(false);
  });
  // v1.243.0 Show all links (the Link Book, js/link-book.js): every link shows in Passport > Links. Default Off.
  var allB = $('ln-all'), Book = root.OGLinkBook;
  function drawAll() { if (!allB || !Book) return; var on = Book.showAll(U.store()); allB.setAttribute('aria-pressed', String(on)); allB.textContent = 'Show all links: ' + (on ? 'On' : 'Off'); }
  if (allB && Book) allB.addEventListener('click', function () { Book.setAll(U.store(), !Book.showAll(U.store())); drawAll(); });
  else if (allB) allB.hidden = true;
  drawAll();
  // The Passport's "Change in Configuration" link: ../#config opens the sheet here.
  if (root.location.hash === '#config') {
    try { root.history.replaceState(null, '', root.location.pathname + root.location.search); } catch (e) { /* old browsers */ }
    setTimeout(function () { var b = $('m-cfg'); if (b) b.click(); sw.focus(); }, 0);
  }
  draw(true);
  root.addEventListener('pageshow', function (e) { if (e.persisted) draw(false); });
  root.addEventListener('storage', function (e) { if (e.key === L.KEY) draw(false); });
})(typeof window !== 'undefined' ? window : globalThis);
