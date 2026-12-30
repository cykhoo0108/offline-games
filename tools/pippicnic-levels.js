#!/usr/bin/env node
// Pip Picnic levels (v3.1: small grid tray + tray parts + 4 Worlds): build the 24 levels from tools/pippicnic-art.js and
// tools/pippicnic-art2.js. Dev-only, not shipped.
// For each level: split every colour into as many tiles as the grid has cells, play out a winning tap order with the
// level's slots (some tiles placed early on purpose to wait, some as linked pairs, extra slots at set points), then
// "peel" the grid: each tap of that order gets a cell that is open (and thawed, unlocked) at that moment. `dig` says
// how often the peel takes the deepest open cell, which leaves the top rows to late tiles: they tempt from the start
// and hold a slot when picked early (the trap). Harder still: fewer cells, so bigger tiles. The level keeps its win line, which the rules replay to a win. The
// first (step, seed) whose casual-bot win % sits inside the level's band is the level.
// Run: node tools/pippicnic-levels.js [--write] [--only 4]   (--write rewrites games/pippicnic/data/levels.js)
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('../games/pippicnic/logic/picnic.js');
const G = require('../games/pippicnic/logic/grid.js');
const C = require('./pippicnic-colors.js');
const { PICS } = require('./pippicnic-art.js');
let PICS2 = {};
try { PICS2 = require('./pippicnic-art2.js').PICS2; } catch (e) { /* new pictures not drawn yet */ }

const GAMES = +(process.env.GAMES || 200);
const CFG = require('./pippicnic-plan.js');

function counts(rows) { const n = {}; rows.join('').split('').forEach((c) => { if (c !== '.') n[c] = (n[c] || 0) + 1; }); return n; }

// The grid's shape: an array of 0 (a cell) and -1 (no cell), then rocks (-2) that keep every cell linked to row 0.
function shape(kind, w, h, rocks, r, cells) {
  const g = new Array(w * h).fill(0), cut = (x, y) => { if (x >= 0 && x < w && y >= 0 && y < h) g[y * w + x] = -1; };
  if (kind === 'notch') { cut(0, h - 1); cut(1, h - 1); cut(0, h - 2); cut(w - 1, h - 1); cut(w - 2, h - 1); cut(w - 1, h - 2); }
  if (kind === 'cup') { for (let y = h - 3; y < h; y++) for (let k = 0; k <= y - (h - 3); k++) { cut(k, y); cut(w - 1 - k, y); } }
  if (kind === 'arch') { const a = Math.floor(w / 3), b = w - 1 - a; for (let x = a; x <= b; x++) { cut(x, h - 1); cut(x, h - 2); } }
  if (kind === 'gaps') { cut(1, 0); cut(w - 2, 0); cut(Math.floor(w / 2), 0); cut(0, h - 1); cut(w - 1, h - 1); }
  if (kind === 'waist') { for (let y = 3; y < h - 3; y++) { cut(0, y); cut(w - 1, y); } cut(Math.floor(w / 2), h - 1); }
  if (kind === 'heart') { cut(0, h - 1); cut(1, h - 1); cut(0, h - 2); cut(w - 1, h - 1); cut(w - 2, h - 1); cut(w - 1, h - 2); cut(Math.floor(w / 2), 0); if (w % 2 === 0) cut(w / 2 - 1, 0); }
  const linked = () => {
    const seen = new Array(w * h).fill(0), q = [];
    for (let x = 0; x < w; x++) if (g[x] === 0) { seen[x] = 1; q.push(x); }
    for (let k = 0; k < q.length; k++) for (const m of G.nbrs(w, w * h, q[k])) if (!seen[m] && g[m] === 0) { seen[m] = 1; q.push(m); }
    return g.every((v, i) => v !== 0 || seen[i]);
  };
  let tries = 0;
  // fewer cells (bigger tiles): cut cells from the outer edge of the lower rows, in mirrored pairs where it can
  while (cells && g.filter((v) => v === 0).length > cells && tries++ < 2000) {
    const y = Math.floor(h / 2) + Math.floor(r() * Math.ceil(h / 2)), x = Math.floor(r() * w), i = y * w + x, j = y * w + (w - 1 - x);
    const edge = (q) => { const qx = q % w; return qx === 0 || qx === w - 1 || q + w >= w * h || G.nbrs(w, w * h, q).some((m) => g[m] === -1); };
    if (g[i] !== 0 || !edge(i)) continue;
    g[i] = -1; if (j !== i && g[j] === 0) g[j] = -1;
    if (!linked()) { g[i] = 0; if (j !== i) g[j] = 0; }
  }
  tries = 0;
  for (let k = 0; k < rocks && tries < 400; tries++) {
    const i = w + Math.floor(r() * (w * (h - 2)));
    if (g[i] !== 0) continue;
    g[i] = -2;
    if (!linked()) { g[i] = 0; continue; }
    k++;
  }
  return g;
}

