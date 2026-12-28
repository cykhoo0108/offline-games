// Pip Climb rules, part 18: the Echo Tower (v1.234.0, Linked games Phase 7.1, offline-apps-design/linked-games/phase7-1/NOTES.md).
// A gated mode: 5 fights in a line, the same on every phone all week (the seed comes from the week's Monday), Level 1
// rules, no hero tree, no pacts, no Pip shop items. Floor 1: a fight, then the boss; floor 2: an elite, then the boss;
// floor 3: the boss. It opens with a gift (an elite's pick of 3); rewards after each fight as in a run. Pays nothing (no Pips, no Stats run, no level opens).
// A run with s.echo (the week, 'yyyy-mm-dd') takes its maps from D.echoMap (D.mapOf, logic/map.js).
(function (root) {
  'use strict';
  var D = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Dice;
  var priv = D._p, Run = priv.Run, FOES = priv.FOES;
  D.ECHO_FIGHTS = 5;
  D.ECHO_LEVEL = 1;
  // The share of its usual health each fight's foe has (fight 1 to 5): a tower has no rooms to grow in before a boss.
  // Tuned with tools/dice-echo-sim.js (a casual bot: fight 3 about half the time, fight 5 rarely).
  D.ECHO_HP = [1, 0.6, 0.7, 0.6, 0.6];
  D.ECHO_KEY = 'og.dice.echo.v1';
  var TYPES = [['fight', 'boss'], ['elite', 'boss'], ['boss']];
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  // The Monday of the local week of date d: 'yyyy-mm-dd'.
  D.echoWeek = function (d) {
    var x = new Date((d || new Date()).getTime()); x.setHours(12, 0, 0, 0);
    x.setDate(x.getDate() - (x.getDay() + 6) % 7);
    return x.getFullYear() + '-' + pad(x.getMonth() + 1) + '-' + pad(x.getDate());
  };
  // The week's 5-digit seed (FNV-1a of 'ECHO' + the Monday): the same on every phone.
  D.echoSeed = function (wk) {
    var s = 'ECHO' + wk, h = 0x811c9dc5;
    for (var i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 0x01000193) >>> 0;
    return h % 100000;
  };
  // The run code for a weapon this week (Level 1 rules, rules 3): 'R1AS N-04213' style, from D.randomCode.
  D.echoCode = function (wk, weapon) {
    var seed = D.echoSeed(wk);
    return D.randomCode(function () { return (seed + 0.5) / 100000; }, D.ECHO_LEVEL, weapon, D.RULES_NOW);   // the seed's own 5 digits
  };
  // A new Echo Tower run (no tree, no threats: the page does not apply them). null for a bad weapon.
  D.newEcho = function (wk, weapon, now) {
    var s = D.newRun(D.echoCode(wk, weapon), now);
    if (!s) return null;
    s.echo = wk;
    // No rooms to grow in before the floor 1 boss: the weapon starts at its base (not '-') and the tower opens with a gift,
    // an elite's pick of 3 (tools/dice-echo-sim.js: without both, most classes never pass the first boss).
    if (s.gear[0] && s.gear[0].dn) delete s.gear[0].dn;
    s.phase = 'reward'; s.offer = priv.offer(s, 'elite'); s.echoGift = 1;
    return s;
  };
  // A floor's straight map: its rooms bottom to top, foes from that floor's pool in a seeded order.
  D.echoMap = function (seed, floor) {
    var types = TYPES[floor - 1] || TYPES[2], n = types.length, Y = D.ROW_Y, x = D.MAP_W / 2;
    var r = Run.stream(Run.mix(seed, 41, floor)), pool = D.FLOOR_FOES[floor - 1].slice();
    for (var i = pool.length - 1; i > 0; i--) { var j = Math.floor(r() * (i + 1)), t = pool[i]; pool[i] = pool[j]; pool[j] = t; }
    var foes = [], starts = [], pos = [], rows = [], edges = [], keys = [];
    for (var k = 0; k < n; k++) {
      foes.push(types[k] === 'boss' ? D.BOSSES[floor - 1] : pool[k]);
      starts.push(Math.floor(r() * FOES[foes[k]].moves.length));
      pos.push([x, n === 1 ? Math.round((Y[1] + Y[4]) / 2) : k === 0 ? Y[1] : Y[4]]);
      rows.push([k]); keys.push(false);
      if (k) edges.push([k - 1, k]);
    }
    return { rows: rows, edges: edges, boss: n - 1, pos: pos, types: types.slice(), foes: foes, starts: starts, keys: keys, events: {}, echo: true };
  };
  // No retries in the tower (a retry of a lost fight, a restart of a turn or a fight): one try a climb.
  var cantRetry = D.cantRetry, cantRestart = D.cantRestart;
  D.ECHO_NO = 'Not in the Echo Tower: each climb is one try.';
  D.cantRetry = function (s) { return s && s.echo ? D.ECHO_NO : cantRetry.apply(this, arguments); };
  D.cantRestart = function (s) { return s && s.echo ? D.ECHO_NO : cantRestart.apply(this, arguments); };
  // Fights won in this run (0-5).
  D.echoWon = function (s) { return (s.fights || 0) + (s.elites || 0) + (s.bosses || 0); };
  // The 5 rooms of the tower in order: [{ floor, kind, foe }].
  D.echoRooms = function (seed) {
    var out = [];
    for (var f = 1; f <= 3; f++) { var m = D.echoMap(seed, f); m.types.forEach(function (t, k) { out.push({ floor: f, kind: t, foe: m.foes[k] }); }); }
    return out;
  };
  // The saved record { v, wk, best, tries, weeks } (weeks: weeks with all 5 won), clean, for week wk.
  D.echoRead = function (raw, wk) {
    var o = null; try { o = typeof raw === 'string' ? JSON.parse(raw) : raw; } catch (e) { o = null; }
    var ok = o && typeof o === 'object' && o.v === 1, weeks = ok && o.weeks >= 0 ? Math.floor(o.weeks) : 0;
    if (!ok || o.wk !== wk) return { v: 1, wk: wk, best: 0, tries: 0, weeks: weeks };
    return { v: 1, wk: wk, best: Math.max(0, Math.min(D.ECHO_FIGHTS, Math.floor(+o.best || 0))), tries: Math.max(0, Math.floor(+o.tries || 0)), weeks: weeks };
  };
  // A finished Echo run s added to the record (the run's own week; an old week's run counts for nothing).
  D.echoAdd = function (rec, s) {
    if (!s || !s.echo || s.echo !== rec.wk) return rec;
    var n = Math.min(D.ECHO_FIGHTS, D.echoWon(s));
    rec.tries++;
    if (n >= D.ECHO_FIGHTS && rec.best < D.ECHO_FIGHTS) rec.weeks++;
    rec.best = Math.max(rec.best, n);
    return rec;
  };
})(typeof window !== 'undefined' ? window : globalThis);
