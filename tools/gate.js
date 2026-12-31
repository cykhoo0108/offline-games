#!/usr/bin/env node
// Release gate runner (dev-only, not shipped). How to use it: GATE.md.
//   node tools/gate.js                  full gate: logic suite + smoke + every e2e group, 3 browser groups at a time
//   node tools/gate.js --recheck        after a fix: logic + smoke + the groups that failed last time + the groups for
//                                       what changed since the last run (any shared file -> the full gate)
// Flags: --jobs N (browser groups at a time, default 3), --logic-jobs N (logic files at a time, default 2),
//   --since <ref> (recheck: diff from this ref, default the last run's commit), --only a,b (just these groups),
//   --retries N (a failed group is rerun alone N times at the end, default 1: the old "one rerun" rule),
//   --timeout-min M (one group, default 20), --results <file> (default tests/out/gate-last.json),
//   --out <dir> (logs, default $KIROCREW_SCRATCH/gate-out), --list (print the plan, run nothing),
//   --save-times (after a full run, write each group's seconds to tests/gate-times.json: the run order in a new worktree).
// Each browser slot has its own TMPDIR (so its own browser profiles) and its own port range (E2E_PORTS, E2E_PORT).
// Needs Playwright: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>], as tests/TESTING.md says.
'use strict';
const path = require('path');
const fs = require('fs');
const os = require('os');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const TESTS = path.join(ROOT, 'tests');

// ---- flags ----
const OPT = { jobs: 3, logicJobs: 2, recheck: false, since: null, only: null, retries: 1, timeoutMin: 20, list: false,
  results: path.join(TESTS, 'out', 'gate-last.json'),
  out: path.join(process.env.KIROCREW_SCRATCH || os.tmpdir(), 'gate-out'), saveTimes: false };
const TIMES = path.join(TESTS, 'gate-times.json');
// Flags are read only when run as a program (tests/logic-gate.test.js requires this file for its helpers).
const ARGV = require.main === module ? process.argv : [];
for (let i = 2; i < ARGV.length; i++) {
  const a = ARGV[i], eq = a.indexOf('='), k = eq > 0 ? a.slice(2, eq) : a.slice(2);
  const val = () => (eq > 0 ? a.slice(eq + 1) : ARGV[++i]);
  if (!a.startsWith('--')) throw new Error('unknown argument ' + a);
  if (k === 'jobs') OPT.jobs = Math.max(1, +val() || 1);
  else if (k === 'logic-jobs') OPT.logicJobs = Math.max(1, +val() || 1);
  else if (k === 'recheck') OPT.recheck = true;
  else if (k === 'since') { OPT.since = val(); OPT.recheck = true; }
  else if (k === 'only') OPT.only = val().split(',').filter(Boolean);
  else if (k === 'retries') OPT.retries = Math.max(0, +val() || 0);
  else if (k === 'timeout-min') OPT.timeoutMin = Math.max(1, +val() || 1);
  else if (k === 'results') OPT.results = path.resolve(val());
  else if (k === 'out') OPT.out = path.resolve(val());
  else if (k === 'list') OPT.list = true;
  else if (k === 'save-times') OPT.saveTimes = true;
  else throw new Error('unknown flag ' + a);
}

