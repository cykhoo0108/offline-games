// The Link Book's drawings (offline-apps-design/linked-games/link-book/DESIGN.md): the icons of the places a link can go
// to (Pip Town, Your Pip, the Passport, Any game), the found tick and the empty ring. Drawings only, 64 x 64 like the
// home icons; colours from the theme (currentColor, var(--card)) plus a few fixed inks.
(function (root) {
  'use strict';
  var S = '<svg viewBox="0 0 64 64" aria-hidden="true">', E = '</svg>';
  var A = {
    // A little house with a flag: Pip Town.
    town: S + '<rect x="4" y="4" width="56" height="56" rx="10" fill="#e7f0e2" stroke="#2f5a34" stroke-width="2.5"/><path d="M14 50V31l12-10 12 10v19z" fill="#f8f3e6" stroke="#2f5a34" stroke-width="2.5" stroke-linejoin="round"/>' +
      '<rect x="22" y="38" width="8" height="12" fill="#b4542a"/><path d="M38 50V36h12v14" fill="#d9a63a" stroke="#2f5a34" stroke-width="2.5"/><path d="M44 36V18" stroke="#2f5a34" stroke-width="2"/><path d="M44 18l9 3-9 3z" fill="#c62828"/>' + E,
    // Your Pip: the round Pip face in a hat (v1.286.0: big white eyes and an open smile, like js/town-art.js).
    pip: S + '<rect x="4" y="4" width="56" height="56" rx="10" fill="#f3e9f7" stroke="#5b3b74" stroke-width="2.5"/><circle cx="32" cy="38" r="15" fill="#ffd36b" stroke="#5b3b74" stroke-width="2.5"/>' +
      '<path d="M17 27h30l-4-13H21z" fill="#5b3b74"/><ellipse cx="26" cy="37.5" rx="3.2" ry="3.8" fill="#fff" stroke="#1e1b1b" stroke-width="1.3"/><ellipse cx="38" cy="37.5" rx="3.2" ry="3.8" fill="#fff" stroke="#1e1b1b" stroke-width="1.3"/>' +
      '<circle cx="26.7" cy="38.2" r="1.9" fill="#1e1b1b"/><circle cx="38.7" cy="38.2" r="1.9" fill="#1e1b1b"/><path d="M28.4 43.4Q32 44.4 35.6 43.4Q35 47.6 32 47.6Q29 47.6 28.4 43.4z" fill="#8a1b1b" stroke="#1e1b1b" stroke-width="1.3" stroke-linejoin="round"/>' + E,
    // The Passport: a blue booklet with a gold globe.
    passport: S + '<rect x="4" y="4" width="56" height="56" rx="10" fill="#e4ebf5" stroke="#24548a" stroke-width="2.5"/><rect x="17" y="11" width="30" height="42" rx="3" fill="#24548a"/>' +
      '<circle cx="32" cy="29" r="9" fill="none" stroke="#e7c56a" stroke-width="2"/><path d="M23 29h18M32 20q-6 9 0 18M32 20q6 9 0 18" fill="none" stroke="#e7c56a" stroke-width="1.5"/><path d="M24 45h16" stroke="#e7c56a" stroke-width="2"/>' + E,
    // Any game: four small game squares and a star.
    any: S + '<rect x="4" y="4" width="56" height="56" rx="10" fill="#fbf0d6" stroke="#8a6414" stroke-width="2.5"/><rect x="12" y="12" width="16" height="16" rx="3" fill="#f8f8f6" stroke="#8a6414" stroke-width="2"/>' +
      '<rect x="36" y="12" width="16" height="16" rx="3" fill="#f8f8f6" stroke="#8a6414" stroke-width="2"/><rect x="12" y="36" width="16" height="16" rx="3" fill="#f8f8f6" stroke="#8a6414" stroke-width="2"/>' +
      '<path d="M44 34l3.2 6.5 7.1 1-5.2 5 1.3 7-6.4-3.4-6.4 3.4 1.3-7-5.2-5 7.1-1z" fill="#d9a63a" stroke="#8a6414" stroke-width="1.5" stroke-linejoin="round"/>' + E,
    // Found: a green tick in a ring. Not found with Show all on: an empty ring.
    tick: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="12" fill="var(--ok)"/><path d="M8 14.5l4 4 8-9" fill="none" stroke="var(--card)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>',
    ring: '<svg viewBox="0 0 28 28" aria-hidden="true"><circle cx="14" cy="14" r="11" fill="none" stroke="var(--line)" stroke-width="2.5" stroke-dasharray="4 3"/></svg>',
    // A game with no home icon (never in the list, but the page must not break): its stamp glyph on paper.
    glyph: function (g) {
      var t = String(g || '?').replace(/[&<>"]/g, '');
      return S + '<rect x="4" y="4" width="56" height="56" rx="10" fill="var(--card)" stroke="currentColor" stroke-width="2.5"/><text x="32" y="42" font-size="26" font-weight="700" text-anchor="middle" fill="currentColor">' + t + '</text>' + E;
    }
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = A;
  else root.OGLinkBookArt = A;
})(typeof window !== 'undefined' ? window : globalThis);
