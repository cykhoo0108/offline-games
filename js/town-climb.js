// Pip Town's Climb Yard (v1.231.0, Pip Climb Mastery, offline-apps-design/linked-games/mastery/DESIGN.md). Under Adventure
// Street: the hill with the Climb Tower (dashed until every weapon has its gold trophy), then one plot a Pip Climb class with
// its banner and a post a weapon: a pennant for an L3 win with it, a gold trophy for an L3+5 win. A plot opens a sheet with
// each weapon's two ticks and tasks. Rules: js/link-collect.js (own routes on og.dice.meta.v1, so it shows with Linked games
// off too). Art: js/mastery-art.js. Styles: css/town-climb.css. Looks only. js/town-ui.js calls OGTownClimb.draw after a draw.
(function (root) {
  'use strict';
  var L = root.OGLink, A = root.OGMasteryArt, doc = root.document;
  if (!L || !L.itemsOf || !A || !L.COLLECT || !L.COLLECT.CLIMB) return;
  var CL = L.COLLECT.CLIMB, esc = function (t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
  var store = null, cur = '', jumped = false;

  // { id: state } for every Mastery piece.
  function pieces(st) { var o = {}; L.itemsOf(st, 'dice').forEach(function (x) { if (x.kind !== 'mode') o[x.id] = x; }); return o; }   // v1.234.0: the Echo Tower is a mode, not a piece
  function wname(w, p) { return p['dice.flag.' + w].secret ? 'Secret weapon' : CL.names[w]; }
  function count(p) { var n = 0, all = 0; Object.keys(p).forEach(function (k) { all++; if (p[k].open) n++; }); return [n, all]; }
  function plotWords(c, p) {
    var ws = CL.cls[c].weapons, t1 = 0, t2 = 0;
    ws.forEach(function (w) { if (p['dice.flag.' + w].open) t1++; if (p['dice.trophy.' + w].open) t2++; });
    return CL.cls[c].name + ': ' + t1 + ' of ' + ws.length + ' pennants, ' + t2 + ' gold trophies' + (p['dice.banner.' + c].open ? ', class banner up' : '');
  }
  function html(st) {
    var p = pieces(st), n = count(p), flags = {}, out;
    CL.order.forEach(function (c) { flags[c] = p['dice.banner.' + c].open; });
    var tw = p['dice.tower.climb'];
    out = '<h2 class="tw-sn"><span class="tw-sign" id="cy-h">Climb Yard</span><small>' + n[0] + ' of ' + n[1] + ' pieces</small></h2><div class="cy-box">' +
      '<div class="cy-hillw" role="img" aria-label="' + esc(tw.open ? 'The Climb Tower stands on the hill.' : 'The Climb Tower: ' + tw.have + ' of ' + tw.need + ' gold trophies.') + '">' + A.hill(tw.open, flags) +
      '<p class="cy-tw' + (tw.open ? ' on' : '') + '" aria-hidden="true"><span>' + (tw.open ? 'Climb Tower' : 'Climb Tower \u00b7 ' + tw.have + ' of ' + tw.need) + '</span></p></div><ul class="cy-plots">';
    CL.order.forEach(function (c) {
      var ws = CL.cls[c].weapons, have = 0, ready = false, row = '';
      ws.forEach(function (w) {
        var a = p['dice.flag.' + w], b = p['dice.trophy.' + w];
        have += (a.open ? 1 : 0) + (b.open ? 1 : 0); ready = ready || a.ready || b.ready;
        row += '<span class="cy-p" data-w="' + w + '">' + A.post(a.secret ? 'secret' : w, a.open, b.open, { ready: a.ready || b.ready }) + '</span>';
      });
      var bn = p['dice.banner.' + c]; have += bn.open ? 1 : 0; ready = ready || bn.ready;
      out += '<li><button type="button" class="cy-plot' + (ready ? ' ready' : '') + '" data-cls="' + c + '" aria-label="' + esc(plotWords(c, p)) + '"><span class="cy-ph"><b>' + esc(CL.cls[c].name) + '</b><small>' + have + ' of ' + (ws.length * 2 + 1) + '</small></span>' +
        '<span class="cy-row"><span class="cy-ban">' + A.banner(c, { off: !bn.open }) + '</span>' + row + '</span></button></li>';
    });
    return out + '</ul><p class="cy-note">Win Pip Climb at L3 with a weapon for its pennant, and at L3+5 or higher for its gold trophy. Looks only.</p></div>';
  }

  // ---- the plot sheet
  function sheetEl() {
    var d = doc.getElementById('cy-sheet');
    if (d) return d;
    d = doc.createElement('dialog');
    d.className = 'tw-sheet'; d.id = 'cy-sheet'; d.setAttribute('aria-labelledby', 'cy-sh-h');
    d.innerHTML = '<div class="tw-sh-top"><h2 id="cy-sh-h"></h2><button type="button" class="hq-x tw-x" data-close aria-label="Close"><svg class="ic" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg></button></div>' +
      '<div class="cy-big" id="cy-sh-art"></div><p class="tw-st" id="cy-sh-st"></p><ul class="cy-sh-list" id="cy-sh-list"></ul>' +
      '<div class="tw-acts"><a class="btn" href="../passport/#collection">Collection</a><a class="btn primary" href="../games/dice/">Play Pip Climb</a></div>';
    d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('[data-close]')) { if (d.close) d.close(); else d.removeAttribute('open'); } });
    doc.body.appendChild(d);
    return d;
  }
  function fill() {
    var p = pieces(store), c = cur, bn = p['dice.banner.' + c], d = sheetEl();
    d.querySelector('#cy-sh-h').textContent = CL.cls[c].name + ' plot';
    d.querySelector('#cy-sh-art').innerHTML = A.banner(c, { off: !bn.open });
    d.querySelector('#cy-sh-st').textContent = bn.open ? 'The ' + CL.cls[c].name + ' banner is up.' : CL.cls[c].name + ' banner: ' + bn.task + ' (' + bn.have + ' of ' + bn.need + ').';
    d.querySelector('#cy-sh-list').innerHTML = CL.cls[c].weapons.map(function (w) {
      var a = p['dice.flag.' + w], b = p['dice.trophy.' + w], nm = wname(w, p);
      var sub = a.secret ? 'Open it in Pip Climb first.' : b.open ? 'Pennant and gold trophy.' : a.open ? b.task + '.' : a.task + '.';
      return '<li><span class="ic2">' + (b.open ? A.trophy(w) : A.pennant(a.secret ? 'secret' : w, { off: !a.open })) + '</span><span><b>' + esc(nm) + '</b><small>' + esc(sub) + '</small></span>' +
        '<span class="cy-tick' + (a.open ? ' on' : '') + '" aria-label="' + (a.open ? 'L3 won' : 'L3 not yet') + '">' + (a.open ? '\u2713 ' : '') + 'L3</span>' +
        '<span class="cy-tick gold' + (b.open ? ' on' : '') + '" aria-label="' + (b.open ? 'L3+5 won' : 'L3+5 not yet') + '">' + (b.open ? '\u2713 ' : '') + 'L3+5</span></li>';
    }).join('');
  }
  function open(c) {
    cur = c; fill();
    var d = sheetEl();
    if (!d.open) { if (d.showModal) d.showModal(); else d.setAttribute('open', ''); }
  }

  // Draws the Yard into the street list (box), right after Adventure Street (or at the end).
  function draw(box, st) {
    store = st;
    var sec = doc.getElementById('cy') || doc.createElement('section');
    sec.id = 'cy'; sec.className = 'cy'; sec.setAttribute('aria-labelledby', 'cy-h');
    sec.innerHTML = html(st);
    var h = doc.getElementById('tw-h-adventure'), adv = h && h.closest('section');
    if (adv && adv.parentNode === box) box.insertBefore(sec, adv.nextSibling); else box.appendChild(sec);
    Array.prototype.forEach.call(sec.querySelectorAll('.cy-plot'), function (b) { b.addEventListener('click', function () { open(b.dataset.cls); }); });
    if (cur && sheetEl().open) fill();
    if (!jumped && root.location && root.location.hash === '#cy') { jumped = true; if (sec.scrollIntoView) sec.scrollIntoView({ block: 'start' }); }   // v1.240.0 the Home card's Climb Yard scene links here
  }
  root.OGTownClimb = { draw: draw, html: html };
})(typeof window !== 'undefined' ? window : globalThis);
