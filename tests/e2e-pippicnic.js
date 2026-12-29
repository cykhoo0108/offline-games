// Browser test for Pip Picnic. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pippicnic.js [outDir]
// At 390 x 664 and 320 x 568: fits with no scroll, light only; level 1 by taps to a clear (win card, Stats, save),
// a refused tap on level 2, a stranded tap + Undo + Hint on level 3, keys, reload keeps the taps, ants walk and
// settle, reduced motion eats at once, the menu card, offline, and no outside requests.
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
  const st = (page) => page.evaluate(() => ({ taps: PicnicUI.state().taps.join(''), mode: PicnicUI.mode(), lv: PicnicUI.level().id, msg: document.getElementById('msg').textContent }));
  const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('og.pippicnic.v1')));
  const nest = (page, c) => page.locator(`.nest[data-c="${c}"]`);
  const shot = (page, name) => page.screenshot({ path: path.join(OUT, name + '.png') });
  try {
    for (const [W, H] of [[390, 664], [320, 568]]) {
      const tag = W + 'px';
      const { context, page } = await newPage(W, H);
      await page.goto(GAME);
      await page.waitForSelector('.nest');
      // ---- layout ----
      const lay = await page.evaluate(() => {
        const r = (s) => document.querySelector(s).getBoundingClientRect();
        return { pad: r('.pad').bottom, wrap: r('#wrap'), nests: r('#nests'), sw: document.documentElement.scrollWidth, ih: innerHeight, iw: innerWidth,
          only: document.documentElement.getAttribute('data-theme-only'), n: document.querySelectorAll('.nest').length,
          small: [].filter.call(document.querySelectorAll('.nest .nm, .nest .ct, .msg'), (e) => parseFloat(getComputedStyle(e).fontSize) < 12).length };
      });
      check(lay.pad <= lay.ih, `${tag} board, nests and buttons fit with no scroll (${Math.round(lay.pad)} <= ${lay.ih})`);
      check(lay.sw <= lay.iw && lay.wrap.left >= 0 && lay.wrap.right <= W, `${tag} nothing wider than the screen`);
      check(lay.only === 'light', `${tag} light only`);
      check(lay.n === 2 && lay.small === 0, `${tag} level 1: 2 nests, no text under 12 px`);
      await shot(page, `l1-start-${W}`);
      // ---- level 1: tap Pink, watch ants, then Cone ----
      await nest(page, 'p').click();
      await page.waitForTimeout(350);
      check(await page.evaluate(() => document.getElementById('board').dataset.taps === 'p'), `${tag} a tap is recorded at once`);
      await shot(page, `l1-ants-${W}`);
      await page.waitForFunction(() => /ate all/.test(document.getElementById('msg').textContent), null, { timeout: 5000 });
      await page.waitForTimeout(3500);
      await nest(page, 'p').click();
      check((await st(page)).msg.includes('eaten'), `${tag} a spent, eaten nest says so`);
      await nest(page, 't').click();
      const win = await page.waitForFunction(() => !document.getElementById('panel').hidden, null, { timeout: 6000 }).then(() => true, () => false);
      check(win && (await page.textContent('#pn-title')).includes('Picnic cleared'), `${tag} level 1 cleared: the win card shows after the ants are home`);
      await shot(page, `l1-won-${W}`);
      const sv = await saved(page);
      check(sv.at === 2 && sv.done[1] === true, `${tag} save: level 2 open, level 1 done`);
      const stat = await page.evaluate(() => ((JSON.parse(localStorage.getItem('og.stats.v1')) || { games: {} }).games || {}).pippicnic);
      check(!!stat && stat.played >= 1, `${tag} Stats recorded the clear`);
      // ---- level 2: Cream is walled in ----
      await page.click('#pn-next');
      check((await st(page)).lv === 2 && (await page.isHidden('#panel')), `${tag} Next level opens level 2`);
      await nest(page, 'w').click();
      let s = await st(page);
      check(s.taps === '' && /can.t reach/.test(s.msg), `${tag} level 2: Cream first is refused for free`);
      check(await nest(page, 'w').evaluate((b) => b.classList.contains('wait')), `${tag} the walled-in nest looks waiting`);
      // ---- level 3 by keys: Shine first strands a crumb ----
      await page.evaluate(() => { const v = JSON.parse(localStorage.getItem('og.pippicnic.v1')); v.at = 5; v.cur = 3; v.taps = []; localStorage.setItem('og.pippicnic.v1', JSON.stringify(v)); });
      await page.reload();
      await page.waitForSelector('.nest');
      check((await st(page)).lv === 3 && (await page.locator('.lv-dots .dot:not([disabled])').count()) === 5, `${tag} an open level 3 starts from the save, all dots open`);
      await page.keyboard.press('4');   // Shine is the 4th nest
      await page.waitForTimeout(200);
      s = await st(page);
      check(s.taps === 'w' && s.mode === 'stuck' && /Stuck/.test(s.msg), `${tag} key 4: Shine first, stuck with a crumb left`);
      check(await nest(page, 'w').evaluate((b) => b.classList.contains('stranded')), `${tag} the stranded nest is marked`);
      check(await page.isDisabled('#hint'), `${tag} no hint when stuck`);
      await page.waitForTimeout(1500);
      await shot(page, `l3-stuck-${W}`);
      await page.click('#undo');
      s = await st(page);
      check(s.taps === '' && s.mode === 'play', `${tag} Undo takes the tap back`);
      await page.click('#hint');
      const hk = await page.evaluate(() => (document.querySelector('.nest.hinted') || {}).dataset);
      check(hk && hk.c && P.tap(P.newGame(LEVELS[2]), hk.c).ok && P.hint(P.newGame(LEVELS[2])) === hk.c, `${tag} Hint marks a winning first nest`);
      await nest(page, hk.c).click();
      await page.reload();
      await page.waitForSelector('.nest');
      s = await st(page);
      check(s.lv === 3 && s.taps === hk.c, `${tag} reload keeps the level and its taps`);
      await page.keyboard.press('r');
      check((await st(page)).taps === '', `${tag} R retries`);
      await context.close();
    }

    // ---- reduced motion: a tap eats at once, the win card at once ----
    {
      const { context, page } = await newPage(390, 664, { reducedMotion: 'reduce' });
      await page.goto(GAME);
      await page.waitForSelector('.nest');
      const order = P.solve(LEVELS[0]).wins[0];
      await nest(page, order[0]).click();
      check(await page.evaluate(() => PicnicUI.state().eaten > 0 && !document.querySelector('.nest.hinted')), 'reduced motion: eaten at once');
      await nest(page, order[1]).click();
      check(await page.isVisible('#panel'), 'reduced motion: the win card at once');
      // ---- all five levels clear with the solver's order ----
      let all = true;
      for (const L of LEVELS) {
        await page.evaluate((id) => PicnicUI.start(id), L.id);
        for (const c of P.solve(L).wins[0]) await nest(page, c).click();
        if ((await st(page)).mode !== 'won') all = false;
      }
      check(all, 'every level clears in the browser with the solver order');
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
      await page.waitForSelector('.nest');
      await page.waitForTimeout(1500);
      server.kill(); server = null;
      await context.setOffline(true);
      await page.reload();
      await page.waitForSelector('.nest', { timeout: 5000 }).catch(() => {});
      check(await page.evaluate(() => typeof Picnic === 'object' && !!window.PicnicUI && PicnicLevels.length === 5), 'offline: the game loads from the cache');
      await page.evaluate(() => PicnicUI.start(1));
      await page.locator('.nest').first().click();
      check((await st(page)).taps.length === 1, 'offline: a nest can be tapped');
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
