// Pip Rails UI, part 6b (v1.226.0): Solo quests -> Linked games (offline-apps-design/linked-games/DESIGN.md 4, Pip Rails).
// Each quest done in a world is told to the Passport once (Stats.link('piprails', 'q.<world>.<quest id>')); js/link.js
// pays the world's prizes at 2, 4 and 8 quests (Pennies, stickers, a frame, Pip Climb's Spark Well, Bug Path's Spare Key).
// On page load it tells every quest already done (old saves too: the Passport pays each once), and again after a Solo
// game's end screen marks new ones. Reads og.piprails.quests.v1 only; writes nothing of its own.
(function (root) {
  'use strict';
  var U = root.RailsUI;
  if (!U || !U.questRec) return;
  function sync() {
    if (!root.Stats || !root.Stats.link) return;
    var rec = U.questRec();
    Object.keys(rec).forEach(function (w) {
      var m = rec[w];
      if (!/^[a-z]{1,12}$/.test(w) || !m || typeof m !== 'object') return;
      Object.keys(m).forEach(function (q) { if (m[q] && /^[a-z0-9-]{1,12}$/.test(q)) root.Stats.link('piprails', 'q.' + w + '.' + q); });
    });
  }
  var atEnd = U.questsAtEnd;
  if (atEnd) U.questsAtEnd = function (G) { var out = atEnd.apply(this, arguments); sync(); return out; };
  U.linkSync = sync;
  sync();
})(typeof window !== 'undefined' ? window : globalThis);
