#!/usr/bin/env node
// Pip Picnic big boards (v1.280.0): build the 8 levels from tools/pippicnic-art.js. Dev-only, not shipped.
// For each level: split every colour into tiles (lo..hi ants), find a winning tap order by playing it out with the
// level's slots, deal that order round-robin into the tray columns (so tapping 1, 2, 3, 1, 2, 3 ... wins), mix in
// `noise` swaps for the harder levels, keep it only when a search still finds a win, and take the first seed whose
// casual-bot win % (300 games, seed 11, as the test measures it) sits inside the level's band.
// Run: node tools/pippicnic-levels.js [--write] [--only 4]   (--write rewrites games/pippicnic/data/levels.js)
'use strict';
const fs = require('fs');
const path = require('path');
const P = require('../games/pippicnic/logic/picnic.js');
const { PICS } = require('./pippicnic-art.js');

const CFG = [
  { id: 1, pic: 'icecream', name: 'Ice cream', slots: 3, cols: 2, lo: 14, hi: 34, band: [0.97, 1],
    tip: 'Tap a front tile. It takes a free slot and its ants eat that many blocks.' },
  { id: 2, pic: 'toadstool', name: 'Toadstool', slots: 3, cols: 2, lo: 14, hi: 34, first: 'w', band: [0.97, 1],
    tip: 'Cream is walled in. Its tile waits in the slot, then eats once Red opens a way.' },
  { id: 3, pic: 'cherries', name: 'Cherries', slots: 3, cols: 2, lo: 12, hi: 32, band: [0.97, 1],
    tip: 'Shine sits inside the cherries. Send a colour that can eat now.' },
  { id: 4, pic: 'melon', name: 'Melon', slots: 3, cols: 3, lo: 14, hi: 40, d0: 4, band: [0.65, 0.92],
    tip: 'Layers: rind, pith, flesh, seeds. A tile can eat some, then wait.' },
  { id: 5, pic: 'bigtoadstool', name: 'Big toadstool', slots: 3, cols: 3, lo: 16, hi: 44, d0: 12, band: [0.45, 0.72],
    tip: 'Look down each column. Waiting tiles fill the slots fast.' },
  { id: 6, pic: 'cupcake', name: 'Cupcake', slots: 3, cols: 3, lo: 18, hi: 60, d0: 6, band: [0.45, 0.72],
    tip: 'A big tile may eat what it can reach, then wait for the rest.' },
  { id: 7, pic: 'donut', name: 'Donut', slots: 4, cols: 3, lo: 20, hi: 60, d0: 6, band: [0.35, 0.6],
    tip: 'The jam sits in the hole. Open the dough first.' },
  { id: 8, pic: 'basket', name: 'Basket', slots: 4, cols: 3, lo: 16, hi: 60, d0: 6, band: [0.3, 0.55],
    tip: 'Many small tiles. Keep a slot free for the colour you need next.' }
];

function counts(rows) { const n = {}; rows.join('').split('').forEach((c) => { if (c !== '.') n[c] = (n[c] || 0) + 1; }); return n; }

// A winning order of tiles, played out with real slots. null when the walk jams.
function order(rows, cap, lo, hi, r, pw, first) {
  const L = { rows, slots: cap, cols: [[]] }, rem = counts(rows), out = [];
  let s = P.newGame(L), lead = first;
  const pickN = (n) => (n <= hi ? n : Math.max(lo, Math.min(hi, n - lo, Math.round(lo + r() * (hi - lo)))));
  while (Object.keys(rem).some((c) => rem[c] > 0)) {
    if (s.slots.length >= cap) return null;
    const d = P.walk(s), left = Object.keys(rem).filter((c) => rem[c] > 0);
    const open = left.filter((c) => P.nearest(s, c, d) >= 0);
    let pool = open;
    if (!open.length || (s.slots.length < cap - 1 && r() < pw)) pool = s.slots.length < cap - 1 || !open.length ? left : open;
    if (!pool.length) return null;
    if (lead) { pool = [lead]; lead = null; }
    let tot = 0; pool.forEach((c) => { tot += rem[c]; });
    let x = r() * tot, c = pool[0];
    for (const k of pool) { x -= rem[k]; if (x <= 0) { c = k; break; } }
    const n = pickN(rem[c]);
    rem[c] -= n; out.push(c + n);
    s = P.clone(s); s.slots.push({ c, n, id: s.next++ }); P.settle(s);
  }
  return P.won(s) || (s.slots.length === 0 && s.left === 0) ? out : null;
}

// Win search with a budget: true, false, or null (gave up).
function solvable(L, budget) {
  const memo = new Set(); let left = budget;
  const key = (s) => s.cells.join('') + '|' + s.at.join(',') + '|' + s.slots.map((t) => t.c + t.n).sort().join(',');
  function go(s) {
    if (P.won(s)) return true;
    const k = key(s); if (memo.has(k)) return false;
    if (--left < 0) throw 0;
    memo.add(k);
    for (const m of P.canPick(s)) if (go(P.pick(s, m).state)) return true;
    return false;
  }
  try { return go(P.start(L)); } catch (e) { if (e === 0) return null; throw e; }
}