// Split each colour into tiles so there are n tiles in all (each at least 2 ants where it can be).
function split(rows, n, r) {
  const cnt = counts(rows), cs = Object.keys(cnt), tot = cs.reduce((a, c) => a + cnt[c], 0), k = {};
  cs.forEach((c) => { k[c] = Math.max(1, Math.min(cnt[c], Math.round(cnt[c] / tot * n))); });
  let sum = () => cs.reduce((a, c) => a + k[c], 0);
  while (sum() < n) { const c = cs.filter((x) => k[x] < cnt[x] / 2 || k[x] < cnt[x]).sort((a, b) => cnt[b] / k[b] - cnt[a] / k[a])[0]; if (!c) break; k[c]++; }
  while (sum() > n) { const c = cs.filter((x) => k[x] > 1).sort((a, b) => cnt[a] / k[a] - cnt[b] / k[b])[0]; if (!c) break; k[c]--; }
  if (sum() !== n) return null;
  const pieces = {};
  cs.forEach((c) => {
    const wts = []; for (let j = 0; j < k[c]; j++) wts.push(0.5 + r());
    const ws = wts.reduce((a, b) => a + b, 0);
    let left = cnt[c]; const out = [];
    for (let j = 0; j < k[c]; j++) {
      const rest = k[c] - j - 1, v = j === k[c] - 1 ? left : Math.max(1, Math.min(left - rest, Math.round(cnt[c] * wts[j] / ws)));
      out.push(v); left -= v;
    }
    pieces[c] = out;
  });
  return pieces;
}

// A winning order of taps, played out with real slots: [{ t: [[c, n], ...] } | { x: true }]. null when it jams.
function order(rows, cfg, pieces, r, pw) {
  const L = { rows, slots: cfg.slots, tray: { w: 1, cells: '.' } }, rem = {}, out = [];
  Object.keys(pieces).forEach((c) => { rem[c] = pieces[c].slice(); });
  let s = P.newGame(L), step = 0;
  const total = Object.keys(rem).reduce((a, c) => a + rem[c].length, 0);
  const parts = cfg.parts || {}, xAt = [], pairAt = new Set();
  for (let j = 0; j < (parts.extra || 0); j++) xAt.push(Math.floor(total * (0.18 + 0.4 * j + 0.2 * r())));
  while (pairAt.size < (parts.pair || 0)) pairAt.add(4 + Math.floor(r() * (total - 10)));
  const left = () => Object.keys(rem).filter((c) => rem[c].length);
  function choose(e) {
    const lf = left(), open = lf.filter((c) => e[c]);
    let pool = open;
    if (!open.length || (s.slots.length < s.cap - 1 && r() < pw)) pool = lf;
    let tot = 0; pool.forEach((c) => { tot += rem[c].length; });
    let x = r() * tot, c = pool[0];
    for (const q of pool) { x -= rem[q].length; if (x <= 0) { c = q; break; } }
    return c;
  }
  while (left().length) {
    if (xAt.length && step >= xAt[0]) { xAt.shift(); out.push({ x: true }); s.cap = Math.min(P.MAX_SLOTS, s.cap + 1); continue; }
    if (s.slots.length >= s.cap) return null;
    const e = P.eatable(s), grp = [];
    let c = choose(e); grp.push([c, rem[c].shift()]);
    if (pairAt.has(step) && s.cap - s.slots.length >= 2 && left().length) { c = choose(e); grp.push([c, rem[c].shift()]); }
    out.push({ t: grp });
    s = P.clone(s);
    grp.forEach(([cc, n]) => s.slots.push({ c: cc, n, id: s.next++ }));
    P.settle(s); step++;
  }
  while (xAt.length) { xAt.shift(); out.push({ x: true }); }
  return P.won(s) ? out : null;
}

