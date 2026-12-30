// Pip Picnic motion (v2): one ant for every eat in a pick's log, in the rules' order. Each ant walks from the hill
// along open cells to its block, bites it, and carries it home. An ant never walks through a block that is still
// on show: it starts late enough to meet each cell after the ant before has eaten it. Reads no rules; the board
// state is already updated when this runs (cells = the board as it was before the pick). Ants.add merges a later
// pick into a live run, so one run draws every walking ant.
(function (root) {
  'use strict';
  var Art = root.PicnicArt || (typeof require === 'function' ? require('./art.js') : null);
  var SPEED = 7.5, GAP = 0.1, BITE = 0.22;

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
    this.board = cells.slice(); this.goneAt = {}; this.end = 0; this.rate = 1; this.done = true;
    this.add(log);
  }
  // A pick made while this run walks joins it: its ants start from now, path over the board the rules already
  // have (blocks earlier picks ate are open), and wait at any cell an earlier ant has not eaten yet.
  Ants.prototype.add = function (log) {
    var v = this.v, sp = SPEED * v.cell, board = this.board, goneAt = this.goneAt, self = this, t0 = this.t + 0.15;
    log.forEach(function (e, n) {
      var r = pathTo(v, board, e.i); board[e.i] = '';
      var start = t0 + n * GAP, openAt = start;
      r.cells.forEach(function (c, j) { if (goneAt[c] != null) { start = Math.max(start, goneAt[c] - r.d[j] / sp + 0.02); openAt = Math.max(openAt, goneAt[c]); } });
      var go = r.L / sp, a = { e: e, pts: r.pts, L: r.L, start: start, openAt: openAt, arrive: start + go, back: start + go + BITE + go, seed: self.list.length };
      goneAt[e.i] = a.arrive + BITE;
      self.end = Math.max(self.end, a.back);
      self.list.push(a);
    });
    // a long walk (a big picture) speeds up so what is left never takes much over 4 s
    var cap = 4.2;
    this.rate = this.end - this.t > cap ? (this.end - this.t) / cap : 1;
    if (log.length) this.done = false;
  };
  // Moves the clock. Returns { gone: [eats whose block just left], started: [slot ids that just began eating] }.
  Ants.prototype.step = function (dt) {
    this.t += dt * this.rate;
    var out = { gone: [], started: [] }, self = this;
    this.list.forEach(function (a) {
      if (!self.started[a.e.id] && self.t >= a.openAt) { self.started[a.e.id] = true; out.started.push(a.e.id); }
      if (!a.out && self.t >= a.arrive + BITE) { a.out = true; self.gone[a.e.i] = true; out.gone.push(a.e); }
    });
    if (this.t >= this.end) this.done = true;
    return out;
  };
  // How much of block i still shows: 1 until its ant bites, then down to 0. Blocks not in this pick: null.
  Ants.prototype.show = function (i) {
    for (var k = 0; k < this.list.length; k++) {
      var a = this.list[k]; if (a.e.i !== i) continue;
      return this.t < a.arrive ? 1 : Math.max(0, 1 - (this.t - a.arrive) / BITE);
    }
    return null;
  };
  Ants.prototype.where = function (a) { return a.pts[a.pts.length - 1]; };
  Ants.prototype.draw = function (g) {
    var self = this, v = this.v, r = Math.max(4, Math.min(9, v.cell * 0.32));
    this.list.forEach(function (a) {
      if (self.t < a.start || self.t > a.back) return;
      var p, carry = null;
      if (self.t < a.arrive) p = at(a.pts, (self.t - a.start) * SPEED * v.cell);
      else if (self.t < a.arrive + BITE) { p = at(a.pts, a.L); p.ang += Math.sin(self.t * 30) * 0.2; }
      else { p = at(a.pts.slice().reverse(), (self.t - a.arrive - BITE) * SPEED * v.cell); carry = self.pal[a.e.c][0]; }
      g.globalAlpha = Math.max(0, Math.min(1, (a.back - self.t) * 4, (self.t - a.start) * 6));
      Art.ant(g, p.x, p.y, p.ang, r, self.t * 22 + a.seed, carry);
      g.globalAlpha = 1;
    });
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

  var F = { Ants: Ants, Crumbs: Crumbs, pathTo: pathTo };
  if (typeof module !== 'undefined' && module.exports) module.exports = F;
  else root.PicnicFx = F;
})(typeof window !== 'undefined' ? window : globalThis);
