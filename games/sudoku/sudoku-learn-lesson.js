// Sudoku Learn (v1.244.0), part 3: a lesson. Show (frames, Back / Next), Try it (one move on a new position), Check
// (right: a green pulse and a "Yes" line; wrong: a shake and why), Practice (3 or 4 more positions), then "A real puzzle".
// A placing trick: tap the cell, tap the digit. A clearing trick: tap each cell that loses notes, then Check.
// Hint: 1st tap the area, 2nd the trick cells, 3rd plays it. Starts Learn when the page opens on #learn.
(function (root) {
  'use strict';
  var St = root.SudokuSteps, LN = root.SudokuLearn, G = root.SudokuGame || {}, FX = root.FX || null;
  var U = root.SudokuLearnUI;
  var doc = root.document, $ = function (id) { return doc.getElementById(id); };
  var listEl = $('l-list'), lessonEl = $('l-lesson'), cardEl = $('l-card'), titleEl = $('l-title'), stepEl = $('l-step');
  var dotsEl = $('l-dots'), btnsEl = $('l-btns'), padEl = $('l-pad'), boardEl = $('l-board'), seeEl = $('l-see');
  var A = null;   // the open lesson: { les, step: show|try|prac|end, k (practice number), frame, P, ... }

  for (var n = 1; n <= 9; n++) {
    var pb = doc.createElement('button');
    pb.type = 'button'; pb.className = 'btn'; pb.textContent = n; pb.dataset.n = n; pb.setAttribute('aria-label', 'Enter ' + n);
    padEl.appendChild(pb);
  }
  function practiceN(les) { return LN.grids(les.id).pos.length - 2; }
  function posIndex() { return A.step === 'show' ? 0 : A.step === 'try' ? 1 : 1 + A.k; }

  U.lesson = function (id, step, k) {
    var les = LN.BY[id];
    if (!les) return;
    A = { les: les, step: step || 'show', k: k || 0, frame: 0 };
    var s = U.load(); s.at = id; U.save(s);
    listEl.hidden = true; lessonEl.hidden = false;
    setPos();
    $('l-up').focus();
  };
  function setPos() {
    if (A.step === 'end') { A.P = LN.ready(LN.position(A.les.id, 0)); render(); return; }
    A.P = LN.ready(LN.position(A.les.id, posIndex()));
    A.phase = 'ask'; A.tapped = []; A.typed = 0; A.wrongs = 0; A.hint = 0; A.why = ''; A.placed = null;
    A.sel = A.P.mv.place ? -1 : A.P.mv.note ? A.P.mv.note[0] : -1;
    A.c = Uint16Array.from(A.P.c);
    render();
  }
  function w(t) { return LN.words(t, A.P.mv, A.les); }
  function kindOf() { return A.phase === 'then' ? 'place' : A.les.kind; }

  // ---- drawing ----
  function render() {
    var les = A.les, P = A.P, mv = P.mv;
    titleEl.textContent = les.n + ' \u00b7 ' + les.name;
    lessonEl.classList.toggle('l-show', A.step === 'show');
    lessonEl.classList.toggle('l-still', !!FX && FX.on && !FX.on());   // Effects off: frames swap at once
    var o = { marks: {}, sel: A.sel >= 0 ? A.sel : null, digit: mv.digit || 0, notes: A.c };
    if (A.step === 'show') {
      var f = les.frames[A.frame], fm = U.frameMarks(P, A.frame);
      o.marks = fm.marks; o.links = fm.links; o.tally = fm.tally; o.place = fm.place; o.note = fm.note;
      stepEl.textContent = (A.frame + 1) + '/' + les.frames.length;
      say(w(f.t));
    } else if (A.step === 'end') {
      stepEl.textContent = 'Done';
      say(LN.mark(U.load(), les.id) === 'star' ? 'Lesson done: ' + les.name + ' has its star.' : 'Lesson done.');
    } else {
      stepEl.textContent = A.step === 'try' ? 'Try it' : 'Practice ' + A.k + '/' + practiceN(les);
      o.tally = les.trick === 'ring' ? (A.phase === 'right' ? 'on' : 'plain') : false;   // no answer before it is found
      if (les.kind === 'place' && A.phase !== 'right') o.digit = 0;
      tryMarks(o);
      say(A.phase === 'right' ? w(les.yes) + (A.unlock ? ' New in play: ' + A.unlock + ', in More.' : '') : A.phase === 'wrong' ? A.why : A.phase === 'then' ? A.why || 'Now a single shows up. Place it.' : w(les.q));
    }
    see(A.step === 'show' ? les.frames[A.frame].see : null);
    U.draw(P, o);
    lessonEl.classList.toggle('l-right', A.phase === 'right' && A.step !== 'show');
    dots();
    buttons();
  }
  function tryMarks(o) {
    var mv = A.P.mv, m = o.marks, add = function (x, c) { m[x] = (m[x] ? m[x] + ' ' : '') + c; };
    var bits = 0;
    (mv.clear || []).forEach(function (e) { bits |= e[1]; });
    if (A.hint >= 1) mv.area.forEach(function (u) { St.UNITS[u].forEach(function (x) { add(x, 'l-area'); }); });
    if (A.hint >= 2) mv.cells.forEach(function (x) { add(x, 'l-pat'); });
    if (A.hint >= 2 && A.les.trick === 'ring') (mv.side === 'ring' ? St.RING : St.CORNERS).forEach(function (x) { add(x, 'l-cb'); });
    A.tapped.forEach(function (x) { add(x, 'l-tap ' + (A.c[x] & bits ? U.strike(A.c[x] & bits) : '')); });
    if (A.phase === 'right' || A.phase === 'then') {
      if (mv.place) { o.place = mv.place; add(mv.place[0], 'l-place'); }
      if (A.placed) { o.place = A.placed; add(A.placed[0], 'l-place'); }
    }
    if (A.typed && mv.note) o.typed = [mv.note[0], A.typed];
    if (mv.note && A.phase === 'right') o.note = mv.note;
    if (mv.note) add(mv.note[0], 'l-pat');
  }
  function say(t) { cardEl.textContent = t; }
  // A frame's related lessons (frame.see): one link button each, it opens that lesson.
  function see(ids) {
    seeEl.innerHTML = '';
    (ids || []).forEach(function (id) {
      var x = LN.BY[id];
      if (!x) return;
      var b = doc.createElement('button');
      b.type = 'button'; b.className = 'tr-learn'; b.dataset.see = id; b.textContent = x.name;
      seeEl.appendChild(b);
    });
    seeEl.hidden = !seeEl.firstChild;
  }
  function dots() {
    var s = '';
    if (A.step === 'show') A.les.frames.forEach(function (f, i) { s += '<span class="' + (i <= A.frame ? 'on' : '') + '"></span>'; });
    else if (A.step === 'try' || A.step === 'prac') for (var i = 0; i <= practiceN(A.les); i++) s += '<span class="' + (i < posIndex() || (i === posIndex() - 1 && A.phase === 'right') ? 'on' : '') + '"></span>';
    dotsEl.innerHTML = s;
  }
  function btn(id, label, primary) { return '<button class="btn' + (primary ? ' primary' : '') + '" type="button" data-a="' + id + '">' + label + '</button>'; }
  function buttons() {
    var h = '', k = kindOf(), real = LN.grids(A.les.id).real;
    if (A.step === 'show') {
      h = btn('back', 'Back') + btn('next', A.frame === A.les.frames.length - 1 ? 'Try it' : 'Next', true);
    } else if (A.step === 'end') {
      if (real) h += btn('real', 'A real puzzle', true);
      var nx = LN.LESSONS[A.les.n];
      if (nx) h += btn('lesson', 'Next: ' + nx.name, !real);
      h += btn('list', 'Lessons');
    } else if (A.phase === 'right') {
      h = btn('again', 'Again') + btn('go', 'Next', true);
    } else {
      h = btn('hint', 'Hint');
      if (A.wrongs) h += btn('showme', 'Show me');
      if (k === 'clear' || k === 'note') h += btn('check', 'Check', true);
    }
    btnsEl.innerHTML = h;
    padEl.hidden = !(A.step === 'try' || A.step === 'prac') || A.phase === 'right' || k === 'clear';
    padEl.classList.toggle('l-notes', k === 'note');
  }

  // ---- doing ----
  function right() {
    A.phase = 'right';
    var s = U.load(), HP = root.SudokuHelpers, was = HP ? HP.openList(s) : '';
    if (A.step === 'try') LN.tryDone(s, A.les.id);
    else LN.practiceDone(s, A.les.id, A.k);
    A.unlock = HP && HP.openList(s) !== was ? HP.NAME[A.les.id] : '';   // v1.286.0 a lesson that opens a helper in play
    s.at = A.les.id; U.save(s);
    render();
    var go = btnsEl.querySelector('[data-a="go"]'); if (go) go.focus();
  }
  function wrong(why) {
    A.phase = 'wrong'; A.why = why; A.wrongs++;
    render(); shake();
  }
  function shake() {
    lessonEl.classList.remove('l-shake');
    void lessonEl.offsetWidth;   // restart the shake
    lessonEl.classList.add('l-shake');
  }
  function afterClear() {
    var mv = A.P.mv;
    mv.clear.forEach(function (e) { A.c[e[0]] &= ~e[1]; });
    A.tapped = []; A.why = '';
    if (A.P.pos.t) { A.phase = 'then'; A.thenAsk = A.P.pos.t; A.sel = -1; render(); }
    else right();
  }
  function check() {
    var mv = A.P.mv;
    if (A.les.kind === 'note' && A.phase !== 'then') {
      if (LN.checkNote(mv, A.typed)) right(); else wrong(LN.why(A.P, mv.note[0]));
      return;
    }
    if (kindOf() !== 'clear') return;
    var r = LN.checkClear(mv, A.tapped);
    if (r.ok) { afterClear(); return; }
    if (r.wrong.length) wrong(LN.why(A.P, r.wrong[0]));
    else wrong(r.miss === 1 ? 'Close: one more cell loses notes.' : 'Close: ' + r.miss + ' more cells lose notes.');
  }
  function placeDigit(d) {
    if (A.step !== 'try' && A.step !== 'prac') return;
    if (A.phase === 'right') return;
    var mv = A.P.mv;
    if (A.les.kind === 'note' && A.phase !== 'then') { A.typed ^= 1 << d; A.phase = 'ask'; render(); return; }
    if (A.sel < 0) { say('Tap a cell first, then its digit.'); return; }
    if (A.phase === 'then') {
      var t = A.thenAsk;
      if (A.sel === t[0] && d === t[1]) { A.placed = t.slice(); right(); return; }
      A.why = A.sel === t[0] ? 'Right cell, but not ' + d + '.' : 'Not that cell. Look at the cells that just lost notes.';
      A.wrongs++; render(); shake();
      return;
    }
    if (LN.checkPlace(mv, A.sel, d)) right(); else wrong(LN.why(A.P, A.sel, d));
  }
  function tapCell(x) {
    if (A.step !== 'try' && A.step !== 'prac') return;
    if (A.phase === 'right') return;
    if (A.phase === 'wrong') A.phase = 'ask';
    A.why = A.phase === 'then' ? '' : A.why;
    if (kindOf() === 'clear') {
      if (A.P.g[x]) return;
      var i = A.tapped.indexOf(x);
      if (i >= 0) A.tapped.splice(i, 1); else A.tapped.push(x);
    } else if (A.les.kind !== 'note' || A.phase === 'then') A.sel = x;
    render();
  }
  function hint() {
    A.hint++;
    if (A.hint >= 3) { showMe(); return; }
    render();
  }
  function showMe() {
    var mv = A.P.mv;
    A.hint = 2;
    if (A.phase === 'then') { A.placed = A.thenAsk.slice(); right(); return; }
    if (A.les.kind === 'note') { A.typed = mv.note[1]; right(); return; }
    if (mv.place) { A.sel = mv.place[0]; right(); return; }
    A.tapped = LN.clearCells(mv);
    render();
    setTimeout(function () { if (A && A.tapped.length) afterClear(); }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 700);
  }
  function go() {
    if (A.step === 'try') { A.step = 'prac'; A.k = 1; }
    else if (A.step === 'prac' && A.k < practiceN(A.les)) A.k++;
    else { A.step = 'end'; }
    setPos();
  }
  btnsEl.addEventListener('click', function (e) {
    var t = e.target.closest('[data-a]');
    if (!t || !A) return;
    var a = t.getAttribute('data-a');
    if (a === 'next') { if (A.frame < A.les.frames.length - 1) { A.frame++; render(); } else { A.step = 'try'; setPos(); } }
    else if (a === 'back') { if (A.frame > 0) { A.frame--; render(); } }
    else if (a === 'check') check();
    else if (a === 'hint') hint();
    else if (a === 'showme') showMe();
    else if (a === 'again') setPos();
    else if (a === 'go') go();
    else if (a === 'list') U.list();
    else if (a === 'lesson') U.lesson(LN.LESSONS[A.les.n].id);
    else if (a === 'real') {
      var r = LN.grids(A.les.id).real;
      U.close();
      if (G.playCode && /^[A-Z]-/.test(r)) G.playCode(r); else if (G.newRandom) G.newRandom(r);
    }
  });
  seeEl.addEventListener('click', function (e) { var t = e.target.closest('[data-see]'); if (t) U.lesson(t.dataset.see); });
  boardEl.addEventListener('click', function (e) { var t = e.target.closest('.cell'); if (t && A) tapCell(+t.dataset.i); });
  padEl.addEventListener('click', function (e) { var t = e.target.closest('[data-n]'); if (t && A) placeDigit(+t.dataset.n); });
  $('l-up').addEventListener('click', function () { U.list(); });

  // Keys: arrows move, 1-9 place (or note), Space taps a cell in a clearing try, Enter is Check.
  var cur = 0;
  doc.addEventListener('keydown', function (e) {
    if (!U.isOpen() || !A || lessonEl.hidden) { if (U.isOpen() && e.key === 'Escape') U.close(); return; }
    var k = e.key, cellsEl = U.cells, onCell = doc.activeElement && doc.activeElement.classList.contains('cell') && boardEl.contains(doc.activeElement);
    if (onCell) cur = +doc.activeElement.dataset.i;
    var r = cur / 9 | 0, c = cur % 9, to = -1;
    if (k === 'Escape') { U.list(); e.preventDefault(); return; }
    if (!onCell) return;
    if (k === 'ArrowUp') to = ((r + 8) % 9) * 9 + c;
    else if (k === 'ArrowDown') to = ((r + 1) % 9) * 9 + c;
    else if (k === 'ArrowLeft') to = r * 9 + (c + 8) % 9;
    else if (k === 'ArrowRight') to = r * 9 + (c + 1) % 9;
    else if (/^[1-9]$/.test(k)) { if (kindOf() !== 'clear') { A.sel = cur; placeDigit(+k); } }
    else if (k === ' ') tapCell(cur);
    else if (k === 'Enter') { if (A.phase === 'right') go(); else check(); }
    else return;
    e.preventDefault();
    if (to >= 0) { cur = to; cellsEl.forEach(function (el, i) { el.tabIndex = i === to ? 0 : -1; }); cellsEl[to].focus(); }
    else if (cellsEl[cur]) cellsEl[cur].focus();
  });
  lessonEl.addEventListener('animationend', function () { lessonEl.classList.remove('l-shake'); });

  // The page opens on Learn with #learn (the Passport and the Next trick hint's "Learn it" use it).
  function fromHash() { var m = /^#learn(?:-([a-z-]+))?$/.exec(root.location.hash || ''); if (m) U.open(m[1] || ''); }
  root.addEventListener('hashchange', fromHash);
  fromHash();
})(typeof window !== 'undefined' ? window : globalThis);
