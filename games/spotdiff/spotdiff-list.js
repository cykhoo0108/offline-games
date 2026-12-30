// Spot the Difference: the Pictures list. A row of look chips, the current puzzle's 8 pictures (numbered
// cells with stars, tap to play one), and the chosen look's 16 puzzles (name, n/8, a done tick).
// SpotDiffList.build(host, { sv, tab, cur: puzzle id, curPic: picture no, onTab, onPuzzle, onPicture }).
(function (root) {
  'use strict';
  var S = root.SpotDiff;
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }
  function starStr(n) { var s = ''; for (var i = 1; i <= 3; i++) s += i <= n ? '\u2605' : '\u2606'; return s; }
  function title(id) { var p = S.parsePid(id); return p ? S.THEMES[p.theme].label + ' \u00b7 ' + S.STYLES[p.look].name : ''; }

  function build(host, o) {
    host.textContent = '';
    // look chips
    var chips = el('div', 'lk-row');
    chips.setAttribute('role', 'group'); chips.setAttribute('aria-label', 'Looks');
    S.LOOK_LIST.forEach(function (lk) {
      var b = el('button', 'lk-chip' + (lk === o.tab ? ' on' : ''), S.STYLES[lk].short || S.STYLES[lk].name);
      b.type = 'button'; b.dataset.look = lk;
      b.setAttribute('aria-pressed', lk === o.tab ? 'true' : 'false');
      var done = S.puzzlesOf(lk).filter(function (id) { return S.progress(o.sv, id).done === S.PER_PUZZLE; }).length;
      b.setAttribute('aria-label', S.STYLES[lk].name + ', ' + done + ' of 16 puzzles done');
      b.addEventListener('click', function () { o.onTab(lk); });
      chips.appendChild(b);
    });
    host.appendChild(chips);
    // the current puzzle's pictures
    if (o.cur) {
      var pr = S.progress(o.sv, o.cur), box = el('div', 'pz-cur');
      var h = el('h3', null, title(o.cur) + ' ');
      h.appendChild(el('span', 'muted', pr.done + '/' + S.PER_PUZZLE + (pr.done === S.PER_PUZZLE ? ' \u2713 done' : '')));
      box.appendChild(h);
      var cells = el('div', 'pz-cells');
      pr.stars.forEach(function (st, i) {
        var c = el('button', 'pz-cell' + (pr.cleared[i] ? ' clr' : '') + (o.curPic === i + 1 ? ' cur' : ''));
        c.type = 'button'; c.dataset.n = String(i + 1);
        c.appendChild(el('b', null, String(i + 1)));
        c.appendChild(el('small', null, st ? starStr(st) : pr.cleared[i] ? '\u2713' : ''));
        c.setAttribute('aria-label', 'Picture ' + (i + 1) + (st ? ', ' + st + ' stars' : pr.cleared[i] ? ', cleared' : ''));
        c.addEventListener('click', function () { o.onPicture(o.cur, i + 1); });
        cells.appendChild(c);
      });
      box.appendChild(cells);
      host.appendChild(box);
    }
    // the look's puzzles
    var grp = el('div', 'th-group'), gr = el('div', 'th-grid');
    grp.appendChild(el('h3', null, S.STYLES[o.tab].name + ' puzzles'));
    S.puzzlesOf(o.tab).forEach(function (id) {
      var p = S.parsePid(id), pr = S.progress(o.sv, id), b = el('button', 'thb' + (id === o.cur ? ' cur' : '') + (pr.done === S.PER_PUZZLE ? ' done' : ''));
      b.type = 'button'; b.dataset.theme = p.theme; b.dataset.pid = id;
      // a strip of the theme behind the words (spotdiff-cardbg.js), the words on a pale band
      if (root.SpotDiffCardBg) { b.classList.add('bg'); b.insertAdjacentHTML('afterbegin', root.SpotDiffCardBg.svg(p.theme, p.look)); }
      var lbl = el('span', 'lbl');
      lbl.appendChild(el('b', null, S.THEMES[p.theme].label));
      lbl.appendChild(el('small', null, pr.done + '/' + S.PER_PUZZLE + (p.look === S.THEMES[p.theme].style ? ' \u00b7 own look' : '')));
      b.appendChild(lbl);
      if (pr.done === S.PER_PUZZLE) b.appendChild(el('span', 'tick', '\u2713'));
      b.setAttribute('aria-label', title(id) + ', ' + pr.done + ' of ' + S.PER_PUZZLE + ' cleared' + (pr.done === S.PER_PUZZLE ? ', done' : ''));
      b.addEventListener('click', function () { o.onPuzzle(id); });
      gr.appendChild(b);
    });
    grp.appendChild(gr);
    host.appendChild(grp);
  }
  root.SpotDiffList = { build: build, title: title };
})(this);
