// Browser test for Pip Swap World 8 The Attic Trunk (v1.236.0, Linked games Phase 7.2; offline-apps-design/linked-games/
// phase7-2/attic/NOTES.md). At 390 x 844 and 320 x 568, light only: 8 world cards; World 8 locked with all of World 7 but
// its bosses won (lock + "Beat a World 7 boss to open it. 0 of 1.", a tap opens nothing); open once Attic Trunk is
// claimed in the Passport; open by its own route (a World 7 boss) with Linked games off; its map (22 stages, the stairs);
// level 141 (id 155) plays: trunks on the board, the trunk goal chip, a trunk square's words, played by hints until it
// ends; How to play has the Trunk row. No sideways scroll, the board on screen, 0 outside requests and no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8720-8739] node tests/e2e-pipswap-attic.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipswap-attic');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.pipswap.v1';

let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function free(port) { return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); }); }
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8720-8739').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 60, life: 60 }, x || {}));
// every level of Worlds 1-7 won, and (bosses) the World 7 bosses too or not
function SWAP(w7boss) {
  const best = {};
  for (let n = 1; n <= 152; n++) best[n] = { st: 2, sc: 5000 };
  if (w7boss) best[153] = { st: 1, sc: 900 };
  return JSON.stringify({ v: 2, best, open: {}, hint: false, tries: 0, items: {} });
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = 'http://127.0.0.1:' + PORT + '/';
  const BASE = 'http://127.0.0.1:' + PORT + SUB;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  try {
    for (const [W, H] of [[390, 844], [320, 568]]) {
      const tag = W + 'x' + H;
      const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', reducedMotion: 'reduce' });
      cx.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) outside.add(r.url()); });
      const page = await cx.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const seed = async (o) => { await go(BASE + 'credits.html'); await page.evaluate((o) => { localStorage.clear(); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, o); };
      const open = async () => { await go(BASE + 'games/pipswap/?seed=7'); await page.waitForFunction(() => window.__pipswap); };
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const shot = async (name) => { if (SHOTS) { await sleep(200); await page.screenshot({ path: path.join(SHOTS, name + '-' + W + '.png') }); } };
      const card8 = '.wcard[data-w="7"]';

      // 1. locked: all of World 7 won but its bosses
      await seed({ 'og.link.v1': LINK(), [KEY]: SWAP(false) });
      await open();
      check(await page.locator('.wcard').count() === 8, tag + ': 8 world cards');
      check(await page.locator(card8 + '.locked').count() === 1, tag + ': World 8 locked');
      const lt = await page.textContent(card8);
      check(/The Attic Trunk/.test(lt) && /Beat a World 7 boss to open it\. 0 of 1\./.test(lt), tag + ': the card says the task: ' + lt.replace(/\s+/g, ' ').slice(0, 120));
      check(/Locked\. Beat a World 7 boss/.test(await page.getAttribute(card8, 'aria-label')), tag + ': its label says locked and the task');
      await page.locator(card8).scrollIntoViewIfNeeded();
      await shot('after-locked');
      await page.click(card8);
      await sleep(300);
      check(await page.isHidden('#wmap'), tag + ': a tap on the locked card opens nothing');
      check(/Beat a World 7 boss/.test(await page.textContent('#toast')), tag + ': the toast says the task');
      check(await wide(), tag + ': no sideways scroll (Worlds)');

      // 2. claimed in the Passport: open
      await seed({ 'og.link.v1': LINK({ own: { 'pipswap.map.attic': '2026-12-28' } }), [KEY]: SWAP(false) });
      await open();
      check(await page.locator(card8 + ':not(.locked)').count() === 1, tag + ': claimed in the Passport: World 8 open');
      await page.locator(card8).scrollIntoViewIfNeeded();
      await shot('after-card');
      await page.click(card8);
      await page.waitForSelector('#wmap:not([hidden])');
      check(/The Attic Trunk/.test(await page.textContent('#wm-h')), tag + ': its map opens');
      check(await page.locator('#worlds .node').count() === 22, tag + ': 22 stages on the road');
      check(await page.locator('.node[data-lv="155"]:not([disabled])').count() === 1, tag + ': level 141 open');
      check(await wide(), tag + ': no sideways scroll (World 8 map)');
      await shot('after-map');
      await page.click('.node[data-lv="155"]');
      await page.waitForSelector('#lcard:not([hidden])');
      check(/trunk/i.test(await page.textContent('#lcard')), tag + ': the level card says trunks');
      await page.click('#lc-go');
      await page.waitForSelector('#v-play:not([hidden])');
      await page.evaluate(() => window.scrollTo(0, 0));
      const st = await page.evaluate(() => JSON.parse(JSON.stringify(window.__pipswap.state())));
      check(st.id === 155 && Array.isArray(st.trunk) && st.trunk.filter(Boolean).length === 2, tag + ': level 155 has 2 trunks');
      const ti = st.trunk.findIndex(Boolean);
      const lab = await page.getAttribute(`#grid .cell[data-i="${ti}"]`, 'aria-label');
      check(/a red trunk with a round latch: match red next to it/.test(lab) && !/lint/.test(lab), tag + ': a trunk square says what it is: ' + lab);
      check(/trunk/i.test(await page.textContent('#goals')) || /trunk/i.test(await page.getAttribute('#goals', 'aria-label') || '') || /trunk/i.test(await page.evaluate(() => Array.from(document.querySelectorAll('#goals [aria-label]')).map((e) => e.getAttribute('aria-label')).join(' '))), tag + ': the goal chip is the trunk goal');
      const fits = await page.evaluate(() => { const b = document.querySelector('#board').getBoundingClientRect(); return document.documentElement.scrollWidth <= innerWidth && b.right <= innerWidth + 0.5 && b.left >= 0 && b.bottom <= innerHeight + 1; });
      check(fits, tag + ': the board on screen, no sideways scroll');
      await shot('after-play');
      // play it out by hints
      const center = (i) => page.evaluate((i) => { const b = document.querySelector('#cv').getBoundingClientRect(), c = window.__pipswap.cell(); return [b.left + c.ox + (i % 8) * c.cell + c.cell / 2, b.top + c.oy + Math.floor(i / 8) * c.cell + c.cell / 2]; }, i);
      let end = null, opened = 0;
      for (let k = 0; k < 40; k++) {
        const s = await page.evaluate(() => ({ over: window.__pipswap.state().over, got: window.__pipswap.state().goals[0].got }));
        opened = s.got; if (s.over) { end = s.over; break; }
        const h = await page.evaluate(() => window.PipSwap.hint(window.__pipswap.state()));
        if (!h) break;
        const a = await center(h[0]), b = await center(h[1]);
        await page.touchscreen.tap(a[0], a[1]); await page.touchscreen.tap(b[0], b[1]);
        await page.waitForFunction(() => !window.__pipswap.busy(), null, { timeout: 8000 });
      }
      check(end === 'won' || end === 'lost', tag + ': the level plays to its end by taps (' + end + ', ' + opened + ' trunks opened)');
      await page.waitForSelector('#overlay.show', { timeout: 8000 }).catch(() => null);
      await shot('after-end');
      if (await page.isVisible('#ov-map')) await page.click('#ov-map');

      // 3. own route, Linked games off: a World 7 boss won
      await seed({ 'og.link.v1': LINK({ on: 0 }), [KEY]: SWAP(true) });
      await open();
      check(await page.locator(card8 + ':not(.locked)').count() === 1, tag + ': Linked games off: open by its own route (a World 7 boss)');
      // How to play
      await page.click('#b-how');
      const how = await page.textContent('#v-how');
      check(/Trunk/.test(how) && /160 levels and 16 bosses in 8 worlds/.test(how) && /beat a World 7 boss/.test(how), tag + ': How to play has the Trunk row and 8 worlds');
      check(await wide(), tag + ': no sideways scroll (How to play)');
      await cx.close();
    }
  } catch (e) { failures++; console.log('FAIL ' + (e && e.stack || e)); }
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  await browser.close(); server.kill();
  console.log(`${passes} passed, ${failures} failed`);
  fs.writeFileSync(path.join(OUT, 'result.txt'), `${passes} passed, ${failures} failed\n`);
  process.exit(failures ? 1 : 0);
})();
