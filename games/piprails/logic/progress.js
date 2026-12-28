// Pip Rails rules, part 5: Solo progress a world (v1.22x, offline-apps-design/rails-progress). Pure logic.
// The page saves one record of finished Solo games, og.piprails.solo.v1 = { v: 1, maps: { mapId: { n, best } } }:
// n games, best total, a map each (A 'my', B 'myb'). Saves before this version kept no score a map, so a world can have
// quests done (og.piprails.quests.v1) and no games here: R.worldProgress says so (old: true) and the page shows "-".
(function (root) {
  'use strict';
  var R = root.Rails;
  if (typeof module !== 'undefined' && module.exports) { R = require('./map.js'); require('./rules.js'); require('./score.js'); require('./quests.js'); }

  // A record as saved, made safe: { v: 1, maps: {} } for anything else.
  R.soloRec = function (r) {
    var out = { v: 1, maps: {} };
    if (!r || typeof r !== 'object' || !r.maps || typeof r.maps !== 'object') return out;
    for (var id in r.maps) {
      var m = r.maps[id];
      if (!R.MAPS[id] || !m || !(m.n >= 1)) continue;
      out.maps[id] = { n: Math.floor(m.n), best: typeof m.best === 'number' && isFinite(m.best) ? m.best : 0 };
    }
    return out;
  };
  // A finished Solo game of total on map id: one more game, a new best when higher. Returns true on a new best.
  R.soloAdd = function (rec, id, total) {
    var m = rec.maps[id] = rec.maps[id] || { n: 0, best: 0 }, nb = !(m.n > 0) || total > m.best;
    m.n++;
    if (nb) m.best = total;
    return nb;
  };
  // v1.234.0 Long Trip (a gated Solo mode, ui/trip.js): a world's Day map, then its Night map, one score. Saved as
  // og.piprails.trip.v1 = { v: 1, worlds: { world: { n, best } } }; this makes one safe, and adds a trip (true: a new best).
  R.tripRec = function (r) {
    var out = { v: 1, worlds: {} };
    if (!r || typeof r !== 'object' || !r.worlds || typeof r.worlds !== 'object') return out;
    for (var w in r.worlds) {
      var m = r.worlds[w];
      if (!R.MAPS[w] || /b$/.test(w) || !m || !(m.n >= 1)) continue;
      out.worlds[w] = { n: Math.floor(m.n), best: typeof m.best === 'number' && isFinite(m.best) ? m.best : 0 };
    }
    return out;
  };
  R.tripAdd = function (rec, w, total) {
    var m = rec.worlds[w] = rec.worlds[w] || { n: 0, best: 0 }, nb = !(m.n > 0) || total > m.best;
    m.n++;
    if (nb) m.best = total;
    return nb;
  };
  // The band of a score on map id (the map's own bands, not the map in play): { i: 0-5, name }.
  R.bandOf = function (n, id) {
    var top = (R.MAPS[id] && R.MAPS[id].bands) || [100, 120, 140, 160, 180], i = 0;
    while (i < 5 && n > top[i]) i++;
    return { i: i, name: R.BANDS[i].name };
  };
  // A world's Solo progress: quests [done, of], all (every quest done), games (A + B), and each map's best and band.
  // old: quests are done but no game is in the record (a save from before this version).
  R.worldProgress = function (qrec, srec, world) {
    var q = R.questCount(qrec, world), games = 0, maps = {};
    ['A', 'B'].forEach(function (sd) {
      var id = R.mapOf(world, sd), m = srec.maps[id];
      games += m ? m.n : 0;
      maps[sd] = { id: id, n: m ? m.n : 0, best: m ? m.best : null, band: m ? R.bandOf(m.best, id) : null };
    });
    return { quests: q, all: q[1] > 0 && q[0] === q[1], games: games, maps: maps, old: !games && q[0] > 0 };
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = R;
})(typeof window !== 'undefined' ? window : globalThis);
