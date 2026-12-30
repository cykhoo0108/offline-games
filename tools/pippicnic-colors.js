// Pip Picnic colours (v3): one fixed palette for every level, so a letter means the same colour everywhere, and a
// CIEDE2000 colour difference to keep any two colours of a level clearly apart. Dev-only, used by
// tools/pippicnic-levels.js (each picture's colours are mapped to the nearest palette colour, then a level keeps at
// most MAX colours) and by tests/logic-pippicnic.test.js (no two colours of a level closer than MIN_DE).
'use strict';

const MIN_DE = 20, MAX = 9;
const NAPKIN = '#fffdf8';   // the picture sits on the napkin (ui/art.js)
// letter -> [colour, name]. No tan / light brown: it sat 11-17 from Orange, Cream and Yellow (players mixed them up).
const PAL = {
  k: ['#2e2a33', 'Ink'],
  w: ['#f8ecd0', 'Cream'],
  r: ['#d8413a', 'Red'],
  m: ['#7a1f3a', 'Plum'],
  p: ['#f28cb4', 'Pink'],
  o: ['#ef8a26', 'Orange'],
  y: ['#f7cc2a', 'Yellow'],
  g: ['#6bbf45', 'Green'],
  d: ['#2f6a36', 'Leaf'],
  b: ['#3f74c9', 'Blue'],
  s: ['#9fd6ee', 'Sky'],
  v: ['#9157c2', 'Purple'],
  n: ['#7b4a26', 'Brown']
};

function lab(hex) {
  const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v > 0.04045 ? Math.pow((v + 0.055) / 1.055, 2.4) : v / 12.92));
  const X = (c[0] * 0.4124 + c[1] * 0.3576 + c[2] * 0.1805) / 0.95047;
  const Y = c[0] * 0.2126 + c[1] * 0.7152 + c[2] * 0.0722;
  const Z = (c[0] * 0.0193 + c[1] * 0.1192 + c[2] * 0.9505) / 1.08883;
  const f = (t) => (t > 216 / 24389 ? Math.cbrt(t) : (24389 / 27 * t + 16) / 116);
  return [116 * f(Y) - 16, 500 * (f(X) - f(Y)), 200 * (f(Y) - f(Z))];
}

// CIEDE2000 between two '#rrggbb' colours.
function de(h1, h2) {
  const [L1, a1, b1] = lab(h1), [L2, a2, b2] = lab(h2), rad = Math.PI / 180;
  const C1 = Math.hypot(a1, b1), C2 = Math.hypot(a2, b2), Cm = (C1 + C2) / 2;
  const G = 0.5 * (1 - Math.sqrt(Math.pow(Cm, 7) / (Math.pow(Cm, 7) + Math.pow(25, 7))));
  const a1p = a1 * (1 + G), a2p = a2 * (1 + G), C1p = Math.hypot(a1p, b1), C2p = Math.hypot(a2p, b2);
  const hp = (a, b) => { if (a === 0 && b === 0) return 0; const h = Math.atan2(b, a) / rad; return h < 0 ? h + 360 : h; };
  const h1p = hp(a1p, b1), h2p = hp(a2p, b2);
  const dL = L2 - L1, dC = C2p - C1p;
  let dh = 0;
  if (C1p * C2p !== 0) { dh = h2p - h1p; if (dh > 180) dh -= 360; else if (dh < -180) dh += 360; }
  const dH = 2 * Math.sqrt(C1p * C2p) * Math.sin(dh * rad / 2);
  const Lm = (L1 + L2) / 2, Cmp = (C1p + C2p) / 2;
  let hm = h1p + h2p;
  if (C1p * C2p !== 0) { if (Math.abs(h1p - h2p) > 180) hm += h1p + h2p < 360 ? 360 : -360; hm /= 2; }
  const T = 1 - 0.17 * Math.cos((hm - 30) * rad) + 0.24 * Math.cos(2 * hm * rad) + 0.32 * Math.cos((3 * hm + 6) * rad) - 0.2 * Math.cos((4 * hm - 63) * rad);
  const dTh = 30 * Math.exp(-Math.pow((hm - 275) / 25, 2));
  const RC = 2 * Math.sqrt(Math.pow(Cmp, 7) / (Math.pow(Cmp, 7) + Math.pow(25, 7)));
  const SL = 1 + (0.015 * Math.pow(Lm - 50, 2)) / Math.sqrt(20 + Math.pow(Lm - 50, 2)), SC = 1 + 0.045 * Cmp, SH = 1 + 0.015 * Cmp * T;
  const RT = -Math.sin(2 * dTh * rad) * RC;
  return Math.sqrt(Math.pow(dL / SL, 2) + Math.pow(dC / SC, 2) + Math.pow(dH / SH, 2) + RT * (dC / SC) * (dH / SH));
}

