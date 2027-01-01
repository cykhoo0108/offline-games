// Pip Picnic motion (v2): one ant for every eat in a pick's log, in the rules' order. Each ant walks from the hill
// along open cells to its block, bites it, and carries it home. An ant never walks through a block that is still
// on show: it starts late enough to meet each cell after the ant before has eaten it. Reads no rules; the board
// state is already updated when this runs (cells = the board as it was before the pick). Ants.add merges a later
// pick into a live run, so one run draws every walking ant.
(function (root) {
  'use strict';
  var Art = root.PicnicArt || (typeof require === 'function' ? require('./art.js') : null);
  var SPEED = 4, MIN_TRIP = 3, MAX_TRIP = 8, GAP = 0.14, BITE = 0.32;

  // The walk from the hill to block i over the rim and empty cells: { pts: [{x, y}], cells: [board index], d: [px] }.
  function pathTo(v, cells, i) {
    var w = v.w, h = v.h, RW = w + 2, RH = h + 2, n = RW * RH, prev = [], q = [];
    for (var z = 0; z < n; z++) prev.push(-2);
    var bx = i % w, by = (i - bx) / w, goal = (by + 1) * RW + bx + 1, start = (RH - 1) * RW + (RW >> 1);
    function open(p) {
      var X = p % RW, Y = (p - X) / RW;
      if (X === 0 || Y === 0 || X === RW - 1 || Y === RH - 1) return true;
      return p === goal || cells[(Y - 1) * w + X - 1] === '';
    }
    prev[start] = -1; q.push(start);
    for (var k = 0; k < q.length && prev[goal] === -2; k++) {
      var p = q[k], X = p % RW, Y = (p - X) / RW, nb = [[X + 1, Y], [X - 1, Y], [X, Y + 1], [X, Y - 1]];
      for (var j = 0; j < 4; j++) {
        var nx = nb[j][0], ny = nb[j][1]; if (nx < 0 || ny < 0 || nx >= RW || ny >= RH) continue;
        var m = ny * RW + nx; if (prev[m] === -2 && open(m)) { prev[m] = p; q.push(m); }
      }
    }
    var grid = [];
    if (prev[goal] !== -2) for (var c = goal; c >= 0; c = prev[c]) grid.push(c);
    else grid.push(goal);
    grid.push(-1); grid.reverse();
    var pts = grid.map(function (g) { return g < 0 ? { x: v.hx, y: v.hy } : Art.rimXY(v, g); });
    var out = { pts: pts, cells: [], d: [] }, acc = 0;
    for (var t = 1; t < pts.length; t++) {
      acc += Math.hypot(pts[t].x - pts[t - 1].x, pts[t].y - pts[t - 1].y);
      var gx = grid[t] % RW, gy = (grid[t] - gx) / RW;
      if (t < pts.length - 1 && gx > 0 && gy > 0 && gx < RW - 1 && gy < RH - 1) { out.cells.push((gy - 1) * w + gx - 1); out.d.push(acc); }
    }
    out.L = acc;
    return out;
  }
  // One walk from the hill kept for a whole run (big boards: no fresh search per ant). open(i) adds eaten block i
  // to the ground and mends the walk; path(i) is the same shape pathTo gives.
  function Walk(v, cells) {
    var RW = v.w + 2, RH = v.h + 2, n = RW * RH, dist = new Int32Array(n).fill(-1), prev = new Int32Array(n).fill(-1);
    this.v = v; this.cells = cells; this.RW = RW; this.RH = RH; this.dist = dist; this.prev = prev;
    var start = (RH - 1) * RW + (RW >> 1), q = [start]; dist[start] = 0; this.start = start;
    this.relax(q);
  }
  Walk.prototype.free = function (m) {
    var RW = this.RW, X = m % RW, Y = (m - X) / RW;
    return X === 0 || Y === 0 || X === RW - 1 || Y === this.RH - 1 || this.cells[(Y - 1) * this.v.w + X - 1] === '';
  };
  Walk.prototype.relax = function (q) {
    var RW = this.RW, n = this.dist.length, dist = this.dist, prev = this.prev;
    for (var k = 0; k < q.length; k++) {
      var a = q[k], X = a % RW, d = dist[a] + 1, nb = [X < RW - 1 ? a + 1 : -1, X > 0 ? a - 1 : -1, a + RW, a - RW];
      for (var j = 0; j < 4; j++) {
        var m = nb[j]; if (m < 0 || m >= n) continue;
        if ((dist[m] < 0 || dist[m] > d) && this.free(m)) { dist[m] = d; prev[m] = a; q.push(m); }
      }
    }
  };
  Walk.prototype.goal = function (i) { var w = this.v.w, x = i % w; return ((i - x) / w + 1) * this.RW + x + 1; };
  Walk.prototype.near = function (g) {
    var RW = this.RW, X = g % RW, best = -1, bd = 1e9, nb = [g + 1, g - 1, g + RW, g - RW];
    for (var j = 0; j < 4; j++) { var m = nb[j], d = this.dist[m]; if (d >= 0 && d < bd && this.free(m)) { bd = d; best = m; } }
    return X >= 0 ? best : -1;
  };
  Walk.prototype.open = function (i) {
    var g = this.goal(i), b = this.near(g);
    this.cells[i] = '';
    if (b < 0) return;
    this.dist[g] = this.dist[b] + 1; this.prev[g] = b;
    this.relax([g]);
  };
  Walk.prototype.path = function (i) {
    var v = this.v, RW = this.RW, RH = this.RH, w = v.w, g = this.goal(i), grid = [g];
    for (var c = this.near(g); c >= 0; c = c === this.start ? -1 : this.prev[c]) grid.push(c);
    grid.push(-1); grid.reverse();
    var pts = grid.map(function (x) { return x < 0 ? { x: v.hx, y: v.hy } : Art.rimXY(v, x); });
    var out = { pts: pts, cells: [], d: [] }, acc = 0;
    for (var t = 1; t < pts.length; t++) {
      acc += Math.hypot(pts[t].x - pts[t - 1].x, pts[t].y - pts[t - 1].y);
      var gx = grid[t] % RW, gy = (grid[t] - gx) / RW;
      if (t < pts.length - 1 && gx > 0 && gy > 0 && gx < RW - 1 && gy < RH - 1) { out.cells.push((gy - 1) * w + gx - 1); out.d.push(acc); }
    }
    out.L = acc;
    return out;
  };

  function at(pts, d) {
    for (var k = 1; k < pts.length; k++) {
      var a = pts[k - 1], b = pts[k], L = Math.hypot(b.x - a.x, b.y - a.y);
      if (d <= L || k === pts.length - 1) { var u = L ? Math.max(0, Math.min(1, d / L)) : 1; return { x: a.x + (b.x - a.x) * u, y: a.y + (b.y - a.y) * u, ang: Math.atan2(b.y - a.y, b.x - a.x) }; }
      d -= L;
    }
    return { x: pts[0].x, y: pts[0].y, ang: -Math.PI / 2 };
  }

  // log: [{ c, i, id }] from Picnic.pick. pal: letter -> [colour, name]. cells: the board before that pick.
  function Ants(v, cells, log, pal) {
    this.v = v; this.t = 0; this.pal = pal; this.list = []; this.gone = {}; this.started = {};
    this.board = cells.slice(); this.walk = new Walk(v, this.board); this.goneAt = {}; this.end = 0; this.rate = 1; this.done = true; this.at = {};
    this.sp = SPEED * v.cell;      // an ant's pace: 4 cells/s; short trips are held to 3 s and long ones to 8 s
    this.speed = 1;                // the player's 1x / 2x toggle (set by ui/play.js)
    this.add(log);
  }
  // A pick made while this run walks joins it: its ants start from now, path over the board the rules already
  // have (blocks earlier picks ate are open), and wait at any cell an earlier ant has not eaten yet.
  Ants.prototype.add = function (log) {
    // A tile's ants leave the hill over about 1.8 s, so a line of carriers reads as individual walks.
    var v = this.v, sp = this.sp, board = this.board, goneAt = this.goneAt, self = this, t0 = this.t + 0.15;
    var gap = Math.min(GAP, 1.8 / Math.max(1, log.length));
    log.forEach(function (e, n) {
      var r = self.walk.path(e.i); self.walk.open(e.i);
      // An ant's pace, but every trip lasts 3-8 s: short walks keep the ant in view, long ones get a little
      // faster so the far side of the board is not a wait. (2 * L / speed + BITE = out, bite, home.)
      var straight = sp > 0 ? 2 * r.L / sp : 0;
      var trip = Math.max(MIN_TRIP, Math.min(MAX_TRIP, straight));
      var aSp = r.L > 0.01 ? 2 * r.L / Math.max(0.2, trip - BITE) : sp;
      var start = t0 + n * gap, openAt = start;
      r.cells.forEach(function (c, j) { if (goneAt[c] != null) { start = Math.max(start, goneAt[c] - r.d[j] / aSp + 0.02); openAt = Math.max(openAt, goneAt[c]); } });
      var go = r.L / aSp, a = { e: e, pts: r.pts, L: r.L, sp: aSp, body: self.pal[e.c][0], start: start, openAt: openAt, arrive: start + go, back: start + go + BITE + go, seed: self.list.length };
      goneAt[e.i] = a.arrive + BITE;
      self.end = Math.max(self.end, a.back);
      self.at[e.i] = a;
      self.list.push(a);
    });
    if (log.length) this.done = false;
  };
  // The board is already settled when a win/loss shows; hurry the last walk home into a short finish (seconds).
  Ants.prototype.finish = function (sec) {
    var left = this.end - this.t;
    if (left > sec) this.rate = left / sec;
  };
  // Moves the clock. Returns { gone: [eats whose block just left], started: [slot ids that just began eating] }.
  Ants.prototype.step = function (dt) {
    this.t += dt * this.rate * this.speed;
    var out = { gone: [], started: [], bite: [] }, self = this;
    this.list.forEach(function (a) {
      if (!self.started[a.e.id] && self.t >= a.openAt) { self.started[a.e.id] = true; out.started.push(a.e.id); }
      if (!a.bite && self.t >= a.arrive) { a.bite = true; out.bite.push(a.e); }
      if (!a.out && self.t >= a.arrive + BITE) { a.out = true; self.gone[a.e.i] = true; out.gone.push(a.e); }
    });
    if (this.t >= this.end) this.done = true;
    return out;
  };
  // How much of block i still shows: 1 until its ant bites, then down to 0. Blocks not in this pick: null.
  Ants.prototype.show = function (i) {
    var a = this.at[i];
    if (!a) return null;
    return this.t < a.arrive ? 1 : Math.max(0, 1 - (this.t - a.arrive) / BITE);
  };
  Ants.prototype.where = function (a) { return a.pts[a.pts.length - 1]; };
  // Where an ant is drawn now: { x, y, ang, carry, body, r }. The same pose draw() uses, so a test can sample
  // the body colour and the pixel in its jaws without guessing the path.
  Ants.prototype.pose = function (a) {
    var p, carry = null;
    if (this.t < a.arrive) p = at(a.pts, (this.t - a.start) * a.sp);
    else if (this.t < a.arrive + BITE) { p = at(a.pts, a.L); p.ang += Math.sin(this.t * 30) * 0.2; }
    else {
      if (!a.rev) a.rev = a.pts.slice().reverse();
      p = at(a.rev, (this.t - a.arrive - BITE) * a.sp);
      carry = a.body;
    }
    return { x: p.x, y: p.y, ang: p.ang, carry: carry, body: a.body, r: Math.max(5.5, Math.min(10, this.v.cell * 0.45)) };
  };
  // A swarm: at most MAX ants on show. Each tile's carriers are sampled separately, so every colour on the board
  // keeps at least one ant carrying its own pixel home; each ant's body and crumb use its tile's colour.
  var MAX = 60;
  Ants.prototype.draw = function (g) {
    var self = this, v = this.v, r = Math.max(5.5, Math.min(10, v.cell * 0.45)), live = [];
    this.list.forEach(function (a) { if (self.t >= a.start && self.t <= a.back) live.push(a); });
    var groups = {}, order = [];
    live.forEach(function (a) {
      var id = a.e.id;
      if (!groups[id]) { groups[id] = []; order.push(id); }
      groups[id].push(a);
    });
    var per = Math.max(1, Math.floor(MAX / Math.max(1, order.length))), show = [];
    order.forEach(function (id) {
      var list = groups[id], step = Math.ceil(list.length / per);
      for (var n = 0; n < list.length; n += step) show.push(list[n]);
    });
    var k0 = g.getTransform ? g.getTransform() : null;
    show.forEach(function (a) {
      var pose = self.pose(a), carry = pose.carry, spr = Art.antSprite(r, k0 ? k0.a : 1, a.body);
      g.globalAlpha = Math.max(0, Math.min(1, (a.back - self.t) * 4, (self.t - a.start) * 6));
      if (spr && k0) Art.stamp(g, spr, k0, pose.x, pose.y, pose.ang, Math.floor(self.t * 7 + a.seed) & 1, carry, r);
      else Art.ant(g, pose.x, pose.y, pose.ang, r, self.t * 22 + a.seed, carry, a.body);
    });
    g.globalAlpha = 1;
    if (k0) g.setTransform(k0);
  };

  // Crumb pops: a few bits fly from a bitten block (short, capped).
  function Crumbs() { this.list = []; }
  Crumbs.prototype.add = function (x, y, col, seed) {
    if (this.list.length > 60) return;
    for (var k = 0; k < 3; k++) {
      var a = Art.rnd(seed * 7 + k) * Math.PI * 2, s = 30 + Art.rnd(seed * 3 + k) * 40;
      this.list.push({ x: x, y: y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 20, t: 0, life: 0.4, col: col });
    }
  };
  Crumbs.prototype.step = function (dt) {
    this.list = this.list.filter(function (c) { c.t += dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 160 * dt; return c.t < c.life; });
    return this.list.length > 0;
  };
  Crumbs.prototype.draw = function (g) {
    this.list.forEach(function (c) { g.globalAlpha = 1 - c.t / c.life; g.fillStyle = c.col; g.fillRect(c.x - 1.5, c.y - 1.5, 3, 3); });
    g.globalAlpha = 1;
  };

  var F = { Ants: Ants, Crumbs: Crumbs, pathTo: pathTo, Walk: Walk };
  if (typeof module !== 'undefined' && module.exports) module.exports = F;
  else root.PicnicFx = F;
})(typeof window !== 'undefined' ? window : globalThis);
