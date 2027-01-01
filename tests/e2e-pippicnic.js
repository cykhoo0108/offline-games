// Browser test for Pip Picnic (v4: column queue, tray parts, Worlds). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pippicnic.js [outDir]
// At 390x664, 360x640, 320x568, 375x667, 390x844 and iPad 820x1180: no sideways scroll, the whole queue tray on
// the first screen, front tiles 44 px or more, one face-up front per column with ant counts, at most 2 look-ahead
// tiles per column and a "+N" hidden count, light/dark theme, no text under 12 px; the board uses the freed tray
// space. Level 1 by taps to a clear (win card, 3 stars, Stats, save v3); queue promotion and dead look-ahead;
// ants walk 3-8 s at 1x, 2x halves it, tile-coloured bodies and a carried pixel; taps while ants walk act at once; a
// jam (Slots are full, Retry); Hint marks a front and a clear with it gives 2 stars; reload keeps the taps; every
// tray part on its first level (ice 8, lock 14, linked pair 16, extra slot 20); an old-tray v3 save keeps its
// clears; the Worlds screen and unlock; old v2 / v1 saves; reduced motion: all 24 levels clear; slot progress;
// the menu card; offline; no outside requests.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const P = require('../games/pippicnic/logic/picnic.js');
const G = require('../games/pippicnic/logic/grid.js');
const LEVELS = require('../games/pippicnic/data/levels.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pippicnic');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pippicnic/';
const KEY = 'og.pippicnic.v3';
const ALL = {}; LEVELS.forEach((L) => { ALL[L.id] = true; });

// The shortest tap list (up to 6) from the start that jams.
function jamCase(L) {
  let front = [{ s: P.start(L), m: [] }];
  for (let d = 0; d < 6; d++) {
    const nxt = [];
    for (const f of front) for (const k of P.canPick(f.s)) { const r = P.pick(f.s, k); if (P.lost(r.state)) return f.m.concat([k]); nxt.push({ s: r.state, m: f.m.concat([k]) }); }
    front = nxt.slice(0, 3000);
  }
  return null;
}

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  let server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  async function newPage(w, h, opts) {
    const context = await browser.newContext(Object.assign({ viewport: { width: w, height: h }, deviceScaleFactor: 2, hasTouch: true }, opts || {}));
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push(m.text()); });
    return { context, page };
  }
  const st = (page) => page.evaluate(() => ({ moves: PicnicUI.state().moves.slice(), mode: PicnicUI.mode(), lv: PicnicUI.level().id, cap: PicnicUI.state().cap,
    busy: PicnicUI.busy(), msg: document.getElementById('msg').textContent, slots: PicnicUI.state().slots.length }));
  const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const cell = (page, c) => page.locator(`#tray .gt[data-col="${c}"]`);
  const same = (page) => page.evaluate(() => JSON.stringify(PicnicUI.shown()) === JSON.stringify(PicnicUI.state().cells));
