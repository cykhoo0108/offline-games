// Pip Hatchery rules, part 3: the tour. The park as a graph (path squares, buildings, exits), a tour check,
// the best tour (the hint and the bots), and which exits the Gate still reaches. Pure.
// Node keys: 'p<square>' a path square, 'b<index>' a building (b0 is the Gate), 'e<k>' an exit.
(function (root) {
  'use strict';
  var H = typeof module !== 'undefined' && module.exports ? require('./core.js') : root.Hatch;
  var D = H.D;

  H.graph = function (s) {
    var g = s.g, adj = {};
    function link(a, b) { (adj[a] = adj[a] || []).indexOf(b) < 0 && adj[a].push(b); (adj[b] = adj[b] || []).indexOf(a) < 0 && adj[b].push(a); }
    function key(i) { var v = g[i]; return v === '+' ? 'p' + i : H.isBld(v) && !s.b[v].lost ? 'b' + v : null; }
    for (var i = 0; i < g.length; i++) {
      var a = key(i);
      if (!a) continue;
      adj[a] = adj[a] || [];
      H.nbs(i).forEach(function (j) {
        var b = key(j);
        if (b && b !== a && !(a[0] === 'b' && b[0] === 'b')) link(a, b);
      });
      var e = H.exitAt(i);
      if (e >= 0) link(a, 'e' + e);
    }
    return adj;
  };
  H.nodeOf = function (s, i) { var v = s.g[i]; return v === '+' ? 'p' + i : H.isBld(v) && !s.b[v].lost ? 'b' + v : null; };

  // A tour: starts at the Gate, each step to a joined node, no node twice; ends at a building (not the Gate)
  // or at an exit not yet circled. Exits only end a tour.
  H.tourOk = function (s, route, adj) {
    adj = adj || H.graph(s);
    if (!route || route.length < 2 || route[0] !== 'b0') return false;
    var seen = {};
    for (var i = 0; i < route.length; i++) {
      var n = route[i];
      if (seen[n]) return false;
      seen[n] = 1;
      if (i && (adj[route[i - 1]] || []).indexOf(n) < 0) return false;
      if (n[0] === 'e' && i !== route.length - 1) return false;
    }
    var last = route[route.length - 1];
    if (last[0] === 'e') return !s.exits[+last.slice(1)];
    return last[0] === 'b' && last !== 'b0';
  };
  // Can the route go on to node n (while tracing)?
  H.tourNext = function (s, route, n, adj) {
    adj = adj || H.graph(s);
    var last = route[route.length - 1];
    if (!last || last[0] === 'e' || route.indexOf(n) >= 0) return false;
    if ((adj[last] || []).indexOf(n) < 0) return false;
    return n[0] !== 'e' || !s.exits[+n.slice(1)];
  };
  // What a tour gives: new (not yet toured) buildings and the exit it ends at.
  H.tourValue = function (s, route) {
    var nw = 0, exit = -1;
    route.forEach(function (n) { if (n[0] === 'b' && n !== 'b0' && !s.b[+n.slice(1)].x) nw++; if (n[0] === 'e') exit = +n.slice(1); });
    return { cheer: nw, exit: exit };
  };
  // The best tour (a depth-first walk with a step budget). w: how much an exit is worth against a Cheer.
  H.bestTour = function (s, w, budget) {
    var adj = H.graph(s), best = null, bestV = -1, steps = 0, route = ['b0'], seen = { b0: 1 };
    w = w == null ? 0.5 : w; budget = budget || 20000;
    function val() { var v = H.tourValue(s, route); return v.cheer + (v.exit >= 0 ? w * D.EXITS[v.exit].v : 0); }
    (function walk(n) {
      if (++steps > budget) return;
      var last = route[route.length - 1];
      if (route.length > 1 && (last[0] === 'e' ? !s.exits[+last.slice(1)] : last[0] === 'b')) {
        var v = val();
        if (v > bestV) { bestV = v; best = route.slice(); }
      }
      if (last[0] === 'e') return;
      (adj[n] || []).forEach(function (m) {
        if (seen[m] || (m[0] === 'e' && s.exits[+m.slice(1)])) return;
        seen[m] = 1; route.push(m);
        walk(m);
        route.pop(); seen[m] = 0;
      });
    })('b0');
    return best;
  };
  // Run the tour: +1 Cheer per new building (marked toured), circle the exit it ends at.
  H.applyTour = function (s, route) {
    if (!H.tourOk(s, route)) return null;
    var v = H.tourValue(s, route);
    route.forEach(function (n) { if (n[0] === 'b') s.b[+n.slice(1)].x = true; });
    if (v.exit >= 0) s.exits[v.exit] = true;
    if (v.cheer) H.add(s, { cheer: v.cheer });
    s.best.tour = Math.max(s.best.tour, v.cheer);
    s.lastTour = { route: route.slice(), cheer: v.cheer, exit: v.exit, day: s.day };
    H._p.ev(s, { t: 'tour', cheer: v.cheer, exit: v.exit });
    return v;
  };
  // Exits the Gate still reaches through paths and buildings.
  H.reach = function (s) {
    var adj = H.graph(s), seen = { b0: 1 }, q = ['b0'], out = [];
    while (q.length) {
      var n = q.shift();
      if (n[0] === 'e') { out.push(+n.slice(1)); continue; }
      (adj[n] || []).forEach(function (m) { if (!seen[m]) { seen[m] = 1; q.push(m); } });
    }
    return out;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = H;
})(typeof window !== 'undefined' ? window : globalThis);
