// Linked games UI parts (v1.223.0) shared by Home (js/menu/rewards.js) and the Passport (js/passport-ui.js): the art
// (Pip Penny, Snap, Spool, gift, stamps; inline SVG, no images) and the Rewards list (items with Claim, Pennies and
// stamps that say Added, Claim all). Rules are in js/link.js; styles in css/rewards.css. Effects off or reduced motion:
// no motion, the words change at once.
(function (root) {
  'use strict';
  var L = root.OGLink, doc = root.document;
  if (!L || !doc) return;
  var ART = {
    penny: '<svg viewBox="0 0 24 24" aria-hidden="true" class="ln-penny"><circle cx="12" cy="12" r="10.5" fill="#d9a63a" stroke="#7a5a1c" stroke-width="1.6"/><circle cx="12" cy="12" r="7.6" fill="none" stroke="#7a5a1c" stroke-width="1" stroke-dasharray="1.4 1.8"/><circle cx="12" cy="12" r="2.6" fill="#3a2a10"/><circle cx="11.2" cy="11.2" r=".8" fill="#fff"/></svg>',
    snap: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" fill="#2f6fc0" stroke="#173a66" stroke-width="2"/><circle cx="18" cy="18" r="6.5" fill="#e4e4de" stroke="#4d4d48" stroke-width="1.2"/><circle cx="18" cy="18" r="3" fill="#9d9d96"/><g stroke="#fff" stroke-width="2" stroke-linecap="round"><path d="M24.4 11.6l2.4-2.4M11.6 11.6 9.2 9.2M24.4 24.4l2.4 2.4M11.6 24.4l-2.4 2.4"/></g></svg>',
    spool: '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="10.5" y="8" width="15" height="4" fill="#d8433b"/><rect x="10.5" y="12" width="15" height="4" fill="#e6ad1f"/><rect x="10.5" y="16" width="15" height="4" fill="#3f9a4f"/><rect x="10.5" y="20" width="15" height="4" fill="#2f6fc0"/><rect x="10.5" y="24" width="15" height="4" fill="#8a4fb8"/><ellipse cx="18" cy="7" rx="11" ry="3.2" fill="#c99a62" stroke="#6e4a22" stroke-width="1.2"/><ellipse cx="18" cy="29" rx="11" ry="3.2" fill="#c99a62" stroke="#6e4a22" stroke-width="1.2"/></svg>',
    moves3: '<svg viewBox="0 0 36 36" aria-hidden="true"><circle cx="18" cy="18" r="16" fill="#f0c060" stroke="#7a6a40" stroke-width="2"/><text x="18" y="23.5" text-anchor="middle" font-family="system-ui,sans-serif" font-weight="800" font-size="15" fill="#3a2f12">+3</text></svg>',
    // v1.226.0 Phase 2: an open lock (a pact or box opened for another game) and a keepsake star.
    open: '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="8" y="16" width="20" height="15" rx="3" fill="#3c6e47" stroke="#234a2c" stroke-width="1.6"/><path d="M13 16v-4a5 5 0 0 1 10 0" fill="none" stroke="#234a2c" stroke-width="2.4" stroke-linecap="round" transform="rotate(-18 23 12)"/><circle cx="18" cy="23" r="2.2" fill="#fff"/></svg>',
    lock: '<svg viewBox="0 0 36 36" aria-hidden="true"><rect x="8" y="16" width="20" height="15" rx="3" fill="#efe9da" stroke="#8a8270" stroke-width="1.6" stroke-dasharray="3 2"/><path d="M13 16v-4a5 5 0 0 1 10 0v4" fill="none" stroke="#8a8270" stroke-width="2.4" stroke-linecap="round"/><circle cx="18" cy="23" r="2.2" fill="#8a8270"/></svg>',
    look: '<svg viewBox="0 0 36 36" aria-hidden="true"><path d="M18 4l4.2 8.8 9.6 1.3-7 6.7 1.7 9.5L18 25.8 9.5 30.3l1.7-9.5-7-6.7 9.6-1.3z" fill="#e6ad1f" stroke="#7a5a1c" stroke-width="1.5" stroke-linejoin="round"/></svg>',
    gift: '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><rect x="3.5" y="9" width="17" height="11" rx="1"/><path d="M2.5 9h19M12 9v11M12 9C9 9 7 7.5 8 5.5S12 6 12 9zM12 9c3 0 5-1.5 4-3.5S12 6 12 9z"/></svg>'
  };
  var INK = ['#2f5d9a', '#b8322a', '#2e7d4f', '#6a3d9a'];
  // A stamp: a perforated paper square, an inked ring with PIP and the game's glyph. i picks the ink.
  function stamp(g, i, gold) {
    var c = INK[i % INK.length];
    return '<svg viewBox="0 0 64 64" aria-hidden="true" class="ln-stamp"><rect x="3" y="3" width="58" height="58" rx="3" fill="var(--card)" stroke="' + (gold ? '#c99a2a' : '#c8c6bd') + '" stroke-width="2" stroke-dasharray="3 2.5"/>' +
      '<circle cx="32" cy="32" r="22" fill="none" stroke="' + c + '" stroke-width="3"/><circle cx="32" cy="32" r="17" fill="none" stroke="' + c + '" stroke-width="1" stroke-dasharray="2 2"/>' +
      '<text x="32" y="21" text-anchor="middle" font-family="system-ui,sans-serif" font-size="6.5" font-weight="700" letter-spacing="1.5" fill="' + c + '">PIP</text>' +
      '<text x="32" y="41" text-anchor="middle" font-family="system-ui,sans-serif" font-size="' + (g.glyph.length > 1 ? 13 : 17) + '" font-weight="800" fill="' + c + '">' + esc(g.glyph) + '</text></svg>';
  }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function calm() {
    try { if (root.matchMedia('(prefers-reduced-motion: reduce)').matches) return true; } catch (e) { return true; }
    return !!(root.FX && root.FX.on && !root.FX.on());
  }
  function store() { try { return root.localStorage; } catch (e) { return null; } }
  function plural(n, a, b) { return n + ' ' + (n === 1 ? a : b); }
  function gameName(id) { var g = L.BY_ID[id]; return g ? g.name : ''; }
  var PAGE_NAME = {}; L.DATA.PAGES.forEach(function (p) { PAGE_NAME[p.id] = p.name; });

  // The words of one row: { icon, title, sub }.
  function words(r) {
    if (r.kind === 'item') {
      var it = L.ITEM[r.id];
      return { icon: ART[r.id], title: plural(r.n, it.name, it.many), sub: 'For Pip Swap. ' + (r.why === 'three' ? '3 Maths dailies in a day.' : gameName(r.why) ? gameName(r.why) + ' daily.' : 'A Maths daily.') };
    }
    if (r.kind === 'stamp') return { icon: stamp(L.BY_ID[r.g] || { glyph: '?' }, 0), title: 'New stamp', sub: gameName(r.g) + (r.n ? '. +' + r.n + ' Pennies.' : '. A stamp only.') };
    // v1.226.0 Phase 2 rows: an open (a pact or box for another game), a keepsake, a milestone or quest prize.
    if (r.kind === 'open') { var op = L.OPEN[r.g]; return { icon: ART.open, title: 'Open: ' + (op ? op.name : ''), sub: op ? op.what + (op.game === 'dice' ? ' in Pip Climb' : '') + '. Buy it there.' : '' }; }
    if (r.kind === 'look') { var lk = L.LOOK[r.g]; return { icon: ART.look, title: lk ? lk.name : 'Keepsake', sub: lk && lk.soon ? 'Kept for a later update.' : 'In your Passport.' }; }
    if (r.kind === 'mark') return { icon: ART.penny, title: '+' + plural(r.n, 'Penny', 'Pennies'), sub: markWhy(r) };
    if (r.kind === 'page') return { icon: ART.penny, title: 'Page full: ' + (PAGE_NAME[r.g] || ''), sub: '+' + r.n + ' Pennies and a gold edge.' };
    var w = r.why.split(','), bits = [];
    if (w.indexOf('daily') >= 0) bits.push(gameName(r.g) + ' daily'); else if (w.indexOf('first') >= 0) bits.push(gameName(r.g) + ', first win today');
    if (w.indexOf('cat3') >= 0) bits.push('3 dailies in one page');
    if (w.indexOf('packet') >= 0) bits.push((L.FESTS && L.FESTS[r.g] ? L.FESTS[r.g].name : 'Festival') + ' red packet');   // v1.240.0
    return { icon: ART.penny, title: '+' + plural(r.n, 'Penny', 'Pennies'), sub: bits.join('. ') + '.' };
  }

  function markWhy(r) {
    var w = r.why || '', m = /^q([a-z]+)$/.exec(w);
    if (w === 'trade') return 'Pip Farm Trade.';
    if (w === 'qall') return 'All 40 Pip Rails quests.';
    if (m) return 'Pip Rails quests: ' + (L.DATA.RAILS_WORLD[m[1]] || 'a world') + '.';
    return (gameName(r.g) || 'A game') + ': ' + (w === 'boss' ? 'a boss beaten' : w === 'world' ? 'a new world' : w === 'class' ? 'a new class' : 'a milestone') + '.';
  }
  // Draws the Rewards list into ul. o: { max, more (a link for "+ N more"), onChange () after a claim }.
  function list(ul, o) {
    o = o || {};
    var st = store(), s = L.read(st), rows = L.rows(s), max = o.max || rows.length;
    ul.textContent = '';
    rows.slice(0, max).forEach(function (r) {
      var w = words(r), li = doc.createElement('li');
      li.className = 'rw-row rw-' + r.kind;
      li.innerHTML = '<span class="rw-ic">' + w.icon + '</span><span class="rw-t"><b>' + esc(w.title) + '</b><span>' + esc(w.sub) + '</span></span>';
      if (r.kind === 'item') {
        var b = doc.createElement('button');
        b.type = 'button'; b.className = 'btn primary rw-claim'; b.textContent = 'Claim';
        b.setAttribute('aria-label', 'Claim ' + w.title + ' for Pip Swap');
        b.dataset.item = r.id;
        b.addEventListener('click', function () { claim(r.id, ul, o, li); });
        li.appendChild(b);
      } else li.insertAdjacentHTML('beforeend', '<span class="rw-ok">Added</span>');
      ul.appendChild(li);
    });
    if (rows.length > max) {
      var m = doc.createElement('li'); m.className = 'rw-more';
      m.innerHTML = o.more ? '<a href="' + o.more + '">+ ' + (rows.length - max) + ' more in the Passport</a>' : '+ ' + (rows.length - max) + ' more';
      ul.appendChild(m);
    }
    return rows.length;
  }
  // Claim one item ('snap', 'spool') or 'all': the row says Claimed, then the list is drawn again.
  function claim(id, ul, o, li) {
    var got = L.claim(store(), id), n = 0;
    Object.keys(got).forEach(function (k) { n += got[k]; });
    var rows = li ? [li] : Array.prototype.slice.call(ul.querySelectorAll('.rw-item'));
    if (!n) { if (o.say) o.say('Could not claim it. Try again.'); return 0; }
    rows.forEach(function (row) {
      var b = row.querySelector('.rw-claim');
      if (b) { b.disabled = true; b.textContent = 'Claimed \u2713'; b.classList.remove('primary'); }
      if (!calm()) row.classList.add('rw-go');
    });
    if (o.say) o.say('Claimed. ' + (n === 1 ? 'It waits' : 'They wait') + ' in Pip Swap\u2019s bag.');
    setTimeout(function () { list(ul, o); if (o.onChange) o.onChange(); }, calm() ? 0 : 520);
    if (o.onClaim) o.onClaim(n);
    return n;
  }

  root.OGLinkUI = { ART: ART, stamp: stamp, esc: esc, calm: calm, store: store, words: words, list: list, claim: claim, plural: plural, PAGE_NAME: PAGE_NAME, gameName: gameName };
})(typeof window !== 'undefined' ? window : globalThis);
