// Linked games Phase 5.0 (v1.229.0): the Looks rows under a two-player board (Chinese Chess, Chess, Gomoku, Animal
// Chess, Mancala). One row a kind (js/collect-data.js ROWS): each look with its picture; a locked one shows a lock and
// its count, and a tap says its task. A Ready one claims on tap. The game keeps its own setting and only saves an open
// look: OGLookRow.fix(game, set) puts a locked one back to the default and says why. Looks never change play.
// Without js/link.js only the defaults are open. Styles: css/look-row.css; art: js/collect-art.js.
(function (root) {
  'use strict';
  var doc = root.document;
  function L() { return root.OGLink && root.OGLink.itemOf ? root.OGLink : null; }
  function C() { return root.OGCollectData; }
  function store() { try { return root.localStorage; } catch (e) { return null; } }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function items(game, kind) { return C().ITEMS.filter(function (it) { return it.game === game && it.id.split('.')[1] === kind; }); }
  function state(id) {
    var l = L(), st = store(), it = root.OGLink && root.OGLink.CITEM ? root.OGLink.CITEM[id] : null;
    var x = l && st ? l.itemOf(st, id) : null;
    if (x) return x;
    var def = C().ITEMS.filter(function (i) { return i.id === id; })[0] || it || {};
    return { id: id, name: def.name || id, open: !!def.starter, own: !!def.starter, ready: false, have: 0, need: 1, task: def.task || '', price: def.price || 0, starter: !!def.starter, routes: [] };
  }
  function open(id) { return state(id).open; }
  // The name part of an id: 'xiangqi.board.dryplain' -> 'dryplain'.
  function short(id) { return id.split('.')[2]; }
  // set: { kind: 'name' } as the game saves it. Locked or unknown names go back to the row's default.
  // Returns [{ kind, was, name }] for each one put back, so the game can say "Modern pieces: ... to keep them".
  function fix(game, set) {
    var back = [];
    (C().ROWS[game] || []).forEach(function (r) {
      var v = set[r.kind], id = game + '.' + r.kind + '.' + v, ok = items(game, r.kind).some(function (it) { return it.id === id; });
      if (!ok || !open(id)) { if (ok) back.push({ kind: r.kind, was: v, name: state(id).name, task: state(id).task }); set[r.kind] = short(r.def); }
    });
    return back;
  }
  function line(x) {
    var r = x.routes.filter(function (q) { return !q.met; })[0] || x.routes[0];
    var t = esc(x.name) + ': ' + esc(r ? r.task : x.task) + (r ? '. ' + r.have + ' of ' + r.need + '.' : '.');
    if (x.price) t += ' Or ' + x.price + ' Pennies in the <a href="' + (root.OGLookRowRoot || '../../') + 'passport/#collection">Passport</a>.';
    else if (x.only) t += ' Only from that game.';
    return t;
  }
  // el: an empty element. o: { game, set (the game's settings object), onPick(kind, name) }.
  function mount(el, o) {
    var A = root.OGCollectArt, rows = C().ROWS[o.game] || [];
    var say;
    function draw() {
      el.classList.add('lk');
      el.innerHTML = rows.map(function (r) {
        return '<div class="lk-row" role="group" aria-label="' + esc(C().KINDS[r.kind]) + '"><span class="lk-l" aria-hidden="true">' + esc(C().KINDS[r.kind]) + '</span>' +
          items(o.game, r.kind).map(function (it) {
            var x = state(it.id), on = o.set[r.kind] === short(it.id), lock = !x.open, ready = x.ready;
            var lab = x.name + (lock ? ', locked, ' + x.task + ', ' + x.have + ' of ' + x.need : ready ? ', ready to claim' : '');
            return '<button class="lk-b' + (lock ? ' lock' : '') + (ready ? ' ready' : '') + '" type="button" data-k="' + r.kind + '" data-id="' + it.id + '" aria-pressed="' + on + '" aria-label="' + esc(lab) + '">' +
              (A ? A.of(it.id) : '') + '<span>' + esc(x.name) + '</span>' + (lock ? (A ? A.LOCK : '') + '<small>' + x.have + '/' + x.need + '</small>' : ready ? '<small>Claim</small>' : '') + '</button>';
          }).join('') + '</div>';
      }).join('');
      if (!say) { say = doc.createElement('p'); say.className = 'lk-say'; say.setAttribute('aria-live', 'polite'); el.parentNode.insertBefore(say, el.nextSibling); }
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.lk-b');
      if (!b) return;
      var id = b.getAttribute('data-id'), k = b.getAttribute('data-k'), x = state(id), l = L(), st = store();
      if (!x.open && !x.ready) { say.innerHTML = line(x); return; }
      var msg = '';
      say.textContent = '';
      if (x.ready && l && st) { var r = l.claimItem(st, id); if (r.ok) msg = x.name + ': yours now.'; }
      if (!open(id)) { say.innerHTML = line(x); return; }
      o.set[k] = short(id);
      draw();
      if (msg) say.textContent = msg;
      if (o.onPick) o.onPick(k, short(id));
      var nb = el.querySelector('[data-id="' + id + '"]'); if (nb) nb.focus();
    });
    draw();
    return { draw: draw, say: function (t) { if (say) say.textContent = t; } };
  }
  // Says which looks were put back: "Marble board: win 3 games vs Medium or Hard to keep it."
  function lostLine(lost) {
    return lost.map(function (x) { return x.name + ' ' + C().KINDS[x.kind].toLowerCase() + ': ' + x.task.charAt(0).toLowerCase() + x.task.slice(1) + ' to keep it.'; }).join(' ');
  }
  var PRE = { board: 'bd-', stones: 'st-', pieces: 'pc-' };
  // The whole wiring for a game with class-only looks: o = { game, main (gets bd-<name> etc.), el, saved (the settings
  // as read), set (the settings object), save(), after() }. Copies each kind into set[kind]. Returns { looks, row }.
  function attach(o) {
    var rows = C().ROWS[o.game] || [], looks = {};
    rows.forEach(function (r) { var v = o.saved && typeof o.saved[r.kind] === 'string' ? o.saved[r.kind] : short(r.def); looks[r.kind] = v; });
    var lost = fix(o.game, looks);
    function apply() {
      rows.forEach(function (r) {
        items(o.game, r.kind).forEach(function (it) { if (!it.starter) o.main.classList.toggle(PRE[r.kind] + short(it.id), looks[r.kind] === short(it.id)); });
        o.set[r.kind] = looks[r.kind];
      });
    }
    apply();
    var row = o.el ? mount(o.el, { game: o.game, set: looks, onPick: function () { apply(); if (o.save) o.save(); if (o.after) o.after(); } }) : null;
    if (row && lost.length) row.say(lostLine(lost));
    return { looks: looks, row: row };
  }
  root.OGLookRow = { mount: mount, fix: fix, open: open, state: state, attach: attach, lostLine: lostLine };
})(typeof window !== 'undefined' ? window : globalThis);
