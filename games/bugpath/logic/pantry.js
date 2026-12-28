// Bug Path rules, part 7: Pantry Raid (Linked games Phase 7.2, offline-apps-design/linked-games/phase7-2/pantry/NOTES.md).
// Endless waves on map 31 (data/pantry.js). No DOM. The wave maker is pure: wave w of a run is a function of the
// run's seed and w only, so a Restart wave or a sim plays the same wave again. Also the record kept in its own
// key (og.bugpath.pantry.v1 { v: 1, best, runs }): the best wave held and the runs played. No Crumbs, no stars.
(function (root) {
  'use strict';
  var priv = root.BugPathData._p;
  var DATA = priv.DATA, BUGS = priv.BUGS;
  var BP = root.BugPath;
  var KEY = 'og.bugpath.pantry.v1', ITEM = 'bugpath.map.pantry', MAP = DATA.PANTRY_MAP;

  function rngOf(seed, w) {
    var x = ((seed >>> 0) * 2654435761 + (w >>> 0) * 40503 + 977) >>> 0 || 1;
    return function () { x ^= x << 13; x >>>= 0; x ^= x >>> 17; x ^= x << 5; x >>>= 0; return x / 4294967296; };
  }
  // Wave w (1-based) of a run with this seed: [[bug, count, gap seconds], ...] as the stages' waves are.
  function pantryWave(seed, w) {
    var P = DATA.PANTRY, r = rngOf(seed, w), out = [];
    var pool = P.pool.filter(function (p) { return w >= p[1]; }).map(function (p) { return p[0]; });
    var ng = Math.min(pool.length, w < 6 ? 2 : w < 14 ? 3 : 4), pick = [];
    // the newest kind comes in its first wave; the rest are drawn from the pool
    var fresh = P.pool.filter(function (p) { return p[1] === w; }).map(function (p) { return p[0]; });
    fresh.forEach(function (k) { if (pick.length < ng) pick.push(k); });
    for (var g = 0; pick.length < ng && g < 50; g++) { var k = pool[Math.floor(r() * pool.length)]; if (pick.indexOf(k) < 0) pick.push(k); }
    var budget = P.budget[0] + P.budget[1] * w, tight = 1 - Math.min(0.3, w * 0.01);
    pick.forEach(function (k) {
      var B = BUGS[k], share = budget / pick.length * (0.8 + 0.4 * r());
      var n = Math.max(2, Math.min(40, Math.round(share / B.hp)));
      var gap = Math.round(Math.max(0.3, (0.35 + 0.16 * Math.sqrt(B.hp)) * tight) * 100) / 100;
      out.push([k, n, gap]);
    });
    if (w >= P.troubleFrom && (w - P.troubleFrom) % P.troubleEvery === 0) {
      var tk = P.trouble[Math.floor((w - P.troubleFrom) / P.troubleEvery) % P.trouble.length];
      out.push([tk, 2 + Math.floor(w / 6), 1.3]);
    }
    if (w % P.bossEvery === 0) out.push([P.bosses[(w / P.bossEvery - 1) % P.bosses.length], 1, 1]);   // the group before it is its escort
    return out;
  }
  // The extra health factor of wave w on top of the 5% a wave every stage has.
  function pantryHp(w) { var P = DATA.PANTRY; return w > P.hpFrom ? Math.round(Math.pow(P.hpK, w - P.hpFrom) * 10000) / 10000 : 1; }
  // Elites and Leaders of wave w: { from, per20 } (the stages' tiers shape), or null.
  function pantryTiers(w) { var T = DATA.PANTRY.tiers, o = null; T.forEach(function (t) { if (w >= t[0]) o = { from: t[0], per20: t[1] }; }); return o; }
  // A run's wave list, grown as it is read (wavesOf): the first 30 (the loadout's kit aid reads them), then always the
  // wave being played and the next one.
  function endGrow(s) {
    var W = s.endW, want = Math.max(30, (s.wave | 0) + 2);
    while (W.length < want) W.push(pantryWave(s.endSeed, W.length + 1));
    return W;
  }
  priv.endGrow = endGrow; priv.pantryHp = pantryHp; priv.pantryTiers = pantryTiers;

  // ---- the record (its own key)
  function pantryClean(o) {
    o = o && typeof o === 'object' ? o : {};
    var n = function (v) { v = Math.floor(+v); return isFinite(v) && v > 0 ? Math.min(v, 1e6) : 0; };
    return { v: 1, best: n(o.best), runs: n(o.runs) };
  }
  function pantryRead(store) { var raw = null; try { raw = store && store.getItem(KEY); } catch (e) { raw = null; } try { return pantryClean(raw ? JSON.parse(raw) : null); } catch (e) { return pantryClean(null); } }
  function pantryWrite(store, rec) { try { if (store) store.setItem(KEY, JSON.stringify(pantryClean(rec))); } catch (e) { /* storage full or off: the run still played */ } }
  // Waves held in a run (the wave a run ended in does not count).
  function pantryHeld(s) { return Math.max(0, (s.wave | 0) - (s.over || s.running ? 1 : 0)); }
  // A run that ended (or was left after wave 1 began): one more run, and a new best when it held more. -> { held, best, newBest }
  function pantryNote(rec, s) {
    var held = pantryHeld(s), nb = held > rec.best;
    rec.runs++; if (nb) rec.best = held;
    return { held: held, best: rec.best, newBest: nb };
  }
  // A new Pantry Raid run (newGame does the endless part; the seed picks its waves).
  function newPantry(opts) { return BP.newGame(MAP, opts || {}); }
  function isPantry(s) { return !!(s && s.endless); }

  var X = { PANTRY_KEY: KEY, PANTRY_ITEM: ITEM, PANTRY_MAP: MAP, PANTRY: DATA.PANTRY, pantryWave: pantryWave, pantryHp: pantryHp,
    pantryTiers: pantryTiers, pantryClean: pantryClean, pantryRead: pantryRead, pantryWrite: pantryWrite, pantryHeld: pantryHeld,
    pantryNote: pantryNote, newPantry: newPantry, isPantry: isPantry };
  for (var k in X) BP[k] = X[k];
  if (typeof module !== 'undefined' && module.exports) module.exports = BP;
})(typeof window !== 'undefined' ? window : globalThis);
