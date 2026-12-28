// Pip Porch screens, part 4: the Solo journal. One Open Up card a day, a note or no note. Notes live only in
// og.porch.journal.v1 on this phone: no share button, nothing sent; Delete all notes clears them (with a confirm).
(function (root) {
  'use strict';
  var ui = root.PorchUI, P = ui.P, $ = ui.$, esc = ui.esc, A = root.PorchArt.icon;
  var LIST_MAX = 60;
  var editing = false;

  function parts(d) { var p = d.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function long(d) { try { return parts(d).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }); } catch (e) { return d; } }
  function short(d) { try { return parts(d).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); } catch (e) { return d; } }

  function render() {
    var J = ui.J, d = ui.today(), q = P.dayCard(J, d, ui.set.deck, ui.set.off), k = P.card(q), done = P.dayDone(J, d);
    var note = J.notes.filter(function (x) { return x.d === d; })[0];
    $('j-date').textContent = long(d);
    $('j-card').className = 'tcard lv2';
    $('j-card').innerHTML = '<span class="lvtag">' + A.l2 + 'Open Up</span><p class="q">' + esc(k.text) + '</p><span class="corner" aria-hidden="true">' + A.l2 + '</span>';
    var show = done && !editing;
    $('j-done').hidden = !show; $('j-edit').hidden = show;
    if (show) {
      $('j-done').innerHTML = (note ? '<p>' + esc(note.t) + '</p>' : '<p>No note today. That is fine.</p>') +
        '<button class="link" type="button" id="b-edit">' + (note ? 'Edit note' : 'Write a note') + '</button>';
    } else if (!editing || $('j-text').value === '') $('j-text').value = note ? note.t : '';
    $('b-another').hidden = done;
    var n = Math.min(J.days.length, P.STAMP_DAYS), dots = '';
    for (var i = 0; i < P.STAMP_DAYS; i++) dots += '<i class="' + (i < n ? 'on' : '') + '"></i>';
    $('j-dots').innerHTML = J.days.length >= P.STAMP_DAYS ? '\u2713 stamp' : dots + ' stamp';
    $('j-dots').setAttribute('aria-label', J.days.length >= P.STAMP_DAYS ? 'Journal stamp got' : 'Day ' + n + ' of ' + P.STAMP_DAYS + ' for the Passport stamp');
    var old = J.notes.filter(function (x) { return x.d !== d; }).slice(-LIST_MAX).reverse();
    $('j-list').innerHTML = old.map(function (x) {
      var c = P.card(x.q);
      return '<li><time datetime="' + x.d + '">' + esc(short(x.d)) + '</time><b>' + esc(c ? c.text : '') + '</b><span>' + esc(x.t) + '</span></li>';
    }).join('');
    $('j-empty').hidden = old.length > 0;
    $('b-delall').hidden = !J.notes.length;
  }
  ui.render.journal = function () { editing = false; render(); };

  function finishDay(withNote) {
    var J = ui.J, d = ui.today(), was = P.dayDone(J, d), q = P.dayCard(J, d, ui.set.deck, ui.set.off);
    var t = $('j-text').value, stampDay = withNote ? P.saveNote(J, d, q, t) : P.noNote(J, d);
    if (!ui.saveJ()) { ui.toast('This phone is full: the note was not saved.'); return; }
    editing = false;
    var out = null;
    if (!was) out = ui.record('journal', { journal: 1, notes: withNote && t.trim() ? 1 : 0 }, J.days.length);
    render();
    ui.toast(withNote && t.trim() ? 'Saved. Only on this phone.' : 'Done for today.');
    if (stampDay) ui.showEnd(!!(out && out.link && out.link.stamp), null);
  }
  ui.journalEvents = function () {
    $('b-save').addEventListener('click', function () { finishDay(true); });
    $('b-nonote').addEventListener('click', function () {
      var d = ui.today();
      if (P.dayDone(ui.J, d)) { editing = false; render(); return; }   // editing a done day: just close it
      finishDay(false);
    });
    $('b-another').addEventListener('click', function () { P.pickAnother(ui.J, ui.today()); ui.saveJ(); $('j-text').value = ''; render(); });
    $('j-done').addEventListener('click', function (e) { if (e.target.id === 'b-edit') { editing = true; render(); $('j-text').focus(); } });
    $('b-delall').addEventListener('click', function () {
      ui.ask('Delete all notes?', 'Every journal note on this phone goes. This cannot be undone.', 'Delete all', function () {
        P.deleteAll(ui.J); ui.saveJ(); editing = false; $('j-text').value = ''; render(); ui.toast('All notes deleted.');
      });
    });
  };
})(typeof window !== 'undefined' ? window : globalThis);
