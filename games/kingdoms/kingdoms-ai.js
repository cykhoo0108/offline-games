// Map Rivals computer player. Pure logic (no DOM, no timers), loaded by the page after kingdoms.js
// and by tests/logic-kingdoms-ai.test.js and tools/kingdoms-ai-sim.js.
//
// KingdomsAI.next(st, level, rnd, ctx) -> one action for the player whose turn it is:
//   { k: 'reward', id } | { k: 'capture', id } | { k: 'attack', id, at } | { k: 'move', id, to } |
//   { k: 'harvest', at } | { k: 'train', at, type } | { k: 'research', id } | { k: 'end' }
// KingdomsAI.apply(st, a) plays it with the Kingdoms rules and returns their result.
// level: 'easy', 'normal' or a profile object (the sims' human-like bot). rnd: a seeded () -> [0, 1).
// ctx: one object the caller keeps for the game; it holds this turn's step count and choices
// (reset on a new turn). After CAP steps a turn the answer is always End turn.
//
// Fair play: the computer only reads what its player can see. Enemy units only when in view
// (Kingdoms.visible), cities and villages only from the player's memory (players[p].mem), terrain
// only on squares it has seen (unseen squares count as open). The enemy capital may be guessed
// from the public map rule: the two capitals sit on point-symmetric squares.
(function (root) {
  'use strict';
  var K = root.Kingdoms || (typeof require === 'function' ? require('./kingdoms.js') : null);
  var AI = {};
  var CAP = 80;

  // mistake: chance a step is a random legal action; idle: chance a unit is forgotten for a turn;
  // attackFull: attacks units at full health; atkMin: least value an attack must be worth;
  // harvest / research: chance it spends on them when it can; extra: units wanted beyond one a city;
  // defend: sends units home when enemies come near; mirror: guesses the enemy capital;
  // push: the round from which units march on enemy cities; retreat: health at which a unit goes home;
  // smart: picks rewards and unit types with care (else at random).
  var PROFILES = {
    easy: { mistake: 0.1, idle: 0.12, attackFull: true, atkMin: 2.5, harvest: 0.95, research: 0.7, extra: 1,
      defend: true, mirror: false, push: 18, retreat: 3, smart: true, maxUnits: 5 },
    normal: { mistake: 0.03, idle: 0.05, attackFull: true, atkMin: 1, harvest: 1, research: 0.8, extra: 1,
      defend: true, mirror: true, push: 12, retreat: 3, smart: true, maxUnits: 7 }
  };
  AI.PROFILES = PROFILES;
  AI.CAP = CAP;
  function profile(level) { return typeof level === 'object' && level ? level : PROFILES[level] || PROFILES.normal; }

  // ---- what player p knows ----
  function know(st, p) {
    var n = st.n, N = n * n, pl = st.players[p], vis = K.visible(st, p), places = [];
    for (var i = 0; i < N; i++) { var m = pl.mem[i]; if (m && m.c) places.push({ at: i, o: m.c.o, cap: m.c.cap, l: m.c.l }); }
    var foes = st.units.filter(function (u) { return u.p !== p && vis[u.at]; });
    var mine = K.unitsOf(st, p), cities = K.citiesOf(st, p);
    var threat = cities.filter(function (c) { return foes.some(function (f) { return K.dist(f.at, c.at, n) <= 2; }); });
    return { p: p, n: n, vis: vis, seen: pl.seen, places: places, foes: foes, mine: mine, cities: cities, threat: threat };
  }
  function passable(st, p, V, i) {
    if (!V.seen[i]) return true;
    var t = st.t[i];
    if (t === 'f' || t === 'w') return true;
    if (t === 'm') return K.has(st, p, 'climbing');
    if (t === 's') return K.has(st, p, 'sailing');
    return K.has(st, p, 'navigation');
  }
  // Steps from src to every square over what p may walk (unseen squares count as open).
  function steps(st, V, src) {
    var n = st.n, d = new Array(n * n).fill(1e6), q = [src], h = 0;
    d[src] = 0;
    while (h < q.length) {
      var i = q[h++];
      K.around(i, n, 1).forEach(function (j) {
        if (d[j] <= d[i] + 1 || !passable(st, V.p, V, j)) return;
        d[j] = d[i] + 1; q.push(j);
      });
    }
    return d;
  }

  // ---- every legal action (for mistakes and the tests) ----
  function actions(st) {
    var p = st.turn, out = [];
    if (st.phase !== 'play') return out;
    if (st.pending.length) { K.rewards(st).forEach(function (r) { if (r.ok) out.push({ k: 'reward', id: r.id }); }); return out; }
    K.unitsOf(st, p).forEach(function (u) {
      if (K.canCapture(st, u)) out.push({ k: 'capture', id: u.id });
      K.targets(st, u).forEach(function (at) { out.push({ k: 'attack', id: u.id, at: at }); });
      Object.keys(K.reach(st, u)).forEach(function (to) { out.push({ k: 'move', id: u.id, to: +to }); });
    });
    for (var i = 0; i < st.n * st.n; i++) if (K.canHarvest(st, p, i)) out.push({ k: 'harvest', at: i });
    K.citiesOf(st, p).forEach(function (c) { K.UNIT_ORDER.forEach(function (t) { if (K.canTrain(st, c.at, t)) out.push({ k: 'train', at: c.at, type: t }); }); });
    K.TECHS.forEach(function (t) { if (K.canResearch(st, t.id)) out.push({ k: 'research', id: t.id }); });
    out.push({ k: 'end' });
    return out;
  }
  AI.actions = actions;

  // ---- choices ----
  function pickReward(st, V, prof, rnd) {
    var ok = K.rewards(st).filter(function (r) { return r.ok; }).map(function (r) { return r.id; });
    if (!prof.smart) return ok[Math.floor(rnd() * ok.length)];
    var c = K.cityAt(st, st.pending[0]);
    if (V.threat.indexOf(c) >= 0 && ok.indexOf('wall') >= 0 && c.cap) return 'wall';
    if (V.threat.length && ok.indexOf('unit') >= 0) return 'unit';
    return st.round <= 14 || ok.indexOf('unit') < 0 ? 'stars' : 'unit';
  }
  function attackValue(st, u, d, prof) {
    if (!prof.attackFull && d.hp >= K.UNITS[d.type].hp) return -1e9;
    var f = K.forecast(st, u, d);
    var v = f.hit + (f.kills ? 6 : 0) - f.back * 1.1 - (f.dies ? 12 : 0);
    var c = K.cityAt(st, d.at);
    if (c && c.owner !== d.p) v += 3;              // it stands on a city or village it wants to take
    return v;
  }
  function bestAttack(st, V, prof, done) {
    var best = null;
    V.mine.forEach(function (u) {
      if (done[u.id]) return;
      K.targets(st, u).forEach(function (at) {
        var d = K.unitAt(st, at), v = attackValue(st, u, d, prof);
        if (v >= prof.atkMin && (!best || v > best.v)) best = { v: v, a: { k: 'attack', id: u.id, at: at } };
      });
    });
    return best && best.a;
  }
  function goalFor(st, V, u, prof, claimed) {
    var n = st.n, here = K.cityAt(st, u.at);
    if (here && here.owner !== V.p && !K.isWater(st.t[u.at])) return u.at;       // capture it next turn
    var du = steps(st, V, u.at);
    var near = function (list) {
      var best = -1, bd = 1e6;
      list.forEach(function (x) { var d = du[x.at] + (x.bias || 0); if (d < bd) { bd = d; best = x.at; } });
      return best;
    };
    if (prof.retreat && u.hp <= prof.retreat && V.cities.length) {
      var home = near(V.cities.filter(function (c) { return !claimed[c.at]; }));
      if (home >= 0) { claimed[home] = 1; return home; }
    }
    if (prof.defend) {
      var def = V.threat.filter(function (c) { return !claimed[c.at] && !K.unitAt(st, c.at) && du[c.at] <= 3; });
      if (def.length) { var g = near(def); claimed[g] = 1; return g; }
    }
    var list = [], enemyCap = -1;
    V.places.forEach(function (pl) {
      if (claimed[pl.at] || pl.o === V.p) return;
      if (pl.o < 0) list.push({ at: pl.at, bias: 0 });
      else {
        if (pl.cap) enemyCap = pl.at;
        if (st.round >= prof.push || V.mine.length >= 5) list.push({ at: pl.at, bias: pl.cap ? 1 : 3 });
      }
    });
    if (prof.mirror && enemyCap < 0 && st.round >= prof.push) {
      var myCap = V.cities.filter(function (c) { return c.cap; })[0];
      if (myCap) list.push({ at: n * n - 1 - myCap.at, bias: 2 });
    }
    if (prof.attackFull) V.foes.forEach(function (f) { list.push({ at: f.at, bias: 2 }); });
    for (var i = 0; i < n * n; i++) {
      if (V.seen[i] || claimed['f' + i]) continue;
      if (K.around(i, n, 1).some(function (j) { return V.seen[j]; })) list.push({ at: i, bias: 3 });
    }
    var goal = near(list.filter(function (x) { return du[x.at] < 1e6; }));
    if (goal >= 0) {
      if (V.seen[goal]) claimed[goal] = 1;
      else K.around(goal, n, 2).concat([goal]).forEach(function (j) { claimed['f' + j] = 1; });
    }
    return goal;
  }
  function planMove(st, V, u, goal, rnd) {
    var r = K.reach(st, u), opts = Object.keys(r).map(Number);
    if (goal < 0 || goal === u.at || !opts.length) return -1;
    var dg = steps(st, V, goal);
    if (dg[goal] !== 0) return -1;
    var score = function (c) {
      var s = dg[c] * 10;
      if (st.t[c] === 'w' || st.t[c] === 'm') s -= 2;            // a little cover
      if (c === goal && K.unitAt(st, c)) s += 100;
      return s;
    };
    var best = -1, bs = score(u.at);
    opts.forEach(function (c) { var s = score(c) + rnd() * 0.5; if (s < bs) { bs = s; best = c; } });
    return best;
  }
  function trainType(st, p, V, prof, rnd) {
    if (!prof.smart) {
      var have = K.UNIT_ORDER.filter(function (t) { return K.has(st, p, K.UNITS[t].tech); });
      return have[Math.floor(rnd() * have.length)];
    }
    if (V.threat.length && K.has(st, p, 'shields')) return 'defender';
    if (K.has(st, p, 'riding') && rnd() < 0.6) return 'rider';
    if (K.has(st, p, 'archery') && rnd() < 0.5) return 'archer';
    return 'warrior';
  }
  function trainPick(st, V, prof, rnd) {
    var type = trainType(st, V.p, V, prof, rnd), list = V.threat.concat(V.cities);
    for (var k = 0; k < list.length; k++) {
      if (K.canTrain(st, list[k].at, type)) return { k: 'train', at: list[k].at, type: type };
      if (K.canTrain(st, list[k].at, 'warrior')) return { k: 'train', at: list[k].at, type: 'warrior' };
    }
    return null;
  }
  function harvestPick(st, V) {
    var best = null, bv = -1e9;
    for (var i = 0; i < st.n * st.n; i++) {
      if (!K.canHarvest(st, V.p, i)) continue;
      var r = K.RES[st.res[i]], c = st.cities[st.terr[i]];
      var v = r.pop / r.cost + (c.pop + r.pop >= K.need(c.level) ? 0.5 : 0);
      if (v > bv) { bv = v; best = { k: 'harvest', at: i }; }
    }
    return best;
  }
  function researchPick(st, V, military) {
    var p = V.p, want = [];
    if (!military) {
      for (var i = 0; i < st.n * st.n; i++) {
        var r = K.RES[st.res[i]];
        if (r && r.tech && K.ownerOf(st, i) === p && V.vis[i] && !K.has(st, p, r.tech)) {
          if (r.tech === 'mining') { if (V.cities.length >= 2) want.push('climbing', 'mining'); } else want.push(r.tech);
        }
      }
    } else want = ['trapping', 'riding', 'climbing', 'shields', 'archery'];
    for (var k = 0; k < want.length; k++) if (K.canResearch(st, want[k])) return { k: 'research', id: want[k] };
    return null;
  }
  function spend(st, V, prof, rnd, ctx) {
    var wanted = Math.min(prof.maxUnits, Math.max(1, V.cities.length + prof.extra + (V.threat.length && prof.defend ? 1 : 0)));
    var short = V.mine.length < wanted;
    if (prof.smart && V.threat.length && short) { var t0 = trainPick(st, V, prof, rnd); if (t0) return t0; }
    var roll = function (key, p) { if (ctx[key] == null) ctx[key] = rnd() < p; return ctx[key]; };
    var h = harvestPick(st, V);
    if (h && roll('h' + h.at, prof.harvest)) return h;
    var r = researchPick(st, V, false);
    if (r && roll('r' + r.id, prof.research)) return r;
    if (short) { var t = trainPick(st, V, prof, rnd); if (t) return t; }
    if (st.round >= 4) { var r2 = researchPick(st, V, true); if (r2 && st.players[V.p].stars >= 12 && roll('r' + r2.id, prof.research)) return r2; }
    return null;
  }

  AI.next = function (st, level, rnd, ctx) {
    if (st.phase !== 'play') return null;
    var prof = profile(level), p = st.turn, key = st.round + '.' + p;
    rnd = rnd || Math.random;
    ctx = ctx || {};
    if (ctx.key !== key) { for (var x in ctx) delete ctx[x]; ctx.key = key; ctx.n = 0; ctx.done = {}; ctx.met = {}; }
    ctx.n++;
    var V = know(st, p);
    if (st.pending.length) return { k: 'reward', id: pickReward(st, V, prof, rnd) };
    if (ctx.n > CAP) return { k: 'end' };
    if (prof.mistake && rnd() < prof.mistake) {
      var all = actions(st).filter(function (a) { return a.k === 'move' || a.k === 'harvest' || a.k === 'train' || a.k === 'research'; });
      if (all.length) return all[Math.floor(rnd() * all.length)];
    }
    var k, u;
    for (k = 0; k < V.mine.length; k++) {
      u = V.mine[k];
      if (!ctx.met[u.id]) { ctx.met[u.id] = 1; if (prof.idle && rnd() < prof.idle) ctx.done[u.id] = 1; }
      if (!ctx.done[u.id] && K.canCapture(st, u)) return { k: 'capture', id: u.id };
    }
    var atk = bestAttack(st, V, prof, ctx.done);
    if (atk) return atk;
    // Units that stand on a city or village they mean to take hold it; the rest claim goals in id order.
    var claimed = {};
    V.mine.forEach(function (v) { var c = K.cityAt(st, v.at); if (c && c.owner !== p) claimed[v.at] = 1; });
    for (k = 0; k < V.mine.length; k++) {
      u = V.mine[k];
      if (u.moved || u.acted || ctx.done[u.id]) continue;
      var to = planMove(st, V, u, goalFor(st, V, u, prof, claimed), rnd);
      if (to >= 0) return { k: 'move', id: u.id, to: to };
      ctx.done[u.id] = 1;
    }
    return spend(st, V, prof, rnd, ctx) || { k: 'end' };
  };

  AI.apply = function (st, a) {
    if (!a) return { ok: false };
    switch (a.k) {
      case 'reward': return K.reward(st, a.id);
      case 'capture': return K.capture(st, a.id);
      case 'attack': return K.attack(st, a.id, a.at);
      case 'move': return K.move(st, a.id, a.to);
      case 'harvest': return K.harvest(st, a.at);
      case 'train': return K.train(st, a.at, a.type);
      case 'research': return K.research(st, a.id);
      case 'end': return K.endTurn(st);
    }
    return { ok: false };
  };
  // Plays the rest of the current player's turn at once (sims, tests). Returns the steps taken.
  AI.playTurn = function (st, level, rnd, ctx) {
    var p = st.turn, round = st.round, k = 0;
    ctx = ctx || {};
    while (st.phase === 'play' && st.turn === p && st.round === round && k < CAP + 10) {
      var a = AI.next(st, level, rnd, ctx), r = AI.apply(st, a);
      k++;
      if (!r.ok && a.k === 'end') break;
    }
    return k;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = AI;
  else root.KingdomsAI = AI;
})(typeof window !== 'undefined' ? window : globalThis);
