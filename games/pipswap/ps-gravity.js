// Pip Swap boards that fall another way (v1.264.0, offline-apps-design/new-ideas/swap-layouts/BUILD.md). Rules only; runs in
// the page (before pipswap.js, waiting in window.PSTypes) and in Node.
// The Tilt Table, def.tilt: { dir, every }: buttons fall the way the arrow points (dir 0 down, 1 left, 2 up, 3 right).
// After every 'every'-th move the arrow turns to the next side (down, left, up, right, down ...). New buttons come in
// from the far edge, and a thimble leaves by whichever edge is down. S.tilt: { dir, every }.
// The Seesaw, def.seam: c: columns left of c fall down, columns from c fall up (new buttons come in from the bottom
// there, and a thimble leaves by the top). Lines still cross the seam. S.seam: c.
// How: a frame maps the real board onto a model where down is down, so ps-fall.js does the fall unchanged. Each frame
// is { m: model square -> real square (-1 none), g: [dr, dc] the real way down }.
(function (root) {
  'use strict';
  var PSFall = root.PSFall || (typeof require === 'function' ? require('./ps-fall.js') : null);
  function T(E, HK) {
    var N = E.N, cache = {};
    // real square of model (mr, mc) when down points dir
    var TO = [
      function (r, c) { return [r, c]; },
      function (r, c) { return [c, N - 1 - r]; },
      function (r, c) { return [N - 1 - r, N - 1 - c]; },
      function (r, c) { return [N - 1 - c, r]; }
    ];
    var G = [[1, 0], [0, -1], [-1, 0], [0, 1]];
    function frame(key, f, g, keep) {
      if (cache[key]) return cache[key];
      var m = [];
      for (var r = 0; r < N; r++) for (var c = 0; c < N; c++) { var q = f(r, c), i = q[0] * N + q[1]; m.push(keep(q[0], q[1]) ? i : -1); }
      return (cache[key] = { m: m, g: g });
    }
    function all() { return true; }
    function frames(S) {
      if (S.tilt) return [frame('t' + S.tilt.dir, TO[S.tilt.dir], G[S.tilt.dir], all)];
      if (S.seam) {
        var s = S.seam;
        return [frame('sl' + s, TO[0], G[0], function (r, c) { return c < s; }),
          frame('sr' + s, function (r, c) { return [N - 1 - r, c]; }, G[2], function (r, c) { return c >= s; })];
      }
      return null;
    }
    // one frame's fall: copy the real squares into the model, fall there, copy back, and name the real squares
    function fallIn(S, spawn, F, ev) {
      var M = { mask: [], lint: [], p: [], sheet: S.sheet ? [] : null, eyes: [], used: S.used }, i, j;
      for (i = 0; i < N * N; i++) {
        j = F.m[i];
        M.mask.push(j >= 0 ? S.mask[j] : 0); M.lint.push(j >= 0 ? S.lint[j] : 0); M.p.push(j >= 0 ? S.p[j] : -1);
        if (M.sheet) M.sheet.push(j >= 0 ? S.sheet[j] : 0);
      }
      var o = PSFall.fall(M, function (x, top) { return spawn(S, top); }), at = function (k) { return F.m[k]; };
      for (i = 0; i < N * N; i++) if (F.m[i] >= 0) S.p[F.m[i]] = M.p[i];
      o.moves.forEach(function (mv) { ev.moves.push([at(mv[0]), at(mv[1]), mv[2].map(at)]); });
      o.spawns.forEach(function (sp) { ev.spawns.push({ i: at(sp.i), v: sp.v, d: sp.d, top: sp.top, path: sp.path.map(at), g: F.g }); });
    }
    HK.fall.push(function (S, spawn) {
      var fs = frames(S); if (!fs) return undefined;
      var ev = { type: 'fall', moves: [], spawns: [] };
      fs.forEach(function (F) { fallIn(S, spawn, F, ev); });
      return ev;
    });
    // the exits: the lowest square of each model column
    HK.exits.push(function (S) {
      var fs = frames(S); if (!fs) return undefined;
      var out = [];
      fs.forEach(function (F) {
        for (var c = 0; c < N; c++) for (var r = N - 1; r >= 0; r--) { var j = F.m[r * N + c]; if (j >= 0 && S.mask[j]) { out.push(j); break; } }
      });
      return out;
    });
    HK.grav.push(function (S, i) {
      if (S.tilt) return G[S.tilt.dir];
      if (S.seam) return i % N < S.seam ? G[0] : G[2];
      return undefined;
    });
    HK.start.push(function (S, def) {
      if (def.tilt) S.tilt = { dir: def.tilt.dir || 0, every: def.tilt.every || 3 };
      if (def.seam) S.seam = def.seam;
    });
    // The arrow turns after every 'every'-th move; a thimble now at the new down edge leaves.
    HK.afterMove.push(function (S, steps) {
      if (!S.tilt || S.over || E.met(S) || S.used % S.tilt.every) return;
      S.tilt.dir = (S.tilt.dir + 1) % 4;
      steps.push(E.withBoard(S, { type: 'tilt', dir: S.tilt.dir }));
      E.settle(S, steps); E.resolve(S, steps, 2, [], null);
    });
    HK.snap.push(function (S, o) { if (S.tilt) o.tilt = S.tilt.dir; });
    // moves until the arrow turns (1 = after this move)
    E.tiltIn = function (S) { return S.tilt ? S.tilt.every - S.used % S.tilt.every : 0; };
    E.frames = frames;
    E.DIRS = G;
  }
  if (typeof module === 'object' && module.exports) module.exports = T;
  else (root.PSTypes = root.PSTypes || []).push(T);
})(typeof window !== 'undefined' ? window : this);
