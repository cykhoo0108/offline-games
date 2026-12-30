// The Passport's Collection tab (v1.229.0, offline-apps-design/linked-games/phase5/NOTES.md P9). Two top tabs, Stamps (the
// Phase 1-4 page, as it was) and Collection: the cover (your Pip, a title, the 8 week stickers), this festival week,
// filters, then a block a game with a tile an item (locked: a grey shape, its task and n of m; Ready: Claim; Owned; in use
// is the game's own pick). A tap opens the item sheet: big picture, its routes with progress, Pennies to get it sooner,
// Pin, Go to the game. The Collection never writes a game's save: Use it opens the game. Rules: js/link-collect.js;
// art: js/collect-art.js; styles: css/collect.css. Effects off or reduced motion: no pop.
(function (root) {
  'use strict';
  var L = root.OGLink, U = root.OGLinkUI, A = root.OGCollectArt, doc = root.document;
  if (!L || !U || !A || !L.itemsOf || !doc.getElementById('cl')) return;
  var $ = function (id) { return doc.getElementById(id); };
  try { L.backPay(U.store()); } catch (e) { /* never breaks the page */ }
  var st = U.store(), C = L.COLLECT, esc = U.esc, filt = 'all', sheetId = '', lastFocus = null;
  var GAMES = ['xiangqi', 'chess', 'gomoku', 'animalchess', 'mancala', 'cards', 'word', 'tiptoe', 'sudoku'];   // v1.232.0 + card backs and 3 UI looks
  if (C.LOOKS4) GAMES = GAMES.concat(C.LOOKS4.games);   // v1.261.0 Pip Parade, Pip Farm, Pip Swap, Bug Path (js/collect-looks.js)
  var FILTERS = [['all', 'All'], ['looks', 'Looks'], ['places', 'Places'], ['modes', 'Modes'], ['climb', 'Pip Climb'], ['festival', 'Festival'], ['wardrobe', 'Wardrobe'], ['sets', 'Sets']];
  var ROOT = '../';
  function gname(g) { return g === 'cards' ? 'Card games' : g === 'passport' ? 'Passport' : g === 'piprails' ? 'Pip Rails' : L.BY_ID[g] ? L.BY_ID[g].name : g; }
  function pageName(id) { var p = L.DATA.PAGES.filter(function (x) { return x.id === id; })[0]; return p ? p.name : id; }
  function bar(n, of) { return '<span class="cl-bar" aria-hidden="true"><i style="width:' + Math.round(Math.min(1, of ? n / of : 0) * 100) + '%"></i></span>'; }
  // v1.232.0 what else a done set opens: 'the Gold back and the Card Table frame'
  function gives(x) { var st = C.SETS.filter(function (y) { return y.id === x.id; })[0], g = st && st.gives || []; return g.map(function (id) { var it = L.CITEM[id]; return it ? 'the ' + it.name + ' ' + (C.KINDS[it.kind] || '').toLowerCase() : ''; }).join(' and '); }
  function seg(n, of) { var s = '<span class="seg" aria-hidden="true">'; for (var i = 0; i < Math.min(of, 10); i++) s += '<i' + (i < n ? ' class="on"' : '') + '></i>'; return s + '</span>'; }

  // ---- Top tabs: Stamps | Collection | Links (v1.243.0 the Link Book, js/link-book-ui.js draws it on 'lb-show')
  // | History (v1.252.0, js/history-ui.js draws it on 'hx-show'). They sit in the hub bar (#hub) with the Town link.
  var stampsPart = [], TABS = [['stamps', 'pp-tab-s', ''], ['collection', 'pp-tab-c', 'cl'], ['links', 'pp-tab-l', 'lb'], ['history', 'pp-tab-h', 'hx']];
  (function () {
    var top = $('hub') || $('pp-top'), n = top.nextElementSibling;
    while (n) { if (n.id !== 'cl' && n.id !== 'lb' && n.id !== 'hx' && n.id !== 'pp-foot' && n.id !== 'cl-sheet') stampsPart.push(n); n = n.nextElementSibling; }
  })();
  function showTab(which, focus) {
    TABS.forEach(function (t) {
      var on = t[0] === which, b = $(t[1]);
      if (!b) return;
      b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1;
      if (t[2] && $(t[2])) $(t[2]).hidden = !on;
      if (on && focus) b.focus();
    });
    // style, not hidden: the Stamps tab's own code keeps setting hidden on its parts, and some show with display: flex.
    stampsPart.forEach(function (el) { el.style.display = which === 'stamps' ? '' : 'none'; });
    if (which === 'collection') draw();
    if (which === 'links') doc.dispatchEvent(new root.CustomEvent('lb-show'));
    if (which === 'history') doc.dispatchEvent(new root.CustomEvent('hx-show'));
    try { root.history.replaceState(null, '', root.location.pathname + root.location.search + (which === 'stamps' ? '' : '#' + which)); } catch (e) { /* old browsers */ }
  }
  TABS.forEach(function (t) { var b = $(t[1]); if (b) b.addEventListener('click', function () { showTab(t[0]); }); });
  $('pp-top').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    var live = TABS.filter(function (t) { return $(t[1]); }), i = 0;
    live.forEach(function (t, k) { if ($(t[1]).getAttribute('aria-selected') === 'true') i = k; });
    showTab(live[(i + (e.key === 'ArrowRight' ? 1 : live.length - 1)) % live.length][0], true);
  });

  function wardrobe(s) { return L.wardrobe ? L.wardrobe(s) : []; }
  // v1.286.0 the bubble and the Ready to claim strip read one list (L.claimables), so its number is always what the strip shows.
  function dot() { var n = L.claimables(st).length, d = $('pp-tab-dot'); d.hidden = !n; d.textContent = n ? String(n) : ''; $('pp-tab-c').setAttribute('aria-label', 'Collection' + (n ? ', ' + n + ' to claim' : '')); }

  // ---- Tiles
  function tile(x, opt) {
    opt = opt || {};
    var mode = !!x.early, lock = !x.open && !x.ready && !mode, cls = 'cl-tile' + (lock ? ' lock' : '') + (mode ? ' mode' : '') + (x.ready ? ' ready' : '') + (x.own && !x.starter ? ' own' : '') + (opt.on ? ' on' : '') + (opt.pin ? ' pinned' : '');
    var sub = opt.sub ? '<small>' + esc(opt.sub) + '</small>' : mode ? '<span class="cl-early">Early</span><small>' + esc(opt.task) + '</small>' : x.ready ? '<span class="cl-claim">Claim</span>' : x.starter ? '<small>Starter</small>' : x.open ? '<small>' + (x.own ? 'Owned' : 'Open') + '</small>' :
      '<small>' + esc(opt.task || x.task) + '</small>' + (x.need ? bar(x.have, x.need) : '');
    var lab = x.name + ', ' + (opt.kind || gname(x.game) + ' ' + (C.KINDS[x.kind] || '').toLowerCase()) + ', ' + (mode ? (x.own ? 'owned, used on ' + x.used : 'early, ' + opt.task) : x.ready ? 'ready to claim' : x.starter ? 'starter' : x.open ? 'owned' : 'locked, ' + (opt.task || x.task) + ', ' + x.have + ' of ' + x.need);
    return '<button type="button" class="' + cls + '" data-id="' + esc(x.id) + '" aria-label="' + esc(lab) + '"><span class="cl-art">' + (opt.art || A.of(x.id)) + (lock ? A.LOCK : '') + '</span><b>' + esc(x.name) + '</b>' + sub + '</button>';
  }
  function block(title, tiles, have, all) {
    return '<section class="cl-blk"><h3>' + esc(title) + (all ? ' <span>' + have + ' of ' + all + '</span>' : '') + '</h3><div class="cl-grid">' + tiles.join('') + '</div></section>';
  }
  function wTile(w) {
    var x = { id: w.id, name: w.name, game: '', kind: w.slot, open: w.own, own: w.own, ready: w.ready && L.read(st).on, starter: false, have: w.have, need: w.need, task: w.task || (w.price ? w.price + ' Pennies' : '') };
    return tile(x, { kind: 'Pip ' + w.slot, on: w.on, task: x.task });
  }
  function draw() {
    var s = L.read(st), f = L.festNow(st), all = L.itemsOf(st), sets = L.setsOf(st), stk = L.stickers(st), pin = s.pin, out = '';
    var title = sets.filter(function (x) { return x.id === s.title; })[0];
    var bk = sets.filter(function (x) { return x.id === 'boardkeeper'; })[0];
    var fr = s.frame ? all.filter(function (x) { return x.id === 'passport.frame.' + s.frame; })[0] : null;   // v1.232.0 the worn frame
    $('cl-cover').innerHTML = '<span class="pip" aria-hidden="true">' + (root.OGTownArt ? root.OGTownArt.pip(L.wearOf(s), {}) : '') + '</span><span class="cl-who"><b>' + (title ? 'Title: ' + esc(title.title) : 'Title: none yet') + '</b>' +
      (fr ? '<small>Frame: ' + esc(fr.name) + '</small>' : '') + '<small>' + esc(bk.name) + ': ' + bk.have + ' of ' + bk.need + ' boards</small><span class="cl-stk" aria-label="Week stickers: ' + stk.filter(function (x) { return x.own; }).length + ' of 8">' +
      stk.map(function (x) { return '<span class="' + (x.own ? '' : 'no') + '">' + A.sticker(x.group) + '</span>'; }).join('') + '</span></span>' +
      (sets.some(function (x) { return x.done; }) ? '<button class="btn" type="button" id="cl-title">Change</button>' : '');
    $('cl-fest').innerHTML = f.on ? '<span class="fw" style="--fwc:' + A.STICKER[f.group][0] + '"><span class="fw-st' + (f.got ? ' got' : '') + '">' + A.sticker(f.group) + '</span><span class="fw-t"><b>' + esc(f.name) + '</b><small>First wins in ' + esc(pageName(f.group)) +
      ' pay double. ' + (f.got ? 'Sticker won!' : 'Sticker ' + seg(f.have, f.need).replace('seg', 'fw-bar') + ' ' + f.have + ' of ' + f.need) + ' &middot; ' + f.left + (f.left === 1 ? ' day' : ' days') + ' left</small></span></span>' :
      '<p class="cl-empty">Linked games is off: festival weeks, link tasks and the shop wait. Looks your games open still open.</p>';
    $('cl-filt').innerHTML = FILTERS.map(function (x) { return '<button type="button" data-f="' + x[0] + '" aria-pressed="' + (x[0] === filt) + '">' + x[1] + '</button>'; }).join('');
    function gameBlock(g) {
      var xs = all.filter(function (x) { return x.game === g && x.kind !== 'mode' && (g === 'piprails' || x.kind !== 'map'); });   // v1.233.0 modes sit under Modes; v1.261.0 places too
      return block(gname(g), xs.map(function (x) { return tile(x, { pin: pin === x.id }); }), xs.filter(function (x) { return x.open; }).length, xs.length);
    }
    if (filt === 'all' || filt === 'looks') GAMES.forEach(function (g) { out += gameBlock(g); });
    if (filt === 'all' || filt === 'places') {
      out += gameBlock('piprails');
      // v1.286.0 other games' places (Pip Swap's Attic Trunk, Bug Path's Pantry Raid): drawn in no block before, so a Ready one
      // counted in the bubble and could never be claimed
      var pl = all.filter(function (x) { return x.kind === 'map' && x.game !== 'piprails'; });
      if (pl.length) out += block('More places', pl.map(function (x) { return tile(x, { kind: gname(x.game) + ' place', pin: pin === x.id }); }), pl.filter(function (x) { return x.open; }).length, pl.length);
    }
    if (filt === 'all' || filt === 'climb') out += climbBlocks(all, pin);
    // v1.230.0 Phase 5.1: early modes, one tile a game (bought in the game; Owned once used)
    if (filt === 'all' || filt === 'modes') {   // v1.233.0 Phase 7: gated modes, opened in their own game
      var gm = all.filter(function (x) { return x.kind === 'mode'; });
      out += block('Gated modes', gm.map(function (x) { return tile(x, { kind: gname(x.game) + ' mode', pin: pin === x.id }); }), gm.filter(function (x) { return x.open; }).length, gm.length);
    }
    if ((filt === 'all' || filt === 'modes') && L.modesOf) {
      var ms = L.modesOf(st);
      out += block('Early modes', ms.map(function (x) {
        return tile(x, { kind: gname(x.game) + ' mode', task: x.price + ' Pennies a ' + x.per, sub: x.own ? 'Owned \u00b7 used on ' + x.used + ' ' + x.per + (x.used === 1 ? '' : 's') : '' });
      }), ms.filter(function (x) { return x.own; }).length, ms.length);
    }
    // v1.239.0 Phase 8: the 4 seasonal festivals and their pieces (js/collect-fest.js)
    if ((filt === 'all' || filt === 'festival') && root.OGCollectFest && L.festSeason && root.OGCollectArt8) out += root.OGCollectFest.block({ L: L, st: st, all: all, wear: wardrobe(s), tile: tile, wTile: wTile, esc: esc, pin: pin, A8: root.OGCollectArt8 });
    if (filt === 'all' || filt === 'festival') out += block('Week stickers', stk.map(function (x) {
      var t = x.now ? x.task.replace(/ during .*/, ' this week') : 'Back in ' + Math.max(1, Math.round(x.back / 7)) + (Math.round(x.back / 7) > 1 ? ' weeks' : ' week');
      return tile(x, { kind: 'week sticker', task: t, pin: pin === x.id });
    }), stk.filter(function (x) { return x.own; }).length, 8);
    if (filt === 'all' || filt === 'wardrobe') {
      var w = wardrobe(s);
      out += w.length ? block('Your Pip', w.map(wTile), w.filter(function (x) { return x.own; }).length, w.length) : block('Your Pip', ['<p class="cl-empty">Pip\u2019s wardrobe opens with Pip Town.</p>']);
      // v1.232.0 Phase 6: frames, a ring around your Pip (worn here)
      var fs = all.filter(function (x) { return x.game === 'passport'; });
      out += block('Frames', fs.map(function (x) { var on = (s.frame || 'none') === x.id.split('.')[2]; return tile(x, { kind: 'frame for your Pip', on: on, pin: pin === x.id, sub: on ? 'Worn' : '' }); }), fs.filter(function (x) { return x.open; }).length, fs.length);
    }
    if (filt === 'all' || filt === 'sets') {
      out += '<section class="cl-blk"><h3>Sets</h3><div class="cl-sets">' + sets.map(function (x) {
        return '<div class="cl-set' + (x.done ? '' : ' no') + '">' + A.ribbon(x.title) + '<div><b>' + esc(x.name) + '</b><small>' + (x.done ? 'Done: the title \u201c' + esc(x.title) + '\u201d is yours.' : x.have + ' of ' + x.need + ' ' + esc(x.unit) + '. Done gives the title \u201c' + esc(x.title) + '\u201d' + (gives(x) ? ', ' + gives(x) : '') + '.') + '</small></div>' +
          (x.done ? '<button class="btn" type="button" data-title="' + x.id + '" aria-pressed="' + (s.title === x.id) + '">' + (s.title === x.id ? 'Worn' : 'Wear') + '</button>' : '') + '</div>';
      }).join('') + '</div><p class="cl-empty">Titles show on your Passport only, never on scores.</p></section>';
    }
    $('cl-list').innerHTML = out;
    ready();
    dot();
  }

  // ---- v1.286.0 Ready to claim (offline-apps-design/new-ideas/collection-claim/DESIGN.md): every claimable thing at the top,
  // each with its own Claim. Tap the row to open its sheet. Hidden when there is none.
  function kindLine(c) { return c.wear ? 'Pip ' + c.kind : c.kind === 'map' && c.game !== 'piprails' ? gname(c.game) + ' place' : gname(c.game) + ' ' + (C.KINDS[c.kind] || '').toLowerCase(); }
  function ready() {
    var el = $('cl-ready'); if (!el) return;
    var cs = L.claimables(st);
    el.hidden = !cs.length;
    el.innerHTML = cs.length ? '<h3 id="cl-ready-h">Ready to claim <span>' + cs.length + '</span></h3><ul>' + cs.map(function (c) {
      return '<li><button type="button" class="cl-rrow" data-id="' + esc(c.id) + '" aria-label="' + esc(c.name + ', ' + kindLine(c) + ', open') + '"><span class="cl-art">' + A.of(c.id) + '</span><span class="t"><b>' + esc(c.name) + '</b><small>' + esc(kindLine(c)) + '</small></span></button>' +
        '<button type="button" class="btn cl-rclaim" data-claim="' + esc(c.id) + '" aria-label="Claim ' + esc(c.name) + '">Claim</button></li>';
    }).join('') + '</ul><p class="cl-say" id="cl-rsay" role="status"></p>' : '';
  }
  function claimHere(b) {
    var id = b.getAttribute('data-claim'), wear = /^avatar\./.test(id), r = wear ? L.claimWear(st, id) : L.claimItem(st, id), li = b.closest('li');
    var say = $('cl-rsay'), nm = li.querySelector('b').textContent;
    if (!r.ok) { if (say) say.textContent = r.why === 'clock' ? 'Your clock went back. Try again later.' : 'Not yet.'; return; }
    b.disabled = true; b.textContent = 'Claimed'; li.classList.add('done');
    var art = li.querySelector('.cl-art'); if (art && !U.calm()) art.classList.add('cl-pop');
    if (say) say.textContent = nm + ' claimed. ' + (wear ? 'Wear it in Pip Town.' : 'It is yours.');
    dot();
    if (typeof root.ppRedraw === 'function') root.ppRedraw();
    setTimeout(function () {
      draw();
      var next = $('cl-ready').querySelector('[data-claim]');
      if (next) next.focus(); else $('pp-tab-c').focus();
      var s2 = $('cl-rsay'); if (s2) s2.textContent = nm + ' claimed.';
    }, U.calm() ? 0 : 600);
  }

  // v1.231.0 Pip Climb Mastery: a block a class (pennants, gold trophies, its banner), then the Climb Tower. The Armsmaster's
  // two stay a secret until Pip Climb opens it.
  function climbBlocks(all, pin) {
    var CL = C.CLIMB, by = {}, out = '';
    all.forEach(function (x) { if (x.game === 'dice') by[x.id] = x; });
    if (!CL || !by['dice.tower.climb']) return '';
    CL.order.forEach(function (c) {
      var xs = [];
      CL.cls[c].weapons.forEach(function (w) { xs.push(by['dice.flag.' + w], by['dice.trophy.' + w]); });
      xs.push(by['dice.banner.' + c]);
      out += block('Pip Climb \u00b7 ' + CL.cls[c].name, xs.map(function (x) {
        return x.secret ? tile(Object.assign({}, x, { name: 'Secret weapon' }), { task: 'Open it in Pip Climb first', kind: 'Pip Climb piece', pin: pin === x.id, art: root.OGMasteryArt ? root.OGMasteryArt[x.kind === 'flag' ? 'pennant' : 'trophy']('secret') : '' }) : tile(x, { kind: 'Pip Town ' + (C.KINDS[x.kind] || '').toLowerCase(), pin: pin === x.id });
      }), xs.filter(function (x) { return x.open; }).length, xs.length);
    });
    var t = by['dice.tower.climb'];
    return out + block('Pip Climb \u00b7 Climb Tower', [tile(t, { kind: 'Pip Town landmark', pin: pin === t.id })], t.open ? 1 : 0, 1);
  }

  // ---- The item sheet
  function wearItem(id) { var s = L.read(st); return wardrobe(s).filter(function (w) { return w.id === id; })[0] || null; }
  function sheet(id) {
    var x = /^avatar\./.test(id) ? null : L.itemOf(st, id), w = x ? null : wearItem(id), s = L.read(st), h = '';
    if (!x && /^fest\./.test(id)) x = L.stickers(st).filter(function (y) { return y.id === id; })[0];
    if (!x && !w) return;
    sheetId = id;
    var el = $('cl-sheet'), lock, btns = '';
    if (w) {
      w = Object.assign({}, w, { ready: w.ready && s.on });   // v1.286.0 claimWear needs Linked games on
      lock = !w.own && !w.ready;
      h = '<span class="cl-big">' + A.of(id) + '</span><h2 id="cl-sh">' + esc(w.name) + '</h2><p class="cl-meta">Your Pip &middot; ' + esc(w.slot) + ' &middot; a look</p>' +
        '<span class="cl-st' + (w.ready ? ' ready' : w.own ? ' own' : '') + '">' + (w.ready ? 'Ready' : w.own ? 'Owned' : 'Locked') + '</span>' +
        (w.task ? '<ul class="cl-routes"><li><span>' + esc(w.task) + '</span>' + seg(w.have, w.need) + '<span class="n">' + w.have + ' of ' + w.need + '</span></li></ul>' : w.price ? '<ul class="cl-routes"><li><span>' + w.price + ' Pip Pennies in Pip Town</span><span class="n">you have ' + s.coins + '</span></li></ul>' : '');
      var wf = L.WEAR && L.WEAR[id];   // v1.239.0 a festival Pip piece: when it comes back, its shop price
      if (!w.own && wf && wf.fest && root.OGCollectFest) h += '<p class="cl-meta">' + esc(root.OGCollectFest.sheetLine(L, st, { fest: wf.fest, price: w.price })) + '</p>';
      if (w.ready) btns += '<button class="btn primary" type="button" data-act="wclaim">Claim</button>';
      else if (!w.own && w.price) btns += '<button class="btn primary" type="button" data-act="wbuy"' + (s.on && s.coins >= w.price ? '' : ' disabled') + '>Buy for ' + w.price + '</button>';
      btns += '<a class="btn" href="' + ROOT + 'town/">Pip Town</a>';
    } else if (x.early) {   // v1.230.0 an early mode: what it is, when its game offers it, Go
      lock = false;
      h = '<span class="cl-big">' + A.of(id) + '</span><h2 id="cl-sh">' + esc(x.name) + '</h2><p class="cl-meta">' + gname(x.game) + ' &middot; a mode, harder and sooner</p>' +
        '<span class="cl-st' + (x.own ? ' own' : '') + '">' + (x.own ? 'Owned' : 'Early') + '</span>' +
        '<ul class="cl-routes"><li><span>' + esc(x.task) + '.</span></li><li><span>When: ' + esc(x.at) + '. ' + x.price + ' Pip Pennies a ' + x.per + ', once.</span><span class="n">you have ' + s.coins + '</span></li>' +
        (x.own ? '<li><span>Used on ' + x.used + ' ' + x.per + (x.used === 1 ? '' : 's') + '.</span></li>' : '') +
        '<li><span>The usual way still opens it. Open it early in the game.</span></li>' + (s.on ? '' : '<li><span>Turn on Linked games to open it early.</span></li>') + '</ul>';
      btns += '<a class="btn primary" href="' + ROOT + 'games/' + x.game + '/">Go: ' + esc(gname(x.game)) + '</a>';
    } else {
      lock = !x.open && !x.ready;
      var kind = x.kind === 'sticker' ? 'Week sticker' : (gname(x.game) + ' &middot; ' + esc(C.KINDS[x.kind] || ''));
      var climb = x.game === 'dice' && x.kind !== 'mode';   // v1.234.0 (the Echo Tower is a mode); v1.231.0 a Pip Climb Mastery piece: its name says what it is; it stands in Pip Town
      h = '<span class="cl-big">' + (x.secret && root.OGMasteryArt ? root.OGMasteryArt[x.kind === 'flag' ? 'pennant' : 'trophy']('secret') : A.of(id)) + '</span><h2 id="cl-sh">' + esc(x.secret ? 'Secret weapon' : x.name) + (climb || x.kind === 'map' || x.kind === 'mode' || x.kind === 'sticker' ? '' : ' ' + esc((C.KINDS[x.kind] || '').toLowerCase())) + '</h2>' +
        '<p class="cl-meta">' + kind + (climb ? ' &middot; a Pip Town piece' : x.kind === 'frame' ? ' &middot; a ring around your Pip' : x.kind === 'map' ? ' &middot; a place' : x.kind === 'mode' ? ' &middot; a mode, new rules' : x.kind === 'sticker' || x.kind === 'fest' ? '' : C.LOOKS4 && C.LOOKS4.light.indexOf(x.game) >= 0 ? ' &middot; a look (a light-only game)' : ' &middot; a look, light and dark') + '</p>' +
        '<span class="cl-st' + (x.ready ? ' ready' : x.open ? ' own' : '') + '">' + (x.ready ? 'Ready' : x.starter ? 'Starter' : x.open ? 'Owned' : 'Locked') + '</span>';
      var rows = x.routes.map(function (r, i) {
        if (x.secret) return '<li><span>A secret: open it in Pip Climb first.</span></li>';
        return '<li><span>' + (i ? 'Or: ' : '') + esc(r.task) + (r.own ? '' : ' <small>(link)</small>') + '</span>' + (r.met ? '<span class="met">Done</span>' : seg(r.have, r.need) + '<span class="n">' + r.have + ' of ' + r.need + '</span>') + '</li>';
      });
      if (x.kind === 'sticker') rows.push('<li><span>' + esc(x.task) + '</span>' + (x.own ? '<span class="met">Won</span>' : x.now ? seg(x.have, x.need) + '<span class="n">' + x.have + ' of ' + x.need + '</span>' : '<span class="n">back in ' + Math.max(1, Math.round(x.back / 7)) + ' wk</span>') + '</li>');
      if (!x.open && x.price) rows.push('<li><span>Or: ' + x.price + ' Pip Pennies' + (x.needs && !L.lookOpen(st, x.needs) ? ' (after ' + esc(L.itemOf(st, x.needs).name) + ')' : '') + '</span><span class="n">you have ' + s.coins + '</span></li>');
      if (!x.open && x.fest && root.OGCollectFest) rows.push('<li><span>' + esc(root.OGCollectFest.sheetLine(L, st, x)) + '</span></li>');   // v1.239.0
      if (!x.open && !x.price && x.only) rows.push('<li><span>Only from that game, not for sale.</span></li>');
      if (!s.on && !x.open) rows.push('<li><span>Turn on Linked games to earn this by a link or Pennies. Its own game still opens it.</span></li>');
      if (rows.length) h += '<ul class="cl-routes">' + rows.join('') + '</ul>';
      if (x.ready) btns += '<button class="btn primary" type="button" data-act="claim">Claim</button>';
      else if (x.canBuy) btns += '<button class="btn primary" type="button" data-act="buy">Buy for ' + x.price + '</button>';
      var tn = L.tryState ? L.tryState(st) : null;   // v1.230.0 Try it once today (looks only): opens the game with ?try=
      if (!x.open && (C.TRY_KINDS || []).indexOf(x.kind) >= 0 && tn && tn.can) btns += '<a class="btn" href="' + ROOT + 'games/' + (x.go || x.game) + '/?try=' + encodeURIComponent(id) + '">Try it once today</a>';
      else if (!x.open && (C.TRY_KINDS || []).indexOf(x.kind) >= 0 && tn && tn.on && tn.id) btns += '<span class="cl-tried">Try used today. Next try tomorrow.</span>';
      if (!x.open && !x.starter) btns += '<button class="btn" type="button" data-act="pin" aria-pressed="' + (s.pin === id) + '">' + (s.pin === id ? 'Pinned' : 'Pin') + '</button>';
      var go = x.open ? x.go || x.game : (x.routes.filter(function (r) { return !r.met; })[0] || {}).go || x.go || x.game;
      var frame = x.game === 'passport';   // v1.232.0 a frame: worn here, in the Passport
      if (frame && x.open) { var worn = (s.frame || 'none') === id.split('.')[2]; btns += '<button class="btn' + (worn ? '' : ' primary') + '" type="button" data-act="wear" aria-pressed="' + worn + '">' + (worn ? 'Worn' : 'Wear it') + '</button>'; }
      else if (go === 'passport') { /* the Passport is this page */ }
      else if (climb && x.open) btns += '<a class="btn" href="' + ROOT + 'town/">See it in Pip Town</a>';
      else if (go) btns += '<a class="btn" href="' + ROOT + 'games/' + go + '/">' + (x.open && x.kind === 'mode' ? 'Play it in ' : x.open && x.kind !== 'map' ? 'Use it in ' : 'Go: ') + esc(gname(go)) + '</a>';
    }
    h += '<div class="cl-btns">' + btns + '<button class="btn" type="button" data-act="x">Close</button></div><p class="cl-say" id="cl-say" role="status"></p>';
    el.querySelector('.in').innerHTML = h;
    el.classList.toggle('lock', lock);
    el.hidden = false;
    var b = el.querySelector('.cl-btns .btn'); if (b) b.focus();
  }
  function closeSheet() { $('cl-sheet').hidden = true; sheetId = ''; draw(); if (lastFocus && doc.body.contains(lastFocus)) lastFocus.focus(); else { var t = $('cl-list').querySelector('[data-id]'); if (t) t.focus(); } }
  function pop() { var b = $('cl-sheet').querySelector('.cl-big'); if (b && !U.calm()) { b.classList.remove('cl-pop'); void b.offsetWidth; b.classList.add('cl-pop'); } }
  $('cl-sheet').addEventListener('click', function (e) {
    if (e.target === $('cl-sheet')) { closeSheet(); return; }
    var b = e.target.closest('[data-act]'); if (!b) return;
    var a = b.getAttribute('data-act'), id = sheetId, r, msg = '';
    if (a === 'x') { closeSheet(); return; }
    if (a === 'claim') { r = L.claimItem(st, id); msg = r.ok ? 'Claimed. It is yours.' : 'Not yet.'; }
    else if (a === 'buy') { r = L.buyItem(st, id); msg = r.ok ? 'Bought. It is yours.' : r.why === 'coins' ? 'Not enough Pennies yet.' : 'Can not buy it now.'; }
    else if (a === 'wclaim') { r = L.claimWear(st, id); msg = r.ok ? 'Claimed. Wear it in Pip Town.' : 'Not yet.'; }
    else if (a === 'wbuy') { r = L.buyWear(st, id); msg = r.ok ? 'Bought. Wear it in Pip Town.' : 'Can not buy it now.'; }
    else if (a === 'wear') { var nm = id.split('.')[2]; r = { ok: L.wearFrame(st, nm) }; msg = r.ok ? (nm === 'none' ? 'No frame now.' : 'Worn: your Pip has it everywhere.') : 'Not yet.'; }
    else if (a === 'pin') { var on = L.read(st).pin === id; L.setPin(st, on ? '' : id); msg = on ? 'Unpinned.' : 'Pinned: its task shows on Home.'; r = { ok: true }; }
    sheet(id);
    if (r && r.ok && (a === 'claim' || a === 'buy' || a === 'wclaim' || a === 'wbuy')) pop();
    $('cl-say').textContent = msg;
    if (typeof root.ppRedraw === 'function') root.ppRedraw();
  });
  doc.addEventListener('keydown', function (e) { if (e.key === 'Escape' && !$('cl-sheet').hidden) closeSheet(); });
  $('cl').addEventListener('click', function (e) {
    var rc = e.target.closest('[data-claim]');
    if (rc) { if (!rc.disabled) claimHere(rc); return; }
    var t = e.target.closest('[data-id]'), f = e.target.closest('[data-f]'), ti = e.target.closest('[data-title]');
    if (t) { lastFocus = t; sheet(t.getAttribute('data-id')); return; }
    if (f) { filt = f.getAttribute('data-f'); draw(); var nb = $('cl-filt').querySelector('[data-f="' + filt + '"]'); if (nb) nb.focus(); return; }
    if (ti) { var id = ti.getAttribute('data-title'); L.setTitle(st, L.read(st).title === id ? '' : id); draw(); return; }
    if (e.target.id === 'cl-title') { filt = 'sets'; draw(); }
  });
  // Arrow keys move between tiles in a grid.
  $('cl').addEventListener('keydown', function (e) {
    var t = e.target.closest && e.target.closest('.cl-tile'); if (!t) return;
    var k = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: 3, ArrowUp: -3 }[e.key]; if (!k) return;
    var all = Array.prototype.slice.call($('cl-list').querySelectorAll('.cl-tile')), cols = root.innerWidth < 360 ? 2 : 3;
    if (Math.abs(k) === 3) k = k > 0 ? cols : -cols;
    var n = all[all.indexOf(t) + k]; if (n) { e.preventDefault(); n.focus(); }
  });
  dot();
  if (root.location.hash === '#collection') showTab('collection');
  else if (root.location.hash === '#links' && $('pp-tab-l')) showTab('links');
  else if (root.location.hash === '#history' && $('pp-tab-h')) showTab('history');
})(typeof window !== 'undefined' ? window : globalThis);
