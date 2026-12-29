// Browser test for Explore games (v1.247.0, #explore): open from Home and from ☰, pick a profile, the Home
// filter, Add refreshes the 4, Play links, the remembered profile, few left and all left notes; 390 and 320 px,
// light and dark; no outside requests, no errors. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-explore.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const E = require('../js/menu/explore.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-explore');
const SHOTS = process.argv[3] || null;
const PORT = require('./e2e-port').freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const list = (id) => E.profile(id).games.map((g) => g.id);

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else { failures++; console.log('FAIL ' + msg); }
  if (process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  try {
    for (const theme of ['light', 'dark']) for (const W of [390, 320]) {
      const tag = W + ' ' + theme + ': ';
      const ctx = await browser.newContext({ viewport: { width: W, height: 844 }, colorScheme: theme, hasTouch: true });
      ctx.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${PORT}/`)) outside.add(r.url()); });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(tag + e));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + m.text()); });
      for (let i = 0; i < 20; i++) {
        const res = await page.goto(BASE).catch(() => null);
        if (res && res.ok()) break;
        await new Promise((r) => setTimeout(r, 250));
      }
      await page.evaluate(() => localStorage.clear());
      await page.evaluate(() => localStorage.setItem('og.mygames.v1', JSON.stringify({ ids: ['sudoku', 'dice', 'word'], seen: [] })));
      await page.goto(BASE);
      check(await page.getAttribute('html', 'data-theme') === theme, tag + 'theme follows the phone');
      const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '-' + W + '-' + theme + '.png'), fullPage: true }); };
      const mine = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.mygames.v1')).ids);
      const shown = () => page.$$eval('#ex-list .ex-row', (rs) => rs.map((r) => r.dataset.game));
      const noScroll = async (what) => check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tag + 'no side scroll: ' + what);

      // Open from the Home button (next to More games).
      check(await page.isVisible('#explore-go'), tag + 'Explore games button on Home');
      await noScroll('home');
      await shot('home');
      await page.click('#explore-go');
      await page.waitForSelector('#view-explore:not([hidden])');
      check(await page.evaluate(() => location.hash) === '#explore', tag + 'Home button opens #explore');
      check(await page.isHidden('#view-mine'), tag + 'My games hidden on Explore');
      check(await page.$$eval('#ex-grid .ex-p', (b) => b.length) === E.PROFILES.length, tag + 'one tile a profile');
      check(await page.isHidden('#ex-picks'), tag + 'first visit: no picks until a profile is picked');
      check(await page.$$eval('#ex-grid .ex-p[aria-pressed="true"]', (b) => b.length) === 0, tag + 'first visit: none pressed');
      await noScroll('first visit');
      await shot('first');

      // Pick: Roguelike Lover. Pip Climb (dice) is on Home, so it drops out.
      await page.click('[data-profile="rogue"]');
      await page.waitForSelector('#ex-picks:not([hidden])');
      const rogue = list('rogue').filter((id) => id !== 'dice');
      check(JSON.stringify(await shown()) === JSON.stringify(rogue.slice(0, 4)), tag + 'top 4 not on Home, in order: ' + (await shown()).join(','));
      check(await page.getAttribute('[data-profile="rogue"]', 'aria-pressed') === 'true', tag + 'picked tile pressed');
      check(/14 of 15 left/.test(await page.textContent('#ex-ph')), tag + 'count: 14 of 15 left');
      check(/10 more/.test(await page.textContent('#ex-more')), tag + 'more note: 10 more');
      const href = await page.getAttribute('#ex-list .ex-row:first-child .ex-play', 'href');
      check(/games\/pipburrow\//.test(href), tag + 'Play links the game: ' + href);
      check(await page.evaluate(() => JSON.parse(localStorage.getItem('og.explore.v1')).profile) === 'rogue', tag + 'profile saved');
      await noScroll('picks');
      await shot('picked');

      // Add the first: it goes to My games, the list refreshes, the 5th comes in, focus stays in slot 1.
      await page.click('#ex-list .ex-row:first-child .ex-add');
      await page.waitForFunction((id) => !document.querySelector('#ex-list .ex-row[data-game="' + id + '"]'), rogue[0]);
      check((await mine()).includes(rogue[0]), tag + 'Add puts it in My games');
      check(JSON.stringify(await shown()) === JSON.stringify(rogue.slice(1, 5)), tag + 'refreshed 4: ' + (await shown()).join(','));
      check(/^Pinned Pip Burrow to Home$/.test(await page.textContent('#ex-say')), tag + 'status line says it');
      check(await page.evaluate(() => document.activeElement && document.activeElement.classList.contains('ex-add') &&
        document.activeElement.closest('.ex-row') === document.querySelector('#ex-list .ex-row')), tag + 'focus on the Add in the same slot');
      await shot('added');

      // Remembered after a reload; switch profile.
      await page.reload();
      await page.waitForSelector('#ex-picks:not([hidden])');
      check(await page.getAttribute('[data-profile="rogue"]', 'aria-pressed') === 'true', tag + 'profile remembered after reload');
      check(JSON.stringify(await shown()) === JSON.stringify(rogue.slice(1, 5)), tag + 'same 4 after reload');
      await page.click('[data-profile="numbers"]');
      const nums = list('numbers').filter((id) => id !== 'sudoku');
      check(JSON.stringify(await shown()) === JSON.stringify(nums.slice(0, 4)), tag + 'Number Puzzler: Sudoku on Home drops out');
      check(await page.getAttribute('[data-profile="rogue"]', 'aria-pressed') === 'false', tag + 'old tile no longer pressed');

      // Few left: all but 2 of Card Table in the player's games (v1.259.0: 12 on Home, 1 in Your other games).
      const cards = list('cards');
      await page.evaluate((ids) => localStorage.setItem('og.mygames.v1', JSON.stringify({ ids: ids.slice(0, 12), more: ids.slice(12), seen: [] })), cards.slice(0, 13));
      await page.click('[data-profile="cards"]');
      check(JSON.stringify(await shown()) === JSON.stringify(cards.slice(13)), tag + 'two left: both shown');
      check(/last of them/.test(await page.textContent('#ex-more')) && /other 13 in your games/.test(await page.textContent('#ex-more')), tag + 'few left note');
      await shot('few');
      // Add the last two: the "you have them all" note.
      await page.click('#ex-list .ex-row:first-child .ex-add');
      await page.waitForFunction(() => document.querySelectorAll('#ex-list .ex-row').length === 1);
      await page.click('#ex-list .ex-row:first-child .ex-add');
      await page.waitForFunction(() => document.querySelectorAll('#ex-list .ex-row').length === 0);
      check(await page.isVisible('#ex-all') && /all 15 in your games/.test(await page.textContent('#ex-all')), tag + 'all on Home note');
      check(await page.isHidden('#ex-more'), tag + 'no more note when none left');
      await noScroll('all');
      await shot('all');

      // Back to Home: My games shows the added games. Then open again from the ☰ menu.
      await page.click('#home-btn');
      await page.waitForSelector('#view-mine:not([hidden])');
      const cardsOnHome = await page.$$eval('#mine-list a.game-card', (as) => as.map((a) => a.dataset.game));
      check(cards.slice(13).every((id) => cardsOnHome.includes(id)) && cardsOnHome.length === 12, tag + 'Home lists the pinned games, 12 at most');
      await page.click('#menu-open');
      await page.click('#m-explore');
      await page.waitForSelector('#view-explore:not([hidden])');
      check(await page.evaluate(() => !document.getElementById('menu-sheet').open), tag + 'menu sheet closes');
      check(await page.getAttribute('#m-explore', 'aria-current') === 'page', tag + 'menu row marked current');
      await page.goBack();
      await page.waitForSelector('#view-mine:not([hidden])');
      check(true, tag + 'Back returns to My games');
      await ctx.close();
    }
    // Offline: once the app is cached, Explore opens and works with no network.
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('offline: ' + e));
    await page.goto(BASE);
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    await ctx.setOffline(true);
    await page.goto(BASE + '#explore');
    await page.click('[data-profile="board"]');
    check((await page.$$eval('#ex-list .ex-row', (r) => r.length)) === 4, 'offline: Explore opens and shows 4 picks');
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
  check(outside.size === 0, 'no outside requests: ' + [...outside].join(' '));
  check(errors.length === 0, 'no page errors: ' + errors.slice(0, 3).join(' | '));
  console.log(`e2e-explore: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
