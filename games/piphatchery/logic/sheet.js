// Pip Hatchery rules, part 2: one player's sheet. Goods, the round's 2 dice and their jobs, hatching, placing,
// paths, paying Keepers and Big Builds, Swap. Pure. A sheet is plain JSON (saved as is).
(function (root) {
  'use strict';
  var H = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Hatch;
  var D = H.D;

  // opts: { seat, name, map, deal, extra: ['L' | 'F', ...] (the seat catch-up sparks), goals: [ids] }
  H.newSheet = function (opts) {
    var deal = opts.deal, s = {
      seat: opts.seat || 0, name: String(opts.name || 'Keeper').slice(0, 12), map: opts.map === 'B' ? 'B' : 'A',
      L: 1, F: 1, X: 0, C: 0, P: 0, S: 0, Dg: 0, E: 0, cheer: 0,
      g: H.newGrid(opts.map), b: [{ k: 'gate', cells: D.GATE.map(function (p) { return H.idx(p[0], p[1]); }), x: true }],
      bz: {}, pay: {}, hired: {}, built: {}, keepers: deal.keepers.slice(), builds: deal.builds.slice(),
      exits: [false, false, false, false], mish: [], hush: false, mishNeed: 0,
      place: [], hatched: false, goals: (opts.goals || []).slice(), best: { tour: 0 }, ev: [], rs: null
    };
    D.BEASTS.forEach(function (b) { s.bz[b.id] = { n: 0, live: 0, pen: -1 }; });
    (opts.extra || []).forEach(function (k) { s[k === 'L' ? 'L' : 'F']++; });
    return s;
  };
  // The extra sparks a seat starts with (sim-tuned, see README): only at 4 players, seats 3 and 4 get +1 Fang.
  H.seatExtra = function (seat, size) { return size === 4 ? Math.floor(seat / 2) : 0; };

  function ev(s, e) { s.ev.push(e); if (s.ev.length > 40) s.ev.shift(); }
  H._p.ev = ev;

  // ---- goods ----
  H.attrCount = function (s, k) { return s.b.filter(function (b) { return b.k === k && !b.lost; }).length; };
  // Add goods: L F X (cap 8, more turns to coins), C, P, S, D (danger), cheer, and h / w / t (to place).
  H.add = function (s, goods, src) {
    Object.keys(goods || {}).forEach(function (k) {
      var n = goods[k];
      if (!n) return;
      if (k === 'L' || k === 'F' || k === 'X') {
        var room = D.SPARK_CAP - s[k], put = Math.min(room, n);
        s[k] += put; s.C += n - put;
      } else if (k === 'C' || k === 'P' || k === 'S') s[k] += n;
      else if (k === 'D') s.Dg += n;
      else if (k === 'cheer') s.cheer += n;
      else if (H.isAttr(k)) {
        for (var i = 0; i < n; i++) if (H.attrCount(s, k) + s.place.filter(function (p) { return p === k; }).length < D.ATTR[k].max) s.place.push(k);
      }
    });
    if (src) ev(s, { t: 'gain', g: goods, src: src });
  };

  // ---- the round ----
  // mine: the 2 dice I took; left: the left-over die (its goods and danger come to everyone);
  // lose (solo): the die whose danger I take (then left gives goods only); pip (solo): { jobs, dice }.
  H.startRound = function (s, r, mine, left, lose, pip) {
    s.rs = { r: r, dice: mine.slice(0, 2), left: left || null, lose: lose || null, pip: pip || null,
      gained: false, jobs: [null, null], hatch: 0, hatchOf: -1 };
    if (r % D.ROUNDS === 0) s.hatched = false;
  };
  // Faces that need a pick before gaining: [{ key: 0 | 1 | 'left', face }].
  H.gainNeeds = function (s) {
    var rs = s.rs, out = [];
    rs.dice.forEach(function (d, i) { var f = H.face(d); if (H.needsPick(f)) out.push({ key: i, face: f }); });
    if (rs.left && H.needsPick(H.face(rs.left))) out.push({ key: 'left', face: H.face(rs.left) });
    return out;
  };
  // Gain my 2 dice (no danger) and the left-over die (goods and danger; solo: danger from the lose die instead).
  H.gain = function (s, picks) {
    var rs = s.rs;
    if (!rs || rs.gained) return false;
    picks = picks || {};
    rs.dice.forEach(function (d, i) { H.add(s, H.goodsOf(H.face(d), picks[i]), 'die'); });
    if (rs.left) {
      var lf = H.face(rs.left);
      H.add(s, H.goodsOf(lf, picks.left), 'left');
      if (!rs.lose && lf.d) { H.add(s, { D: lf.d }); ev(s, { t: 'danger', n: lf.d }); }
    }
    if (rs.lose) { var d = H.face(rs.lose).d; if (d) { H.add(s, { D: d }); ev(s, { t: 'danger', n: d }); } }
    rs.picks = picks;
    rs.gained = true;
    return true;
  };
  // Danger a job costs now: +1 when my other die already did it; solo: Pip's die there.
  H.jobCost = function (s, i, job) {
    var rs = s.rs, n = 0;
    if (rs.jobs[1 - i] === job) n += 1;
    if (rs.pip) rs.pip.jobs.forEach(function (j, k) { if (j === job) n += H.face(rs.pip.dice[k]).d; });
    return n;
  };
  H.canJob = function (s, i) { var rs = s.rs; return !!(rs && rs.gained && rs.jobs[i] === null && rs.hatch === 0); };
  // Do a job with die i. opt: forage 'L' | 'F'; stash 'C' | 'S'; craft 'P' | 'h' | 'w' | 't'; echo: the face pick.
  H.doJob = function (s, i, job, opt) {
    var rs = s.rs;
    if (!H.canJob(s, i) || H.JOB_IDS.indexOf(job) < 0) return false;
    var cost = H.jobCost(s, i, job);
    if (job === 'forage') H.add(s, opt === 'F' ? { F: 1 } : { L: 2 }, 'forage');
    else if (job === 'stash') H.add(s, opt === 'S' ? { S: 2 } : { C: 2 }, 'stash');
    else if (job === 'craft') {
      if (H.isAttr(opt)) { if (H.attrCount(s, opt) + s.place.filter(function (p) { return p === opt; }).length >= D.ATTR[opt].max) return false; H.add(s, mk(opt), 'craft'); }
      else H.add(s, { P: 3 }, 'craft');
    } else if (job === 'echo') {
      var f = H.face(rs.dice[i]), g = H.goodsOf(f, opt), out = {};
      Object.keys(g).forEach(function (k) { if (!H.isAttr(k)) out[k] = g[k]; });
      H.add(s, out, 'echo');
    } else if (job === 'hatch') { rs.hatch = D.HATCH_MAX; rs.hatchOf = i; }
    rs.jobs[i] = job;
    if (cost) { H.add(s, { D: cost }); ev(s, { t: 'danger', n: cost, src: 'job' }); }
    return true;
  };
  function mk(k) { var o = {}; o[k] = 1; return o; }

  // ---- hatching ----
  H.hasEggLab = function (s) { return !!s.built.egglab; };
  H.recipe = function (s, kind) {
    var b = H.BEAST[kind], n = { L: b.need.L || 0, F: b.need.F || 0, X: b.need.X || 0 };
    if (H.hasEggLab(s) && n.L) n.L--;
    return n;
  };
  // Stars stand in for any missing Leaf or Fang.
  H.payPlan = function (s, kind) {
    var n = H.recipe(s, kind), l = Math.min(s.L, n.L), f = Math.min(s.F, n.F), x = n.X + (n.L - l) + (n.F - f);
    return x <= s.X ? { L: l, F: f, X: x } : null;
  };
  H.penOk = function (s, kind) { var z = s.bz[kind]; return z.pen >= 0 && !s.b[z.pen].lost; };
  // { ok, why, pen: true when a new pen must be placed }
  H.canHatch = function (s, kind) {
    var z = s.bz[kind], rs = s.rs;
    if (!rs || rs.hatch <= 0) return { ok: false, why: 'No Hatch job waiting' };
    if (z.n >= D.MAX_KIND) return { ok: false, why: 'All 4 hatched' };
    if (!H.payPlan(s, kind)) return { ok: false, why: 'Not enough sparks' };
    if (!H.penOk(s, kind) && !H.spots(s.g, H.shapeOf('pen:' + kind)).length) return { ok: false, why: 'No room for its pen' };
    return { ok: true, pen: !H.penOk(s, kind) };
  };
  // cells: where the new pen goes (map squares), when it needs one.
  H.hatch = function (s, kind, cells) {
    var c = H.canHatch(s, kind), b = H.BEAST[kind], z = s.bz[kind];
    if (!c.ok) return false;
    if (c.pen) { var at = H.buildAt(s, 'pen:' + kind, cells); if (at < 0) return false; z.pen = at; z.live = 0; }
    var pay = H.payPlan(s, kind);
    s.L -= pay.L; s.F -= pay.F; s.X -= pay.X;
    z.n++; z.live++;
    s.rs.hatch--;
    H.add(s, { D: b.danger, cheer: b.cheer });
    s.hatched = true;
    ev(s, { t: 'hatch', kind: kind, pen: !!c.pen });
    return true;
  };
  H.endHatch = function (s) { if (s.rs) s.rs.hatch = 0; };

  // ---- placing buildings ----
  // Puts what ('pen:x', 'h', 'w', 't', 'build:x') on cells if they are a turned / flipped copy of its shape and fit.
  H.shapeMatch = function (what, cells) {
    if (!cells || !cells.length) return false;
    var want = H.shapeOf(what), pts = H.norm(cells.map(H.xy)), k = JSON.stringify(pts);
    return want.length === cells.length && H.orients(want).some(function (o) { return JSON.stringify(o.cells) === k; });
  };
  H.cellsFit = function (s, cells) {
    var mx = Infinity, my = Infinity;
    cells.forEach(function (i) { var q = H.xy(i); mx = Math.min(mx, q[0]); my = Math.min(my, q[1]); });
    return !!H.fitsAt(s.g, H.norm(cells.map(H.xy)), mx, my);
  };
  H.buildAt = function (s, what, cells) {
    if (!H.shapeMatch(what, cells) || !H.cellsFit(s, cells)) return -1;
    var bi = s.b.length, k = what.indexOf('pen:') === 0 ? 'pen' : what.indexOf('build:') === 0 ? 'build' : what;
    s.b.push({ k: k, id: what.indexOf(':') > 0 ? what.split(':')[1] : null, cells: cells.slice(), x: false });
    cells.forEach(function (i) { s.g[i] = bi; });
    ev(s, { t: 'place', what: what, cells: cells.slice() });
    return bi;
  };
  // Place the q-th waiting thing.
  H.placeAt = function (s, q, cells) {
    var what = s.place[q];
    if (what == null || H.buildAt(s, what, cells) < 0) return false;
    s.place.splice(q, 1);
    return true;
  };
  // Give up a waiting thing (no room, or not wanted). A Big Build keeps its bonus but scores nothing.
  H.skipPlace = function (s, q) { if (s.place[q] == null) return false; s.place.splice(q, 1); return true; };

  // ---- paths ----
  H.layPath = function (s, i) {
    if (s.P < 1 || !H.canPath(s.g, i)) return false;
    s.g[i] = '+'; s.P--;
    ev(s, { t: 'path', i: i });
    return true;
  };
  H.pathCount = function (s) { return s.g.filter(function (v) { return v === '+'; }).length; };

  // ---- Keepers and Big Builds: pay coins in a bit at a time ----
  H.costOf = function (id) { return (H.KEEPER[id] || H.BUILD[id]).cost; };
  H.canPay = function (s, id) {
    if (s.C < 1 || s.hired[id] || s.built[id]) return false;
    return H.HOME_IDS.indexOf(id) >= 0 || s.keepers.indexOf(id) >= 0 || s.builds.indexOf(id) >= 0;
  };
  H.pay = function (s, id) {
    if (!H.canPay(s, id)) return false;
    s.C--; s.pay[id] = (s.pay[id] || 0) + 1;
    if (s.pay[id] >= H.costOf(id)) {
      if (H.KEEPER[id]) { s.hired[id] = true; H.add(s, H.KEEPER[id].now, 'hire'); ev(s, { t: 'hire', id: id }); }
      else { s.built[id] = true; H.add(s, H.BUILD[id].now, 'build'); s.place.push('build:' + id); ev(s, { t: 'built', id: id }); }
    }
    return true;
  };
  // Swap: 2 coins -> 1 Fang, 1 Path or 1 Shield, any time.
  H.swap = function (s, to) {
    if (s.C < 2 || ['F', 'P', 'S'].indexOf(to) < 0) return false;
    s.C -= 2; H.add(s, mk(to), 'swap');
    return true;
  };

  // ---- round end ----
  // What still waits before the round can end: 'gain', 'job', 'hatch', 'place'.
  H.waiting = function (s) {
    var rs = s.rs;
    if (!rs) return null;
    if (!rs.gained) return 'gain';
    if (rs.hatch > 0) return 'hatch';
    if (rs.jobs[0] === null || rs.jobs[1] === null) return 'job';
    if (s.place.length) return 'place';
    return null;
  };
  // Keep at most 5 coins and 5 spare paths.
  H.endRound = function (s) {
    if (H.waiting(s)) return false;
    s.C = Math.min(s.C, D.PURSE); s.P = Math.min(s.P, D.PATHS);
    s.rs = null;
    return true;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(typeof window !== 'undefined' ? window : globalThis);
