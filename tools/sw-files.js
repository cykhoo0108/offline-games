// Writes sw-files.json: a hash, a size and the games of every file in sw.js PRECACHE (v1.250.0).
// Run at release time, after every other file change (posters too):  node tools/sw-files.js [--check]
// The service worker copies a file from the old cache when its hash did not change and downloads only the rest.
// It caches the shell on install and a game's files the first time the game is opened.
// Groups: a file in games/<id>/ is that game's. A file outside games/ is the shell, unless only game pages load it
// (a <script>, <link> or <img> tag) and no shell file names it: then it is cached with those games.
// tests/logic-sw.test.js fails when sw-files.json is not what this tool writes now.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const zlib = require('zlib');
const P = require('../sw-plan.js');

function readSw(root) {
  const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8');
  const version = sw.match(/CACHE_VERSION = '([^']+)'/)[1];
  const a = sw.indexOf('const PRECACHE = ['), b = sw.indexOf('];', a);
  const precache = [...sw.slice(a, b).matchAll(/'(\.\/[^']*)'/g)].map((m) => m[1]);
  return { version, precache };
}

function hashOf(buf) { return P.hex(crypto.createHash('sha256').update(buf).digest()); }

// The files each page loads by tag, as './' paths.
function tagRefs(root, page) {
  const h = fs.readFileSync(path.join(root, page), 'utf8');
  const dir = path.posix.dirname(page.slice(2));
  const out = [];
  for (const m of h.matchAll(/<(?:script|img|link)\b[^>]*\b(?:src|href)="([^"#?]+)/g)) {
    if (/^(https?:|data:|\/\/|#)/.test(m[1])) continue;
    out.push('./' + path.posix.normalize(path.posix.join(dir, m[1])));
  }
  return out;
}

function build(root) {
  const { version, precache } = readSw(root);
  const list = P.list(precache);
  const pages = list.filter((u) => u.endsWith('.html'));
  const by = {};   // file -> pages that load it
  for (const p of pages) for (const f of tagRefs(root, p)) (by[f] = by[f] || new Set()).add(p);
  const groups = {};
  for (const u of list) {
    const own = P.gameOf(u), from = [...(by[u] || [])];
    if (from.some((p) => !P.gameOf(p))) groups[u] = [];             // a shell page loads it
    else if (own) groups[u] = [own, ...from.map(P.gameOf)];
    else groups[u] = from.map(P.gameOf);                            // no page tag at all: [] (the shell)
  }
  // A shared file that a shell file names (a script it adds later) stays in the shell; one that a shared
  // file names goes with that file's games too. Repeat until nothing moves.
  const text = {};
  for (const u of list) if (/\.(js|css|html)$/.test(u)) text[u] = fs.readFileSync(path.join(root, u), 'utf8');
  const shared = list.filter((u) => !P.gameOf(u));
  for (let moved = true; moved;) {
    moved = false;
    for (const u of shared) {
      if (!groups[u].length) continue;
      const base = path.posix.basename(u);
      for (const v of Object.keys(text)) {
        if (v === u || !text[v].includes(base)) continue;
        const add = groups[v].length ? groups[v].filter((g) => !groups[u].includes(g)) : null;
        if (add === null) { groups[u] = []; moved = true; break; }
        if (add.length) { groups[u] = groups[u].concat(add); moved = true; }
      }
    }
  }
  const files = {};
  for (const u of list) {
    const buf = fs.readFileSync(path.join(root, u));
    files[u] = [hashOf(buf), buf.length, [...new Set(groups[u])].sort().join(' '), zlib.gzipSync(buf, { level: 9 }).length];
  }
  return { version, files };
}

function text(man) {
  const lines = Object.keys(man.files).map((u) => '    ' + JSON.stringify(u) + ': ' + JSON.stringify(man.files[u]));
  return '{\n  "version": ' + JSON.stringify(man.version) + ',\n  "files": {\n' + lines.join(',\n') + '\n  }\n}\n';
}

function write(root) {
  const man = build(root);
  fs.writeFileSync(path.join(root, 'sw-files.json'), text(man));
  return man;
}

if (require.main === module) {
  const root = path.join(__dirname, '..');
  if (process.argv.includes('--check')) {
    const now = fs.existsSync(path.join(root, 'sw-files.json')) ? fs.readFileSync(path.join(root, 'sw-files.json'), 'utf8') : '';
    const ok = now === text(build(root));
    console.log(ok ? 'sw-files.json is up to date' : 'sw-files.json is stale: run node tools/sw-files.js');
    process.exit(ok ? 0 : 1);
  }
  const man = write(root);
  const vals = Object.values(man.files);
  const shell = vals.filter((e) => !e[2]);
  const shared = Object.keys(man.files).filter((u) => !P.gameOf(u) && man.files[u][2]);
  console.log(`wrote sw-files.json (${man.version}): ${vals.length} files, ${(vals.reduce((n, e) => n + e[1], 0) / 1e6).toFixed(2)} MB; ` +
    `shell ${shell.length} files ${(shell.reduce((n, e) => n + e[1], 0) / 1e6).toFixed(2)} MB; ${shared.length} shared files cached with their games`);
}

module.exports = { build, write, text, readSw, hashOf };
