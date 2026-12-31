// Browser test: the top-left Back on every game's play (and other non-home) screens goes ONE level up, not Home.
// Each case reaches a screen, checks the header button reads Back, taps it and checks where it landed; then reaches
// it again and uses the phone's / browser's back, which must do the same. Dev-only, not shipped.
// Cases live in parts: tests/e2e-back-a.js, -b.js, -c.js, -d.js (arrays of { id, name, url, reach, landed, ... }).
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-back.js [outDir] [--only id,id]
//
// A case: { id: game id, name: screen name, url: page under the app root,
//   init?: async (page) => {} before the first goto (localStorage is the page's own once loaded),
//   reach: async (page) => {} from a fresh load to the screen under test,
//   landed: async (page) => bool, true once on the screen one level up,
//   confirm?: async (page) => {} answers the game's own "leave?" ask when Back asks one,
//   header?: false when the game hides the page header on that screen (only the phone's back is checked),
//   history?: false to skip the phone's back check }
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const args = process.argv.slice(2);
const oi = args.indexOf('--only');
const ONLY = oi >= 0 ? args.splice(oi, 2)[1].split(',') : null;
const OUT = args[0] || path.join(ROOT, 'tests', 'out-back');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
const CASES = [].concat(require('./e2e-back-a'), require('./e2e-back-b'), require('./e2e-back-c'), require('./e2e-back-d'))
  .filter((c) => !ONLY || ONLY.includes(c.id));
const LEARNED = ['piprails', 'piphatchery', 'animalchess', 'gin', 'pipdefenders', 'hidden'];

let pass = 0, fail = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (ok) pass++; else fail++; }

async function until(fn, ms = 4000) {
  const end = Date.now() + ms;
  for (;;) {
    if (await fn().catch(() => false)) return true;
    if (Date.now() > end) return false;
    await new Promise((r) => setTimeout(r, 100));
  }
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const t0 = Date.now();
  const server = await startServer(path.dirname(ROOT), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);
  try {
    for (const c of CASES) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, serviceWorkers: 'block' });
      await ctx.addInitScript((ids) => { for (const g of ids) try { localStorage.setItem('og.' + g + '.learn.v1', '1'); } catch (e) { /* about:blank */ } }, LEARNED);
      const page = await ctx.newPage();
      const errors = [];
      page.on('pageerror', (e) => errors.push(String(e)));
      page.on('dialog', (d) => d.accept());
      const tag = `${c.id} ${c.name}`;
      const gameUrl = BASE + c.url;
      const onGame = () => page.url().startsWith(gameUrl.replace(/index\.html$/, '').replace(/\?.*$/, ''));
      const head = () => page.evaluate(() => { const a = document.querySelector('header.bar a[data-exit]'); return a ? a.textContent.trim() : null; });
      try {
        if (c.init) { await page.goto(gameUrl, { waitUntil: 'load' }); await c.init(page); }
        await page.goto(gameUrl, { waitUntil: 'load' });
        await page.waitForTimeout(300);
        await c.reach(page);
        await page.waitForTimeout(300);
        if (c.header !== false) {
          check(await until(async () => (await head()) === 'Back', 2000), `${tag}: the top-left button reads Back (got "${await head()}")`);
          await page.locator('header.bar a[data-exit]').click();
          if (c.confirm) await c.confirm(page);
          const ok = await until(() => c.landed(page));
          check(ok && onGame(), `${tag}: Back lands one level up in the game, not Home` + (onGame() ? '' : ' (left the page: ' + page.url() + ')'));
        }
        if (c.history !== false) {
          if (!onGame()) await page.goto(gameUrl, { waitUntil: 'load' });
          await page.waitForTimeout(200);
          await c.reach(page);
          await page.waitForTimeout(300);
          await page.goBack().catch(() => {});
          if (c.confirm) await c.confirm(page);
          const ok = await until(() => c.landed(page));
          check(ok && onGame(), `${tag}: the phone's back does the same`);
        }
      } catch (e) {
        check(false, `${tag}: ${String(e).split('\n')[0]}`);
        await page.screenshot({ path: path.join(OUT, `${c.id}-${c.name.replace(/\W+/g, '_')}.png`) }).catch(() => {});
      }
      check(!errors.length, `${tag}: no page errors` + (errors.length ? ': ' + errors[0] : ''));
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`e2e-back: ${pass} pass, ${fail} fail, ${CASES.length} screens, ${Math.round((Date.now() - t0) / 1000)}s`);
  console.log(fail ? 'FAIL' : 'ALL PASSED');
  process.exit(fail ? 1 : 0);
})();
