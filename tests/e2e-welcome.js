// Browser test for the first-visit welcome (v1.252.0, js/menu/welcome-ui.js): a new player gets the card, picks a
// profile, sees its 4 games, adds one, lands on Home with it; never again after. Existing players, deep links and
// webdriver runs never see it; a closed tab shows it again; Skip, Esc, Play end it; Configuration replays it.
// 390 x 844 and 320 x 568, light and dark: fits with no scroll, 44 px taps, 12 px text; offline; no outside requests.
// Dev-only, not shipped. Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-welcome.js [shotsDir]
const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const Wl = require('../js/menu/welcome.js');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.argv[2] || null;
const PORT = require('./e2e-port').freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
// The card is off under navigator.webdriver (so other suites see plain Home); a real phone has it false.
const HUMAN = () => Object.defineProperty(Navigator.prototype, 'webdriver', { get: () => false });

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else { failures++; console.log('FAIL ' + msg); }
  if (process.env.VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  const open = (page) => page.evaluate(() => !!(document.getElementById('wl') && document.getElementById('wl').open));
  const state = (page) => page.evaluate(() => { try { return JSON.parse(localStorage.getItem('og.welcome.v1')); } catch (e) { return null; } });
  async function fresh(page, url) {
    for (let i = 0; i < 20; i++) {
      const res = await page.goto(BASE).catch(() => null);
      if (res && res.ok()) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    if (url) await page.goto(url);   // a hash-only goto: the page is not loaded again, so clear and reload below
    await page.evaluate(() => localStorage.clear());
    if (url) await page.reload(); else await page.goto(BASE);
    await page.waitForFunction(() => document.readyState === 'complete');
  }
  try {
    for (const theme of ['light', 'dark']) for (const [W, H] of [[390, 844], [320, 568]]) {
      const tag = W + 'x' + H + ' ' + theme + ': ';
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, colorScheme: theme, hasTouch: true });
      await ctx.addInitScript(HUMAN);
      ctx.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${PORT}/`)) outside.add(r.url()); });
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(tag + e));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + m.text()); });
      const shot = async (name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '-' + W + '-' + theme + '.png') }); };
      const fits = async (what) => check(await page.evaluate(() => { const d = document.getElementById('wl'); return d.scrollHeight <= d.clientHeight + 1 && document.documentElement.scrollWidth <= innerWidth; }), tag + 'fits, no scroll: ' + what);
      const taps = async (what) => {
        const small = await page.$$eval('#wl button:not([hidden]), #wl a.btn', (bs) => bs.filter((b) => b.offsetParent).map((b) => { const r = b.getBoundingClientRect(); return r.height < 44 || r.width < 44 ? (b.id || b.textContent.trim()) + ' ' + Math.round(r.width) + 'x' + Math.round(r.height) : null; }).filter(Boolean));
        check(!small.length, tag + '44 px taps (' + what + '): ' + small.join(', '));
      };
      const font = async (what) => {
        const min = await page.$$eval('#wl *', (ns) => ns.filter((n) => n.offsetParent && n.childNodes.length && [...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim())).reduce((m, n) => Math.min(m, parseFloat(getComputedStyle(n).fontSize)), 99));
        check(min >= 12, tag + 'text >= 12 px (' + what + '): ' + min);
      };

      // A new player: the card is up, step 1, 8 tiles and Skip.
      await fresh(page);
      check(await open(page), tag + 'new player: welcome shows');
      check(JSON.stringify(await state(page)) === '{"state":"open"}', tag + 'saved open while up');
      check(await page.getAttribute('html', 'data-theme') === theme, tag + 'theme follows the phone');
      check(await page.$$eval('#wl-1 .wl-p', (b) => b.length) === Wl.PROFILES.length, tag + 'one tile a profile');
      check(await page.isVisible('#wl-skip'), tag + 'Skip shows');
      check(/What do you like/.test(await page.textContent('#wl-h')), tag + 'asks what you like');
      await page.waitForTimeout(500);
      await fits('ask');
      await taps('ask');
      await font('ask');
      await shot('ask');

      // Pick Roguelike Lover: 4 games not on Home, in list order.
      const want = await page.evaluate(() => Welcome.picks('rogue', MenuParts.mine()).map((x) => x.id));
      await page.click('[data-profile="rogue"]');
      await page.waitForSelector('#wl-2:not([hidden])');
      const shown = await page.$$eval('#wl-list .wl-row', (rs) => rs.map((r) => r.dataset.game));
      check(shown.length === 4 && JSON.stringify(shown) === JSON.stringify(want), tag + '4 picks in order: ' + shown.join(','));
      check(/4 games for a Roguelike Lover/.test(await page.textContent('#wl-h2')), tag + 'heading names the profile');
      check(await page.evaluate(() => JSON.parse(localStorage.getItem('og.explore.v1')).profile) === 'rogue', tag + 'Explore remembers the profile');
      check(/games\//.test(await page.getAttribute('#wl-list .wl-row:first-child .wl-play', 'href')), tag + 'Play links the game');
      await page.waitForTimeout(500);
      await fits('picks');
      await taps('picks');
      await font('picks');
      await shot('picks');

      // Back and pick again, then + Home on the first.
      await page.click('#wl-back');
      check(await page.isVisible('#wl-1'), tag + 'Back shows the question again');
      await page.click('[data-profile="rogue"]');
      await page.waitForSelector('#wl-2:not([hidden])');
      await page.click('#wl-list .wl-row:first-child .wl-add');
      const mine = await page.evaluate(() => JSON.parse(localStorage.getItem('og.mygames.v1')).ids);
      check(mine.includes(shown[0]), tag + '+ Home adds it to My games');
      check(await page.getAttribute('#wl-list .wl-row:first-child .wl-add', 'aria-disabled') === 'true', tag + 'button now On Home');
      check(/Added/.test(await page.textContent('#wl-say')), tag + 'status says added');
      await page.click('#wl-list .wl-row:first-child .wl-add', { force: true });
      check((await page.evaluate(() => JSON.parse(localStorage.getItem('og.mygames.v1')).ids)).length === mine.length, tag + 'second tap adds nothing');
      await page.waitForTimeout(300);
      await shot('added');

      // Go to Home: closed, done, the game is on Home; never again on reload.
      await page.click('#wl-home');
      check(!(await open(page)), tag + 'Go to Home closes it');
      check(JSON.stringify(await state(page)) === '{"state":"done"}', tag + 'saved done');
      check((await page.$$eval('#mine-list [data-game]', (as) => as.map((a) => a.dataset.game))).includes(shown[0]), tag + 'Home shows the added game');
      await shot('home');
      await page.reload();
      await page.waitForFunction(() => document.readyState === 'complete');
      check(!(await open(page)), tag + 'not shown again');

      // Replay from Configuration.
      await page.click('#menu-open');
      await page.click('#m-cfg');
      check(await page.isVisible('#wl-again'), tag + 'Configuration has Show the welcome again');
      await page.click('#wl-again');
      check(await open(page) && await page.isVisible('#wl-1'), tag + 'replay opens the question');
      check(!(await page.evaluate(() => document.getElementById('cfg-sheet').open)), tag + 'Configuration closes');
      await page.keyboard.press('Escape');
      check(!(await open(page)) && (await state(page)).state === 'done', tag + 'Esc ends it');
      await ctx.close();
    }

    // One context for the edge cases (390 light).
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    await ctx.addInitScript(HUMAN);
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push('edge: ' + e));
    await fresh(page);
    await page.click('#wl-skip');
    check(!(await open(page)) && (await state(page)).state === 'done', 'Skip ends it');
    // A closed tab while it is up: shown again.
    await fresh(page);
    await page.reload();
    await page.waitForFunction(() => document.readyState === 'complete');
    check(await open(page), 'still open after a reload mid-way');
    // Play ends it and opens the game.
    await page.click('[data-profile="cards"]');
    await page.waitForSelector('#wl-2:not([hidden])');
    const href = await page.getAttribute('#wl-list .wl-row:first-child .wl-play', 'href');
    await page.click('#wl-list .wl-row:first-child .wl-play');
    await page.waitForURL((u) => u.href.includes(href.replace(/^\.\//, '')));
    check((await state(page)).state === 'done', 'Play ends it');
    // Existing players never see it: any save key.
    for (const [k, v] of [['og.stats.v1', '{}'], ['og.mygames.v1', '{"ids":["sudoku"],"seen":[]}'], ['og.sudoku.save.v1', '{}']]) {
      await page.goto(BASE);
      await page.evaluate(([k, v]) => { localStorage.clear(); localStorage.setItem(k, v); }, [k, v]);
      await page.reload();
      await page.waitForFunction(() => document.readyState === 'complete');
      check(!(await open(page)) && (await state(page)) === null, 'existing player (' + k + '): never shown');
    }
    // Theme and Effects choices are not save data.
    await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'dark'); localStorage.setItem('og.fx.v1', '{"on":false}'); });
    await page.reload();
    await page.waitForFunction(() => document.readyState === 'complete');
    check(await open(page), 'theme and Effects set: still new');
    check(!(await page.evaluate(() => document.getElementById('wl').classList.contains('wl-go'))), 'Effects off: no motion class');
    // A deep link waits.
    await fresh(page, BASE + '#explore');
    check(!(await open(page)) && JSON.stringify(await state(page)) === '{"state":"wait"}', 'deep link #explore: not shown, waits');
    await page.goto(BASE);
    await page.reload();
    await page.waitForFunction(() => document.readyState === 'complete');
    check(await open(page), 'next plain Home visit: shown');
    // Offline once cached.
    await page.waitForFunction(() => (document.getElementById('offline-status') || { textContent: '' }).textContent.includes('Ready'), null, { timeout: 20000 });
    await ctx.setOffline(true);
    await page.evaluate(() => localStorage.clear());
    await page.reload();
    await page.waitForFunction(() => document.readyState === 'complete');
    await page.click('[data-profile="board"]');
    check((await page.$$eval('#wl-list .wl-row', (r) => r.length)) === 4, 'offline: welcome works');
    await ctx.close();

    // Browser tests (webdriver on): plain Home.
    const bctx = await browser.newContext({ viewport: { width: 390, height: 844 } });
    const bp = await bctx.newPage();
    await fresh(bp);
    check(!(await open(bp)), 'webdriver: not shown to other suites');
    await bctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
  check(outside.size === 0, 'no outside requests: ' + [...outside].join(' '));
  check(errors.length === 0, 'no page errors: ' + errors.slice(0, 3).join(' | '));
  console.log(`e2e-welcome: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
