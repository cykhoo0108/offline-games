// Pip Hatchery rules, part 4: park day (attraction income, Keeper powers, then the tour, then Cheer marks and the
// danger check) and Mishaps. Pure.
(function (root) {
  'use strict';
  var H = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Hatch;
  var D = H.D;
  var ev = function (s, e) { H._p.ev(s, e); };

  H.liveKinds = function (s) { return D.BEASTS.filter(function (b) { return s.bz[b.id].live > 0 && H.penOk(s, b.id); }).length; };

  // Step 1 and 2: Snack Huts, Whirlies, Trinket Stalls, then Keepers and Big Build powers. Returns what came in.
  H.parkIncome = function (s, seed, si) {
    var got = [], huts = H.attrCount(s, 'h'), whirl = H.attrCount(s, 'w'), stalls = H.attrCount(s, 't');
    function give(goods, src) { H.add(s, goods); got.push({ g: goods, src: src }); }
    if (huts) give({ C: huts }, 'h');
    if (whirl) give({ cheer: whirl }, 'w');
    for (var k = 0; k < stalls; k++) {
      var f = H.face(H.stallRoll(seed, si, k)), g = H.goodsOf(f, 0), out = {};
      Object.keys(g).forEach(function (x) { if (H.isAttr(x)) out.cheer = (out.cheer || 0) + 1; else out[x] = g[x]; });
      give(out, 't');
    }
    Object.keys(s.hired).forEach(function (id) {
      var day = H.KEEPER[id].day, g = null;
      if (/^[LFXCPS]1$/.test(day)) { g = {}; g[day[0]] = 1; }
      else if (day === 'hatched' && s.hatched) g = { cheer: 1 };
      else if (day === 'perWhirly' && whirl) g = { cheer: whirl };
      else if (day === 'perHut' && huts) g = { C: huts };
      else if (day === 'perStall' && stalls) g = { cheer: stalls };
      else if (day === 'emptyPurse' && s.C === 0) g = { C: 1 };
      else if (day === 'perKind' && H.liveKinds(s)) g = { cheer: H.liveKinds(s) };
      else if (day === 'freeMoo') {
        var z = s.bz.mossmoo;
        if (H.penOk(s, 'mossmoo') && z.n < D.MAX_KIND) { z.n++; z.live++; give({ cheer: 1 }, id); ev(s, { t: 'hatch', kind: 'mossmoo', free: true }); }
      }
      if (g) give(g, id);
    });
    Object.keys(s.built).forEach(function (id) { if (H.BUILD[id].day === 'S1') give({ S: 1 }, id); });
    s.day = si;
    ev(s, { t: 'income', got: got });
    return got;
  };

  // Step 3 is H.applyTour (logic/tour.js); a park day with no tour is fine.
  // Step 4 and 5: Lantern Lu, the Cheer marks (every mark reached pays every park day), the danger check.
  // Returns { marks: goods, esc: new Escapes, mishaps: how many Mishaps to pick }.
  H.parkFinish = function (s) {
    if (s.hired.lu && s.lastTour && s.lastTour.day === s.day && s.lastTour.exit >= 0) H.add(s, { cheer: 1 }, 'lu');
    var marks = {};
    Object.keys(D.CHEER_MARKS).forEach(function (at) { if (s.cheer >= +at) { var k = D.CHEER_MARKS[at]; marks[k] = (marks[k] || 0) + 1; } });
    H.add(s, marks, 'marks');
    var esc = Math.max(0, s.Dg - s.S);
    if (esc > s.E && s.hired.ollie) { s.S++; esc = Math.max(0, s.Dg - s.S); ev(s, { t: 'stopped' }); }
    var nw = Math.max(0, esc - s.E), mishaps = 0;
    D.MISHAP_AT.forEach(function (at) { if (s.E < at && esc >= at) mishaps++; });
    s.E = Math.max(s.E, esc);
    if (mishaps && s.hired.hana && !s.hush) { s.hush = true; mishaps--; ev(s, { t: 'hushed' }); }
    s.mishNeed += mishaps;
    if (nw) ev(s, { t: 'escape', n: nw });
    return { marks: marks, esc: nw, mishaps: mishaps };
  };

  // ---- Mishaps: pick one you can fully do; each kind once ----
  H.mishapCan = function (s, id) {
    if (s.mish.indexOf(id) >= 0) return false;
    if (id === 'pen') return D.BEASTS.some(function (b) { return H.penOk(s, b.id); });
    if (id === 'paths') return s.P + H.pathCount(s) >= 3;
    if (id === 'attr') return s.b.some(function (b) { return H.isAttr(b.k) && !b.lost; });
    if (id === 'sparks') return s.L + s.F + s.X >= 3;
    return false;
  };
  H.mishapOptions = function (s) { return D.MISHAPS.filter(function (m) { return H.mishapCan(s, m.id); }).map(function (m) { return m.id; }); };
  function ruin(s, bi) { var b = s.b[bi]; b.lost = true; b.cells.forEach(function (i) { s.g[i] = '#'; }); }
  // arg: pen -> beast kind; attr -> building index. Without it the app picks the least harm.
  H.mishap = function (s, id, arg) {
    if (s.mishNeed < 1) return false;
    if (!H.mishapOptions(s).length) { s.mishNeed--; ev(s, { t: 'mishap', id: null }); return true; }
    if (!H.mishapCan(s, id)) return false;
    if (id === 'pen') {
      var kinds = D.BEASTS.filter(function (b) { return H.penOk(s, b.id); });
      var kind = arg && H.penOk(s, arg) ? arg : kinds.sort(function (a, b) { return a.pts * s.bz[a.id].live - b.pts * s.bz[b.id].live; })[0].id;
      var z = s.bz[kind]; ruin(s, z.pen); z.pen = -1; z.live = 0;
    } else if (id === 'paths') {
      var n = 3, take = Math.min(s.P, n); s.P -= take; n -= take;
      while (n > 0) {
        var ends = [];
        s.g.forEach(function (v, i) { if (v === '+') ends.push(i); });
        ends.sort(function (a, b) { return H.links(s.g, a).length - H.links(s.g, b).length || b - a; });
        s.g[ends[0]] = '#'; n--;
      }
    } else if (id === 'attr') {
      var bi = typeof arg === 'number' && s.b[arg] && H.isAttr(s.b[arg].k) && !s.b[arg].lost ? arg : -1;
      if (bi < 0) s.b.forEach(function (b, i) { if (bi < 0 && H.isAttr(b.k) && !b.lost) bi = i; });
      ruin(s, bi);
    } else if (id === 'sparks') {
      for (var k = 0; k < 3; k++) {
        var key = s.L >= s.F && s.L > 0 ? 'L' : s.F > 0 ? 'F' : 'X';
        s[key]--;
      }
    }
    s.mish.push(id); s.mishNeed--;
    ev(s, { t: 'mishap', id: id });
    return true;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(typeof window !== 'undefined' ? window : globalThis);
