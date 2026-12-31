// Browser test for Pip Picnic (v4: column queue, tray parts, Worlds). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pippicnic.js [outDir]
// At 390x664, 360x640, 320x568, 375x667, 390x844 and iPad 820x1180: no sideways scroll, the whole queue tray on
// the first screen, front tiles 44 px or more, one face-up front per column, face-down backs with "N left", no
// number on a front, light only, no text under 12 px; the board uses the freed tray space. Level 1 by taps to a
// clear (win card, 3 stars, Stats, save v3); queue promotion and dead backs; taps while ants walk act at once; a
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
          const backs = [].slice.call(document.querySelectorAll('#tray .qleft')).map((e) => +(/^(\d+)/.exec(e.textContent) || [])[1]);
          return { sw: document.documentElement.scrollWidth, iw: innerWidth, ih: innerHeight, trayBottom: tr.bottom,
            boardH: r('#wrap').height, w: PicnicUI.level().rows[0].length + 2, h: PicnicUI.level().rows.length + 3.3,
            boardW: r('#wrap').width, cols: PicnicUI.level().tray.cols.length, fronts: tiles.length,
            perCol: [].map.call(document.querySelectorAll('#tray .qcol'), (e) => e.querySelectorAll('.gt').length),
            backs, qbacks: document.querySelectorAll('#tray .qback').length,
            hidden: [].filter.call(document.querySelectorAll('#tray [data-c]'), (e) => !e.classList.contains('gt')).length,
            tw: Math.min.apply(null, tiles.map((e) => Math.min(e.offsetWidth, e.offsetHeight))),
            nums: tiles.filter((e) => /\d/.test(e.textContent)).length,
            only: document.documentElement.getAttribute('data-theme-only'),
            small: [].filter.call(document.querySelectorAll('.gt b, .tile .face b, .tile .st, .sec, .slot, .msg, .lv-name small, .qleft'),
              (e) => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 12).length };
        });
        check(lay.sw <= lay.iw, `${tag} L${id} no sideways scroll (${lay.sw} <= ${lay.iw})`);
        check(lay.trayBottom <= lay.ih + 1, `${tag} L${id} the whole queue tray is on the first screen (${Math.round(lay.trayBottom)} <= ${lay.ih})`);
        check(lay.fronts === lay.cols && lay.perCol.every((n) => n === 1), `${tag} L${id} one face-up front per column (${lay.fronts} fronts, ${lay.cols} columns)`);
        check(lay.backs.join(',') === gr.cols.map((c) => c.length - 1).filter((n) => n > 0).join(','),
          `${tag} L${id} each stack says how many cards are left (${lay.backs.join(',')})`);
        check(lay.qbacks > 0 && lay.hidden === 0, `${tag} L${id} face-down backs carry no colour`);
        check(lay.tw >= 44, `${tag} L${id} front tiles ${lay.tw} px (>= 44, ${lay.cols} columns)`);
        check(lay.nums === 0, `${tag} L${id} no number on a front tile (${lay.nums})`);
        check(lay.only === 'light', `${tag} light only`);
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
      // queue promotion: tapping a front reveals the next card of the same column; a back is not a button
      await page.evaluate(() => PicnicUI.start(1));
      const c = L.tray.cols.findIndex((x) => x.split(' ').length > 1);
      const before = await page.evaluate((k) => PicnicUI.state().g[k], c);
      await cell(page, c).click();
      check(await page.evaluate((k) => PicnicUI.state().g[k], c) === before + 1, `L1: column ${c} promotes its next card at once`);
      check(await cell(page, c).getAttribute('data-c') !== null, 'L1: the promoted front shows its colour');
      const moves = (await st(page)).moves.length;
      if (await page.locator('#tray .qback').count()) await page.locator('#tray .qback').first().click({ force: true });
      check((await st(page)).moves.length === moves, 'L1: a face-down back is not a tap target');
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

    // ---- a jam ----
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