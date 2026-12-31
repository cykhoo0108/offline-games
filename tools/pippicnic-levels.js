#!/usr/bin/env node
// Pip Picnic levels (v4: column queue, 4 Worlds): build the 24 levels from tools/pippicnic-art.js and
// tools/pippicnic-art2.js. Dev-only, not shipped.
// For each level: split every colour into tiles, play out a winning tap order with the level's slots (some tiles
// placed early on purpose to wait, some as linked pairs, extra slots at set points), then deal that order
// round-robin into the level's 3-5 columns. Within a column the dealt order is the winning order, so every card is
// at the front exactly when the win line taps it: every level is solvable by construction. Ice is dealt only to a
// tap after 2 tiles have been taken; a lock's key is dealt earlier (and, where possible, to another column).
// The first (pw, seed) whose casual-bot win % sits inside the level's band is the level.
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

// Split each colour into tiles so there are n tiles in all (each at least 2 ants where it can be).
function split(rows, n, r) {
  const cnt = counts(rows), cs = Object.keys(cnt), tot = cs.reduce((a, c) => a + cnt[c], 0), k = {};
  cs.forEach((c) => { k[c] = Math.max(1, Math.min(cnt[c], Math.round(cnt[c] / tot * n))); });
  const sum = () => cs.reduce((a, c) => a + k[c], 0);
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
// The tray is only a placeholder: the order depends on the board and the slots, not on where the cards are dealt.
function order(rows, cfg, pieces, r, pw) {
  const L = { rows, slots: cfg.slots, tray: { cols: [[]] } }, rem = {}, out = [];
  Object.keys(pieces).forEach((c) => { rem[c] = pieces[c].slice(); });
  let s = P.newGame(L), step = 0;
  const total = Object.keys(rem).reduce((a, c) => a + rem[c].length, 0);
  const parts = cfg.parts || {}, xAt = [], pairAt = new Set();
  for (let j = 0; j < (parts.extra || 0); j++) xAt.push(Math.floor(total * (0.18 + 0.4 * j + 0.2 * r())));
  while (pairAt.size < (parts.pair || 0)) pairAt.add(4 + Math.floor(r() * Math.max(1, total - 10)));
  const left = () => Object.keys(rem).filter((c) => rem[c].length);
  function choose(e) {
    const lf = left(), open = lf.filter((c) => e[c]);
    let pool = open;
    // Hard levels put tiles that cannot eat yet into slots on purpose (a waiting tile holds its slot).
    if (!open.length || r() < pw) pool = lf;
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

function take(pool, n, r, used) {
  const out = [];
  for (let k = 0; k < n && pool.length; k++) {
    const j = Math.floor(r() * pool.length), v = pool.splice(j, 1)[0];
    if (used.has(v)) { k--; continue; }
    used.add(v); out.push(v);
  }
  return out;
}

// Deal the winning order round-robin into 3-5 columns and put the parts on taps that keep the order legal.
function deal(cfg, seq, r) {
  const ncols = CFG.columns(cfg.slots), cols = Array.from({ length: ncols }, () => []);
  const parts = cfg.parts || {}, used = new Set(), marks = {};
  const before = []; let took = 0;
  seq.forEach((m) => { before.push(took); if (m.t) took += m.t.length; });
  // Any assignment works as long as each column's cards stay in tap order: the win line appends a card to its
  // column and takes it at once. Random assignment puts later cards at the front of some columns, so a front can
  // be a trap that hides the colour needed behind it. Round-robin would make every front the next safe tap.
  const colOf = seq.map(() => Math.floor(r() * ncols));
  if (new Set(colOf).size < ncols) return null;
  const depthOf = [], seenCol = {};
  colOf.forEach((c, k) => { depthOf[k] = seenCol[c] || 0; seenCol[c] = depthOf[k] + 1; });
  const singles = [];
  seq.forEach((m, k) => { if (m.t && m.t.length === 1) singles.push(k); });
  // Locks are dealt to the front of a column so the player sees the lock while the key is still hidden behind
  // other cards. The key goes to an earlier tap, ideally another column and below its front.
  const lockPool = singles.filter((k) => k > 2 && depthOf[k] === 0 && !used.has(k));
  for (let q = 0; q < (parts.lock || 0); q++) {
    if (!lockPool.length) return null;
    const i = lockPool.splice(Math.floor(r() * lockPool.length), 1)[0];
    const deep = singles.filter((k) => k < i && !used.has(k) && colOf[k] !== colOf[i] && depthOf[k] >= 1);
    const earlier = singles.filter((k) => k < i && !used.has(k) && colOf[k] !== colOf[i]);
    const any = deep.length ? deep : earlier.length ? earlier : singles.filter((k) => k < i && !used.has(k));
    if (!any.length) return null;
    const j = any[Math.floor(r() * any.length)], id = q + 1;
    used.add(i); used.add(j);
    marks[i] = Object.assign(marks[i] || {}, { lock: id });
    marks[j] = Object.assign(marks[j] || {}, { key: id });
  }
  // Ice is dealt to the front of a column on a tap that comes after 2 tiles have been taken, so the player sees
  // it frozen from the start. Deeper ice would be melted before the player ever saw it.
  const icePool = singles.filter((k) => before[k] >= G.ICE_AFTER && k > 1 && depthOf[k] === 0 && !used.has(k));
  take(icePool, parts.ice || 0, r, used).forEach((k) => { marks[k] = Object.assign(marks[k] || {}, { ice: true }); });
  if (Object.keys(marks).filter((k) => marks[k].ice).length !== (parts.ice || 0)) return null;
  seq.forEach((m, k) => {
    const mk = marks[k] || {};
    let tok;
    if (m.x) tok = '+';
    else if (m.t.length === 2) tok = m.t[0][0] + m.t[0][1] + '=' + m.t[1][0] + m.t[1][1];
    else tok = m.t[0][0] + m.t[0][1] + (mk.ice ? '*' : '') + (mk.key ? 'K' + mk.key : '') + (mk.lock ? 'L' + mk.lock : '');
    cols[colOf[k]].push(tok);
  });
  return { cols: cols.map((c) => c.join(' ')), line: seq.map((m, k) => colOf[k]) };
}

function build(cfg, tries) {
  const pics = Object.assign({}, PICS, PICS2), raw = pics[cfg.pic] && pics[cfg.pic]();
  if (!raw) return null;
  const art = C.remap(raw), wantParts = cfg.parts || {};
  const searchGames = +(process.env.SEARCH_GAMES || Math.min(GAMES, 80));
  const attempts = tries || +(process.env.TRIES || 150);
  let best = null;
  for (let a = 0; a < attempts; a++) {
    const d = a % 31, seed = a + 1, pw = Math.min(0.85, 0.02 + 0.025 * d);
    const r = P.rng(seed * 7919 + cfg.id * 31 + d * 101);
    const pieces = split(art.rows, cfg.tiles, r);
    if (!pieces) continue;
    const seq = order(art.rows, cfg, pieces, r, pw);
    if (!seq) continue;
    const dl = deal(cfg, seq, r);
    if (!dl) continue;
    const L = { id: cfg.id, world: cfg.world, name: cfg.name, slots: cfg.slots, tip: cfg.tip, pal: art.pal, rows: art.rows,
      tray: { cols: dl.cols }, line: dl.line };
    const bad = P.check(L);
    if (bad.length) { if (process.env.V) console.error('  bad', bad); continue; }
    const gr = G.parse(L.tray), cards = gr.cards.slice(1);
    const has = { ice: cards.filter((x) => x.ice).length, lock: cards.filter((x) => x.lock).length,
      pair: cards.filter((x) => x.tiles.length > 1).length, extra: cards.filter((x) => x.x).length };
    if (Object.keys(has).some((k) => has[k] !== (wantParts[k] || 0))) { if (process.env.V) console.error('  parts short', has); continue; }
    let s = P.start(L), ok = true;
    for (const c of L.line) { const q = P.pick(s, c); if (!q.ok) { ok = false; break; } s = q.state; }
    if (!ok || !P.won(s)) { if (process.env.V) console.error('  line fails d', d, 'seed', seed); continue; }
    const c = P.winRate(L, 'casual', searchGames, 11);
    if (process.env.V) console.error('  d', d, 'seed', seed, 'casual', c.toFixed(3));
    const mid = (cfg.band[0] + cfg.band[1]) / 2;
    if (!best || Math.abs(c - mid) < Math.abs(best.casual - mid)) best = { L, seed, d, casual: c, tiles: cfg.tiles, states: 0 };
    const m = cfg.band[1] - cfg.band[0] > 0.1 ? 0.02 : 0;
    if (c < cfg.band[0] + m || c > cfg.band[1] - m) continue;
    // Confirm the small sample with the full game count before keeping the level.
    const full = P.winRate(L, 'casual', GAMES, 11);
    if (full < cfg.band[0] || full > cfg.band[1]) continue;
    const solved = P.solve(L);
    if (!solved.wins) { console.error(cfg.id, 'solver found no win'); process.exitCode = 1; return null; }
    return { L, seed, d, casual: full, tiles: cfg.tiles, states: solved.states };
  }
  if (best) console.log(cfg.id, cfg.name, 'closest casual ' + best.casual.toFixed(3) + ' (band ' + cfg.band.join('-') + ')');
  return null;
}

function fmt(L) {
  const q = (x) => "'" + x + "'";
  const pal = Object.keys(L.pal).map((k) => k + ': [' + q(L.pal[k][0]) + ', ' + q(L.pal[k][1]) + ']').join(', ');
  return '    { id: ' + L.id + ', world: ' + L.world + ', name: ' + q(L.name) + ', slots: ' + L.slots + ',\n      tip: ' + q(L.tip) + ',\n      pal: { ' + pal + ' },\n' +
    '      rows: [\n' + L.rows.map((r) => '        ' + q(r)).join(',\n') + '\n      ],\n      tray: { cols: [\n' +
    L.tray.cols.map((c) => "        '" + c + "'").join(',\n') + '\n      ] },\n      line: [' + L.line.join(',') + '] }';
}

if (require.main === module) {
  const arg = (k) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : null);
  // --only 4 or --only 4,9,11; CACHE=<dir> keeps each built level as <id>.json, and --write takes the cached ones
  // for levels not built in this run (so one slow level can be rebuilt alone)
  const only = arg('--only') ? arg('--only').split(',').map(Number) : null, cache = process.env.CACHE;
  const fromCache = process.argv.includes('--from-cache');
  const out = [];
  for (const cfg of CFG) {
    const file = cache && path.join(cache, cfg.id + '.json');
    if (fromCache && file && fs.existsSync(file)) { out.push(JSON.parse(fs.readFileSync(file, 'utf8'))); continue; }
    if (only && !only.includes(cfg.id)) { if (file && fs.existsSync(file)) out.push(JSON.parse(fs.readFileSync(file, 'utf8'))); continue; }
    const t = Date.now(), b = build(cfg);
    if (!b) { console.log(cfg.id, cfg.name, 'NO LEVEL in band'); process.exitCode = 1; continue; }
    const n = b.L.rows.join('').replace(/\./g, '').length;
    console.log(`${cfg.id} ${cfg.name} ${b.L.rows[0].length}x${b.L.rows.length} blocks ${n} cols ${CFG.columns(cfg.slots)} tiles ${b.tiles} slots ${cfg.slots} d ${b.d} seed ${b.seed} casual ${b.casual.toFixed(3)} solver ${b.states} states (${Date.now() - t} ms)`);
    if (file) { fs.mkdirSync(cache, { recursive: true }); fs.writeFileSync(file, JSON.stringify(b.L)); }
    out.push(b.L);
  }
  out.sort((a, b) => a.id - b.id);
  if (process.argv.includes('--write') && out.length !== CFG.length) console.log('not written: ' + out.length + ' of ' + CFG.length + ' levels');
  if (process.argv.includes('--write') && out.length === CFG.length) {
    const head = '// Pip Picnic levels (v4: column queue, tray parts, 4 Worlds): data only, made by tools/pippicnic-levels.js from\n' +
      '// the pictures in tools/pippicnic-art.js and tools/pippicnic-art2.js (our own art). rows: \'.\' empty, a letter a\n' +
      '// block; pal: letter -> [colour, name]; slots: active slots at the start; tray: 3-5 columns, front token first\n' +
      '// (logic/grid.js has the token marks); line: a winning list of column taps (Hint follows it while your taps do).\n' +
      '// tests/logic-pippicnic.test.js checks every level: exact counts, the solver and the line win, Hint wins, and\n' +
      '// the casual-bot win % in its band.\n';
    const body = head + '(function (root) {\n  \'use strict\';\n  var LEVELS = [\n' + out.map(fmt).join(',\n') + '\n  ];\n' +
      '  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS;\n  else root.PicnicLevels = LEVELS;\n})(typeof window !== \'undefined\' ? window : globalThis);\n';
    fs.writeFileSync(path.join(__dirname, '..', 'games/pippicnic/data/levels.js'), body);
    console.log('wrote games/pippicnic/data/levels.js');
  }
}

module.exports = { CFG, build, order, deal, split };