// The palette letter nearest a colour.
function nearest(hex) { let b = null, bd = 1e9; for (const k in PAL) { const d = de(hex, PAL[k][0]); if (d < bd) { bd = d; b = k; } } return b; }

// Map a picture to the palette: { rows, pal } with at most MAX colours. The smallest colour left is merged into the
// nearest colour still in the picture until it fits. was: old colour -> new letter (for the report).
function remap(art) {
  const map = {}, was = {}, used = {}, n0 = {};
  art.rows.join('').split('').forEach((c) => { if (c !== '.') n0[c] = (n0[c] || 0) + 1; });
  // biggest colour first; each takes the nearest palette colour not taken yet when it is not much further than
  // the nearest one (so a shade or a shine stays its own colour instead of melting into its base)
  Object.keys(art.pal).sort((a, b) => (n0[b] || 0) - (n0[a] || 0)).forEach((c) => {
    const ks = Object.keys(PAL).map((k) => [k, de(art.pal[c][0], PAL[k][0])]).sort((a, b) => a[1] - b[1]);
    const free = ks.find((x) => !used[x[0]] && x[1] <= ks[0][1] + 25);
    map[c] = (free || ks[0])[0]; used[map[c]] = 1;
  });
  let rows = art.rows.map((r) => r.replace(/[^.]/g, (c) => map[c]));
  const count = () => { const n = {}; rows.join('').split('').forEach((c) => { if (c !== '.') n[c] = (n[c] || 0) + 1; }); return n; };
  for (;;) {
    const n = count(), cs = Object.keys(n);
    if (cs.length <= MAX) break;
    const small = cs.sort((a, b) => n[a] - n[b])[0];
    let to = null, bd = 1e9;
    cs.forEach((c) => { if (c !== small) { const d = de(PAL[c][0], PAL[small][0]); if (d < bd) { bd = d; to = c; } } });
    rows = rows.map((r) => r.split(small).join(to));
    Object.keys(map).forEach((c) => { if (map[c] === small) map[c] = to; });
  }
  const pal = {};
  Object.keys(count()).forEach((c) => { pal[c] = PAL[c].slice(); });
  Object.keys(art.pal).forEach((c) => { was[art.pal[c][0] + ' ' + art.pal[c][1]] = map[c]; });
  return { rows, pal, was };
}

// Pairs of a palette { letter: [colour, name] } closer than MIN_DE: [[a, b, dE]].
function close(pal, min) {
  const ks = Object.keys(pal), out = [];
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) {
    const d = de(pal[ks[i]][0], pal[ks[j]][0]);
    if (d < (min || MIN_DE)) out.push([ks[i], ks[j], +d.toFixed(1)]);
  }
  return out;
}

module.exports = { PAL, MIN_DE, MAX, NAPKIN, de, nearest, remap, close };

if (require.main === module) {
  const ks = Object.keys(PAL);
  console.log('closest pairs:');
  const all = [];
  for (let i = 0; i < ks.length; i++) for (let j = i + 1; j < ks.length; j++) all.push([PAL[ks[i]][1], PAL[ks[j]][1], de(PAL[ks[i]][0], PAL[ks[j]][0])]);
  all.sort((a, b) => a[2] - b[2]).slice(0, 12).forEach((x) => console.log(' ', x[0], '-', x[1], x[2].toFixed(1)));
  ks.forEach((k) => console.log(' ', PAL[k][1], 'vs napkin', de(PAL[k][0], NAPKIN).toFixed(1)));
}
