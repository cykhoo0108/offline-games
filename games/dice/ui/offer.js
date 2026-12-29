// Pip Climb screens, part 8b (v1.268.3): what an offer really does. A card's whole rule (D.fullText: Magic Quiver's
// arrows, a quest item's quest), an upgrade's before and after with the changed words marked, and your health and
// what a heal makes it at a camp. Words only: the picks themselves are in ui/pick.js.
(function () {
  'use strict';
  var priv = window.DiceUI;
  var D = priv.D, esc = priv.esc;
  priv.fullRule = fullRule; priv.hpLine = hpLine; priv.healAfter = healAfter; priv.upBeforeAfter = upBeforeAfter;
  priv.notchAfter = notchAfter;

  // The card's words, then what its short text leaves out, as an extra line ('' when the text says it all).
  function fullRule(s, g) {
    var t = D.cardText(g, null, s), f = D.fullText(g, s);
    if (f === t || f.indexOf(t) !== 0) return '';
    var more = f.slice(t.length).replace(/^[.:]\s*/, '');
    if (g.id === 'magic') {
      var c = D.card(g, s);
      return '<span class="ofull orows">' + D.MAGIC.map(function (a) {
        return '<span><span class="onum">' + a.lo + '\u2013' + a.hi + ' ' + esc(a.name) + '</span> ' + esc(D.magicText(a, c.add || 0)) + '</span>';
      }).join('') + '</span>';
    }
    return '<span class="ofull">' + esc(more) + '</span>';
  }
  // 'HP 23 / 40' (your health now).
  function hpLine(s) { return 'HP ' + s.hp + ' / ' + s.maxHp; }
  // What taking offer i does to your health, played on a copy ('' when it does not change it).
  function healAfter(s, i) {
    var t;
    try { t = JSON.parse(JSON.stringify(s)); if (!D.take(t, i, -1)) return ''; } catch (e) { return ''; }
    if (t.hp === s.hp && t.maxHp === s.maxHp) return '';
    return '<span class="ohp">HP ' + s.hp + (s.maxHp !== t.maxHp ? ' / ' + s.maxHp : '') + ' \u2192 <span class="onum">' + t.hp + '</span> / ' + (t.maxHp !== s.maxHp ? '<span class="onum">' + t.maxHp + '</span>' : t.maxHp) + '</span>';
  }
  // Two texts, the words of b that are not in a (in order) marked: an LCS on words.
  function marked(a, b) {
    var x = a.split(' '), y = b.split(' '), n = x.length, m = y.length, L = [], i, j;
    function k(w) { return w.replace(/[.,;:]$/, ''); }   // 'move' and 'move,' are the same word
    for (i = 0; i <= n; i++) { L.push([]); for (j = 0; j <= m; j++) L[i].push(0); }
    for (i = n - 1; i >= 0; i--) for (j = m - 1; j >= 0; j--) L[i][j] = k(x[i]) === k(y[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    var out = []; i = 0; j = 0;
    while (j < m) {
      if (i < n && k(x[i]) === k(y[j])) { out.push(esc(y[j])); i++; j++; }
      else if (i < n && L[i + 1][j] >= L[i][j + 1]) i++;
      else { out.push('<mark>' + esc(y[j]) + '</mark>'); j++; }
    }
    return out.join(' ');
  }
  // An upgrade: the card now, then with its + (the changed words marked), each with the dice it takes.
  function upBeforeAfter(s, g0, g1, label) {
    function words(g) { return (D.card(g, s).duo ? '' : D.costText(g) + ': ') + D.fullText(g, s); }   // the die it takes too (Shield+: 1–4)
    var a = words(g0), b = words(g1);
    return '<span class="oba"><span class="ob"><i>Now</i> ' + esc(a) + '</span><span class="oa"><i>' + esc(label || 'Then') + '</i> ' + marked(a, b) + '</span></span>';
  }
  // A notch on a card: its text now, then with the notch line (marked).
  function notchAfter(s, g, id) {
    var a = D.cardText(g, null, s), n = D.notchLine(id);
    return '<span class="oba"><span class="ob"><i>Now</i> ' + esc(a) + '</span><span class="oa"><i>Then</i> ' + esc(a) + '. <mark>' + esc(n) + '</mark></span></span>';
  }
})();