// Give each tap of the order a cell: open at that moment, thawed for ice, a free neighbour for a pair.
function peel(cfg, base, seq, r, dig) {
  const w = cfg.grid[0], n = base.length, tok = base.map((v) => (v === -1 ? '-' : v === -2 ? '#' : null));
  const g = base.map((v) => (v === 0 ? 1 : v)), parts = cfg.parts || {};   // 1: still to fill (a tile later), 0: taken
  const line = [], row = (i) => Math.floor(i / w);
  const iceWant = parts.ice || 0, lockWant = parts.lock || 0;
  let ice = 0;
  // plan locks: lock tap i (single tile), key tap j a few taps before
  const singles = seq.map((m, k) => (m.t && m.t.length === 1 ? k : -1)).filter((k) => k > 8);
  const locks = [];
  for (let q = 0; q < lockWant && singles.length; q++) {
    const i = singles.splice(Math.floor(r() * singles.length), 1)[0];
    const cands = seq.map((m, k) => k).filter((k) => k < i - 2 && k >= i - 12 && seq[k].t && seq[k].t.length === 1 && !locks.some((p) => p.i === k || p.j === k));
    if (!cands.length || locks.some((p) => p.i === i || p.j === i)) continue;
    locks.push({ i, j: cands[Math.floor(r() * cands.length)], id: locks.length + 1 });
  }
  const lockOf = {}, keyOf = {};
  locks.forEach((p) => { lockOf[p.i] = p.id; keyOf[p.j] = p.id; });
  const pick = (cands, deep) => {
    if (!cands.length) return -1;
    if (deep) { let b = cands[0]; cands.forEach((i) => { if (row(i) > row(b) || (row(i) === row(b) && r() < 0.5)) b = i; }); return b; }
    return cands[Math.floor(r() * cands.length)];
  };
  for (let k = 0; k < seq.length; k++) {
    const gr = { w, cell: base, tiles: [], keyAt: {} };
    const reach = G.reach({ w }, g.map((v) => (v === 0 ? 0 : v === 1 ? 1 : v)));
    const open = [];
    for (let i = 0; i < n; i++) if (g[i] === 1 && (i < w || G.nbrs(w, n, i).some((m) => reach[m]))) open.push(i);
    const m = seq[k], deep = r() < dig;
    let cell;
    if (m.x) { cell = pick(open, deep); tok[cell] = '+'; }
    else if (m.t.length === 2) {
      const ok = open.filter((i) => (i % w < w - 1 && g[i + 1] === 1) || (i % w > 0 && g[i - 1] === 1));
      cell = pick(ok, deep);
      if (cell < 0) return null;
      const other = i2(cell);
      function i2(i) { const a = i % w < w - 1 && g[i + 1] === 1, b = i % w > 0 && g[i - 1] === 1; return a && (!b || r() < 0.5) ? i + 1 : i - 1; }
      const lft = Math.min(cell, other);
      tok[cell] = m.t[0][0] + m.t[0][1] + (cell === lft ? '=' : '');
      tok[other] = m.t[1][0] + m.t[1][1] + (other === lft ? '=' : '');
      g[other] = 0;
    } else {
      const t = m.t[0];
      let mark = '';
      // ice: at least 2 tiles next to it already taken, and wanted while there is room for more
      const thaw = open.filter((i) => G.nbrs(w, n, i).filter((q) => g[q] === 0 && base[q] === 0).length >= 2);
      const wantIce = ice < iceWant && k > 3 && r() < iceWant / Math.max(1, seq.length * 0.25);
      if (lockOf[k]) { cell = pick(open.slice().sort((a, b) => row(a) - row(b)).slice(0, 3), false); mark = 'L' + lockOf[k]; }
      else if (wantIce && thaw.length) { cell = pick(thaw, false); mark = '*'; ice++; }
      else cell = pick(open, deep);
      if (keyOf[k]) mark += 'K' + keyOf[k];
      tok[cell] = t[0] + t[1] + mark;
    }
    if (cell < 0) return null;
    g[cell] = 0; line.push(cell);
  }
  if (ice < iceWant) return null;
  // mystery covers: closed at the start, not in row 0, not a part already
  const mys = []; for (let i = w; i < n; i++) if (/^[a-zA-Z]\d+$/.test(tok[i] || '')) mys.push(i);
  for (let q = 0; q < (parts.mys || 0) && mys.length; q++) { const i = mys.splice(Math.floor(r() * mys.length), 1)[0]; tok[i] += '?'; }
  if (tok.some((t) => t == null)) return null;
  return { cells: tok.join(' '), line };
}