// Dark-mode contrast audit: every visible direct-text element on the current screen/panel, against the
// composited backgrounds behind it. Large text needs 3:1, other text 4.5:1. Returns the offenders.
const lowContrast = (page, label) => page.evaluate((label) => {
  function parse(s) {
    var m = /rgba?\(([^)]+)\)/.exec(s);
    if (m) { var p = m[1].split(/[,\s/]+/).filter(Boolean).map(Number); return { c: p.slice(0, 3), a: p.length > 3 ? p[3] : 1 }; }
    m = /color\(srgb\s+([\d.]+)\s+([\d.]+)\s+([\d.]+)(?:\s*\/\s*([\d.]+))?\)/.exec(s);
    if (m) return { c: [+m[1] * 255, +m[2] * 255, +m[3] * 255], a: m[4] == null ? 1 : +m[4] };
    return { c: [0, 0, 0], a: 0 };
  }
  function over(f, b) { var a = f.a + b.a * (1 - f.a); return { a: a, c: f.c.map(function (v, i) { return (v * f.a + b.c[i] * b.a * (1 - f.a)) / a; }) }; }
  function bg(el) {
    var layers = [];
    for (var n = el; n; n = n.parentElement) {
      var c = parse(getComputedStyle(n).backgroundColor);
      if (c.a > 0) { layers.push(c); if (c.a >= 0.999) break; }
    }
    var out = { c: [255, 255, 255], a: 1 };
    for (var i = layers.length - 1; i >= 0; i--) out = over(layers[i], out);
    return out;
  }
  function lum(c) { var v = c.map(function (x) { x /= 255; return x <= 0.03928 ? x / 12.92 : Math.pow((x + 0.055) / 1.055, 2.4); }); return 0.2126 * v[0] + 0.7152 * v[1] + 0.0722 * v[2]; }
  var bad = [];
  for (const el of document.querySelectorAll('body *')) {
    if (el.namespaceURI === 'http://www.w3.org/2000/svg' || !el.getClientRects().length) continue;
    var cs = getComputedStyle(el);
    if (cs.visibility === 'hidden' || cs.display === 'none' || +cs.opacity === 0) continue;
    if (![...el.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) continue;
    var r = el.getBoundingClientRect(); if (r.width < 1 || r.height < 1) continue;
    var back = bg(el), front = over(parse(cs.color), back), l1 = lum(front.c), l2 = lum(back.c);
    var ratio = (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    var px = parseFloat(cs.fontSize), large = px >= 24 || (px >= 18.66 && +cs.fontWeight >= 700), need = large ? 3 : 4.5;
    if (ratio < need) bad.push({ tag: el.tagName, id: el.id, cls: typeof el.className === 'string' ? el.className : '', text: el.textContent.trim().slice(0, 36), ratio: +ratio.toFixed(2), need: need });
  }
  return { label: label, bad: bad };
}, label);
  const idle = (page) => page.waitForFunction(() => !PicnicUI.busy(), null, { timeout: 15000 }).then(() => true, () => false);
  const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
  const setSave = (page, s) => page.evaluate((a) => localStorage.setItem(a[0], JSON.stringify(a[1])), [KEY, s]);
  const go = async (page, url) => { await page.goto(url || GAME); await page.waitForSelector('#tray .gt'); };
  const tapLine = (page, line) => page.evaluate((l) => { l.forEach((i) => PicnicUI.pick(i)); }, line);

  try {
    // ---- layout on 6 screens ----
    for (const [W, H] of [[390, 664], [360, 640], [320, 568], [375, 667], [390, 844], [820, 1180]]) {
      const tag = W + 'x' + H;
      const { context, page } = await newPage(W, H);
      await go(page);
      for (const id of [1, 13, 24]) {
        const L = LEVELS[id - 1], gr = G.parse(L.tray);
        await setSave(page, { done: ALL, stars: {}, cur: id, moves: [] });
        await go(page);
        const lay = await page.evaluate(() => {
          const r = (s) => document.querySelector(s).getBoundingClientRect(), tr = r('#tray');
          const tiles = [].slice.call(document.querySelectorAll('#tray .gt'));
          const look = [].map.call(document.querySelectorAll('#tray .qcol'), (c) => ({
              peeks: c.querySelectorAll('.qpeek').length,
              hidden: c.querySelector('.qleft') ? c.querySelector('.qleft').textContent : null }));
          const nums = [].map.call(document.querySelectorAll('#tray .gt'), (e) =>
            [].map.call(e.querySelectorAll('.num'), (n) => n.textContent.trim()));
          return { sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight, trayBottom: tr.bottom,
            boardH: r('#wrap').height, w: PicnicUI.level().rows[0].length + 2, h: PicnicUI.level().rows.length + 3.3,
            boardW: r('#wrap').width, cols: PicnicUI.level().tray.cols.length, fronts: tiles.length,
            perCol: [].map.call(document.querySelectorAll('#tray .qcol'), (e) => e.querySelectorAll('.gt').length),
            look, qbacks: document.querySelectorAll('#tray .qback').length,
            hidden: [].filter.call(document.querySelectorAll('#tray [data-c]'), (e) => !e.classList.contains('gt')).length,
            tw: Math.min.apply(null, tiles.map((e) => Math.min(e.offsetWidth, e.offsetHeight))),
            nums,
            only: document.documentElement.getAttribute('data-theme'),
            small: [].filter.call(document.querySelectorAll('.gt b, .qpeek .num, .tile .face b, .tile .st, .sec, .slot, .msg, .lv-name small, .qleft'),
              (e) => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 12).length };
        });
        check(lay.sw <= lay.iw, `${tag} L${id} no sideways scroll (${lay.sw} <= ${lay.iw})`);
        check(lay.trayBottom <= lay.ih + 1, `${tag} L${id} the whole queue tray is on the first screen (${Math.round(lay.trayBottom)} <= ${lay.ih})`);
        check(lay.fronts === lay.cols && lay.perCol.every((n) => n === 1), `${tag} L${id} one face-up front per column (${lay.fronts} fronts, ${lay.cols} columns)`);
        const expectPeeks = gr.cols.map((c) => Math.min(2, Math.max(0, c.length - 1)));
        const expectHidden = gr.cols.map((c) => Math.max(0, c.length - 3));
        check(lay.look.map((x) => x.peeks).join(',') === expectPeeks.join(','), `${tag} L${id} each column shows at most 2 look-ahead tiles (${lay.look.map((x) => x.peeks).join(',')})`);
        check(lay.look.map((x) => x.hidden).join(',') === expectHidden.map((n) => n ? '+' + n : '').join(','),
          `${tag} L${id} the rest is hidden behind +N (${lay.look.map((x) => x.hidden).join(',')})`);
        check(lay.qbacks === 0 && lay.hidden === 0, `${tag} L${id} no card backs and no hidden colour/number in the DOM`);
        check(lay.tw >= 44, `${tag} L${id} front tiles ${lay.tw} px (>= 44, ${lay.cols} columns)`);
        check(lay.nums.length === lay.cols && lay.nums.every((ns, c) => {
          const front = gr.cols[c][0];
          return ns.length === (front.x ? 0 : front.tiles.length) && ns.every((n) => /^\d+$/.test(n));
        }), `${tag} L${id} every face-up front shows its ant count (${JSON.stringify(lay.nums)})`);
        check(lay.only === 'light', `${tag} follows the app theme (Auto on a light system)`);
        check(lay.small === 0, `${tag} L${id} no text under 12 px (${lay.small})`);
        check(lay.boardH >= 100, `${tag} L${id} board is drawn (${Math.round(lay.boardH)} px tall)`);
        if (W === 375 && H === 667) {
          const cellPx = Math.floor(Math.min(lay.boardW / lay.w, lay.boardH / lay.h));
          // The old grid tray measured 4 px (L1) and 3 px (L13, L24) at this size, with rows below the fold.
          const oldPx = { 1: 4, 13: 3, 24: 3 }[id];
          check(cellPx > oldPx, `375x667 L${id} board uses the freed tray space (${cellPx} px per food block, was ${oldPx})`);
        }
        await shot(page, `l${id}-${tag}`);
      }
      await context.close();
    }

    // ---- level 1 to a clear; only the front of a column is a button ----
    {
      const { context, page } = await newPage(390, 844);
      await go(page);
      const L = LEVELS[0];
      check(await page.locator('#tray .gt').count() === L.tray.cols.length, 'L1: one front per column');
      await cell(page, L.line[0]).click();
      check((await st(page)).moves.length === 1, 'L1: the front takes the tap');
      await cell(page, L.line[1]).click();
      check((await st(page)).moves.length === 2, 'L1: two fast taps both land');
      check(/^\d+/.test((await page.textContent('#slots .tile .face b')).trim()), 'L1: the tile in a slot counts its ants');
      await idle(page);
      check(await same(page), 'L1: after the run the shown board equals the rules');
      await tapLine(page, L.line.slice(2));
      await idle(page);
      const s = await st(page), sv = await saved(page);
      check(s.mode === 'won' && await page.isVisible('#panel') && /cleared/.test(await page.textContent('#pn-title')), 'L1: cleared, win card');
      check(/\u2605\u2605\u2605/.test(await page.textContent('#pn-title')), 'L1: no hints, 3 stars');
      check(sv && sv.done[1] && sv.stars[1] === 3, 'L1: save v3 has the clear and 3 stars');
      const stat = await page.evaluate(() => window.Stats && Stats.get && Stats.get('pippicnic') && Stats.summary ? Stats.summary('pippicnic') : null);
      check(stat === null || stat.played >= 1, 'L1: Stats recorded the clear');
      await shot(page, 'l1-won');
      // queue promotion: tapping a front reveals the next card of the same column; look-ahead is not a button
      await page.evaluate(() => PicnicUI.start(1));
      const c = L.tray.cols.findIndex((x) => x.split(' ').length > 1);
      const before = await page.evaluate((k) => PicnicUI.state().g[k], c);
      const nextNum = await page.evaluate((k) => {
        const q = document.querySelector(`#tray .qcol[data-qcol="${k}"] .qpeek`);
        return q ? q.querySelector('.num').textContent : null;
      }, c);
      await cell(page, c).click();
      check(await page.evaluate((k) => PicnicUI.state().g[k], c) === before + 1, `L1: column ${c} promotes its next card at once`);
      check(await cell(page, c).getAttribute('data-c') !== null, 'L1: the promoted front shows its colour');
      if (nextNum !== null) check((await cell(page, c).locator('.num').first().textContent()).trim() === nextNum, 'L1: the promoted front keeps its ant count');
      const moves = (await st(page)).moves.length;
      if (await page.locator('#tray .qpeek').count()) await page.locator('#tray .qpeek').first().click({ force: true });
      check((await st(page)).moves.length === moves, 'L1: a look-ahead tile is not a tap target');
      // Hint: marks an open front; a clear with a hint gives 2 stars
      await page.evaluate(() => PicnicUI.start(2));
      await page.click('#hint');
      const h = await page.evaluate(() => { const e = document.querySelector('#tray .gt.hinted'); return e ? { open: e.classList.contains('open'), c: +e.dataset.col } : null; });
      check(h && h.open && h.c === LEVELS[1].line[0], 'L2: Hint rings the front of the win line');
      await tapLine(page, LEVELS[1].line);
      await idle(page);
      check((await saved(page)).stars[2] === 2, 'L2: a clear with one hint gives 2 stars');
      // reload keeps the taps
      await page.evaluate(() => PicnicUI.start(3));
      await tapLine(page, LEVELS[2].line.slice(0, 3)); await idle(page);
      await page.reload(); await page.waitForSelector('#tray .gt');
      const r = await st(page);
      check(r.lv === 3 && r.moves.join() === LEVELS[2].line.slice(0, 3).join(), 'reload keeps the level and its taps');
      // 1x / 2x ant speed: the button toggles, saves with the game and survives a reload
      check((await page.locator('#speed').textContent()).trim() === '1\u00d7', 'speed: a fresh game starts at 1x');
      await page.click('#speed');
      check((await saved(page)).speed === 2, 'speed: 2x is saved with the game');
      await page.reload(); await page.waitForSelector('#tray .gt');
      check((await page.locator('#speed').textContent()).trim() === '2\u00d7' && await page.evaluate(() => PicnicUI.speed()) === 2,
        'speed: 2x is still on after a reload');
      await page.evaluate(() => PicnicUI.setSpeed(1));
      await context.close();
    }

    // ---- ant pace, tile-matched colour and the carried pixel ----
    {
      const { context, page } = await newPage(390, 844);
      await go(page);
      await page.evaluate(() => {
        window.__ants = [];
        const O = window.PicnicFx.Ants;
        window.PicnicFx.Ants = function () {
          const a = new (Function.prototype.bind.apply(O, [null].concat([].slice.call(arguments))))();
          window.__ants.push(a);
          return a;
        };
        window.PicnicFx.Ants.prototype = O.prototype;
      });
      const first = await page.evaluate(() => PicnicUI.level().line[0]);
      await page.evaluate((k) => PicnicUI.pick(k), first);
      await page.waitForFunction(() => window.__ants.length > 0 && window.__ants[0].list.length > 0);
      const trips = await page.evaluate(() => window.__ants[0].list.map((a) => ({ trip: a.back - a.start,
        body: a.body, colour: PicnicUI.level().pal[a.e.c][0] })));
      check(trips.length >= 5 && trips.every((a) => a.trip >= 2.9 && a.trip <= 8.1),
        `ant pace: every trip is 3-8 s at 1x (${trips.length} ants, ${Math.min(...trips.map((a) => a.trip)).toFixed(2)}-${Math.max(...trips.map((a) => a.trip)).toFixed(2)} s)`);
      check(trips.every((a) => a.body === a.colour), 'ant colour: every ant body uses its tile colour');
      // Wait until a carrier is on its way home, then sample the body and the pixel in its jaws from the canvas.
      await page.waitForFunction(() => {
        const a = window.__ants[0];
        return a && a.list.some((x) => a.t > x.arrive + 0.32 + 0.15 && a.t < x.back - 0.3);
      }, null, { timeout: 15000 });
      const seen = await page.evaluate(() => {
        const ants = window.__ants[0], canvas = document.getElementById('board'), ctx = canvas.getContext('2d');
        const rect = canvas.getBoundingClientRect(), sx = canvas.width / rect.width, sy = canvas.height / rect.height;
        const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
        const px = (x, y) => {
          if (x < 0 || y < 0 || x >= rect.width || y >= rect.height) return null;
          const d = ctx.getImageData(Math.floor(x * sx), Math.floor(y * sy), 1, 1).data;
          return [d[0], d[1], d[2]];
        };
        const near = (p, h) => { if (!p) return false; const c = rgb(h); return Math.max(Math.abs(p[0] - c[0]), Math.abs(p[1] - c[1]), Math.abs(p[2] - c[2])) <= 4; };
        const hit = (x, y, h) => { for (let dy = -4; dy <= 4; dy++) for (let dx = -4; dx <= 4; dx++) if (near(px(x + dx, y + dy), h)) return true; return false; };
        let checked = 0, body = 0, carry = 0, size = 0;
        for (const a of ants.list) {
          if (!(ants.t > a.arrive + 0.32 + 0.15 && ants.t < a.back - 0.3)) continue;
          const pose = ants.pose(a); if (!pose.carry) continue;
          checked++;
          if (hit(pose.x, pose.y, pose.body)) body++;
          const cs = PicnicArt.carrySize(pose.r), d = pose.r * 0.9 + cs / 2;
          if (hit(pose.x + Math.cos(pose.ang) * d, pose.y + Math.sin(pose.ang) * d, pose.carry)) carry++;
          if (cs >= 6 && cs >= pose.r) size++;
        }
        return { checked, body, carry, size };
      });
      check(seen.checked > 0 && seen.body > 0, `ant colour: the walking ant is painted its tile colour on the canvas (${JSON.stringify(seen)})`);
      check(seen.carry > 0, `ant carry: a returning ant holds its tile's pixel in its jaws on the canvas (${JSON.stringify(seen)})`);
      check(seen.size === seen.checked, `ant carry: the carried pixel is at least 6 px (${JSON.stringify(seen)})`);
      await page.evaluate(() => {
        PicnicUI.setSpeed(2); PicnicUI.start(1); window.__ants.length = 0;
        PicnicUI.pick(PicnicUI.level().line[0]);
      });
      const fast = await page.evaluate(() => window.__ants[0] ? window.__ants[0].list.map((x) => (x.back - x.start) / window.__ants[0].speed) : []);
      check(fast.length > 0 && fast.every((t) => t >= 1.45 && t <= 4.05), `ant pace: 2x halves the same trips (${fast.slice(0, 5).map((t) => t.toFixed(2)).join(', ')} s)`);
      await context.close();
    }
    {
      const { context, page } = await newPage(360, 640, { reducedMotion: 'reduce' });
      const id = 6, jam = jamCase(LEVELS[id - 1]);
      await go(page);
      await setSave(page, { done: ALL, stars: {}, cur: id, moves: [] }); await go(page);
      await tapLine(page, jam); await idle(page);
      check((await st(page)).mode === 'stuck' && /Slots are full/.test(await page.textContent('#pn-title')), `L${id}: a jam shows Slots are full`);
      await shot(page, 'stuck-360');
      await page.click('#pn-again');
      check((await st(page)).moves.length === 0 && (await st(page)).mode === 'play', 'Retry from the card starts again');
      const controls = await page.evaluate(() => [].map.call(document.querySelectorAll('button'), (e) => e.textContent).join(' '));
      check(!/undo/i.test(controls), 'no Undo control');
      await context.close();
    }

    // ---- tray parts, each on its first level ----
    {
      const { context, page } = await newPage(390, 844, { reducedMotion: 'reduce' });
      await go(page);
      const at = async (id) => { await setSave(page, { done: ALL, stars: {}, cur: id, moves: [] }); await go(page); return LEVELS[id - 1]; };
      let L = await at(8);
      check(await page.locator('#tray .gt.ice').count() === 2, 'L8 ice: both frozen cards are on fronts at the start');
      const frozen = await page.evaluate(() => Picnic.status(PicnicUI.state()).indexOf('frozen'));
      check(frozen >= 0, 'L8 ice: a front is frozen');
      await cell(page, frozen).click({ force: true });
      check(/Frozen/.test((await st(page)).msg), 'L8 ice: a frozen front is refused: Frozen');
      await tapLine(page, L.line.slice(0, 2));
      check(await page.evaluate(() => Picnic.status(PicnicUI.state()).indexOf('frozen') < 0), 'L8 ice: two tiles taken melt it');
      L = await at(14);
      const gr14 = G.parse(L.tray), lockCol = gr14.cards.find((c) => c && c.lock).col;
      check(await page.locator('#tray .gt .mk.lock').count() === 1, 'L14 lock: the lock is on a front');
      await cell(page, lockCol).click({ force: true });
      check(/Locked/.test((await st(page)).msg), 'L14: a locked front is refused: Locked');
      const keyTap = L.line.findIndex((c, j) => { const s = P.replay(L, L.line.slice(0, j + 1)); return G.keyGone(gr14, s.g, 1); });
      await tapLine(page, L.line.slice(0, keyTap + 1));
      check(await page.evaluate((c) => Picnic.status(PicnicUI.state())[c] === 'open', lockCol), 'L14: the lock opens once its key card has left its column');
      L = await at(16);
      const gr16 = G.parse(L.tray), pairCol = gr16.cards.find((c) => c && c.tiles.length > 1).col;
      const pairStep = L.line.findIndex((c, j) => { const s = P.replay(L, L.line.slice(0, j)); const t = P.tileAt(s, pairCol); return t && t.tiles.length > 1; });
      await tapLine(page, L.line.slice(0, pairStep));
      check(await page.locator('#tray .gt.pair').count() >= 1 && await page.locator('#tray .gt.pair .chain').count() === await page.locator('#tray .gt.pair').count(), 'L16 linked pair: one double card with a chain');
      const before = (await st(page)).moves.length, used0 = await page.evaluate(() => PicnicUI.state().next);
      await page.evaluate((i) => PicnicUI.pick(i), pairCol);
      check((await st(page)).moves.length === before + 1 && await page.evaluate(() => PicnicUI.state().next) === used0 + 2, 'L16: one tap places both linked tiles');
      L = await at(20);
      check(await page.locator('#slots .slot.locked').count() === 1, 'L20 extra slot: a locked spare slot shows by the slots');
      const gr20 = G.parse(L.tray), xCol = gr20.cards.find((c) => c && c.x).col;
      const xStep = L.line.findIndex((c, j) => { const s = P.replay(L, L.line.slice(0, j)); return P.tileAt(s, xCol) && P.tileAt(s, xCol).x; });
      await tapLine(page, L.line.slice(0, xStep));
      const cap0 = (await st(page)).cap;
      await page.evaluate((i) => PicnicUI.pick(i), xCol);
      check((await st(page)).cap === cap0 + 1 && await page.locator('#slots .slot.locked').count() === 0, `L20: the blanket opens one more slot (${cap0} -> ${cap0 + 1})`);
      await shot(page, 'l20-extra');
      await context.close();
    }

    // ---- per-slot progress mark ----
    {
      const { context, page } = await newPage(390, 844, { reducedMotion: 'reduce' });
      await go(page);
      await setSave(page, { done: ALL, stars: {}, cur: 1, moves: [] }); await go(page);
      await tapLine(page, LEVELS[0].line.slice(0, 8));
      const prog = await page.evaluate(() => {
        const e = [].find.call(document.querySelectorAll('#slots .tile'), (x) => +x.dataset.total > +x.dataset.left);
        return e ? { total: +e.dataset.total, left: +e.dataset.left, width: e.querySelector('.prog i').style.width, aria: e.getAttribute('aria-label') } : null;
      });
      check(prog && prog.total > prog.left && parseFloat(prog.width) > 0 && /blocks eaten/.test(prog.aria),
        `slot progress: a big tile shows how far along it is (${prog && prog.left}/${prog && prog.total}, bar ${prog && prog.width})`);
      await context.close();
    }

    // ---- Retry confirm: button and R key, with the exact state kept on cancel ----
    {
      const { context, page } = await newPage(390, 844, { reducedMotion: 'reduce' });
      await go(page);
      let dlg = 0;
      const dismiss = (d) => { dlg++; d.dismiss(); };
      page.on('dialog', dismiss);
      await page.click('#retry');
      check(dlg === 0, 'Retry on a fresh level does not ask');
      await page.evaluate(() => PicnicUI.pick(PicnicUI.level().line[0]));
      const before = await page.evaluate(() => JSON.stringify(PicnicUI.state()));
      await page.click('#retry');
      check(dlg === 1 && await page.evaluate(() => JSON.stringify(PicnicUI.state())) === before, 'Retry cancel keeps the level state exactly');
      page.removeListener('dialog', dismiss);
      const accept = (d) => { dlg++; d.accept(); };
      page.once('dialog', accept);
      await page.click('#retry');
      check((await st(page)).moves.length === 0 && (await st(page)).mode === 'play', 'Retry confirm starts the level again');
      await page.evaluate(() => PicnicUI.pick(PicnicUI.level().line[0]));
      page.once('dialog', (d) => { dlg++; d.dismiss(); });
      await page.keyboard.press('r');
      check(dlg === 3 && (await st(page)).moves.length === 1, 'R key asks too, and cancel keeps the taps');
      await page.evaluate(() => PicnicUI.start(1));
      await tapLine(page, LEVELS[0].line); await idle(page);
      page.once('dialog', (d) => { dlg++; d.dismiss(); });
      await page.click('#retry');
      check(dlg === 3 && (await st(page)).moves.length === 0, 'Retry on a finished level does not ask');
      const jam = jamCase(LEVELS[5]);
      await page.evaluate(() => PicnicUI.start(6));
      await tapLine(page, jam); await idle(page);
      page.once('dialog', (d) => { dlg++; d.dismiss(); });
      await page.click('#retry');
      check(dlg === 3 && (await st(page)).moves.length === 0, 'Retry on a lost (stuck) level does not ask');
      await context.close();
    }

    // ---- screen readers: board, tray tab order and slot progress ----
    {
      const { context, page } = await newPage(390, 844, { reducedMotion: 'reduce' });
      await go(page);
      const tray = await page.evaluate(() => {
        const fs = [...document.querySelectorAll('#tray .gt')], open = Picnic.status(PicnicUI.state()).filter((s) => s === 'open').length;
        return { fronts: fs.length, open, tabs: fs.filter((e) => e.tabIndex === 0).length,
          labels: fs.map((e) => e.getAttribute('aria-label')),
          peeks: [...document.querySelectorAll('#tray .qpeek')].map((e) => ({ label: e.getAttribute('aria-label'),
            button: e.tagName === 'BUTTON', nums: [...e.querySelectorAll('.num')].map((n) => n.textContent.trim()) })),
          hidden: [...document.querySelectorAll('#tray .qleft')].map((e) => e.textContent) };
      });
      check(tray.tabs === tray.open, `screen readers: only usable fronts are tab stops (${tray.tabs} of ${tray.fronts})`);
      check(tray.labels.every((s) => /\d+ ants/.test(s) && /column \d+, (\d+ cards? behind|no cards behind)/.test(s)),
        'screen readers: each front names its ant count, column and cards behind');
      check(tray.labels.some((s) => /Pink tile, \d+ ants/.test(s)), 'screen readers: front names include colour and ants');
      check(tray.peeks.length > 0 && tray.peeks.every((p) => !p.button && p.nums.length > 0 && p.nums.every((n) => /^\d+$/.test(n)) && (/ants/.test(p.label) || /blanket/.test(p.label))),
        'screen readers: look-ahead tiles are not buttons and name their ant counts');
      check(tray.hidden.every((s) => /^\+\d+$/.test(s)), 'screen readers: hidden tiles are only a +N count');
      const board0 = await page.textContent('#board-live');
      await tapLine(page, LEVELS[0].line.slice(0, 8));
      const board1 = await page.textContent('#board-live'), slot = await page.textContent('#slot-live');
      check(board0 !== board1 && /^\d+ of \d+ blocks left\.$/.test(board1.trim()), `screen readers: the board announces blocks left after a tap (${board1})`);
      check(/blocks eaten/.test(slot), 'screen readers: slot progress is announced');
      check(await page.locator('#slots [role="progressbar"]').count() >= 1, 'screen readers: slots expose progressbar values');
      await setSave(page, { done: ALL, stars: {}, cur: 8, moves: [] }); await go(page);
      const frozen = await page.evaluate(() => [...document.querySelectorAll('#tray .gt.frozen')].map((e) => e.tabIndex));
      check(frozen.length > 0 && frozen.every((n) => n === -1), 'screen readers: frozen fronts are not tab stops');
      await context.close();
    }

    // ---- #slot-live follows the drawn slots during the ant animation ----
    {
      const { context, page } = await newPage(390, 844);
      await go(page);
      await cell(page, LEVELS[0].line[0]).click();
      await page.waitForFunction(() => PicnicUI.busy(), null, { timeout: 5000 });
      const drawn = await page.evaluate(() => ({ tiles: document.querySelectorAll('#slots .tile').length,
        live: document.getElementById('slot-live').textContent }));
      check(drawn.tiles > 0 && !/No tiles/.test(drawn.live), `slot live follows the drawn slots while ants eat (${JSON.stringify(drawn)})`);
      // Fast taps overfill the row: the live region must use the same filtered list as the drawn slots.
      await tapLine(page, LEVELS[0].line.slice(0, 10));
      await page.waitForTimeout(200);
      const filtered = await page.evaluate(() => ({ tiles: document.querySelectorAll('#slots .tile').length,
        cap: PicnicUI.state().cap, phrases: (document.getElementById('slot-live').textContent.match(/ants left/g) || []).length,
        live: document.getElementById('slot-live').textContent }));
      check(filtered.tiles <= filtered.cap && filtered.phrases === filtered.tiles,
        `slot live matches the filtered row (${JSON.stringify(filtered)})`);
      await idle(page);
      await context.close();
    }

    // ---- dark mode follows js/theme.js ----
    {
      const { context, page } = await newPage(390, 844, { colorScheme: 'dark', reducedMotion: 'reduce' });
      await go(page);
      const dark = await page.evaluate(() => ({ theme: document.documentElement.getAttribute('data-theme'),
        bg: getComputedStyle(document.body).backgroundColor, fg: getComputedStyle(document.body).color,
        msg: getComputedStyle(document.querySelector('.msg')).color }));
      check(dark.theme === 'dark' && dark.bg === 'rgb(18, 18, 18)' && dark.fg === 'rgb(237, 237, 232)',
        `dark mode: Auto follows a dark system (${JSON.stringify(dark)})`);
      check(dark.msg !== dark.bg, 'dark mode: message text stays visible');
      const px = () => page.evaluate(() => { const c = document.getElementById('board'), d = c.getContext('2d').getImageData(2, 2, 1, 1).data; return [d[0], d[1], d[2]]; });
      const darkPx = await px();
      await page.evaluate(() => Theme.set('light'));
      await page.waitForTimeout(100);
      const lightPx = await px();
      check(lightPx[0] > darkPx[0] + 40, `dark mode: the cloth redraws with the theme (${darkPx} -> ${lightPx})`);
      await page.evaluate(() => Theme.set('dark'));
      await shot(page, 'dark-390');
      // Every screen and panel, not just the main page: Worlds cards, a World's levels, How to, win and stuck.
      const audits = [await lowContrast(page, 'play')];
      await page.click('#b-worlds');
      audits.push(await lowContrast(page, 'World levels'));
      await page.click('#wd-back');
      audits.push(await lowContrast(page, 'Worlds cards'));
      await page.click('.wd-card[data-world="1"]');
      audits.push(await lowContrast(page, 'World levels again'));
      await page.click('#wd-close');
      await page.evaluate(() => { document.getElementById('howto').open = true; });
      audits.push(await lowContrast(page, 'How to play'));
      await setSave(page, { done: ALL, stars: {}, cur: 1, moves: [] }); await go(page);
      await tapLine(page, LEVELS[0].line); await idle(page);
      await page.evaluate(() => { const t = document.querySelector('.ln-toast'); if (t) t.hidden = true; });
      audits.push(await lowContrast(page, 'win panel'));
      const jam = jamCase(LEVELS[5]);
      await setSave(page, { done: ALL, stars: {}, cur: 6, moves: [] }); await go(page);
      await tapLine(page, jam); await idle(page);
      audits.push(await lowContrast(page, 'stuck panel'));
      const low = audits.filter((a) => a.bad.length);
      check(low.length === 0, 'dark mode: contrast on play, Worlds, levels, How to, win and stuck panels' +
        (low.length ? ': ' + JSON.stringify(low) : ''));
      await context.close();
    }

    // ---- random and daily modes ----
    {
      const { context, page } = await newPage(390, 844, { reducedMotion: 'reduce' });
      await go(page);
      await page.evaluate(() => localStorage.setItem('og.mygames.v1', JSON.stringify({ ids: ['pippicnic'], seen: [] })));
      await page.goto(BASE + '#categories');
      await page.waitForSelector('a.card[data-game="pippicnic"]');
      check(await page.locator('a.card[data-game="pippicnic"] .cv-day').count() === 1, 'menu: the daily mark is shown before today\'s daily is won');
      await go(page);
      await page.click('#random');
      const r1 = await page.evaluate(() => ({ gen: PicnicUI.level().gen, valid: Picnic.check(PicnicUI.level()).length === 0,
        line: Picnic.won(Picnic.replay(PicnicUI.level(), PicnicUI.level().line)), solved: Picnic.solve(PicnicUI.level(), 20000).wins }));
      check(r1.gen.kind === 'random' && r1.valid && r1.line && r1.solved === 1, 'Random deals a valid, winnable level checked by the solver');
      await page.click('#random');
      const seed2 = await page.evaluate(() => PicnicUI.level().gen.seed);
      check(seed2 !== r1.gen.seed, 'Random deals a new seed each time');
      const randomLine = await page.evaluate(() => PicnicUI.level().line);
      await tapLine(page, randomLine); await idle(page);
      check(await page.evaluate(() => Stats.summary('pippicnic').played >= 1), 'a Random win is recorded in Stats');
      check(await page.textContent('#pn-title') === 'Random cleared!', 'a Random win has no empty star line');
      const daily = await page.evaluate(() => { const d = new Date(); return { seed: PicnicGenerate.dailySeed(d), date: PicnicGenerate.dateKey(d),
        line: PicnicGenerate.daily(d, PicnicLevels).line }; });
      await page.click('#daily');
      const du = await page.evaluate(() => ({ gen: PicnicUI.level().gen, line: PicnicUI.level().line,
        world: document.querySelector('#lv-world').textContent, mode: document.querySelector('#lv-mode').hidden }));
      check(du.gen.kind === 'daily' && du.gen.seed === daily.seed && du.gen.date === daily.date && du.line.join() === daily.line.join(),
        'Daily uses the date seed and the same deal as the generator (' + daily.date + ')');
      check(du.world.includes('Daily') && du.mode, 'Daily labels the mode');
      check(await page.isVisible('#daily-tag'), 'Daily shows its tag');
      const two = await page.evaluate(() => PicnicUI.level().line.slice(0, 2));
      await tapLine(page, two);
      await page.reload(); await page.waitForSelector('#tray .gt');
      const back = await page.evaluate(() => ({ gen: PicnicUI.level().gen, moves: PicnicUI.state().moves.length, done: PicnicUI.save().done }));
      check(back.gen.kind === 'daily' && back.gen.seed === daily.seed && back.moves === 2, 'Daily keeps its seed and taps across a reload');
      check(Object.keys(back.done).length === 0, 'a daily does not mark campaign levels done');
      await page.goto(GAME + '?daily');
      await page.waitForSelector('#daily-tag:not([hidden])', { timeout: 10000 });
      check(await page.evaluate(() => PicnicUI.level().gen.kind === 'daily' && PicnicUI.level().gen.date === PicnicGenerate.dateKey(new Date())) && !page.url().includes('daily'),
        '?daily opens today\'s daily, shows the tag, and drops the query');
      // Play today's daily to a win: Stats and the menu mark must both clear.
      await page.evaluate((k) => localStorage.removeItem(k), KEY); await go(page);
      await page.click('#daily');
      const dailyLine = await page.evaluate(() => PicnicUI.level().line);
      await tapLine(page, dailyLine); await idle(page);
      check(await page.evaluate(() => Stats.dailyDone('pippicnic')), 'a Daily win sets Stats.dailyDone');
      check(await page.textContent('#pn-title') === 'Daily cleared!' && !/☆/.test(await page.textContent('#pn-title')),
        'a Daily win has no empty star line');
      await page.goto(BASE + '#categories');
      await page.waitForSelector('a.card[data-game="pippicnic"]');
      check(await page.locator('a.card[data-game="pippicnic"] .cv-day').count() === 0, 'menu: the daily mark clears after a Daily win');
      await context.close();
    }

    // ---- PR2 check findings: toast, zoom, Hint wording ----
    {
      const { context, page } = await newPage(320, 568, { reducedMotion: 'reduce' });
      await go(page);
      await setSave(page, { done: ALL, stars: {}, cur: 24, moves: [] }); await go(page);
      await page.waitForTimeout(150);
      const z = await page.evaluate(() => { const b = document.querySelector('.pc-zoom'), w = document.querySelector('#wrap');
        if (!b || b.hidden) return null; const a = b.getBoundingClientRect(), r = w.getBoundingClientRect();
        return { overlap: !(a.bottom <= r.top || a.top >= r.bottom), b: a.bottom, t: r.top }; });
      check(z && !z.overlap, `zoom button stays off the picture at 320x568 (${JSON.stringify(z)})`);
      await shot(page, 'zoom-320');
      check(!/nest/i.test(await page.getAttribute('#hint', 'title')), 'Hint title drops the old nest wording');
      await page.evaluate(() => OGLinkToast.show({ game: 'pippicnic', stamp: true }));
      await page.waitForTimeout(80);
      const toast = await page.evaluate(() => {
        const t = document.querySelector('.ln-toast'), r = t.getBoundingClientRect();
        const hit = (e) => { if (!e) return false; const q = e.getBoundingClientRect(); return !(r.bottom <= q.top || r.top >= q.bottom); };
        return { tray: hit(document.querySelector('#tray')), slots: hit(document.querySelector('#slots')),
          active: hit(document.querySelector('#slots').previousElementSibling), trayHead: hit(document.querySelector('.tray-sec')),
          pe: getComputedStyle(t).pointerEvents };
      });
      check(!toast.tray && !toast.slots && !toast.active && !toast.trayHead && toast.pe === 'none',
        `win toast stays above Active slots, Tray heading and tray, and lets taps through (${JSON.stringify(toast)})`);
      const before = (await st(page)).moves.length;
      await page.locator('#tray .gt.open').first().click();
      check((await st(page)).moves.length === before + 1, 'a tray tap lands while the win toast is showing');
      await context.close();
    }

    // ---- the win/stuck panel buttons are reachable, and the reward card waits for the panel to close ----
    const buttonHit = (page, id) => page.evaluate((id) => {
      const b = document.getElementById(id), r = b.getBoundingClientRect();
      const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { hit: !!e && (e === b || b.contains(e)), top: r.top, bottom: r.bottom, ih: innerHeight,
        tag: e ? e.tagName + (e.id ? '#' + e.id : '') + (e.className ? '.' + e.className : '') : null };
    }, id);
    for (const [W, H] of [[390, 844], [375, 667], [320, 568]]) {
      const { context, page } = await newPage(W, H, { reducedMotion: 'reduce' });
      await go(page);
      // Win L1. The panel must not be clipped, and its buttons must be the hit target at their centres.
      await setSave(page, { done: ALL, stars: {}, cur: 1, moves: [] }); await go(page);
      await tapLine(page, LEVELS[0].line); await idle(page);
      const again = await buttonHit(page, 'pn-again');
      check(again.hit && again.top >= 0 && again.bottom <= again.ih, `${W}x${H}: Play again is visible and the hit target (${JSON.stringify(again)})`);
      check(await page.evaluate(() => document.querySelector('.pc-zoom').hidden), `${W}x${H}: zoom is hidden while the win panel is open`);
      // A reward that arrives with the panel open is queued, not dropped.
      await page.evaluate(() => OGLinkToast.show({ game: 'pippicnic', stamp: true }));
      check(await page.evaluate(() => { const t = document.querySelector('.ln-toast'); return !t || t.hidden; }), `${W}x${H}: the reward card waits while the panel is open`);
      await page.click('#pn-again');
      check((await st(page)).mode === 'play' && (await st(page)).lv === 1 && (await st(page)).moves.length === 0 &&
        page.url().includes('/games/pippicnic/'), `${W}x${H}: Play again restarts the level, not the Passport`);
      await page.waitForSelector('.ln-toast:not([hidden])', { timeout: 5000 });
      const queued = await page.evaluate(() => {
        const t = document.querySelector('.ln-toast'), r = t.getBoundingClientRect();
        const hit = (e) => { if (!e) return false; const q = e.getBoundingClientRect(); return !(r.bottom <= q.top || r.top >= q.bottom); };
        return { tray: hit(document.querySelector('#tray')), slots: hit(document.querySelector('#slots')),
          active: hit(document.querySelector('#slots').previousElementSibling), trayHead: hit(document.querySelector('.tray-sec')),
          text: t.textContent.slice(0, 30) };
      });
      check(!queued.tray && !queued.slots && !queued.active && !queued.trayHead, `${W}x${H}: the queued card shows after the panel, clear of slots and tray (${JSON.stringify(queued)})`);
      // Next level is also a hit target and advances.
      await setSave(page, { done: ALL, stars: {}, cur: 1, moves: [] }); await go(page);
      await page.evaluate(() => { const x = document.querySelector('.ln-toast .lt-x'); if (x) x.click(); });
      await tapLine(page, LEVELS[0].line); await idle(page);
      const next = await buttonHit(page, 'pn-next');
      check(next.hit && next.top >= 0 && next.bottom <= next.ih, `${W}x${H}: Next level is visible and the hit target (${JSON.stringify(next)})`);
      await page.click('#pn-next');
      check((await st(page)).lv === 2 && (await st(page)).mode === 'play', `${W}x${H}: Next level opens level 2`);
      if (W === 390) {
        const jam = jamCase(LEVELS[5]);
        await setSave(page, { done: ALL, stars: {}, cur: 6, moves: [] }); await go(page);
        await tapLine(page, jam); await idle(page);
        const stuck = await buttonHit(page, 'pn-again');
        check(await page.isVisible('#panel') && /Slots are full/.test(await page.textContent('#pn-title')) && stuck.hit,
          `the stuck panel Retry is visible and the hit target (${JSON.stringify(stuck)})`);
        await page.click('#pn-again');
        check((await st(page)).mode === 'play' && (await st(page)).moves.length === 0, 'the stuck panel Retry restarts the level');
      }
      await context.close();
    }

    // ---- Worlds screen, unlock, old saves ----
    {
      const { context, page } = await newPage(320, 568);
      await go(page);
      await setSave(page, { done: { 1: true, 2: true, 3: true }, stars: { 1: 3, 2: 2, 3: 1 }, cur: 4, moves: [] });
      await go(page);
      await page.click('#b-worlds');
      check(await page.isVisible('#worlds') && await page.locator('.wd-lv').count() === 6, 'Worlds: opens on this World\'s 6 levels');
      check(await page.locator('.wd-lv:disabled').count() === 2 && /\u2605\u2605\u2606/.test(await page.textContent('.wd-lv[data-level="2"]')), 'Worlds: 5-6 locked, stars under cleared levels');
      await page.click('#wd-back');
      check(await page.locator('.wd-card').count() === 4 && await page.locator('.wd-card.locked').count() === 3, 'Worlds: 4 cards, 3 locked');
      check(/Clear 4 levels of Meadow/.test(await page.textContent('.wd-card[data-world="2"]')), 'Worlds: a locked card says what opens it');
      check(/\u2605 6\/18/.test(await page.textContent('.wd-card[data-world="1"]')) && /3\/6 levels/.test(await page.textContent('.wd-card[data-world="1"]')), 'Worlds: stars n/18 and levels n/6');
      await shot(page, 'worlds-320');
      await page.click('#wd-close');
      await tapLine(page, LEVELS[3].line); await idle(page);
      check((await st(page)).mode === 'won' && /World 2, Beach, is open/.test((await st(page)).msg), 'unlock: the 4th clear opens World 2');
      await page.click('#b-worlds');
      check(await page.locator('.wd-card[data-world="2"].popping').count() === 1 && await page.locator('.wd-card.locked').count() === 2, 'unlock: the World 2 card pops open');
      await page.click('.wd-card[data-world="2"]');
      await page.click('.wd-lv[data-level="7"]');
      check((await st(page)).lv === 7 && !(await page.isVisible('#worlds')) && /World 2 Beach/.test(await page.textContent('#lv-world')), 'Worlds: a level tap starts it');
      // old saves
      await page.evaluate(() => { localStorage.removeItem('og.pippicnic.v3'); localStorage.setItem('og.pippicnic.v2', JSON.stringify({ at: 8, done: { 1: true, 2: true, 3: true, 4: true, 5: true, 6: true, 7: true, 8: true }, cur: 8, moves: [1, 0] })); });
      await go(page);
      const sv = await saved(page), s = await st(page);
      check(sv && [1, 2, 3, 4, 5, 6, 7, 13].every((i) => sv.done[i]) && sv.stars[6] === 3, 'v2 save: clears move to 1-5, 6, 7, 13 with 3 stars');
      check(s.lv === 6 && s.moves.length === 0, 'v2 save: Basket (old 8, now 6) restarts cleanly');
      check(await page.evaluate(() => [13, 14, 8].every((i) => PicnicUI.open(i))), 'v2 save: Donut 13 and the levels after the clears are open');
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.pippicnic.v1', JSON.stringify({ at: 5, done: { 1: true, 4: true }, cur: 4 })); });
      await go(page);
      check(await page.evaluate(() => { const s = PicnicUI.save(); return s.done[1] && s.done[5] && !s.done[4]; }), 'v1 save: Big toadstool moves to 5');
      await setSave(page, { done: { 1: true, 2: true }, stars: { 1: 3, 2: 2 }, cur: 3, moves: [LEVELS[2].line[0]], hints: 1 }); await go(page);
      check(await page.evaluate(() => { const s = PicnicUI.save(), u = PicnicUI.state(); return s.done[1] && s.done[2] && s.stars[2] === 2 && PicnicUI.level().id === 3 && u.moves.length === 0; }),
        'old-tray v3 save: clears and stars kept, level 3 restarts on the new queue');
      await context.close();
    }

    // ---- reduced motion: all 24 levels clear in the browser ----
    {
      const { context, page } = await newPage(390, 664, { reducedMotion: 'reduce' });
      await go(page);
      await setSave(page, { done: ALL, stars: {}, cur: 1, moves: [] }); await go(page);
      let all = 0;
      for (const L of LEVELS) {
        await page.evaluate((id) => PicnicUI.start(id), L.id);
        await tapLine(page, L.line);
        const s = await st(page);
        if (s.mode === 'won' && !s.busy) all++; else console.log('  level ' + L.id + ' ' + s.mode);
      }
      check(all === 24, `reduced motion: ${all} of 24 levels clear by their win line, ants eat at once`);
      check(await page.isVisible('#panel') && /All 24 picnics/.test(await page.textContent('#pn-title')), 'the last level says all 24 are cleared');
      await context.close();
    }

    // ---- the menu card ----
    {
      const { context, page } = await newPage(390, 844, { serviceWorkers: 'block' });
      await page.goto(BASE);
      await page.waitForSelector('body');
      const menu = await page.evaluate(() => { const g = (window.Menu && Menu.GAMES || []).find((x) => x.id === 'pippicnic'); return g ? g.group + '|' + g.name : ''; });
      check(menu === 'pics|Pip Picnic', 'menu: Pip Picnic in Picture puzzles (' + menu + ')');
      await context.close();
    }

    // ---- offline: stop the server, reload the game from the cache ----
    {
      const { context, page } = await newPage(390, 664);
      await page.goto(BASE);
      await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 }).catch(() => {});
      await go(page);
      await page.waitForTimeout(1500);
      server.kill(); server = null;
      await context.setOffline(true);
      await page.reload();
      await page.waitForSelector('#tray .gt', { timeout: 5000 }).catch(() => {});
      check(await page.evaluate(() => typeof Picnic === 'object' && !!window.PicnicTray && !!window.PicnicWorlds && PicnicLevels.length === 24), 'offline: the game loads from the cache');
      check(await page.evaluate(() => typeof PicnicGenerate === 'object' && PicnicGenerate.daily(new Date(), PicnicLevels).gen.kind === 'daily'), 'offline: the daily generator is cached and runs');
      await page.evaluate(() => PicnicUI.start(1));
      await cell(page, LEVELS[0].line[0]).click();
      check((await st(page)).moves.length === 1, 'offline: a tile can be placed');
      await context.close();
    }

    const outside = [...requested].filter((u) => !u.startsWith(BASE) && !/^(data|blob):/.test(u));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.join(' ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.join(' | ') : ''));
  } catch (e) {
    console.log('FAIL crashed: ' + (e && e.stack || e));
    failures++;
  } finally {
    await browser.close();
    if (server) server.kill();
  }
  console.log(`e2e-pippicnic: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();