// Harder step by step: d raises how often the winning order places a walled-in tile early (pw) and how many
// swaps mix the tray (noise). The first (d, seed) whose casual win % sits in the band is the level.
function build(cfg, tries) {
  const art = PICS[cfg.pic]();
  for (let d = cfg.d0 || 0; d <= 40; d++) {
    const pw = Math.min(0.85, 0.12 + 0.03 * d);
    for (let seed = 1; seed <= (tries || (cfg.first ? 60 : 3)); seed++) {
      const r = P.rng(seed * 7919 + cfg.id * 31 + d);
      const seq = order(art.rows, cfg.slots, cfg.lo, cfg.hi, r, pw, cfg.first);
      if (!seq) continue;
      // deal: tile j goes to column col[j], in runs (longer as d grows), so tapping col[0], col[1], ... replays the
      // winning order, but the front tiles show colours from further along it
      const cols = []; for (let c = 0; c < cfg.cols; c++) cols.push([]);
      let c0 = -1, run = 0;
      seq.forEach((t) => {
        if (run <= 0) { c0 = d ? Math.floor(r() * cfg.cols) : (c0 + 1) % cfg.cols; run = d ? 1 + Math.floor(r() * (1 + d / 2)) : 1; }
        cols[c0].push(t); run--;
      });
      if (cols.some((c) => !c.length)) continue;
      const L = { id: cfg.id, name: cfg.name, slots: cfg.slots, tip: cfg.tip, pal: art.pal, rows: art.rows, cols };
      if (P.check(L).length) continue;
      // first: the front of column 1 is this colour, walled in at the start, and the next tap opens it mid-run
      if (cfg.first) {
        const a = P.pick(P.start(L), 0), b = a.ok && !a.log.length && P.pick(a.state, 1);
        if (!b || !b.log.some((e) => e.id === a.tile.id)) continue;
      }
      const c = P.winRate(L, 'casual', 300, 11);
      const m = cfg.band[1] - cfg.band[0] > 0.1 ? 0.03 : 0;
      if (process.env.V) console.error('  d', d, 'seed', seed, 'casual', c.toFixed(3), 'tiles', seq.length);
      if (c >= cfg.band[0] + m && c <= cfg.band[1] - m) return { L, seed, d, casual: c, tiles: seq.length };
      if (c < cfg.band[0]) break;
    }
  }
  return null;
}

function fmt(L) {
  const q = (x) => "'" + x + "'";
  const pal = Object.keys(L.pal).map((k) => k + ': [' + q(L.pal[k][0]) + ', ' + q(L.pal[k][1]) + ']').join(', ');
  return '    { id: ' + L.id + ', name: ' + q(L.name) + ', slots: ' + L.slots + ',\n      tip: ' + q(L.tip) + ',\n      pal: { ' + pal + ' },\n' +
    '      rows: [\n' + L.rows.map((r) => '        ' + q(r)).join(',\n') + '\n      ],\n      cols: [\n' +
    L.cols.map((c) => '        [' + c.map(q).join(', ') + ']').join(',\n') + '\n      ] }';
}

if (require.main === module) {
  const only = process.argv.includes('--only') ? +process.argv[process.argv.indexOf('--only') + 1] : 0;
  const out = [];
  for (const cfg of CFG) {
    if (only && cfg.id !== only) continue;
    const t = Date.now(), b = build(cfg);
    if (!b) { console.log(cfg.id, cfg.name, 'NO LEVEL in band'); process.exitCode = 1; continue; }
    const n = b.L.rows.join('').replace(/\./g, '').length;
    console.log(`${cfg.id} ${cfg.name} ${b.L.rows[0].length}x${b.L.rows.length} blocks ${n} tiles ${b.tiles} d ${b.d} seed ${b.seed} casual ${b.casual.toFixed(3)} (${Date.now() - t} ms)`);
    out.push(b.L);
  }
  if (process.argv.includes('--write') && !only && out.length === CFG.length) {
    const head = '// Pip Picnic levels (v2, big boards since v1.280.0): data only, made by tools/pippicnic-levels.js from the\n' +
      '// pictures in tools/pippicnic-art.js (our own art). rows: \'.\' empty, a letter a block; pal: letter -> [colour, name];\n' +
      '// slots: active slots; cols: the tray, each column front first, a tile = letter + ants. Tapping the columns in\n' +
      '// turn (1, 2, 3, 1, ...) wins levels 1-3. tests/logic-pippicnic.test.js checks every level: exact counts,\n' +
      '// solvable, and the casual-bot win % in its band (tools/pippicnic-sim.js prints the table).\n';
    const body = head + '(function (root) {\n  \'use strict\';\n  var LEVELS = [\n' + out.map(fmt).join(',\n') + '\n  ];\n' +
      '  if (typeof module !== \'undefined\' && module.exports) module.exports = LEVELS;\n  else root.PicnicLevels = LEVELS;\n})(typeof window !== \'undefined\' ? window : globalThis);\n';
    fs.writeFileSync(path.join(__dirname, '..', 'games/pippicnic/data/levels.js'), body);
    console.log('wrote games/pippicnic/data/levels.js');
  }
}

module.exports = { CFG, build, order, solvable };