function build(cfg, tries) {
  const pics = Object.assign({}, PICS, PICS2), raw = pics[cfg.pic] && pics[cfg.pic]();
  if (!raw) return null;
  const art = C.remap(raw);
  const [w, h] = cfg.grid;
  for (let d = cfg.d0 || 0; d <= 30; d++) {
    const pw = Math.min(0.8, (cfg.pw0 || 0.05) + 0.02 * d), dig = Math.min(1, (cfg.dig0 || 0) + 0.1 * d);
    // past d 5, fewer cells (bigger tiles, more tiles that eat some and then wait)
    const cut = Math.max(0, d - 5) * 2;
    for (let seed = 1; seed <= (tries || +(process.env.TRIES || 8)); seed++) {
      const r = P.rng(seed * 7919 + cfg.id * 31 + d * 101);
      // a 5x5 tray keeps its walls (rocks + holes) under the plan's 30%, so its cuts stop there
      const rocks = (cfg.parts || {}).rock || 0, small = !CFG.sizeOk(w, h, Math.ceil(CFG.WALL * w * h)), floor = small ? w * h - Math.ceil(CFG.WALL * w * h) + 1 + rocks : Math.round(w * h * 0.5);
      const base = shape(cfg.shape || 'full', w, h, rocks, r, cut ? Math.max(floor, w * h - 8 - cut) : cfg.cells);
      if (!CFG.sizeOk(w, h, base.filter((v) => v !== 0).length)) { if (process.env.V) console.error('  size rule', base.filter((v) => v !== 0).length); continue; }
      const cells = base.filter((v) => v === 0).length, ntiles = cells - ((cfg.parts || {}).extra || 0);
      const pieces = split(art.rows, ntiles, r);
      if (!pieces) continue;
      const seq = order(art.rows, cfg, pieces, r, pw);
      if (!seq) continue;
      const pl = peel(cfg, base, seq, r, dig);
      if (!pl) continue;
      const L = { id: cfg.id, world: cfg.world, name: cfg.name, slots: cfg.slots, tip: cfg.tip, pal: art.pal, rows: art.rows, tray: { w, cells: pl.cells }, line: pl.line };
      if (P.check(L).length) { if (process.env.V) console.error('  bad', P.check(L)); continue; }
      // every part the plan asks for made it in (a pair needs 2 free slots when its tap comes, so it can miss)
      const gt = G.parse(L.tray).tiles.slice(1), pp = cfg.parts || {};
      if (gt.filter((x) => x.link).length !== (pp.pair || 0) || gt.filter((x) => x.lock).length !== (pp.lock || 0) ||
        gt.filter((x) => x.mys).length !== (pp.mys || 0) || gt.filter((x) => x.ice).length !== (pp.ice || 0)) { if (process.env.V) console.error('  parts short'); continue; }
      let s = P.start(L);
      for (const i of L.line) { const q = P.pick(s, i); if (!q.ok) { s = null; break; } s = q.state; }
      if (!s || !P.won(s)) { if (process.env.V) console.error('  line fails d', d, 'seed', seed); continue; }
      const c = P.winRate(L, 'casual', GAMES, 11);
      if (process.env.V) console.error('  d', d, 'seed', seed, 'casual', c.toFixed(3));
      const m = cfg.band[1] - cfg.band[0] > 0.1 ? 0.03 : 0;
      if (c >= cfg.band[0] + m && c <= cfg.band[1] - m) return { L, seed, d, casual: c, tiles: ntiles };
      if (c < cfg.band[0]) break;
    }
  }
  return null;
}

