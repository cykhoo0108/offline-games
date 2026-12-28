// Text floor (v1.251.0): no shipped CSS sets text under 12 px (.75rem). Use the tokens in css/common.css:
// --fs-min (12 px, the floor), --fs-sm (13 px), --fs-play (14 px, anything you must read to play).
// SVG text in user units, or art and data text, may opt out with /* fs-ok: <why> */ on the same line.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const NUM = /(\d*\.?\d+)(rem|px)/;
const small = (n, u) => (u === 'rem' ? n < 0.75 : n < 12);

// Every too-small size in one line of CSS, as text. Exported shape: [{ value }].
function tooSmall(line) {
  if (/fs-ok:/.test(line)) return [];
  const out = [];
  const lit = (s) => { const m = s.match(NUM); return m && small(parseFloat(m[1]), m[2]) ? m[0] : null; };
  for (const m of line.matchAll(/font-size:\s*([^;}]*)/g)) {
    const v = m[1].replace(/!important/, '').trim();
    let bad = null;
    if (/^(\d*\.?\d+)(rem|px)$/.test(v)) bad = lit(v);
    else if (/^(max|clamp)\(/.test(v)) bad = lit(v.replace(/^(max|clamp)\(\s*/, '').split(',')[0]);   // the floor
    else if (/^min\(/.test(v)) bad = (v.match(/(\d*\.?\d+)(rem|px)/g) || []).map(lit).find(Boolean) || null;
    if (bad) out.push(bad);
  }
  for (const m of line.matchAll(/\bfont:\s*([^;}]*)/g)) {
    const s = m[1].match(/(?:^|\s)(\d*\.?\d+)(rem|px)(?=[\s/])/);
    if (s && small(parseFloat(s[1]), s[2])) out.push(s[1] + s[2]);
  }
  return out;
}

test('the checker finds small sizes and lets good ones and fs-ok through', () => {
  assert.deepStrictEqual(tooSmall('.a { font-size: .7rem; }'), ['.7rem']);
  assert.deepStrictEqual(tooSmall('.a { font-size: 11px !important; }'), ['11px']);
  assert.deepStrictEqual(tooSmall('.a { font: 700 9px var(--font); }'), ['9px']);
  assert.deepStrictEqual(tooSmall('.a { font-size: max(10px, calc(var(--c) * .3)); }'), ['10px']);
  assert.deepStrictEqual(tooSmall('.a { font-size: min(.6rem, 2vw); }'), ['.6rem']);
  assert.deepStrictEqual(tooSmall('.a { font-size: .75rem; font: 600 .8rem/1.2 x; }'), []);
  assert.deepStrictEqual(tooSmall('.a { font-size: var(--fs-min); }'), []);
  assert.deepStrictEqual(tooSmall('.a { font-size: calc(var(--cell) * .28); }'), []);
  assert.deepStrictEqual(tooSmall('.t text { font-size: 5px; } /* fs-ok: SVG text, user units */'), []);
});

test('no shipped CSS sets text under 12 px (.75rem)', () => {
  const files = execFileSync('git', ['ls-files', '-co', '--exclude-standard', '*.css'], { cwd: ROOT, encoding: 'utf8' })
    .split('\n').filter((f) => f && !/^(tests|tools)\/|\/vendor\//.test(f) && fs.existsSync(path.join(ROOT, f)));
  assert.ok(files.length > 50, 'found the CSS files');
  const bad = [];
  for (const f of files) {
    fs.readFileSync(path.join(ROOT, f), 'utf8').split('\n').forEach((line, i) => {
      for (const v of tooSmall(line)) bad.push(`${f}:${i + 1} ${v}`);
    });
  }
  assert.deepStrictEqual(bad, [], 'use var(--fs-min) or larger (or /* fs-ok: why */ for SVG or art text):\n' + bad.join('\n'));
});

test('the size tokens are in css/common.css', () => {
  const css = fs.readFileSync(path.join(ROOT, 'css/common.css'), 'utf8');
  assert.match(css, /--fs-min:\s*\.75rem/);
  assert.match(css, /--fs-play:\s*\.875rem/);
});
