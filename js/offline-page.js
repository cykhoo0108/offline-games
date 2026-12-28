// offline.html (v1.250.0): sw.js sends an offline visit to a game that is not cached yet there, as ?game=<id>.
// Try again opens that game. A file, not an inline script (Content-Security-Policy, v1.251.3).
(function () {
  var g = new URLSearchParams(location.search).get('game');
  if (g && /^[a-z0-9-]+$/.test(g)) document.getElementById('off1-try').href = 'games/' + g + '/';
})();
