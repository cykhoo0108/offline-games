// The Passport's Links tab, the Link Book (v1.243.0, offline-apps-design/linked-games/link-book/DESIGN.md). Group chips,
// that group's games (home icons, n of m found), then the page: Comes in (what other games give it) and Goes out (what
// it gives). A link not found yet: the other side's icon faded, ???, and what it gives. Found: name, what and task, a
// tick. Show all links (Configuration) shows every name; not found has an empty ring. A link found since you last looked
// turns over once (Effects off or reduced motion: no motion). Rules: js/link-book.js; drawings: js/link-book-art.js.
(function (root) {
  'use strict';
  var L = root.OGLink, B = root.OGLinkBook, A = root.OGLinkBookArt, U = root.OGLinkUI, doc = root.document;
  var box = doc && doc.getElementById('lb');
  if (!L || !B || !A || !U || !box || !L.collectFacts) return;
  var ICONS = (root.MenuParts && root.MenuParts.ICONS) || {}, esc = U.esc, st = U.store();
  var cur = '', grp = '', flipped = {};
  function icon(id) { return A[id] && typeof A[id] === 'string' ? A[id] : ICONS[id] || A.glyph(L.BY_ID[id] ? L.BY_ID[id].glyph : '?'); }
  function calm() { return U.calm(); }

  function row(r, all) {
    var x = r.link, show = r.found || all, more = r.other.length > 1 ? '<i class="lb-more">+' + (r.other.length - 1) + '</i>' : '';
    var from = r.other.length > 1 ? r.other.map(B.name).join(', ') : B.name(r.other[0]);
    var have = r.have ? ' \u00b7 ' + r.have[0] + ' of ' + r.have[1] : '';
    var lab = from + ': ' + (show ? x.name + ', ' + x.what + have + ', ' + x.task : 'not found yet, ' + x.what) + (r.found ? ', found' : '');
    return '<li class="lb-row ' + (r.found ? 'found' : 'hid') + '" data-id="' + esc(x.id) + '" aria-label="' + esc(lab) + '"><span class="lb-ic" aria-hidden="true">' + icon(r.other[0]) + more + '</span>' +
      '<span class="lb-t" aria-hidden="true">' + (show ? '<b>' + esc(x.name) + '</b><small><span class="lb-from">' + esc(from) + '</span> \u00b7 ' + esc(x.what + have) + ' \u00b7 ' + esc(x.task) + '</small>'
        : '<b class="q">???</b><small><span class="lb-from">' + esc(from) + '</span> \u00b7 ' + esc(x.what) + '</small>') +
      '</span><span class="lb-mark" aria-hidden="true">' + (r.found ? A.tick : all ? A.ring : '') + '</span></li>';
  }
  function list(title, rows, all, empty) {
    var n = rows.filter(function (r) { return r.found; }).length;
    return '<h3 class="lb-h">' + title + ' <span>' + n + ' of ' + rows.length + '</span></h3>' +
      (rows.length ? '<ul class="lb-list">' + rows.map(function (r) { return row(r, all); }).join('') + '</ul>' : '<p class="lb-empty">' + empty + '</p>');
  }
  function draw() {
    var s = B.state(st), all = B.showAll(st), pick = B.picker(s);
    if (!cur) cur = B.startPage(st);
    if (!pick.some(function (g) { return g.games.some(function (x) { return x.id === cur; }); })) cur = 'dice';
    if (!grp || !pick.some(function (g) { return g.id === grp && g.games.some(function (x) { return x.id === cur; }); })) grp = B.groupOf(cur);
    var g = pick.filter(function (x) { return x.id === grp; })[0] || pick[0], p = B.page(cur, s);
    [p.in, p.out].forEach(function (a) { a.forEach(function (r) { if (s.have[r.link.id]) r.have = s.have[r.link.id]; }); });
    var h = '<div class="lb-groups" role="tablist" aria-label="Game groups">' + pick.map(function (x) {
      return '<button type="button" role="tab" data-grp="' + esc(x.id) + '" aria-selected="' + (x.id === g.id) + '" tabindex="' + (x.id === g.id ? 0 : -1) + '">' + esc(x.name) + '</button>';
    }).join('') + '</div>';
    h += '<div class="lb-games" role="group" aria-label="' + esc(g.name) + ' games">' + g.games.map(function (x) {
      return '<button type="button" class="lb-g" data-g="' + esc(x.id) + '" aria-pressed="' + (x.id === cur) + '" aria-label="' + esc(x.name + ', ' + x.n + ' of ' + x.of + ' links found') + '">' +
        '<span class="lb-gi" aria-hidden="true">' + icon(x.id) + '</span><span aria-hidden="true">' + esc(x.name) + '</span><small aria-hidden="true">' + x.n + '/' + x.of + '</small></button>';
    }).join('') + '</div>';
    if (all) h += '<p class="lb-all">Show all links is on. <a href="../#config">Turn it off in Configuration</a> to hunt for them.</p>';
    var any = cur === 'any';
    h += '<section class="lb-page" aria-labelledby="lb-ph"><header class="lb-head"><span class="lb-big" aria-hidden="true">' + icon(cur) + '</span><div><h2 id="lb-ph">' + esc(p.name) + '</h2>' +
      '<p>' + p.n + ' of ' + p.of + ' links found</p><span class="lb-bar" aria-hidden="true"><i style="width:' + Math.round(p.of ? 100 * p.n / p.of : 0) + '%"></i></span></div></header>';
    if (!any) h += list('Comes in', p.in, all, 'No other game gives ' + esc(p.name) + ' anything yet.');
    h += list(any ? 'Any game gives' : 'Goes out', p.out, all, esc(p.name) + ' gives no other game anything yet.') + '</section>';
    box.innerHTML = h;
    // A link found since the book last looked turns over, once.
    var fresh = B.remember(st, s);
    if (!calm()) fresh.forEach(function (id) { if (flipped[id]) return; flipped[id] = 1; var el = box.querySelector('.lb-row[data-id="' + id.replace(/"/g, '') + '"]'); if (el) el.classList.add('flip'); });
  }
  box.addEventListener('click', function (e) {
    var t = e.target.closest('[data-grp], [data-g]');
    if (!t) return;
    if (t.hasAttribute('data-grp')) {
      grp = t.getAttribute('data-grp');
      var pg = B.picker(B.state(st)).filter(function (x) { return x.id === grp; })[0];
      if (pg && pg.games.length) cur = pg.games[0].id;
    } else cur = t.getAttribute('data-g');
    B.setPage(st, cur);
    var focusSel = t.hasAttribute('data-grp') ? '[data-grp="' + grp + '"]' : '[data-g="' + cur + '"]';
    draw();
    var f = box.querySelector(focusSel); if (f) f.focus();
  });
  box.addEventListener('keydown', function (e) {
    var t = e.target.closest('[data-grp]');
    if (!t || (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft')) return;
    e.preventDefault(); e.stopPropagation();
    var bs = Array.prototype.slice.call(box.querySelectorAll('[data-grp]')), i = bs.indexOf(t), n = bs[(i + (e.key === 'ArrowRight' ? 1 : bs.length - 1)) % bs.length];
    n.focus(); n.click();
  });
  doc.addEventListener('lb-show', draw);
  root.addEventListener('storage', function (e) { if (!box.hidden && (e.key === L.KEY || e.key === B.KEY)) draw(); });
})(typeof window !== 'undefined' ? window : globalThis);
