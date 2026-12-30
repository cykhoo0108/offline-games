// Browser test for Pip Picnic (v2). Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pippicnic.js [outDir]
// At 390 x 664, 320 x 568 and iPad 820 x 1180: fits with no scroll, light only, no text under 12 px; level 1 by taps
// to a clear (win card, Stats, save v2); level 2 is the white-behind-red example (Cream waits, then eats while Red
// opens the way); Melon jams (Slots are full, waiting tiles shake, Undo from the card, R retries); Hint marks a
// winning column; key 1; reload keeps the taps; a v1 save moves over; reduced motion eats at once and all 8 levels
// clear in the browser; the menu card; offline; no outside requests.
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');
const P = require('../games/pippicnic/logic/picnic.js');
const LEVELS = require('../games/pippicnic/data/levels.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pippicnic');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/`;
const GAME = BASE + 'games/pippicnic/';
const KEY = 'og.pippicnic.v2';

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
  const st = (page) => page.evaluate(() => ({ moves: PicnicUI.state().moves.join(''), mode: PicnicUI.mode(), lv: PicnicUI.level().id,
    busy: PicnicUI.busy(), msg: document.getElementById('msg').textContent, slots: PicnicUI.state().slots.length }));
  const saved = (page) => page.evaluate((k) => JSON.parse(localStorage.getItem(k)), KEY);
  const col = (page, k) => page.locator(`.tile.front[data-col="${k}"]`);
  const idle = (page) => page.waitForFunction(() => !PicnicUI.busy(), null, { timeout: 12000 }).then(() => true, () => false);
  const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
  const setSave = (page, s) => page.evaluate((a) => localStorage.setItem(a[0], JSON.stringify(a[1])), [KEY, s]);
  async function layout(page, tag, W) {
    const lay = await page.evaluate(() => {
      const r = (s) => document.querySelector(s).getBoundingClientRect();
      return { pad: r('.pad').bottom, wrap: r('#wrap'), sw: document.documentElement.scrollWidth, ih: innerHeight, iw: innerWidth,
        only: document.documentElement.getAttribute('data-theme-only'), cols: document.querySelectorAll('.tray .col').length, slots: document.querySelectorAll('.slots > *').length,
        small: [].filter.call(document.querySelectorAll('.tile .st, .tile .face b, .nexts .next, .nexts .more, .sec, .slot, .msg, .lv-dots .dot'),
          (e) => e.offsetParent && parseFloat(getComputedStyle(e).fontSize) < 12).length,
        tap: Math.min.apply(null, [].map.call(document.querySelectorAll('.tile.front, .pad .btn'), (e) => e.getBoundingClientRect().height)) };
    });
    check(lay.pad <= lay.ih, `${tag} board, slots, tray and buttons fit with no scroll (${Math.round(lay.pad)} <= ${lay.ih})`);
    check(lay.sw <= lay.iw && lay.wrap.left >= 0 && lay.wrap.right <= W, `${tag} nothing wider than the screen`);
    check(lay.only === 'light', `${tag} light only`);
    check(lay.small === 0, `${tag} no text under 12 px`);
    check(lay.tap >= 44, `${tag} tray tiles and buttons 44 px or taller (${lay.tap.toFixed(1)})`);
    return lay;
  }
  try {
    for (const [W, H] of [[390, 664], [320, 568]]) {
      const tag = W + 'px';
      const { context, page } = await newPage(W, H);
      await page.goto(GAME);
      await page.waitForSelector('.tile.front');
      const lay = await layout(page, tag, W);
      check(lay.cols === 2 && lay.slots === 3, `${tag} level 1: 2 tray columns, 3 slots`);
      await shot(page, `l1-start-${W}`);
      // ---- level 1: Cone, watch ants, then the rest ----
      await col(page, 0).click();
      await page.waitForTimeout(450);
      let s = await st(page);
      check(s.moves === '0' && s.busy, `${tag} a tap takes a slot and ants walk`);
      check(await page.locator('.slots .tile.in-slot.eat').count() === 1, `${tag} the tile shows it eats`);
      await shot(page, `l1-ants-${W}`);
      await col(page, 1).click();                      // made while ants walk: waits its turn
      check((await st(page)).moves === '0', `${tag} a tap during the walk waits its turn`);
      check(await idle(page), `${tag} the ants get home`);
      check((await st(page)).moves === '01', `${tag} the waiting tap then lands`);
      await idle(page);
      for (const k of [0, 1]) { await col(page, k).click(); await idle(page); }
      const win = await page.waitForFunction(() => !document.getElementById('panel').hidden, null, { timeout: 6000 }).then(() => true, () => false);
      check(win && (await page.textContent('#pn-title')).includes('Picnic cleared'), `${tag} level 1 cleared: the win card shows`);
      await shot(page, `l1-won-${W}`);
      check(await page.evaluate(() => { const w = document.getElementById('wrap').getBoundingClientRect(), r = document.getElementById('pn-next').getBoundingClientRect(); return r.top >= w.top && r.bottom <= w.bottom; }), `${tag} the win card fits the board`);
      const sv = await saved(page);
      check(sv.at === 2 && sv.done[1] === true, `${tag} save v2: level 2 open, level 1 done`);
      const stat = await page.evaluate(() => ((JSON.parse(localStorage.getItem('og.stats.v1')) || { games: {} }).games || {}).pippicnic);
      check(!!stat && stat.played >= 1, `${tag} Stats recorded the clear`);
      // ---- level 2: Cream waits behind Red, then eats while Red opens the way ----
      await page.click('#pn-next');
      check((await st(page)).lv === 2 && (await page.isHidden('#panel')), `${tag} Next level opens level 2`);
      await col(page, 0).click();                      // Cream 4
      await idle(page);
      s = await st(page);
      check(s.slots === 1 && /waits/.test(s.msg) && await page.locator('.slots .tile.in-slot.wait[data-c="w"]').count() === 1, `${tag} level 2: Cream waits in its slot`);
      await shot(page, `l2-wait-${W}`);
      await col(page, 1).click();                      // Red 8
      const flipped = await page.waitForFunction(() => PicnicUI.busy() && !!document.querySelector('.slots .tile.in-slot.eat[data-c="w"]'), null, { timeout: 6000, polling: 30 }).then(() => true, () => false);
      check(flipped, `${tag} Cream starts eating while Red's ants still walk`);
      await shot(page, `l2-cream-eats-${W}`);
      await idle(page);
      // ---- Melon: Pith, Seeds, Pith jams ----
      await setSave(page, { at: 8, done: { 1: true, 2: true, 3: true }, cur: 4, moves: [] });
      await page.reload();
      await page.waitForSelector('.tile.front');
      check((await st(page)).lv === 4 && (await page.locator('.lv-dots .dot:not([disabled])').count()) === 8, `${tag} a saved level 4 starts, all dots open`);
      await page.keyboard.press('1'); await idle(page);
      await col(page, 1).click(); await idle(page);
      await col(page, 0).click(); await idle(page);
      s = await st(page);
      check(s.mode === 'stuck' && /Stuck/.test(s.msg), `${tag} Melon: three waiting tiles jam the slots`);
      check(!(await page.isHidden('#panel')) && (await page.textContent('#pn-title')) === 'Slots are full', `${tag} the Slots are full card`);
      check(await page.locator('.slots .tile.wait.shake').count() === 3, `${tag} the waiting tiles shake`);
      const fits = await page.evaluate(() => { const w = document.getElementById('wrap').getBoundingClientRect();
        return ['#pn-title', '#pn-undo', '#pn-again'].every((q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.top >= w.top && r.bottom <= w.bottom && r.left >= w.left && r.right <= w.right; }); });
      check(fits, `${tag} the card's title and buttons sit inside the board`);
      check(await page.isDisabled('#hint'), `${tag} no hint when stuck`);
      await page.waitForTimeout(300);
      await shot(page, `l4-stuck-${W}`);
      await page.click('#pn-undo');
      s = await st(page);
      check(s.moves === '01' && s.mode === 'play' && (await page.isHidden('#panel')), `${tag} Undo on the card takes the last tap back`);
      await page.keyboard.press('r');
      check((await st(page)).moves === '', `${tag} R retries`);
      await page.click('#hint');
      const hk = await page.evaluate(() => { const e = document.querySelector('.tile.front.hinted'); return e ? +e.dataset.col : null; });
      check(hk !== null && hk === P.hint(P.start(LEVELS[3])), `${tag} Hint marks a winning column (${hk})`);
      await col(page, hk).click(); await idle(page);
      await page.reload();
      await page.waitForSelector('.tile.front');
      s = await st(page);
      check(s.lv === 4 && s.moves === String(hk), `${tag} reload keeps the level and its taps`);
      await page.click('#retry');
      check((await st(page)).moves === '', `${tag} Retry starts again`);
      await context.close();
    }

    // ---- iPad ----
    {
      const { context, page } = await newPage(820, 1180);
      await page.goto(GAME);
      await page.evaluate((k) => localStorage.setItem(k, JSON.stringify({ at: 8, done: {}, cur: 5, moves: [] })), KEY);
      await page.reload();
      await page.waitForSelector('.tile.front');
      await layout(page, 'iPad', 820);
      const bw = await page.evaluate(() => document.getElementById('wrap').getBoundingClientRect().width);
      check(bw >= 500, `iPad: the board is big (${Math.round(bw)} px)`);
      await col(page, 0).click(); await page.waitForTimeout(600);
      await shot(page, 'l5-ipad');
      await context.close();
    }

    // ---- a v1 save moves over: cleared pictures kept, the old key goes ----
    {
      const { context, page } = await newPage(390, 664);
      await page.goto(BASE + 'games/pippicnic/?none');
      await page.evaluate(() => { localStorage.removeItem('og.pippicnic.v2'); localStorage.setItem('og.pippicnic.v1', JSON.stringify({ at: 5, done: { 1: true, 2: true, 3: true, 4: true }, cur: 4, taps: ['r'] })); });
      await page.reload();
      await page.waitForSelector('.tile.front');
      const sv = await saved(page);
      const old = await page.evaluate(() => localStorage.getItem('og.pippicnic.v1'));
      check(sv && sv.done[1] && sv.done[2] && sv.done[3] && sv.done[5] && !sv.done[4] && sv.at === 6 && sv.cur === 5 && old === null,
        'v1 save: Big toadstool (old 4) is kept as cleared level 5, level 6 open, the old key removed (' + JSON.stringify(sv) + ')');
      const s = await st(page);
      check(s.lv === 5 && s.moves === '' && (await page.locator('.lv-dots .dot.done').count()) === 4, 'v1 save: opens level 5 fresh, 4 dots cleared');
      await context.close();
    }

    // ---- reduced motion: a tap eats at once; every level clears with the solver line ----
    {
      const { context, page } = await newPage(390, 664, { reducedMotion: 'reduce' });
      await page.goto(GAME);
      await page.waitForSelector('.tile.front');
      await col(page, 0).click();
      const s0 = await st(page);
      check(!s0.busy && s0.moves === '0', 'reduced motion: eaten at once, no ants walk');
      let all = true;
      for (const L of LEVELS) {
        await page.evaluate((id) => PicnicUI.start(id), L.id);
        for (const k of P.solve(L).line) await col(page, k).click();
        if ((await st(page)).mode !== 'won') all = false;
      }
      check(all, 'every level clears in the browser with the solver line');
      check(await page.isVisible('#panel') && /All 8 picnics/.test(await page.textContent('#pn-title')), 'the last level says all 8 are cleared');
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
      await page.goto(GAME);
      await page.waitForSelector('.tile.front');
      await page.waitForTimeout(1500);
      server.kill(); server = null;
      await context.setOffline(true);
      await page.reload();
      await page.waitForSelector('.tile.front', { timeout: 5000 }).catch(() => {});
      check(await page.evaluate(() => typeof Picnic === 'object' && !!window.PicnicTray && PicnicLevels.length === 8), 'offline: the game loads from the cache');
      await page.evaluate(() => PicnicUI.start(1));
      await col(page, 0).click();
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
