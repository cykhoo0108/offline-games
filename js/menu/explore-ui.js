// Home menu: the Explore games view (#explore, v1.247.0). The rules are in js/menu/explore.js, the lists in
// js/menu/explore-data.js; this draws them (index.html only). Pick a profile, see the first 4 of its 15 games
// that are not in My games, each with Play and + Add. Loads after js/menu/lists.js; js/menu/draw.js calls
// priv.showExplore(doc) when the view opens. Nothing leaves the phone: one localStorage key, og.explore.v1.
(function (root) {
  'use strict';
  var priv = root.MenuParts, E = root.Explore;
  if (!priv || !E) return;
  var byId = priv.byId, mine = priv.mine, moreMine = priv.moreMine, addGame = priv.addGame, markSeen = priv.markSeen, get = priv.get, put = priv.put;
  var PLUS = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>';
  var PLAY = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M8 5.5v13l10.5-6.5z"/></svg>';
  var TICK = '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';
  // The band's small game things: a die, a card, a letter tile, a pawn and a grid corner, thin ink.
  var DECO = '<svg class="ex-deco" viewBox="0 0 170 100" preserveAspectRatio="xMaxYMid meet" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">' +
    '<rect x="112" y="12" width="26" height="26" rx="5" transform="rotate(14 125 25)"/><g class="ex-fill"><circle cx="119" cy="19" r="2.2"/><circle cx="125" cy="25" r="2.2"/><circle cx="131" cy="31" r="2.2"/></g>' +
    '<rect x="146" y="44" width="20" height="28" rx="3" transform="rotate(-10 156 58)"/><path d="M156 52c-2-3-6 0-2 3.6l2 2 2-2c4-3.6 0-6.6-2-3.6z"/>' +
    '<rect x="70" y="58" width="22" height="22" rx="3"/><path d="M76 75l5-12 5 12M78 71h6"/>' +
    '<path d="M110 92h18l-3-6h-12zM113 86c0-8 12-8 12 0M116 76a3 3 0 1 0 6 0a3 3 0 1 0-6 0"/>' +
    '<path d="M66 8v34M80 8v34M94 8v20M60 14h40M60 28h40" stroke-width="1"/></svg>';
  var built = false, busy = false;

  function el(doc, tag, cls, text) {
    var e = doc.createElement(tag);
    if (cls) e.className = cls;
    if (text != null) e.textContent = text;
    return e;
  }
  function motion() { var F = root.FX; return !!(F && F.on && F.on() && !(F.reduced && F.reduced())); }
  function current() { return E.saved(get(E.KEY)); }
  function known(id) { return !!byId(id); }

  function build(doc) {
    var view = doc.getElementById('view-explore');
    if (!view) return false;
    var top = el(doc, 'div', 'ex-top');
    top.insertAdjacentHTML('beforeend', DECO);
    var h = el(doc, 'h2', null, 'Explore games');
    h.id = 'ex-h';
    top.appendChild(h);
    top.appendChild(el(doc, 'p', null, 'Pick what you like. We show 4 games you don’t have yet.'));
    var grid = el(doc, 'ul', 'ex-grid');
    grid.id = 'ex-grid';
    grid.setAttribute('aria-label', 'What do you like to play?');
    E.PROFILES.forEach(function (p) {
      var li = el(doc, 'li'), b = el(doc, 'button', 'ex-p');
      b.type = 'button';
      b.setAttribute('data-profile', p.id);
      b.setAttribute('aria-pressed', 'false');
      b.insertAdjacentHTML('beforeend', p.icon);
      var t = el(doc, 'span', 'ex-pt');
      t.appendChild(el(doc, 'b', null, p.name));
      t.appendChild(el(doc, 'small', null, p.blurb));
      b.appendChild(t);
      var tk = el(doc, 'span', 'ex-tick');
      tk.insertAdjacentHTML('beforeend', TICK);
      b.appendChild(tk);
      b.addEventListener('click', function () { pick(doc, p.id, b); });
      li.appendChild(b);
      grid.appendChild(li);
    });
    var sec = el(doc, 'section', 'ex-picks');
    sec.id = 'ex-picks';
    sec.setAttribute('aria-labelledby', 'ex-ph');
    sec.hidden = true;
    var ph = el(doc, 'h2', 't-head');
    ph.id = 'ex-ph';
    ph.tabIndex = -1;
    sec.appendChild(ph);
    var list = el(doc, 'ul', 'ex-list');
    list.id = 'ex-list';
    sec.appendChild(list);
    var more = el(doc, 'p', 'ex-more');
    more.id = 'ex-more';
    sec.appendChild(more);
    var all = el(doc, 'p', 'ex-all');
    all.id = 'ex-all';
    all.hidden = true;
    sec.appendChild(all);
    var say = el(doc, 'p', 'ex-say');
    say.id = 'ex-say';
    say.setAttribute('role', 'status');
    say.setAttribute('aria-live', 'polite');
    sec.appendChild(say);
    [top, grid, sec].forEach(function (n) { view.appendChild(n); });
    return true;
  }

  function pick(doc, id, b) {
    put(E.KEY, { profile: id });
    var say = doc.getElementById('ex-say');
    if (say) say.textContent = '';
    if (b && motion()) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    draw(doc);
    var sec = doc.getElementById('ex-picks');
    if (sec && sec.scrollIntoView) {
      try { sec.scrollIntoView({ block: 'nearest', behavior: motion() ? 'smooth' : 'auto' }); } catch (e) { sec.scrollIntoView(false); }
    }
  }

  function row(doc, x, slot, fresh) {
    var g = byId(x.id), li = el(doc, 'li', 'ex-row' + (fresh ? ' in' : ''));
    li.setAttribute('data-game', g.id);
    li.insertAdjacentHTML('beforeend', g.icon);
    var t = el(doc, 'div', 'ex-rt');
    t.appendChild(el(doc, 'h3', null, g.name));
    t.appendChild(el(doc, 'p', null, x.why));
    li.appendChild(t);
    var acts = el(doc, 'div', 'ex-acts');
    var add = el(doc, 'button', 'btn ex-add');
    add.type = 'button';
    add.setAttribute('aria-label', 'Pin ' + g.name + ' to Home');
    add.insertAdjacentHTML('beforeend', PLUS);
    add.appendChild(el(doc, 'span', null, 'Pin'));
    add.addEventListener('click', function () { onAdd(doc, g, li, slot); });
    var play = el(doc, 'a', 'btn primary ex-play');
    play.href = g.url;
    play.setAttribute('aria-label', 'Play ' + g.name);
    play.insertAdjacentHTML('beforeend', PLAY);
    play.appendChild(el(doc, 'span', null, 'Play'));
    play.addEventListener('click', function () { markSeen(g.id); });
    acts.appendChild(add);
    acts.appendChild(play);
    li.appendChild(acts);
    return li;
  }

  function onAdd(doc, g, li, slot) {
    if (busy) return;
    addGame(g.id);
    var bm = priv.bumped ? byId(priv.bumped) : null;
    var say = doc.getElementById('ex-say');
    function next() {
      busy = false;
      draw(doc, { fresh: true });
      if (say) say.textContent = 'Pinned ' + g.name + ' to Home' + (bm ? '. ' + bm.name + ' moved to More' : '');
      var adds = doc.querySelectorAll('#ex-list .ex-add');
      var to = adds[Math.min(slot, adds.length - 1)] || doc.getElementById('ex-ph');
      if (to) to.focus();
    }
    if (motion()) { busy = true; li.classList.add('out'); root.setTimeout(next, 180); } else next();
  }

  // Draw the tiles' state and the picks. opt.fresh: the new last row slides in.
  var lastShown = [];
  function draw(doc, opt) {
    if (!built) built = build(doc);
    if (!built) return;
    var cur = current();
    Array.prototype.forEach.call(doc.querySelectorAll('#ex-grid .ex-p'), function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-profile') === cur));
    });
    var sec = doc.getElementById('ex-picks');
    sec.hidden = !cur;
    if (!cur) { lastShown = []; return; }
    // v1.259.0 leaves out the player's own games: Home and Your other games (a pin on a full Home moves one there).
    var p = E.profile(cur), r = E.picks(cur, mine().concat(moreMine()), E.SHOW, known);
    var ph = doc.getElementById('ex-ph'), list = doc.getElementById('ex-list');
    ph.textContent = '';
    ph.appendChild(el(doc, 'span', null, p.name + ' picks'));
    ph.appendChild(el(doc, 'small', null, r.left + ' of ' + r.total + ' left'));
    list.textContent = '';
    var anim = opt && opt.fresh && motion();
    r.shown.forEach(function (x, i) { list.appendChild(row(doc, x, i, anim && lastShown.indexOf(x.id) < 0)); });
    lastShown = r.shown.map(function (x) { return x.id; });
    var more = doc.getElementById('ex-more'), all = doc.getElementById('ex-all'), rest = r.left - r.shown.length;
    all.hidden = r.left > 0;
    all.textContent = r.left ? '' : 'You have all ' + r.total + ' in your games already! Try another profile.';
    more.hidden = !r.left;
    more.textContent = rest > 0 ? rest + ' more in this list. Add one and the next comes in.'
      : 'That’s the last of them. You have the other ' + (r.total - r.left) + ' in your games.';
  }

  priv.showExplore = function (doc) {
    var say = doc.getElementById('ex-say');
    if (say) say.textContent = '';
    lastShown = [];
    draw(doc);
  };
})(typeof window !== 'undefined' ? window : globalThis);
