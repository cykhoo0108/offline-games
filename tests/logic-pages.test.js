// v1.251.3 (critic 2026-12-29): every page has the strict Content-Security-Policy, no page runs an inline script or an
// inline event handler, and the game pages defer their meta scripts as tools/defer-meta.js plans (game first).
// The browser side (no violation on any page, every deferred file ran) is tests/e2e-pages.js.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const DM = require('../tools/defer-meta.js');

const ROOT = path.join(__dirname, '..');
const CSP = "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; " +
  "connect-src 'self'; font-src 'self'; worker-src 'self'; manifest-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'";
const files = (pat) => execFileSync('git', ['ls-files', pat], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean);
const HTML = files('*.html');
const JS = files('*.js').filter((f) => !/^(tests|tools)\/|\/vendor\//.test(f));

test('every page has the CSP meta tag, first in <head> after charset', () => {
  assert.ok(HTML.length >= 60, 'pages found: ' + HTML.length);
  HTML.forEach((f) => {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    const m = s.match(/<head>\s*<meta charset="utf-8">\s*<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
    assert.ok(m, f + ': CSP meta right after <meta charset>');
    assert.strictEqual(m[1], CSP, f + ': the policy');
  });
});

test('no page has an inline script, an inline handler or a javascript: link', () => {
  HTML.forEach((f) => {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    (s.match(/<script\b[^>]*>/g) || []).forEach((t) => assert.ok(/\ssrc="[^"]+"/.test(t), f + ': inline script ' + t));
    assert.ok(!/<[a-z][^>]*\son[a-z]+\s*=/i.test(s), f + ': an inline on...= handler');
    assert.ok(!/javascript:/i.test(s), f + ': a javascript: URL');
  });
});

test('no shipped script writes an inline handler, a javascript: URL or eval-like code', () => {
  JS.forEach((f) => {
    const s = fs.readFileSync(path.join(ROOT, f), 'utf8');
    assert.ok(!/<[a-z][^>'"]*\son(click|load|error|input|change|submit|key[a-z]+|mouse[a-z]+|pointer[a-z]+|touch[a-z]+)=/i.test(s), f + ': inline handler in markup');
    assert.ok(!/['"]javascript:/i.test(s), f + ': javascript: URL');
    assert.ok(!/\beval\(|new Function\(/.test(s), f + ': eval or new Function');
  });
});

test('pages load their scripts as tools/defer-meta.js plans (deferred, game first)', () => {
  DM.pages().forEach((p) => {
    const s = fs.readFileSync(path.join(ROOT, p.file), 'utf8');
    assert.strictEqual(DM.plan(s, p.game), s, p.file + ' differs from the plan: run node tools/defer-meta.js');
  });
  // Every <script> in <body> is deferred (the CSP meta tag stops the preload scanner); theme.js in <head> is not.
  DM.pages().forEach((p) => {
    const s = fs.readFileSync(path.join(ROOT, p.file), 'utf8'), body = s.slice(s.indexOf('<body'));
    assert.ok(!/<script src=/.test(body), p.file + ': a plain <script> in <body>');
  });
  // A game that needs nothing at start runs its own files first, the whole Linked games block after; Sudoku is one.
  const su = fs.readFileSync(path.join(ROOT, 'games/sudoku/index.html'), 'utf8'), at = (n) => su.indexOf('src="' + n + '"');
  ['link-data', 'link', 'link-week', 'link-town', 'collect-data', 'collect-looks', 'link-collect', 'link-fest', 'mode-gate', 'link-hint', 'link-late']
    .forEach((n) => assert.ok(at('../../js/' + n + '.js') > at('sudoku-ui.js') && at('sudoku-ui.js') > at('../../js/stats.js'), 'Sudoku: ' + n + ' after the game'));
  assert.ok(at('../../js/app.js') < at('../../js/link.js'), 'Sudoku: app.js before the late block');
});

test('a kept meta file keeps every meta file it needs', () => {
  Object.keys(DM.NEEDS).forEach((g) => {
    const keep = DM.keepSet(g);
    keep.forEach((f) => (DM.META[f] || []).forEach((d) => assert.ok(keep.has(d), g + ': ' + f + ' needs ' + d)));
  });
});