function fmt(L) {
  const q = (x) => "'" + x + "'";
  const pal = Object.keys(L.pal).map((k) => k + ': [' + q(L.pal[k][0]) + ', ' + q(L.pal[k][1]) + ']').join(', ');
  const w = L.tray.w, t = L.tray.cells.split(' '), lines = [];
  for (let i = 0; i < t.length; i += w) lines.push(t.slice(i, i + w).join(' '));
  return '    { id: ' + L.id + ', world: ' + L.world + ', name: ' + q(L.name) + ', slots: ' + L.slots + ',\n      tip: ' + q(L.tip) + ',\n      pal: { ' + pal + ' },\n' +
    '      rows: [\n' + L.rows.map((r) => '        ' + q(r)).join(',\n') + '\n      ],\n      tray: { w: ' + w + ', cells:\n' +
    lines.map((l) => '        ' + q(l)).join(' +\n').replace(/' \+\n {8}'/g, " ' +\n        '") + ' },\n      line: [' + L.line.join(',') + '] }';
}

if (require.main === module) {
  const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
  // --only 4 or --only 4,9,11; CACHE=<dir> keeps each built level as <id>.json, and --write takes the cached ones
  // for levels not built in this run (so one slow level can be rebuilt alone)
  const only = arg('--only') ? arg('--only').split(',').map(Number) : null, cache = process.env.CACHE;
  const out = [];
  for (const cfg of CFG) {
    const file = cache && path.join(cache, cfg.id + '.json');
    if (only && !only.includes(cfg.id)) { if (file && fs.existsSync(file)) out.push(JSON.parse(fs.readFileSync(file, 'utf8'))); continue; }
    const t = Date.now(), b = build(cfg);
    if (!b) { console.log(cfg.id, cfg.name, 'NO LEVEL in band'); process.exitCode = 1; continue; }
    const n = b.L.rows.join('').replace(/\./g, '').length;
    console.log(`${cfg.id} ${cfg.name} ${b.L.rows[0].length}x${b.L.rows.length} blocks ${n} grid ${cfg.grid.join('x')} tiles ${b.tiles} slots ${cfg.slots} d ${b.d} seed ${b.seed} casual ${b.casual.toFixed(3)} (${Date.now() - t} ms)`);
    if (file) { fs.mkdirSync(cache, { recursive: true }); fs.writeFileSync(file, JSON.stringify(b.L)); }
    out.push(b.L);
  }
  out.sort((a, b) => a.id - b.id);
  if (process.argv.includes('--write') && out.length !== CFG.length) console.log('not written: ' + out.length + ' of ' + CFG.length + ' levels');
  if (process.argv.includes('--write') && out.length === CFG.length) {
    const head = '// Pip Picnic levels (v3: grid tray, tray parts, 4 Worlds): data only, made by tools/pippicnic-levels.js from\n' +
      '// the pictures in tools/pippicnic-art.js and tools/pippicnic-art2.js (our own art). rows: \'.\' empty, a letter a\n' +
      '// block; pal: letter -> [colour, name]; slots: active slots at the start; tray: the grid (logic/grid.js has the cell\n' +
      '// marks); line: a winning list of cell taps (Hint follows it while your taps do). tests/logic-pippicnic.test.js\n' +
      '// checks every level: exact counts, the line wins, and the casual-bot win % in its band.\n';
    const body = head + '(function (root) {\n  \'use strict\';\n  var LEVELS = [\n' + out.map(fmt).join(',\n') + '\n  ];\n' +
      '  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS;\n  else root.PicnicLevels = LEVELS;\n})(typeof window !== \'undefined\' ? window : globalThis);\n';
    fs.writeFileSync(path.join(__dirname, '..', 'games/pippicnic/data/levels.js'), body);
    console.log('wrote games/pippicnic/data/levels.js');
  }
}

module.exports = { CFG, build, order, peel, shape, split };
