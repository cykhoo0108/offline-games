// Bug Path progress at a glance (design offline-apps-design/bugpath-progress, after Pip Swap's world cards). No DOM.
// One world's counts, all read from what the save already keeps: best (won, lives -> stars), mk (a stage's best Swarm
// marks in a win) and chal (a challenge's flag: 1 silver, 2 gold). Old saves show the same counts at once.
// done (the crown): every stage 3 stars, every stage won in Swarm (1+ marks), every challenge gold.
// Adds itself to BugPath (loaded after challenge.js).
(function (root) {
  'use strict';
  var BP = root.BugPath;
  function worldProgress(save, w) {
    var st = w.stages, best = (save && save.best) || {}, mk = (save && save.mk) || {}, n = st.length;
    var p = { stages: n, won: 0, stars: 0, maxStars: n * 3, swarmOpen: BP.marksOpen(save, w.id), swarm: 0, marks: 0, maxMarks: n * BP.MARKS.length,
      ch: 0, chWon: 0, chGold: 0, row: [], done: false };
    st.forEach(function (m) {
      var b = best[m], won = !!(b && b.won), s = BP.starsOf(b), k = won ? (mk[m] || 0) : 0, f = BP.challengeOf(m) ? BP.chFlag(save, m) : -1;
      if (won) p.won++;
      p.stars += s; p.marks += k; if (k > 0) p.swarm++;
      if (f >= 0) { p.ch++; if (f >= 1) p.chWon++; if (f >= 2) p.chGold++; }
      p.row.push({ map: m, won: won, stars: s, marks: k, flag: f });   // f: -1 no challenge, 0 not won, 1 silver, 2 gold
    });
    p.done = n > 0 && p.stars === p.maxStars && p.swarm === n && p.chGold === p.ch;
    return p;
  }
  BP.worldProgress = worldProgress;
})(typeof window !== 'undefined' ? window : globalThis);
