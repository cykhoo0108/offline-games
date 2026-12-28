// Linked games Phase 5.0 (v1.229.0): the Looks rows under a two-player board (Chinese Chess, Chess, Gomoku, Animal
// Chess, Mancala). One row a kind (js/collect-data.js ROWS): each look with its picture; a locked one shows a lock and
// its count, and a tap says its task. A Ready one claims on tap. The game keeps its own setting and only saves an open
// look: OGLookRow.fix(game, set) puts a locked one back to the default and says why. Looks never change play.
// v1.230.0 (Phase 5.1): Try it once today. A locked look's line has a Try button (one try a day in all games,
// js/link-collect.js tryLook); the look goes on for one game and is never saved: onPick(kind, name, 'try'). The game's
// Stats record ('ogrecord', js/stats.js) ends it: onPick(kind, saved name, 'end'). ?try=<item id> starts one on open.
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
  // Today's try: { can, id, done } (Linked games off or no link.js: no try).
  function tryNow() { var l = L(), st = store(); return l && l.tryState && st ? l.tryState(st) : { can: false, id: '', done: false, on: false }; }
  function tryBtn(x) {
    var t = tryNow();
    if (t.can) return ' <button class="btn lk-try" type="button" data-try="' + esc(x.id) + '">Try it once today</button>';
    return t.on && t.id ? ' <span class="lk-tried">Try used today. Next try tomorrow.</span>' : '';
  }
  function kindWord(k) { return C().KINDS[k].toLowerCase(); }
  // el: an empty element. o: { game, set (the game's settings object), onPick(kind, name, how) } with how '' (picked
  // and saved), 'try' (show it for this game, do not save) or 'end' (the try is over: show the saved one).
  function mount(el, o) {
    var A = root.OGCollectArt, rows = C().ROWS[o.game] || [];
    var say, trial = null;   // trial: { kind, id } while a try is on
    function draw() {
      el.classList.add('lk');
      el.innerHTML = rows.map(function (r) {
        return '<div class="lk-row" role="group" aria-label="' + esc(C().KINDS[r.kind]) + '"><span class="lk-l" aria-hidden="true">' + esc(C().KINDS[r.kind]) + '</span>' +
          items(o.game, r.kind).map(function (it) {
            var x = state(it.id), tr = !!trial && trial.id === it.id, on = trial && trial.kind === r.kind ? tr : o.set[r.kind] === short(it.id), lock = !x.open, ready = x.ready;
            var lab = x.name + (tr ? ', trying it for this game' : lock ? ', locked, ' + x.task + ', ' + x.have + ' of ' + x.need : ready ? ', ready to claim' : '');
            return '<button class="lk-b' + (lock ? ' lock' : '') + (ready ? ' ready' : '') + (tr ? ' trying' : '') + '" type="button" data-k="' + r.kind + '" data-id="' + it.id + '" aria-pressed="' + on + '" aria-label="' + esc(lab) + '">' +
              (A ? A.of(it.id) : '') + '<span>' + esc(x.name) + '</span>' + (tr ? '<small>Today</small>' : lock ? (A ? A.LOCK : '') + '<small>' + x.have + '/' + x.need + '</small>' : ready ? '<small>Claim</small>' : '') + '</button>';
          }).join('') + '</div>';
      }).join('');
      if (!say) { say = doc.createElement('p'); say.className = 'lk-say'; say.setAttribute('aria-live', 'polite'); el.parentNode.insertBefore(say, el.nextSibling); say.addEventListener('click', onSay); }
    }
    function startTry(id) {
      var l = L(), st = store(), it = root.OGLink && root.OGLink.CITEM ? root.OGLink.CITEM[id] : null;
      if (!l || !st || !it || it.game !== o.game || !l.tryLook) return false;
      var r = l.tryLook(st, id);
      if (!r.ok) { if (r.why === 'used') say.textContent = 'Try used today. Next try tomorrow.'; return false; }
      var k = id.split('.')[1];
      trial = { kind: k, id: id };
      draw();
      say.textContent = 'Trying ' + state(id).name + ' ' + kindWord(k) + ': this game only.';
      if (o.onPick) o.onPick(k, short(id), 'try');
      return true;
    }
    function endTry() {
      if (!trial) return;
      var l = L(), st = store(), was = trial, x = state(was.id);
      trial = null;
      if (l && st && l.tryEnd) l.tryEnd(st);
      draw();
      say.textContent = 'Your try of ' + x.name + ' is over. ' + x.task + ' to keep it.';
      if (o.onPick) o.onPick(was.kind, o.set[was.kind], 'end');
    }
    function onSay(e) {
      var b = e.target.closest('.lk-try');
      if (!b) return;
      var id = b.getAttribute('data-try');
      if (startTry(id)) { var nb = el.querySelector('[data-id="' + id + '"]'); if (nb) nb.focus(); }
    }
    el.addEventListener('click', function (e) {
      var b = e.target.closest('.lk-b');
      if (!b) return;
      var id = b.getAttribute('data-id'), k = b.getAttribute('data-k'), x = state(id), l = L(), st = store();
      if (trial && trial.id === id) { say.textContent = 'Trying ' + x.name + ' ' + kindWord(k) + ': this game only.'; return; }
      if (!x.open && !x.ready) { say.innerHTML = line(x) + (trial ? '' : tryBtn(x)); return; }
      var msg = '';
      say.textContent = '';
      if (x.ready && l && st) { var r = l.claimItem(st, id); if (r.ok) msg = x.name + ': yours now.'; }
      if (!open(id)) { say.innerHTML = line(x); return; }
      if (trial && trial.kind === k) { trial = null; if (l && st && l.tryEnd) l.tryEnd(st); }
      o.set[k] = short(id);
      draw();
      if (msg) say.textContent = msg;
      if (o.onPick) o.onPick(k, short(id), '');
      var nb = el.querySelector('[data-id="' + id + '"]'); if (nb) nb.focus();
    });
    // v1.232.0: o.rec, the Stats ids of this page when the row's game is shared (the card backs: game 'cards' on Klondike ...)
    var rec = o.rec || [o.game];
    if (root.addEventListener) root.addEventListener('ogrecord', function (e) { if (trial && e.detail && rec.indexOf(e.detail.id) >= 0) endTry(); });
    draw();
    // A try picked up again (a reload), or ?try=<id> from the Collection.
    var t = tryNow(), q = '';
    try { q = new URLSearchParams(root.location.search).get('try') || ''; } catch (e) { q = ''; }
    if (q) { try { root.history.replaceState(null, '', root.location.pathname); } catch (e) { /* a reload just opens the page */ } }
    var want = t.id && !t.done && t.id.split('.')[0] === o.game ? t.id : q && /^[a-z]+\.[a-z]+\.[a-z]+$/.test(q) && q.split('.')[0] === o.game ? q : '';
    if (want && !open(want)) setTimeout(function () { startTry(want); }, 0);   // after the game has set itself up
    return { draw: draw, say: function (t2) { if (say) say.textContent = t2; }, trying: function () { return trial ? trial.id : ''; } };
  }
  // Says which looks were put back: "Marble board: win 3 games vs Medium or Hard to keep it."
  function lostLine(lost) {
    return lost.map(function (x) { return x.name + ' ' + C().KINDS[x.kind].toLowerCase() + ': ' + x.task.charAt(0).toLowerCase() + x.task.slice(1) + ' to keep it.'; }).join(' ');
  }
  // v1.232.0 other kinds: lk-<kind>-<name> (the card back: lk-back-star on <html>, css/card-backs.css)
  var PRE = { board: 'bd-', stones: 'st-', pieces: 'pc-' };
  function pre(k) { return PRE[k] || 'lk-' + k + '-'; }
  // The whole wiring for a game with class-only looks: o = { game, main (gets bd-<name> etc.), el, saved (the settings
  // as read), set (the settings object), save(), after(), rec (Stats ids, optional) }. Copies each kind into set[kind]. Returns { looks, row }.
  // A try shows its look (classes) but set[kind] and the save keep the saved look.
  function attach(o) {
    var rows = C().ROWS[o.game] || [], looks = {}, shown = {};
    rows.forEach(function (r) { var v = o.saved && typeof o.saved[r.kind] === 'string' ? o.saved[r.kind] : short(r.def); looks[r.kind] = v; });
    var lost = fix(o.game, looks);
    function apply() {
      rows.forEach(function (r) {
        var v = shown[r.kind] || looks[r.kind];
        items(o.game, r.kind).forEach(function (it) { if (!it.starter) o.main.classList.toggle(pre(r.kind) + short(it.id), v === short(it.id)); });
        o.set[r.kind] = looks[r.kind];
      });
    }
    apply();
    var row = o.el ? mount(o.el, { game: o.game, rec: o.rec, set: looks, onPick: function (k, v, how) {
      if (how === 'try') shown[k] = v; else delete shown[k];
      apply();
      if (!how && o.save) o.save();
      if (o.after) o.after();
    } }) : null;
    if (row && lost.length) row.say(lostLine(lost));
    return { looks: looks, row: row };
  }
  root.OGLookRow = { mount: mount, fix: fix, open: open, state: state, attach: attach, lostLine: lostLine };
})(typeof window !== 'undefined' ? window : globalThis);
