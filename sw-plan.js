// Service worker plan: pure logic (no caches, no fetch, no DOM). Loaded by sw.js (importScripts), by
// tools/sw-files.js (which writes sw-files.json at release time) and by tests/logic-sw.test.js.
// Paths are './'-relative to the app root, as in sw.js PRECACHE.
// sw-files.json: { version: CACHE_VERSION, files: { './path': [hash, bytes, 'game ids', gzip bytes] } }.
//   hash: the first 16 hex digits of the file's SHA-256. 'game ids': '' for the shell (cached on install),
//   else the games that need the file, space-separated (cached when one of them is opened).
(function (root) {
  'use strict';
  var P = {};
  P.HASH_LEN = 16;
  P.FILES = './sw-files.json';

  // './games/x/' and './' are the same file as their index.html: one cache entry, one download.
  P.norm = function (u) {
    u = String(u).split(/[?#]/)[0];
    return /\/$/.test(u) ? u + 'index.html' : u;
  };
  // The game a path is inside ('./games/<id>/...'), or ''.
  P.gameOf = function (u) {
    var m = /^\.\/games\/([^/]+)\//.exec(u);
    return m ? m[1] : '';
  };
  // PRECACHE, normalised, each file once, in order. The manifest itself is not a file to plan.
  P.list = function (precache) {
    var seen = {}, out = [];
    precache.forEach(function (u) {
      var n = P.norm(u);
      if (n === P.FILES || seen[n]) return;
      seen[n] = 1; out.push(n);
    });
    return out;
  };
  // A manifest's hashes are used only when it was written for this very version
  // (a stale one makes every file a download: slower, never wrong).
  P.trusted = function (man, version) {
    return !!(man && man.files && man.version === version);
  };
  P.entry = function (man, u) {
    return (man && man.files && man.files[u]) || null;
  };
  // The games that need a file: [] for the shell. A file the manifest does not know (added after it was
  // written) goes by its folder: a game's folder is that game's, anything else is the shell.
  P.groups = function (u, man) {
    var e = P.entry(man, u);
    if (e && typeof e[2] === 'string') return e[2] ? e[2].split(' ') : [];
    var g = P.gameOf(u);
    return g ? [g] : [];
  };
  P.isShell = function (u, man) { return P.groups(u, man).length === 0; };
  // Every game id in the list, in order.
  P.allGames = function (list) {
    var out = [];
    list.forEach(function (u) { var g = P.gameOf(u); if (g && out.indexOf(g) < 0) out.push(g); });
    return out;
  };
  // Games with at least one file in a cache: delta updates keep whatever the player has.
  P.cachedGames = function (paths) {
    var out = [];
    paths.forEach(function (u) { var g = P.gameOf(P.norm(u)); if (g && out.indexOf(g) < 0) out.push(g); });
    return out;
  };
  // The files a cache should hold: the shell (when shell is true) plus every file of the games
  // (an array of ids, or 'all').
  P.wanted = function (list, man, games, shell) {
    return list.filter(function (u) {
      var gs = P.groups(u, man);
      if (!gs.length) return !!shell;
      return games === 'all' || gs.some(function (g) { return games.indexOf(g) >= 0; });
    });
  };
  // The files of one game (its own folder and the shared files only games use).
  P.gameFiles = function (list, man, id) { return P.wanted(list, man, [id], false); };
  // A page last: a game counts as cached once its page is there, so the page goes in after its files.
  P.pageLast = function (paths) {
    var pages = paths.filter(function (u) { return /\/index\.html$/.test(u); });
    return paths.filter(function (u) { return pages.indexOf(u) < 0; }).concat(pages);
  };
  // The install plan. o: { list, man, version, games, shell, old }.
  // old: { path: hash } of the copies an older cache holds (hash of the bytes as cached).
  // keep: copy from the old cache (same hash). fetch: download (new, changed, or no trusted hash).
  P.plan = function (o) {
    var trust = P.trusted(o.man, o.version), keep = [], fetch = [], bytes = 0;
    P.wanted(o.list, o.man, o.games, o.shell !== false).forEach(function (u) {
      var e = trust ? P.entry(o.man, u) : null;
      if (e && o.old && o.old[u] === e[0]) keep.push(u);
      else { fetch.push(u); bytes += (P.entry(o.man, u) || [0, 0])[1] || 0; }
    });
    return { keep: keep, fetch: P.pageLast(fetch), bytes: bytes };
  };
  // Bytes of the files the manifest knows (unknown files count 0); gz: as sent gzipped.
  P.bytes = function (paths, man, gz) {
    return paths.reduce(function (n, u) { return n + ((P.entry(man, u) || [])[gz ? 3 : 1] || 0); }, 0);
  };
  // Hex of a digest (ArrayBuffer or Buffer), cut to HASH_LEN.
  P.hex = function (buf) {
    var b = new Uint8Array(buf), s = '';
    for (var i = 0; i < b.length && s.length < P.HASH_LEN; i++) s += (b[i] < 16 ? '0' : '') + b[i].toString(16);
    return s.slice(0, P.HASH_LEN);
  };
  // "about 3.1 MB" for the Settings note.
  P.size = function (n) {
    if (n < 1e6) return 'about ' + Math.max(1, Math.round(n / 1e3)) + ' KB';
    return 'about ' + (Math.round(n / 1e5) / 10) + ' MB';
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = P;
  else root.SwPlan = P;
})(typeof self !== 'undefined' ? self : globalThis);
