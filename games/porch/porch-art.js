// Pip Porch art: hand-drawn SVG strings, all ink in currentColor or theme vars. No images, no fonts. Drawings only:
// no rules. Same art as the mocks (offline-apps-design/new-ideas/porch/).
(function () {
  'use strict';
  var S = 'fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"';
  var icon = {
    // First Look: an eye with a small guess mark
    l1: '<svg viewBox="0 0 24 24" ' + S + '><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12z"/><circle cx="12" cy="12" r="2.6"/></svg>',
    // Open Up: an open door
    l2: '<svg viewBox="0 0 24 24" ' + S + '><path d="M5 21V4h9v17M14 4l5 2v15l-5-2"/><path d="M3 21h18"/><circle cx="12" cy="13" r=".6" fill="currentColor"/></svg>',
    // Look Back: a porch lamp glow
    l3: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 2v3M8 9l1.5-4h5L16 9z"/><path d="M8 9h8v6a4 4 0 0 1-8 0z"/><path d="M5 12H3M21 12h-2M6 6.5 4.8 5.3M18 6.5l1.2-1.2"/></svg>',
    // Wild: a four-point star
    w: '<svg viewBox="0 0 24 24" ' + S + '><path d="M12 2c.8 5.2 2.8 7.2 8 8-5.2.8-7.2 2.8-8 8-.8-5.2-2.8-7.2-8-8 5.2-.8 7.2-2.8 8-8z"/><path d="M19 17v4M17 19h4"/></svg>',
    phone: '<svg viewBox="0 0 24 24" ' + S + '><rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18.5h2"/><path d="M2.5 9.5 5 12l-2.5 2.5M21.5 9.5 19 12l2.5 2.5"/></svg>',
    table: '<svg viewBox="0 0 24 24" ' + S + '><rect x="4" y="8" width="16" height="8" rx="1.5"/><path d="M9 6V3M15 6V3M9 18v3M15 18v3"/></svg>',
    book: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 4h6a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H4zM20 4h-6a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h6z"/><path d="M15 8h2.5M15 11h2.5"/></svg>',
    skip: '<svg viewBox="0 0 24 24" ' + S + '><path d="M5 5l9 7-9 7zM18 5v14"/></svg>',
    next: '<svg viewBox="0 0 24 24" ' + S + '><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    lock: '<svg viewBox="0 0 24 24" ' + S + '><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    exit: '<svg viewBox="0 0 24 24" ' + S + '><path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4M9 8l-4 4 4 4M5 12h10"/></svg>',
    how: '<svg viewBox="0 0 24 24" ' + S + '><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5V14M12 17.5v.01"/></svg>',
    back: '<svg viewBox="0 0 24 24" ' + S + '><path d="M15 6l-6 6 6 6"/></svg>',
    pen: '<svg viewBox="0 0 24 24" ' + S + '><path d="M4 20l4-1 11-11-3-3L5 16z"/><path d="M14 7l3 3"/></svg>',
    // Card back: a lamp on a cord with a little rail under it
    // Plain card back: a small rail; the Porch Lamp back (the stamp opens it) adds the lamp
    cardplain: '<svg viewBox="0 0 64 64" ' + S + '><path d="M12 30h40M12 38h40M18 30v8M28 30v8M38 30v8M48 30v8"/></svg>',
    cardback: '<svg viewBox="0 0 64 64" ' + S + '><path d="M32 4v10"/><path d="M22 26l4-12h12l4 12z"/><path d="M24 26h16v8a8 8 0 0 1-16 0z" fill="var(--pp-lamp)" fill-opacity=".55"/><path d="M14 30h-4M54 30h-4M17 19l-3-3M47 19l3-3"/><path d="M8 52h48M8 60h48M14 52v8M24 52v8M34 52v8M44 52v8M54 52v8"/></svg>'
  };

  // Background: a string of small lights under the bar, a hanging lamp, a porch rail, a mug, a plant, a moon (dark only).
  function bulbs() {
    var s = '<path d="M0 6 Q 50 22 100 8 T 200 8 T 300 8 T 400 8 T 500 8 T 600 8" fill="none" stroke="var(--muted)" stroke-width="1"/>';
    var cols = ['var(--pp-lamp)', 'var(--pp-l1)', 'var(--pp-l2)', 'var(--pp-l3)'];
    for (var i = 0; i < 24; i++) {
      var x = 12 + i * 25, y = 10 + 5 * Math.sin(i * 1.3) + (i % 4 === 0 ? 4 : 0);
      s += '<circle cx="' + x + '" cy="' + (y + 5) + '" r="3.6" fill="' + cols[i % 4] + '" fill-opacity=".8" stroke="var(--fg)" stroke-width=".6"/>';
    }
    return '<svg class="lights" viewBox="0 0 600 26" preserveAspectRatio="xMinYMin slice">' + s + '</svg>';
  }
  function rail() {
    var s = '<path d="M0 6h1200M0 12h1200" stroke="var(--fg)" stroke-width="2.2"/><path d="M0 44h1200" stroke="var(--fg)" stroke-width="2"/>';
    for (var x = 8; x < 1200; x += 22) s += '<rect x="' + x + '" y="12" width="7" height="32" rx="1.5" fill="var(--pp-wood)" stroke="var(--fg)" stroke-width="1"/>';
    return '<svg class="rail" viewBox="0 0 1200 46" preserveAspectRatio="xMinYMax slice">' + s + '</svg>';
  }
  var deco = bulbs() + rail() +
    '<svg class="lamp" viewBox="0 0 30 64" fill="none" stroke="var(--fg)" stroke-width="1.4" stroke-linecap="round"><path d="M15 0v22"/><path d="M8 34l3-12h8l3 12z" fill="var(--card)"/><path d="M9 34h12v6a6 6 0 0 1-12 0z" fill="var(--pp-lamp)"/><circle cx="15" cy="42" r="12" fill="var(--pp-lamp)" fill-opacity=".18" stroke="none"/></svg>' +
    '<svg class="mug" viewBox="0 0 34 30" fill="none" stroke="var(--fg)" stroke-width="1.4" stroke-linecap="round"><path d="M5 10h18v12a6 6 0 0 1-6 6h-6a6 6 0 0 1-6-6z" fill="var(--pp-face)"/><path d="M23 13h3a3 3 0 0 1 0 6h-3"/><path d="M11 3c-1 2 1 3 0 5M16 2c-1 2 1 3 0 5" stroke="var(--muted)"/><path d="M8 16h12" stroke="var(--pp-l3)"/></svg>' +
    '<svg class="plant" viewBox="0 0 34 44" fill="none" stroke="var(--fg)" stroke-width="1.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 30h16l-2 12H11z" fill="var(--pp-wood)"/><path d="M17 30V14M17 22c-6 0-9-4-9-9 5 0 9 3 9 9zM17 18c5 0 9-4 9-9-5 0-9 3-9 9z" fill="var(--pp-l2)" fill-opacity=".45"/></svg>';

  // The Passport stamp for Pip Porch: a round ink ring, the lamp, two chairs on the rail.
  function stamp(size) {
    return '<svg viewBox="0 0 120 120" width="' + size + '" height="' + size + '" fill="none" stroke-linecap="round" stroke-linejoin="round">' +
      '<circle cx="60" cy="60" r="55" fill="#f6e6b0" stroke="#2f5d9a" stroke-width="3"/>' +
      '<circle cx="60" cy="60" r="46" stroke="#2f5d9a" stroke-width="1.5" stroke-dasharray="3 4"/>' +
      '<path id="pp-arc" d="M22 60a38 38 0 0 1 76 0" stroke="none"/>' +
      '<text font-family="Georgia, serif" font-weight="700" font-size="12" fill="#2f5d9a" letter-spacing="2"><textPath href="#pp-arc" startOffset="50%" text-anchor="middle">PIP PORCH</textPath></text>' +
      '<g stroke="#2f5d9a" stroke-width="2.2"><path d="M60 40v6M53 56l2.5-10h9L67 56z"/><path d="M54 56h12v5a6 6 0 0 1-12 0z" fill="#f0c060"/>' +
      '<path d="M30 92h60M30 86h60M36 86v6M48 86v6M60 86v6M72 86v6M84 86v6"/>' +
      '<path d="M38 84v-12h8v12M38 78h8M74 84v-12h8v12M74 78h8"/></g>' +
      '<text x="60" y="108" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-weight="700" font-size="9.5" fill="#2f5d9a">first talk</text>' +
      '</svg>';
  }
  window.PorchArt = { icon: icon, deco: deco, stamp: stamp };
})();
