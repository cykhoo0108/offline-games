// Sudoku Learn (v1.244.0), part 2: opening and closing Learn, the progress save (og.sudoku.learn) and the lesson list.
// Learn covers the game (its clock is held, the game is kept). Every lesson is open; Next up points at the first not done.
(function (root) {
  'use strict';
  var LN = root.SudokuLearn, G = root.SudokuGame || {};
  var U = root.SudokuLearnUI = root.SudokuLearnUI || {};
  var doc = root.document, $ = function (id) { return doc.getElementById(id); };
  var learnEl = $('learn'), listEl = $('l-list'), lessonEl = $('l-lesson'), mainEl = doc.querySelector('main.sudoku');
  var diffSel = $('difficulty'), chEl = $('l-chapters'), nextEl = $('l-next');
  var MARK = { none: '\u25cb', tick: '\u2713', star: '\u2605' }, SAY = { none: 'not started', tick: 'tried', star: 'done with practice' };

  U.load = function () { var o = null; try { o = JSON.parse(root.localStorage.getItem(LN.KEY)); } catch (e) { o = null; } return LN.clean(o); };
  U.save = function (s) { try { root.localStorage.setItem(LN.KEY, JSON.stringify(s)); } catch (e) { /* private mode: progress lasts this visit */ } };
  U.isOpen = function () { return !learnEl.hidden; };

  U.open = function (id) {
    if (!U.isOpen()) {
      if (G.hold) G.hold(true);
      learnEl.hidden = false; mainEl.hidden = true; diffSel.hidden = true;
      try { if (root.location.hash !== '#learn') root.history.replaceState(null, '', '#learn'); } catch (e) { /* ignore */ }
    }
    if (id && LN.BY[id]) U.lesson(id); else U.list();
  };
  U.close = function () {
    learnEl.hidden = true; mainEl.hidden = false; diffSel.hidden = false;
    try { root.history.replaceState(null, '', root.location.pathname + root.location.search); } catch (e) { /* ignore */ }
    if (G.hold) G.hold(false);
    if (G.render) G.render();
    var b = $('learn-btn'); if (b) b.focus();
  };

  U.list = function () {
    var s = U.load(), up = LN.nextUp(s), upL = LN.BY[up];
    lessonEl.hidden = true; listEl.hidden = false;
    nextEl.innerHTML = upL ? '<span>Next up: <b>' + upL.n + ' ' + upL.name + '</b></span><button class="btn primary" type="button" data-go="' + up + '">Go</button>'
      : '<span>Every lesson has a star. Well done!</span>';
    var html = '';
    LN.CHAPTERS.forEach(function (name, n) {
      var ch = n + 1, c = LN.chapter(s, ch), full = c.star === c.n, open = upL ? upL.ch === ch : false;
      html += '<details class="l-ch"' + (open ? ' open' : '') + '><summary><span class="l-chn">' + ch + '</span><span class="l-chname">' + name + '</span>' +
        '<span class="l-chc">' + c.t + '/' + c.n + (full ? ' ' + MARK.star : '') + '</span></summary><ol class="l-rows">';
      LN.LESSONS.filter(function (x) { return x.ch === ch; }).forEach(function (x) {
        var mk = LN.mark(s, x.id);
        html += '<li><button class="l-row l-' + mk + '" type="button" data-go="' + x.id + '" aria-label="' + x.n + ', ' + x.name + ', ' + SAY[mk] + '">' +
          '<span class="l-num">' + x.n + '</span><span class="l-name">' + x.name + '</span><span class="l-mark" aria-hidden="true">' + MARK[mk] + '</span></button></li>';
      });
      html += '</ol></details>';
    });
    chEl.innerHTML = html;
    var go = nextEl.querySelector('[data-go]');
    if (go) go.focus();
  };

  learnEl.addEventListener('click', function (e) {
    var t = e.target.closest('[data-go]');
    if (t && listEl.contains(t)) U.lesson(t.getAttribute('data-go'));
  });
  $('l-back').addEventListener('click', U.close);
  var btn = $('learn-btn');
  if (btn) btn.addEventListener('click', function () { U.open(); });
})(typeof window !== 'undefined' ? window : globalThis);
