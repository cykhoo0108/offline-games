// Pip Picnic motion: one swarm's walk. Ants leave the nest, follow the real path the rules found (prev from
// Picnic.reach), bite each pixel and walk home. Reads no rules; the board is already updated when this runs.
(function (root) {
  'use strict';
  var Art = root.PicnicArt || (typeof require === 'function' ? require('./art.js') : null);

  function pathTo(prev, r) { var out = []; for (var p = r; p >= 0; p = prev[p]) out.push(p); return out.reverse(); }
  // From the end of path a to the end of path b through their common start.
  function hop(a, b) {
    var k = 0; while (k < a.length && k < b.length && a[k] === b[k]) k++;
    var up = a.slice(Math.max(0, k - 1), a.length).reverse();
    return up.concat(b.slice(k));
  }

  // eaten: Picnic.reach output (items { i, d, r } plus .prev and .start). v: Art.layout view.
  // opts: { colour, budget (s, longest walk), calm }.
  function Swarm(v, eaten, opts) {
    this.v = v; this.colour = opts.colour; this.t = 0; this.bite = {}; this.ants = []; this.done = !eaten.length;
    var n = eaten.length, K = Math.max(1, Math.min(9, Math.ceil(n / 7))), routes = [], targets = [], start = eaten.start;
    for (var j = 0; j < K; j++) { routes.push([start]); targets.push([]); }
    var last = []; for (j = 0; j < K; j++) last.push([start]);
    eaten.forEach(function (e, idx) {
      var a = idx % K, p = pathTo(eaten.prev, e.r), seg = hop(last[a], p);
      routes[a] = routes[a].concat(seg.slice(1));
      targets[a].push({ at: routes[a].length - 1, i: e.i });
      last[a] = p;
    });
    for (j = 0; j < K; j++) { var home = pathTo(eaten.prev, start); routes[j] = routes[j].concat(hop(last[j], home).slice(1)); }
    var longest = 0; routes.forEach(function (r) { longest = Math.max(longest, r.length); });
    var budget = opts.budget || 2.6;
    this.speed = Math.max(9, Math.min(60, longest / budget));
    this.delay = 0.09;
    var self = this;
    routes.forEach(function (r, k) {
      var pts = r.map(function (c) { return Art.rimXY(v, c); });
      // walk in from below the cloth, where the nest button is
      var s0 = pts[0]; pts.unshift({ x: s0.x, y: s0.y + v.cell * 1.2 }); pts.push({ x: s0.x, y: s0.y + v.cell * 1.2 });
      targets[k].forEach(function (tg) { self.bite[tg.i] = k * self.delay + (tg.at + 1) / self.speed; });
      self.ants.push({ pts: pts, t0: k * self.delay, carry: false });
    });
    this.end = 0;
    this.ants.forEach(function (a) { self.end = Math.max(self.end, a.t0 + (a.pts.length - 1) / self.speed); });
    if (opts.calm) { this.t = this.end; this.done = true; }
  }
  Swarm.prototype.step = function (dt) { this.t += dt; if (this.t >= this.end + 0.05) this.done = true; return !this.done; };
  // How much of pixel i still shows: 1 until its ant bites, then 0 over 0.18 s. Pixels not in this swarm: null.
  Swarm.prototype.show = function (i) {
    var b = this.bite[i]; if (b == null) return null;
    var k = (this.t - b) / 0.18; return k <= 0 ? 1 : k >= 1 ? 0 : 1 - k;
  };
  Swarm.prototype.draw = function (g) {
    var self = this, r = Math.max(4, Math.min(9, this.v.cell * 0.34));
    this.ants.forEach(function (a, k) {
      var f = (self.t - a.t0) * self.speed; if (f < 0 || f > a.pts.length - 1) return;
      var n = Math.floor(f), u = f - n, p = a.pts[n], q = a.pts[Math.min(n + 1, a.pts.length - 1)];
      var x = p.x + (q.x - p.x) * u, y = p.y + (q.y - p.y) * u, ang = Math.atan2(q.y - p.y, q.x - p.x);
      if (p.x === q.x && p.y === q.y) ang = -Math.PI / 2;
      // a little wobble so a column of ants does not look like one
      var side = Math.sin(self.t * 9 + k) * r * 0.25;
      Art.ant(g, x - Math.sin(ang) * side, y + Math.cos(ang) * side, ang, r, self.t * 22 + k, f > 2 ? self.colour : null);
    });
  };

  // Crumb pops: a few bits fly from a bitten pixel (short, capped).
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

  var F = { Swarm: Swarm, Crumbs: Crumbs, pathTo: pathTo, hop: hop };
  if (typeof module !== 'undefined' && module.exports) module.exports = F;
  else root.PicnicFx = F;
})(typeof window !== 'undefined' ? window : globalThis);
