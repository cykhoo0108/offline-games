// Browser test for the Home Pip Town card scenes (v1.240.0, offline-apps-design/linked-games/town-scenes/DESIGN.md). At 390
// and 320, light: the card shows Town by default; the swap button opens the Card scene panel; Climb Yard is grey with its
// task before any Pip Climb Mastery piece and cannot be picked; after an L3 win it opens, a tap picks it, the window turns
// into the display room (pennants, trophy), the words and Visit (town/#cy) change, the pick is saved in og.town.scene.v1
// and stays after a reload; Esc closes the panel; Visit scrolls Pip Town to the Climb Yard; a saved pick that is locked
// shows Town. Dark: the card frame follows the theme, the scene art stays light. Same card height in both scenes. No
// sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8625-8649] node tests/e2e-town-scenes.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-town-scenes');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8625-8649').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const dayAt = (n) => { const d = new Date(Date.now() + n * 864e5), z = (k) => (k < 10 ? '0' : '') + k; return d.getFullYear() + '-' + z(d.getMonth() + 1) + '-' + z(d.getDate()); };
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 60, life: 60, stamps: { klondike: dayAt(-2) } }, x || {}));
const STATS = (won) => { const g = {}; Object.keys(won).forEach((k) => { g[k] = { played: won[k], won: won[k], streak: 0, bestStreak: 0, lastDay: null, best: {}, sums: {}, dist: {} }; }); return JSON.stringify({ v: 1, games: g }); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(300); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f }); };

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light' });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const seed = (o, theme) => page.evaluate(([o, theme]) => { localStorage.clear(); localStorage.setItem('og.theme.v1', theme || 'light'); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, [o, theme]);
      const META = JSON.stringify({ v: 1, won: { c: {}, w: { sword: { 3: 6 }, short: { 3: 0 } } } });
      await go(BASE);

      // 1. Default: Town, swap button, panel with Climb Yard locked
      await seed({ 'og.link.v1': LINK() });
      await go(BASE);
      await page.waitForSelector('#twc-row svg', { state: 'attached' });
      check(await page.isVisible('#twc'), tag + ': card shows');
      check(await page.getAttribute('#twc', 'data-scene') === 'town', tag + ': Town by default');
      check(/built/.test(await page.textContent('#twc-n')), tag + ': Town words');
      check(await page.getAttribute('#twc-a', 'href') === 'town/', tag + ': Visit goes to town/');
      const box = await page.locator('#twc-sw').boundingBox();
      check(box && box.width >= 40 && box.height >= 40, tag + ': swap button is 40 px to tap');
      const h0 = (await page.locator('#twc').boundingBox()).height;
      await shot(page, 'card-town-' + W, '#twc');
      await page.click('#twc-sw');
      await page.waitForSelector('#twc-sheet[open]');
      check(await page.locator('#twc-sheet .twc-opt').count() === 2, tag + ': panel: 2 scenes');
      check(await page.getAttribute('.twc-opt[data-scene="town"]', 'aria-pressed') === 'true', tag + ': Town is Showing');
      check(await page.getAttribute('.twc-opt[data-scene="climb"]', 'aria-disabled') === 'true', tag + ': Climb Yard locked');
      check(/Win Pip Climb at L3/.test(await page.textContent('.twc-opt[data-scene="climb"]')), tag + ': locked row says its task');
      check(await wide(), tag + ': panel no sideways scroll');
      await shot(page, 'panel-locked-' + W);
      await page.click('.twc-opt[data-scene="climb"]', { force: true });
      check(await page.isVisible('#twc-sheet[open]'), tag + ': a locked row does not pick');
      await page.keyboard.press('Escape');
      await sleep(200);
      check(!(await page.isVisible('#twc-sheet')), tag + ': Esc closes the panel');
      check(await page.evaluate(() => localStorage.getItem('og.town.scene.v1')) === null, tag + ': nothing saved');

      // 2. After an L3 win: pick Climb Yard
      await seed({ 'og.link.v1': LINK(), 'og.dice.meta.v1': META });
      await go(BASE);
      await page.waitForSelector('#twc-row svg', { state: 'attached' });
      await page.click('#twc-sw');
      await page.waitForSelector('#twc-sheet[open]');
      check(await page.getAttribute('.twc-opt[data-scene="climb"]', 'aria-disabled') === null, tag + ': Climb Yard open after an L3 win');
      check(await page.locator('.twc-opt[data-scene="climb"] .twc-room').count() === 1, tag + ': its row shows the room');
      await shot(page, 'panel-open-' + W);
      await page.click('.twc-opt[data-scene="climb"]');
      await sleep(400);
      check(!(await page.isVisible('#twc-sheet')), tag + ': a pick closes the panel');
      check(await page.getAttribute('#twc', 'data-scene') === 'climb', tag + ': card shows Climb Yard');
      check(await page.evaluate(() => localStorage.getItem('og.town.scene.v1')) === 'climb', tag + ': saved in og.town.scene.v1');
      check(await page.locator('#twc-sky.sc-climb #twc-row .twc-room').count() === 1, tag + ': the display room');
      check(/^3 of 51 pieces$/.test(await page.textContent('#twc-n')), tag + ': 3 of 51 pieces: ' + await page.textContent('#twc-n'));
      check(/Climb Yard .* 1 gold trophy/.test(await page.textContent('#twc-r')), tag + ': 1 gold trophy: ' + await page.textContent('#twc-r'));
      check(await page.getAttribute('#twc-a', 'href') === 'town/#cy', tag + ': Visit goes to town/#cy');
      check(/Climb Yard/.test(await page.getAttribute('#twc-a', 'aria-label')), tag + ': link label names the Climb Yard');
      check(/Climb Yard/.test(await page.getAttribute('#twc-sw', 'aria-label')), tag + ': swap button names the scene');
      const h1 = (await page.locator('#twc').boundingBox()).height;
      check(Math.abs(h1 - h0) <= 2, tag + ': same card height (' + h0 + ' / ' + h1 + ')');
      check(await page.evaluate(() => document.activeElement && document.activeElement.id) === 'twc-sw', tag + ': focus back on the swap button');
      check(await wide(), tag + ': Home no sideways scroll');
      await shot(page, 'card-climb-' + W, '#twc');
      await page.reload();
      await page.waitForSelector('#twc-row .twc-room', { state: 'attached' });
      check(await page.getAttribute('#twc', 'data-scene') === 'climb', tag + ': kept after a reload');

      // 3. Visit: Pip Town scrolls to the Climb Yard
      await page.click('#twc-a');
      await page.waitForSelector('#cy');
      await sleep(400);
      const top = await page.evaluate(() => document.getElementById('cy').getBoundingClientRect().top);
      check(top >= -2 && top < 200, tag + ': Pip Town opens at the Climb Yard (top ' + Math.round(top) + ')');

      // 4. A saved pick that is locked shows Town (and is kept)
      await go(BASE);
      await page.evaluate(() => localStorage.removeItem('og.dice.meta.v1'));
      await go(BASE);
      await page.waitForSelector('#twc-row svg', { state: 'attached' });
      check(await page.getAttribute('#twc', 'data-scene') === 'town', tag + ': locked saved pick shows Town');
      check(await page.evaluate(() => localStorage.getItem('og.town.scene.v1')) === 'climb', tag + ': and the pick is kept');
      await context.close();
    }

    // 5. Dark: the frame follows the theme, the art stays light
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark' });
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push('dark ' + String(e)));
    await page.goto(BASE);
    await page.evaluate(([l, m]) => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'dark'); localStorage.setItem('og.link.v1', l); localStorage.setItem('og.dice.meta.v1', m); localStorage.setItem('og.town.scene.v1', 'climb'); }, [LINK(), JSON.stringify({ v: 1, won: { c: {}, w: { sword: { 3: 6 } } } })]);
    await page.goto(BASE);
    await page.waitForSelector('#twc-row .twc-room', { state: 'attached' });
    const look = await page.evaluate(() => ({ card: getComputedStyle(document.getElementById('twc')).backgroundColor, sky: getComputedStyle(document.getElementById('twc-sky')).backgroundImage, theme: document.documentElement.getAttribute('data-theme') }));
    check(look.theme === 'dark' && look.card !== 'rgb(255, 250, 240)', 'dark: the card frame follows the theme (' + look.card + ')');
    check(/246, 236, 214/.test(look.sky), 'dark: the room wall stays light');
    if (SHOTS) await page.locator('#twc').screenshot({ path: path.join(SHOTS, 'card-climb-dark-390.png') });
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-town-scenes: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
