#!/usr/bin/env node
// Gate picker (dev-only, not shipped): reads the diff against a base ref and picks the test lane. tests/TESTING.md.
//   node tools/gate-pick.js                   diff from main (merge base) to the working tree, print the lane + commands
//   node tools/gate-pick.js --run             ... and run that lane (one suite at a time)
//   node tools/gate-pick.js --base A --head B diff A..B (two commits, plan only), e.g. --base M^1 --head M for a merge
//   --json prints the plan as JSON.
// Lanes (owner rule 2026-12-31: a new entry does not need the full test; linked games or Passport do):
//   GAME    only games/<id>/ files (+ sw.js version and precache paths, sw-files.json, tests/, tools/, docs):
//           a load check of sw-files.json, those games' e2e groups, then tools/release-check.js (logic + smoke)
//   ENTRIES the shared list files below change by ADDED entries only: a load check of each, the Home/menu/search/
//           stats/What's new groups, the touched games' groups, then tools/release-check.js
//   FULL    anything else: shared code, js/link*, js/passport*, passport/, a game line that calls the link or
//           Passport hooks, or a removed or changed line in a list file: node tools/gate.js
'use strict';
const path = require('path');
const fs = require('fs');
const { spawnSync, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');

// Shared list files: a new game or release only ADDS lines here.
const LISTS = ['js/menu/games.js', 'js/menu/aliases.js', 'js/menu/icons.js', 'js/stats.js', 'js/changelog.js', 'js/changelog-old.js'];
// Written by a tool at release time (tools/posters.js, tools/sw-files.js): any change, checked by loading it.
const GENERATED = ['js/menu/posters.js', 'sw-files.json'];
const CHANGELOGS = ['js/changelog.js', 'js/changelog-old.js'];
// Linked games and Passport: any change here is the full gate.
const LINKED = /^js\/(link|passport)[a-z0-9-]*\.js$|^passport\//;
// A game line that calls into linked games or the Passport (OGLink, OGLinkLate, stamps, ../../js/link-x.js tags).
const LINK_HOOK = /\bOG(Link|Passport)\w*|js\/(link|passport)[a-z0-9-]*\.js|\bpassport\b/i;
// The ENTRIES lane's own groups: Home (e2e), menu + search + posters (e2e-menu), Stats page (e2e-games), What's new.
const ENTRY_GROUPS = ['e2e', 'e2e-menu', 'e2e-games', 'e2e-whatsnew'];

// ---- the diff: git diff -U0 text -> [{ path, status: A|M|D, binary, adds: [lines], dels: [lines] }] ----
function parseDiff(text) {
  const files = [];
  let f = null;
  for (const line of text.split('\n')) {
    let m;
    if ((m = line.match(/^diff --git a\/(.*) b\/(.*)$/))) { f = { path: m[2], status: 'M', binary: false, adds: [], dels: [] }; files.push(f); continue; }
    if (!f) continue;
    if (/^new file mode/.test(line)) f.status = 'A';
    else if (/^deleted file mode/.test(line)) f.status = 'D';
    else if (/^Binary files /.test(line)) f.binary = true;
    else if (/^(\+\+\+|---) /.test(line) || /^(index |@@|old mode|new mode|similarity|rename )/.test(line)) continue;
    else if (line[0] === '+') f.adds.push(line.slice(1));
    else if (line[0] === '-') f.dels.push(line.slice(1));
  }
  return files;
}

// ---- "only adds": every removed line comes back as an added line, the same or with more after it ----
const bare = (s) => s.replace(/[\s,]+$/, '');
// A removed line X is fine when an added line is X, X + ',' or X + ', more' (an entry appended to the end of a line),
// or, when X ends in closing brackets, X with ', more' put just before them (an item appended to a list on one line).
function appended(x, a) {
  if (a === x || (a.startsWith(x) && /^\s*,/.test(a.slice(x.length)))) return true;
  const m = x.match(/^(.*?)([\]})]+)$/);
  return !!m && a.startsWith(m[1]) && a.endsWith(m[2]) && a.length > x.length && /^\s*,/.test(a.slice(m[1].length, a.length - m[2].length));
}
function unpairedDels(dels, adds) {
  const free = adds.map(bare), left = [];
  for (const d of dels) {
    const x = bare(d);
    if (x.trim() === '') continue;
    const i = free.findIndex((a) => a !== null && appended(x, a));
    if (i < 0) left.push(d); else free[i] = null;
  }
  return left;
}
// changelog.js keeps the newest releases; older ones move to changelog-old.js. A moved line is not a removal.
function changelogLeft(files) {
  const cl = files.filter((f) => CHANGELOGS.includes(f.path));
  const adds = [].concat(...cl.map((f) => f.adds)), dels = [].concat(...cl.map((f) => f.dels));
  const pool = adds.map((a) => bare(a).trim());
  const rest = [];
  for (const d of dels) {
    const i = pool.indexOf(bare(d).trim());
    if (i >= 0) pool[i] = null; else rest.push(d);
  }
  return unpairedDels(rest, adds);
}
// sw.js: the CACHE_VERSION line and precache path lines only. A removed path is fine only for a file that is gone.
function swCheck(f, exists) {
  for (const l of f.adds.concat(f.dels)) {
    if (/^\s*$/.test(l) || /^const CACHE_VERSION = '[^']+';\s*$/.test(l) || /^\s*'\.\/[^']*',?\s*$/.test(l)) continue;
    return 'sw.js code changed: ' + l.trim().slice(0, 80);
  }
  const back = new Set(f.adds.map((l) => l.trim().replace(/,$/, '')));
  for (const l of f.dels) {
    const m = l.match(/^\s*'\.\/([^']*)'/);
    if (m && !back.has("'./" + m[1] + "'") && m[1] && !m[1].endsWith('/') && exists(m[1])) return 'sw.js drops ' + m[1] + ', which still exists';
  }
  return null;
}
const gameOf = (p) => (p.match(/^games\/([^/]+)\//) || [])[1];
const neutral = (p) => /^(tests|tools)\//.test(p) || (/\.md$/.test(p) && !p.startsWith('games/'));

// ---- the lane: pick(files, { exists(path), groupsFor(gameIds) -> group ids, testGroups(paths) -> group ids }) ----
function pick(files, opt) {
  opt = Object.assign({ exists: () => true, groupsFor: () => [], testGroups: () => [] }, opt);
  const full = [], entries = [], games = new Set(), loads = [];
  for (const f of files) {
    const p = f.path, g = gameOf(p);
    if (LINKED.test(p)) { full.push(p + ': linked games / Passport'); continue; }
    if (g) {
      games.add(g);
      const hit = f.adds.concat(f.dels).find((l) => LINK_HOOK.test(l));
      if (hit) full.push(p + ': a line calls the link / Passport hooks (' + hit.trim().slice(0, 60) + ')');
      continue;
    }
    if (neutral(p)) continue;
    if (p === 'sw.js') { const w = swCheck(f, opt.exists); if (w) full.push(w); continue; }
    if (/^img\/posters\//.test(p)) { entries.push(p + ' (poster)'); continue; }
    if (p === 'sw-files.json') { loads.push(p); continue; }   // the release manifest: every lane has it
    if (GENERATED.includes(p)) { entries.push(p + ' (generated)'); loads.push(p); continue; }
    if (LISTS.includes(p)) {
      if (f.status === 'D') { full.push(p + ' deleted'); continue; }
      const left = CHANGELOGS.includes(p) ? [] : unpairedDels(f.dels, f.adds);
      if (left.length) full.push(p + ': a removed or changed line: ' + left[0].trim().slice(0, 80));
      else { entries.push(p + ' (+' + f.adds.length + ' line' + (f.adds.length === 1 ? '' : 's') + ')'); loads.push(p); }
      // new game ids in the lists count as touched games
      if (p === 'js/menu/games.js') for (const a of f.adds) for (const m of a.matchAll(/\bid: '([a-z0-9-]+)'/g)) games.add(m[1]);
      continue;
    }
    full.push(p + ': shared file');
  }
  if (files.some((f) => CHANGELOGS.includes(f.path))) {
    const left = changelogLeft(files);
    if (left.length) full.push('changelog: a removed or changed line: ' + left[0].trim().slice(0, 80));
  }
  const tests = opt.testGroups(files.filter((f) => neutral(f.path) && f.status !== 'D').map((f) => f.path));
  const ids = [...games].sort();
  if (full.length) return { lane: 'FULL', why: full, games: ids, groups: [], loads: [], commands: ['node tools/gate.js'] };
  const lane = entries.length ? 'ENTRIES' : 'GAME';
  const groups = [...new Set((lane === 'ENTRIES' ? ENTRY_GROUPS : []).concat(opt.groupsFor(ids), tests))].filter((g) => g !== 'e2e-smoke');
  const why = entries.length ? entries : [ids.length ? 'only games/' + ids.join('/, games/') + '/' : 'only tests, tools or docs'];
  const commands = (loads.length ? ['node tools/gate-pick.js --check ' + [...new Set(loads)].join(' ')] : [])
    .concat(groups.length ? ['node tools/gate.js --only ' + groups.join(',') + ' --jobs 3'] : [])
    .concat(['node tools/release-check.js']);
  return { lane, why, games: ids, groups, loads: [...new Set(loads)], commands };
}

// ---- load check: each touched list file parses and loads in node; the menu list keeps one entry per id ----
function loadCheck(files, root) {
  const errs = [];
  for (const p of files) {
    const abs = path.join(root, p);
    if (!fs.existsSync(abs)) { errs.push(p + ': missing'); continue; }
    let code;
    if (p.endsWith('.json')) code = 'JSON.parse(require("fs").readFileSync(' + JSON.stringify(abs) + ', "utf8"))';
    else if (p.startsWith('js/menu/') && p !== 'js/menu/posters.js') {
      code = 'const M = require(' + JSON.stringify(path.join(root, 'js/menu.js')) + '), ids = M.GAMES.map((g) => g.id);' +
        'const d = ids.filter((x, i) => ids.indexOf(x) !== i); if (d.length) throw new Error("menu: id twice: " + d.join(" "));' +
        'M.GAMES.forEach((g) => { if (!g.name || !g.group || !g.icon) throw new Error("menu: " + g.id + " has no " + (!g.name ? "name" : !g.group ? "group" : "icon")); });';
    } else code = 'require(' + JSON.stringify(abs) + ')';
    const r = spawnSync(process.execPath, ['-e', code], { cwd: root, encoding: 'utf8' });
    if (r.status !== 0) errs.push(p + ': ' + ((r.stderr || '').split('\n').find((l) => /^\w*Error\b/.test(l)) || 'exit ' + r.status).trim());
  }
  return errs;
}

// ---- git: base..head, or base..working tree with untracked files as new ----
function collect(base, head) {
  const git = (a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 256 << 20 });
  const from = head ? git(['rev-parse', base]).trim() : git(['merge-base', base, 'HEAD']).trim();
  const files = parseDiff(git(['diff', '--no-renames', '--no-color', '--no-ext-diff', '-U0', from].concat(head ? [head] : []).concat(['--'])));
  if (!head) {
    for (const p of git(['ls-files', '--others', '--exclude-standard']).split('\n').filter(Boolean)) {
      const buf = fs.readFileSync(path.join(ROOT, p)), bin = buf.includes(0);
      files.push({ path: p, status: 'A', binary: bin, adds: bin ? [] : buf.toString('utf8').split('\n'), dels: [] });
    }
  }
  const exists = head ? (p) => spawnSync('git', ['cat-file', '-e', head + ':' + p], { cwd: ROOT, stdio: 'ignore' }).status === 0
    : (p) => fs.existsSync(path.join(ROOT, p));
  return { from, files, exists };
}
// The e2e groups for games and for changed tests/tools, from tools/gate.js's own discovery.
function groupers() {
  const D = require('./gate.js').discover();
  // a file named only in a comment does not count
  D.groups.forEach((g) => { g.code = g.text.split('\n').map((l) => l.replace(/(^|\s)\/\/.*$/, '')).join('\n'); });
  return {
    groupsFor: (ids) => D.groups.filter((g) => g.games.some((x) => ids.includes(x)) && !/^e2e-dice#/.test(g.id)).map((g) => g.id)
      .concat(ids.some((x) => D.groups.some((g) => /^e2e-dice#/.test(g.id) && g.games.includes(x))) ? ['e2e-dice'] : []),
    testGroups: (paths) => {
      const out = [];
      for (const p of paths) {
        const m = p.match(/^tests\/(e2e[a-z0-9-]*\.js)$/), name = new RegExp('(^|[^\\w-])' + path.basename(p).replace(/\./g, '\\.'));
        D.groups.filter((g) => (m ? g.deps.includes(m[1]) : name.test(g.code))).forEach((g) => out.push(g.id.split('#')[0]));
      }
      return [...new Set(out)];
    },
  };
}

function main(argv) {
  const opt = { base: 'main', head: null, run: false, json: false, check: null };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--base') opt.base = argv[++i];
    else if (a === '--head') opt.head = argv[++i];
    else if (a === '--run') opt.run = true;
    else if (a === '--json') opt.json = true;
    else if (a === '--check') { opt.check = argv.slice(i + 1); break; }
    else throw new Error('unknown argument ' + a);
  }
  if (opt.check) {
    const errs = loadCheck(opt.check, ROOT);
    errs.forEach((e) => console.log('FAIL load ' + e));
    console.log('gate-pick: load check ' + (errs.length ? 'FAIL' : 'ok') + ' (' + opt.check.length + ' file' + (opt.check.length === 1 ? '' : 's') + ')');
    return errs.length ? 1 : 0;
  }
  if (opt.run && opt.head) throw new Error('--run tests the working tree; leave out --head');
  const c = collect(opt.base, opt.head), plan = pick(c.files, Object.assign({ exists: c.exists }, groupers()));
  if (opt.json) console.log(JSON.stringify(Object.assign({ base: c.from, head: opt.head || 'working tree', files: c.files.length }, plan), null, 1));
  else {
    console.log('gate-pick: ' + c.files.length + ' changed file(s), ' + c.from.slice(0, 8) + '..' + (opt.head || 'working tree'));
    console.log('lane: ' + plan.lane + (plan.games.length ? '  (games: ' + plan.games.join(' ') + ')' : ''));
    plan.why.slice(0, 12).forEach((w) => console.log('  why: ' + w));
    if (plan.why.length > 12) console.log('  why: ... ' + (plan.why.length - 12) + ' more');
    plan.commands.forEach((x) => console.log('  run: ' + x));
  }
  if (!opt.run) return 0;
  for (const cmd of plan.commands) {
    console.log('gate-pick: ' + cmd);
    const parts = cmd.split(' ').slice(1);
    const r = spawnSync(process.execPath, parts, { cwd: ROOT, stdio: 'inherit', env: process.env });
    if (r.status !== 0) { console.log('gate-pick: ' + plan.lane + ' lane FAIL at: ' + cmd); return 1; }
  }
  console.log('gate-pick: ' + plan.lane + ' lane PASS');
  return 0;
}

if (require.main === module) {
  try { process.exit(main(process.argv.slice(2))); } catch (e) { console.error('gate-pick: ' + (e && e.message || e)); process.exit(2); }
}
module.exports = { parseDiff, pick, unpairedDels, appended, changelogLeft, swCheck, loadCheck, ENTRY_GROUPS };
