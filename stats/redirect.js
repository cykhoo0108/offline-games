// v1.211.0 Stats live with each game now: the home page's Stats list (../#stats) and each game's (i) sheet.
// Old links (stats/, stats/#stats-<id>, stats/#<id>) go there. A file, not an inline script (Content-Security-Policy).
(function (h) { location.replace('../#stats' + (/^#stats-/.test(h) ? h.slice(6) : h.length > 1 ? '-' + h.slice(1) : '')); })(location.hash);