const DICE_SHARDS = 3;   // e2e-dice runs as 3 groups (--shards 3 --part K), so its shards share the 3 slots
// Groups that load every page: a recheck runs them whenever any game changed.
const ALL_PAGES = ['e2e-smoke', 'e2e-pages', 'e2e-smallscreen', 'e2e-ipad'];
// Release bookkeeping files: a change here runs these groups (plus logic and smoke), not the full gate.
const DATA = [
  [/^js\/changelog(-old)?\.js$/, ['e2e-whatsnew']],
  [/^js\/menu\/posters\.js$|^img\/posters\//, ['e2e-menu']],
  [/^sw-files\.json$/, ['e2e-games', 'e2e-sw-delta', 'e2e-update']],
];
const SW_GROUPS = ['e2e-games', 'e2e-sw-delta', 'e2e-update'];

const git = (args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
const mmss = (ms) => Math.floor(ms / 60000) + 'm' + String(Math.floor(ms / 1000) % 60).padStart(2, '0') + 's';
const secs = (ms) => Math.round(ms / 1000) + 's';

// ---- the groups: every tests/e2e*.js that no other e2e file requires (those are parts and helpers) ----
function discover() {
  const files = fs.readdirSync(TESTS).filter((f) => /^e2e[a-z0-9-]*\.js$/.test(f)).sort();
  const src = {}, reqs = {};
  for (const f of files) {
    src[f] = fs.readFileSync(path.join(TESTS, f), 'utf8');
    reqs[f] = [...src[f].matchAll(/require\(\s*['"]\.\/(e2e[a-z0-9-]*?)(?:\.js)?['"]\s*\)/g)].map((m) => m[1] + '.js').filter((r) => src[r] !== undefined || files.includes(r));
  }
  const helpers = new Set([].concat(...Object.values(reqs)));
  const deps = (f, seen = new Set()) => { if (!seen.has(f)) { seen.add(f); (reqs[f] || []).forEach((r) => deps(r, seen)); } return seen; };
  const ids = fs.readdirSync(path.join(ROOT, 'games')).filter((d) => fs.statSync(path.join(ROOT, 'games', d)).isDirectory());
  const groups = [];
  for (const f of files) {
    if (helpers.has(f)) continue;
    const id = f.slice(0, -3), files_ = [...deps(f)], text = files_.map((x) => src[x] || '').join('\n');
    const games = ids.filter((g) => new RegExp('games/' + g + '[/\'"`]').test(text));
    const base = { file: f, deps: files_, games, text, size: fs.statSync(path.join(TESTS, f)).size };
    if (id === 'e2e-dice') {
      for (let k = 1; k <= DICE_SHARDS; k++) groups.push(Object.assign({}, base, { id: id + '#' + k, args: ['--shards', String(DICE_SHARDS), '--part', String(k)], size: base.size / DICE_SHARDS }));
    } else if (id === 'e2e-smoke') groups.push(Object.assign({}, base, { id, args: ['--jobs', '4'], noOut: true }));
    else groups.push(Object.assign({}, base, { id, args: [] }));
  }
  return { groups, helpers, ids };
}

// ---- recheck: what changed since a ref (committed, uncommitted and untracked) ----
function changedFiles(since) {
  const a = git(['diff', '--name-only', since, '--']).split('\n');
  const b = git(['ls-files', '--others', '--exclude-standard']).split('\n');
  return [...new Set(a.concat(b).filter(Boolean))].sort();
}
// sw.js: only the CACHE_VERSION line and precache path lines changed (a release bump), not its logic.
function swDataOnly(since) { return swDiffDataOnly(git(['diff', '-U0', since, '--', 'sw.js'])); }
function swDiffDataOnly(diff) {
  const lines = diff.split('\n').filter((l) => /^[+-]/.test(l) && !/^(\+\+\+|---) /.test(l));
  return lines.every((l) => /^[+-]\s*$/.test(l) || /^[+-]const CACHE_VERSION = '[^']+';\s*$/.test(l) || /^[+-]\s*'\.\/[^']*',?\s*$/.test(l));
}
function classify(files, since, D, swOk = swDataOnly) {
  const games = new Set(), groups = new Set(), why = {};
  const pick = (id, reason) => { groups.add(id); (why[id] = why[id] || []).push(reason); };
  const byFile = (f) => D.groups.filter((g) => g.deps.includes(f));
  for (const f of files) {
    let m;
    if ((m = f.match(/^games\/([^/]+)\//))) { games.add(m[1]); continue; }
    if (/\.md$/.test(f) && !f.startsWith('games/')) continue;   // docs
    if ((m = f.match(/^tests\/(e2e[a-z0-9-]*\.js)$/))) {
      const gs = byFile(m[1]);
      if (!gs.length) continue;   // a deleted group
      gs.forEach((g) => pick(g.id, f));
      continue;
    }
    if (f.startsWith('tests/') || f.startsWith('tools/')) {
      // logic tests, fixtures, tools: the logic suite always runs; e2e groups that name the file run too
      const name = path.basename(f);
      D.groups.filter((g) => g.text.includes(name)).forEach((g) => pick(g.id, f));
      continue;
    }
    if (f === 'sw.js') {
      if (!swOk(since)) return { full: 'sw.js logic changed' };
      SW_GROUPS.forEach((g) => pick(g, f));
      continue;
    }
    const d = DATA.find(([re]) => re.test(f));
    if (d) { d[1].forEach((g) => pick(g, f)); continue; }
    return { full: 'shared file ' + f };
  }
  for (const id of games) {
    const gs = D.groups.filter((g) => g.games.includes(id));
    gs.forEach((g) => pick(g.id, 'games/' + id + '/'));
    ALL_PAGES.forEach((g) => pick(g, 'games/' + id + '/'));
  }
  return { full: null, games: [...games], groups, why };
}

function readJSON(p) { try { return JSON.parse(fs.readFileSync(p, 'utf8')); } catch (e) { return null; } }

// ---- process handling ----
const live = new Set();
function killTree(pid) { try { process.kill(-pid, 'SIGKILL'); } catch (e) { /* gone */ } }
// Browsers Playwright starts sit in their own process group; find any left behind by their profile dir (our TMPDIR).
function killStrays(dir) {
  if (process.platform !== 'linux') return 0;
  let n = 0;
  for (const p of fs.readdirSync('/proc')) {
    if (!/^\d+$/.test(p) || +p === process.pid) continue;
    let cmd = '';
    try { cmd = fs.readFileSync('/proc/' + p + '/cmdline', 'utf8'); } catch (e) { continue; }
    if (cmd.includes(dir)) { try { process.kill(+p, 'SIGKILL'); n++; } catch (e) { /* gone */ } }
  }
  return n;
}
function cleanDir(dir) { fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true }); }
if (require.main === module) for (const sig of ['SIGINT', 'SIGTERM']) process.on(sig, () => { live.forEach(killTree); console.log('gate: stopped (' + sig + ')'); process.exit(130); });

function tailInfo(log) {
  let s = '';
  try { s = fs.readFileSync(log, 'utf8'); } catch (e) { /* none */ }
  const lines = s.split('\n').map((l) => l.trimEnd()).filter((l) => l.trim());
  const fails = lines.filter((l) => /^\W{0,4}FAIL\b/.test(l) || /^not ok\b/.test(l) || /^\w*Error\b/.test(l));
  return { last: (lines[lines.length - 1] || '').slice(0, 200), fails: fails.slice(0, 8).map((l) => l.slice(0, 300)) };
}

// One job in one slot: node <file> [outDir] [args], its own TMPDIR and ports; output to <out>/<id>.log.
function runJob(job, slot, suffix) {
  const name = job.id.replace('#', '-') + (suffix || ''), out = path.join(OPT.out, name), log = path.join(OPT.out, name + '.log');
  const tmp = path.join(OPT.out, 'slot' + slot, 'tmp');
  cleanDir(tmp); fs.mkdirSync(out, { recursive: true });
  const lo = 8800 + slot * 30, hi = lo + 29;   // never 8765 or 8000
  const env = Object.assign({}, process.env, { TMPDIR: tmp, TMP: tmp, TEMP: tmp, E2E_PORTS: lo + '-' + hi, E2E_PORT: String(lo) });
  const argv = job.cmd || [path.join('tests', job.file)].concat(job.noOut ? [] : [out]).concat(job.args);
  const fd = fs.openSync(log, 'w');
  const t0 = Date.now();
  return new Promise((done) => {
    const ch = spawn(process.execPath, argv, { cwd: ROOT, env, detached: true, stdio: ['ignore', fd, fd] });
    live.add(ch.pid);
    let timedOut = false;
    const timer = setTimeout(() => { timedOut = true; killTree(ch.pid); }, OPT.timeoutMin * 60000);
    ch.on('close', (code) => {
      clearTimeout(timer); live.delete(ch.pid); killTree(ch.pid); fs.closeSync(fd);
      const strays = killStrays(tmp);
      fs.rmSync(path.join(OPT.out, 'slot' + slot), { recursive: true, force: true });
      const info = tailInfo(log), ms = Date.now() - t0;
      if (timedOut) info.fails.unshift('timed out after ' + OPT.timeoutMin + ' min');
      done({ rc: timedOut ? 'timeout' : code, ok: code === 0 && !timedOut, ms, log, last: info.last, fails: info.fails, strays });
    });
  });
}

// ---- the logic suite: one node --test run beside the browser slots (it starts no browser) ----
function logicJob(files, jobs) {
  return { id: 'logic', cmd: ['--test', '--test-concurrency=' + jobs, '--test-reporter=./tests/short-reporter.mjs'].concat(files) };
}
function logicFailFiles(log) {
  let s = '';
  try { s = fs.readFileSync(log, 'utf8'); } catch (e) { /* none */ }
  return [...new Set([...s.matchAll(/^FAIL (tests\/[^:]+\.test\.js):/gm)].map((m) => m[1]))];
}

async function main() {
  const D = discover();
  const prev = readJSON(OPT.results);
  const head = git(['rev-parse', 'HEAD']).trim();
  const dirty = git(['status', '--porcelain', '--untracked-files=no']).trim() !== '';
  let mode = 'full', since = null, plan = D.groups, reason = '', why = {};
  if (OPT.only) {
    mode = 'only';
    plan = D.groups.filter((g) => OPT.only.includes(g.id) || OPT.only.includes(g.id.split('#')[0]));
    const miss = OPT.only.filter((o) => !D.groups.some((g) => g.id === o || g.id.split('#')[0] === o));
    if (miss.length) throw new Error('no such group: ' + miss.join(', '));
  } else if (OPT.recheck) {
    since = OPT.since || (prev && prev.head);
    if (!since) reason = 'no last run in ' + path.relative(ROOT, OPT.results);
    else {
      try { git(['rev-parse', '--verify', since + '^{commit}']); } catch (e) { since = null; reason = 'cannot find commit ' + (OPT.since || prev.head); }
    }
    if (since) {
      const files = changedFiles(since), c = classify(files, since, D);
      if (c.full) reason = c.full;
      else {
        mode = 'recheck';
        why = c.why;
        const failed = prev ? Object.keys(prev.groups || {}).filter((id) => prev.groups[id].status !== 'pass') : [];
        failed.forEach((id) => (why[id] = (why[id] || []).concat('failed last run')));
        c.groups.add('e2e-smoke');
        (why['e2e-smoke'] = why['e2e-smoke'] || []).push('always');
        const want = new Set([...c.groups].concat(failed));
        plan = D.groups.filter((g) => want.has(g.id) || (g.id.startsWith('e2e-dice#') && want.has('e2e-dice')));
        console.log('gate: recheck since ' + since.slice(0, 8) + ': ' + files.length + ' changed file(s)' + (c.games.length ? ', games ' + c.games.join(' ') : '') + (failed.length ? ', failed last run: ' + failed.join(' ') : ''));
        const lonely = c.games.filter((id) => !D.groups.some((g) => g.games.includes(id)));
        if (lonely.length) console.log('gate: no e2e group names games/' + lonely.join('/, games/') + '/ (the all-pages groups cover them)');
      }
    }
    if (mode !== 'recheck') console.log('gate: full gate (' + reason + ')');
  }
  // longest first (last run's time, else file size as a guess) so the long groups do not end last
  const seed = readJSON(TIMES) || {};
  const est = (g) => (prev && prev.groups && prev.groups[g.id] && prev.groups[g.id].ms) || (seed[g.id] && seed[g.id] * 1000) || g.size * 2;
  plan = plan.slice().sort((a, b) => est(b) - est(a));
  const logicFiles = fs.readdirSync(TESTS).filter((f) => f.endsWith('.test.js')).sort().map((f) => path.join('tests', f));
  if (OPT.list) {
    console.log('gate: ' + mode + ', ' + plan.length + ' browser groups, ' + OPT.jobs + ' at a time; logic ' + logicFiles.length + ' files' + (mode === 'only' ? ' (not run with --only)' : ''));
    plan.forEach((g) => console.log('  ' + g.id.padEnd(26) + secs(est(g)).padStart(6) + (why[g.id] ? '  <- ' + [...new Set(why[g.id])].slice(0, 3).join(', ') : '')));
    return 0;
  }

  fs.mkdirSync(OPT.out, { recursive: true });
  const t0 = Date.now(), res = {};
  const report = (id, r, tag) => console.log((r.ok ? 'ok   ' : 'FAIL ') + id.padEnd(26) + secs(r.ms).padStart(6) + '  ' + (tag ? tag + ' ' : '') + (r.ok ? r.last : (r.fails[0] || r.last)) + (r.strays ? '  (killed ' + r.strays + ' left-over process)' : ''));
  console.log('gate: ' + mode + ' at ' + head.slice(0, 8) + (dirty ? ' + uncommitted changes' : '') + ', ' + plan.length + ' browser groups, ' + OPT.jobs + ' at a time' + (mode === 'only' ? '' : ', logic beside them') + ', logs in ' + OPT.out);

  // logic runs in its own slot number (OPT.jobs), beside the browser slots
  let logic = null;
  const logicP = mode === 'only' ? Promise.resolve(null) : runJob(logicJob(logicFiles, OPT.logicJobs), OPT.jobs).then((r) => { logic = r; report('logic', r); return r; });
  // the browser pool
  const queue = plan.slice();
  await Promise.all(Array.from({ length: Math.min(OPT.jobs, queue.length) }, async (_, slot) => {
    while (queue.length) {
      const g = queue.shift(), r = await runJob(g, slot);
      res[g.id] = r; report(g.id, r);
    }
  }));
  await logicP;

  // reruns, one at a time and alone, so a test that fails only beside others shows as flaky, not green
  for (let n = 0; n < OPT.retries; n++) {
    const again = plan.filter((g) => !res[g.id].ok && !res[g.id].passedRerun);
    for (const g of again) {
      const r = await runJob(g, 0, '.rerun' + (n + 1));
      res[g.id].rerun = (res[g.id].rerun || []).concat({ ok: r.ok, ms: r.ms, last: r.last, fails: r.fails });
      if (r.ok) res[g.id].passedRerun = true;
      report(g.id, r, 'rerun ' + (n + 1) + ':');
    }
    if (logic && !logic.ok && !logic.passedRerun) {
      const ff = logicFailFiles(logic.log);
      if (ff.length) {
        const r = await runJob(logicJob(ff, 1), 0, '.rerun' + (n + 1));
        logic.rerun = (logic.rerun || []).concat({ ok: r.ok, ms: r.ms, files: ff, last: r.last, fails: r.fails });
        if (r.ok) logic.passedRerun = true;
        report('logic', r, 'rerun ' + (n + 1) + ' (' + ff.length + ' file' + (ff.length > 1 ? 's' : '') + ' alone):');
      }
    }
  }
  const status = (r) => (r.ok ? 'pass' : r.passedRerun ? 'flaky' : 'fail');
  const wall = Date.now() - t0;
  const failed = plan.filter((g) => status(res[g.id]) === 'fail').map((g) => g.id);
  const flaky = plan.filter((g) => status(res[g.id]) === 'flaky').map((g) => g.id);
  const logicStatus = logic ? status(logic) : 'skipped';
  if (logicStatus === 'fail') failed.unshift('logic');
  if (logicStatus === 'flaky') flaky.unshift('logic');
  const verdict = verdictFor(mode, failed);

  // results for the next --recheck: each group's last result, merged over the last run's
  const out = { version: 1, head, dirty, mode, since, verdict, at: new Date().toISOString(), ms: wall, jobs: OPT.jobs,
    logic: logic ? { status: logicStatus, ms: logic.ms, last: logic.last, failedFiles: logicFailFiles(logic.log), rerun: logic.rerun || [] } : (prev && prev.logic) || null,
    groups: Object.assign({}, (mode !== 'full' && prev && prev.groups) || {}) };
  for (const g of plan) {
    const r = res[g.id];
    out.groups[g.id] = { status: status(r), ms: r.ms, rc: r.rc, last: r.last, fails: r.fails, rerun: r.rerun || [], commit: head, at: out.at };
  }
  // shortcut: an --only run keeps the last run's head, so a recheck still diffs from the last full or recheck run
  if (mode === 'only' && prev) { out.head = prev.head; out.dirty = prev.dirty; }
  fs.mkdirSync(path.dirname(OPT.results), { recursive: true });
  fs.writeFileSync(OPT.results, JSON.stringify(out, null, 1) + '\n');

  if (OPT.saveTimes && mode === 'full') {
    const t = {};
    plan.map((g) => g.id).sort().forEach((id) => { t[id] = Math.round(res[id].ms / 1000); });
    fs.writeFileSync(TIMES, JSON.stringify(t, null, 1) + '\n');
  }
  const sum = plan.reduce((s, g) => s + res[g.id].ms, 0);
  console.log('gate: ' + plan.length + ' browser groups (' + (plan.length - failed.filter((x) => x !== 'logic').length - flaky.filter((x) => x !== 'logic').length) + ' pass, ' + flaky.filter((x) => x !== 'logic').length + ' flaky, ' + failed.filter((x) => x !== 'logic').length + ' fail), group time ' + mmss(sum) + '; logic ' + logicStatus + (logic ? ' (' + logic.last + ')' : ''));
  if (flaky.length) console.log('gate: flaky (failed beside others, passed alone): ' + flaky.join(' '));
  if (failed.length) console.log('gate: failed: ' + failed.join(' ') + '  (logs: ' + OPT.out + ')');
  console.log('gate: ' + verdict + ' (' + mode + ', ' + mmss(wall) + ') -> ' + path.relative(ROOT, OPT.results));
  return verdict === 'FAIL' ? 1 : 0;
}
// --only proves only the groups it ran (and no logic): never PASS, so no one lands on it. PARTIAL exits 0.
function verdictFor(mode, failed) { return failed.length ? 'FAIL' : mode === 'only' ? 'PARTIAL' : 'PASS'; }

if (require.main === module) main().then((code) => process.exit(code), (e) => { live.forEach(killTree); console.error('gate: ' + (e && e.stack || e)); process.exit(2); });
module.exports = { classify, swDiffDataOnly, verdictFor, discover };
