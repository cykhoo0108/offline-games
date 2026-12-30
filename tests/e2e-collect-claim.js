// Browser test for Collection Ready to claim (v1.286.0, js/collect-ui.js, js/link-collect.js claimables;
// offline-apps-design/new-ideas/collection-claim/DESIGN.md). At 390 and 320, light and dark: a save with 2 claimables
// (Pip Swap Attic Trunk, Bug Path Pantry Raid) shows the bubble 2 and both at the top of the Collection, each with Claim;
// the bubble and the strip agree; Places shows both under More places; under All every item has a tile; Claim in the
// strip takes the bubble 2 -> 1 -> 0 and hides the strip; a fresh save has no strip and no bubble. Tap targets are
// 44 px, no sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8625-8649] node tests/e2e-collect-claim.js [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.argv[2] || '';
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
const SWAP = { best: { 153: { st: 2 } } };
const BUG = { best: { 26: { won: 1 }, 27: { won: 1 }, 28: { won: 1 }, 29: { won: 1 }, 30: { won: 1 } } };

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  try {
    for (const [W, scheme] of [[390, 'light'], [320, 'light'], [390, 'dark']]) {
      const tag = W + ' ' + scheme;
      const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: scheme });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const bubble = () => page.evaluate(() => { const d = document.getElementById('pp-tab-dot'); return d.hidden ? 0 : +d.textContent; });
      const strip = () => page.evaluate(() => { const r = document.getElementById('cl-ready'); return r.hidden ? 0 : r.querySelectorAll('[data-claim]').length; });

      // 1. A fresh save: no bubble, no strip
      await go(BASE + 'passport/');
      await page.evaluate(() => { localStorage.clear(); localStorage.setItem('og.link.v1', JSON.stringify({ v: 1, on: 1 })); });
      await go(BASE + 'passport/#collection');
      check(await bubble() === 0 && await strip() === 0, tag + ': fresh: no bubble, no strip');

      // 2. The user's case: 2 to claim
      await page.evaluate(([s, b]) => { localStorage.setItem('og.pipswap.v1', JSON.stringify(s)); localStorage.setItem('og.bugpath.v2', JSON.stringify(b)); }, [SWAP, BUG]);
      await go(BASE + 'passport/');
      check(await bubble() === 2, tag + ': bubble 2 on the Stamps tab');
      await page.click('#pp-tab-c');
      check(await strip() === 2 && await bubble() === 2, tag + ': strip lists 2, bubble 2');
      const ids = await page.$$eval('#cl-ready [data-claim]', (b) => b.map((x) => x.getAttribute('data-claim')).sort());
      check(JSON.stringify(ids) === JSON.stringify(['bugpath.map.pantry', 'pipswap.map.attic']), tag + ': the 2 are Pantry Raid and Attic Trunk ' + ids.join(','));
      const top = await page.evaluate(() => { const r = document.getElementById('cl-ready').getBoundingClientRect(), c = document.getElementById('cl-cover').getBoundingClientRect(); return r.top < c.top && r.top < innerHeight / 2; });
      check(top, tag + ': strip sits at the top, above the cover');
      check((await page.textContent('#cl-ready h3')).includes('Ready to claim'), tag + ': strip title');
      const small = await page.$$eval('#cl-ready button', (b) => b.filter((x) => { const r = x.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length);
      check(small === 0, tag + ': every strip button is 44 px or more');
      check(await wide(), tag + ': no sideways scroll');
      // every item has a tile under All (nothing counted that has no tile)
      const missing = await page.evaluate(() => {
        const have = new Set([...document.querySelectorAll('#cl-list [data-id]')].map((x) => x.getAttribute('data-id')));
        return OGLink.itemsOf(localStorage).map((x) => x.id).filter((id) => !have.has(id));
      });
      check(missing.length === 0, tag + ': every item has a tile under All' + (missing.length ? ' missing ' + missing.join(',') : ''));
      await page.click('#cl-filt [data-f="places"]');
      const places = await page.$$eval('#cl-list .cl-tile.ready', (t) => t.map((x) => x.getAttribute('data-id')).sort());
      check(JSON.stringify(places) === JSON.stringify(['bugpath.map.pantry', 'pipswap.map.attic']), tag + ': Places shows both Ready under More places');
      check((await page.textContent('#cl-list')).includes('More places'), tag + ': More places block');
      if (SHOTS) await page.locator('#cl-ready').screenshot({ path: path.join(SHOTS, 'strip-' + W + '-' + scheme + '.png') });
      // a row tap opens the sheet
      await page.click('#cl-ready .cl-rrow[data-id="pipswap.map.attic"]');
      check(!(await page.isHidden('#cl-sheet')) && (await page.textContent('#cl-sheet')).includes('Attic Trunk'), tag + ': row opens its sheet');
      await page.click('#cl-sheet [data-act="x"]');

      // 3. Claim in place: 2 -> 1 -> 0
      await page.click('#cl-ready [data-claim="pipswap.map.attic"]');
      check(await bubble() === 1, tag + ': claim 1: bubble 1 at once');
      await sleep(800);
      check(await strip() === 1 && await bubble() === 1, tag + ': claim 1: strip 1');
      check(await page.evaluate(() => !!JSON.parse(localStorage.getItem('og.link.v1')).own['pipswap.map.attic']), tag + ': Attic Trunk owned');
      const lab = await page.getAttribute('#pp-tab-c', 'aria-label');
      check(lab === 'Collection, 1 to claim', tag + ': tab label ' + lab);
      await page.click('#cl-ready [data-claim="bugpath.map.pantry"]');
      await sleep(800);
      check(await bubble() === 0 && await strip() === 0, tag + ': claim 2: bubble gone, strip hidden');
      check(await page.getAttribute('#pp-tab-c', 'aria-label') === 'Collection', tag + ': tab label back to Collection');
      await go(BASE + 'passport/#collection');
      check(await bubble() === 0 && await strip() === 0, tag + ': after reload still 0');
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-collect-claim: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
