// Browser test for the card tap fixes (gamer review 2026-12-30): KLD-01 / GLF-01 44 px column lanes on phones,
// SP-01 / SS-01 the move tray (js/move-tray.js) in Spider and Free Cells. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-cardtaps.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-cardtaps');
const SUB = '/' + path.basename(ROOT) + '/';

let failures = 0;
function check(ok, msg) {
  console.log((ok ? 'PASS ' : 'FAIL ') + msg);
  if (!ok) failures++;
}
function free(p) {
  return new Promise((res) => {
    const s = net.createServer().once('error', () => res(false)).once('listening', () => s.close(() => res(true)));
    s.listen(p, '127.0.0.1');
  });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8799').split('-').map(Number);
  for (let i = 0; i < 30; i++) {
    const p = lo + Math.floor(Math.random() * (hi - lo + 1));
    if (p !== 8765 && p !== 8000 && await free(p)) return p;
  }
  throw new Error('no free port in ' + lo + '-' + hi);
}

// The narrowest tap lane of the columns' top cards: px along x, at the card's middle, that hit that card.
const LANES = () => {
  const out = [...document.querySelectorAll('.cols .col')].map((c) => {
    const cards = c.querySelectorAll('.pc'), t = cards[cards.length - 1];
    if (!t) return null;
    const r = t.getBoundingClientRect(), y = r.top + r.height / 2;
    let n = 0;
    for (let x = Math.max(0, r.left - 4); x < r.right + 4; x += 0.5) { const h = document.elementFromPoint(x, y); if (h && h.closest('.pc') === t) n += 0.5; }
    return n;
  }).filter((n) => n != null);
  return { lane: Math.min(...out), wide: document.documentElement.scrollWidth <= innerWidth };
};

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort();
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1',
    '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);
  const errors = [];
  const requested = new Set();
  const open = async (w, scheme, url) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: 740 }, deviceScaleFactor: 1, hasTouch: true,
      reducedMotion: 'reduce', colorScheme: scheme, serviceWorkers: 'block' });
    ctx.on('request', (r) => requested.add(r.url()));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('dialog', (d) => d.accept());
    for (let i = 0; i < 20; i++) {
      const res = await page.goto(BASE + url).catch(() => null);
      if (res && res.ok()) break;
      await new Promise((r) => setTimeout(r, 250));
    }
    await page.waitForSelector('.cols .col .pc', { state: 'attached' });
    await page.waitForTimeout(400);
    return page;
  };

  // ---- KLD-01, GLF-01: 44 px lanes at 320 and 390, light and dark, no sideways scroll ----
  for (const g of ['klondike', 'golf']) {
    for (const [w, scheme] of [[320, 'light'], [390, 'dark']]) {
      const page = await open(w, scheme, 'games/' + g + '/');
      const r = await page.evaluate(LANES);
      check(r.lane >= 44 && r.wide, `${g} ${w} ${scheme}: every column is a ${r.lane} px tap lane (44+), no sideways scroll`);
      await page.screenshot({ path: path.join(OUT, `${g}-${scheme}-${w}.png`), fullPage: true });
      await page.context().close();
    }
  }

  // ---- SP-01, SS-01: the move tray ----
  const trayGame = async (g, key, w, scheme) => {
    const page = await open(w, scheme, 'games/' + g + '/');
    const moves = async () => (await page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), key) || { moves: [] }).moves.length;
    // A column whose top card can move now, found from the rules the page loaded.
    const target = await page.evaluate((g) => {
      const cols = [...document.querySelectorAll('.cols .col')];
      for (let i = 0; i < cols.length; i++) {
        const cards = cols[i].querySelectorAll('.pc'), t = cards[cards.length - 1];
        if (t && (g === 'suitsort' || !t.classList.contains('back'))) return i;
      }
      return 0;
    }, g);
    const topSel = `.cols .col[data-pile="${target}"] .pc:last-child`;
    const m0 = await moves();
    await page.tap(topSel);
    await page.waitForTimeout(150);
    const t = await page.evaluate(() => {
      const el = document.querySelector('.mtray');
      const bs = [...document.querySelectorAll('.mtray .mt-card')].map((b) => b.getBoundingClientRect());
      return { shown: !!el && !el.hidden, n: bs.length, minW: Math.min(...bs.map((b) => b.width)), minH: Math.min(...bs.map((b) => b.height)),
        title: el && el.textContent, sel: !!document.querySelector('.col.mt-sel') };
    });
    check(t.shown && t.n >= 1 && t.minW >= 44 && t.minH >= 44 && t.sel, `${g} ${w} ${scheme}: a tap opens the move tray for that column (${t.n} cards, ${t.minW} x ${t.minH} px), column marked`);
    check((await moves()) === m0, `${g} ${w}: opening the tray moves nothing`);
    await page.screenshot({ path: path.join(OUT, `${g}-tray-${scheme}-${w}.png`) });
    await page.keyboard.press('Escape');
    check(!(await page.isVisible('.mtray')) && !(await page.isVisible('#pause-ov')), `${g} ${w}: Escape closes the tray (and does not pause)`);
    // Find a card in some column that has a move, and play it from the tray.
    let moved = false;
    const ncol = await page.locator('.cols .col').count();
    for (let i = 0; i < ncol && !moved; i++) {
      const sel = `.cols .col[data-pile="${i}"] .pc:last-child`;
      if (!(await page.locator(sel).count())) continue;
      await page.tap(sel);
      await page.waitForTimeout(100);
      const btns = page.locator('.mtray .mt-card');
      const nb = await btns.count();
      for (let k = nb - 1; k >= 0 && !moved; k--) {
        if (!(await page.isVisible('.mtray'))) break;
        await btns.nth(k).tap();
        await page.waitForTimeout(150);
        moved = (await moves()) > m0;
      }
      if (await page.isVisible('.mtray')) await page.keyboard.press('Escape');
    }
    check(moved && !(await page.isVisible('.mtray')), `${g} ${w}: a tap in the tray plays that card and closes the tray`);
    await page.context().close();
  };
  await trayGame('spider', 'og.spider.v1', 320, 'light');
  await trayGame('spider', 'og.spider.v1', 390, 'dark');
  await trayGame('suitsort', 'og.suitsort.v1', 320, 'dark');
  await trayGame('suitsort', 'og.suitsort.v1', 390, 'light');

  // Wide screens keep the one-tap move: no tray at 1024.
  for (const [g, key] of [['spider', 'og.spider.v1'], ['suitsort', 'og.suitsort.v1']]) {
    const ctx = await browser.newContext({ viewport: { width: 1024, height: 900 }, reducedMotion: 'reduce', serviceWorkers: 'block' });
    ctx.on('request', (r) => requested.add(r.url()));
    const page = await ctx.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    await page.goto(BASE + 'games/' + g + '/');
    await page.waitForSelector('.cols .col .pc', { state: 'attached' });
    await page.waitForTimeout(300);
    const lane = await page.evaluate(() => document.querySelector('.cols .col').getBoundingClientRect().width);
    let moved = false;
    const ncol = await page.locator('.cols .col').count();
    for (let i = 0; i < ncol && !moved; i++) {
      await page.click(`.cols .col[data-pile="${i}"] .pc:last-child`);
      // gate: wait up to 1 s for the save (a fixed 120 ms was too short beside other test runs)
      moved = await page.waitForFunction((k) => ((JSON.parse(localStorage.getItem(k) || 'null')) || { moves: [] }).moves.length > 0, key, { timeout: 1000 }).then(() => true, () => false);
    }
    check(lane >= 44 && moved && !(await page.isVisible('.mtray')), `${g} 1024: columns ${lane.toFixed(1)} px, a tap moves at once, no tray`);
    await ctx.close();
  }

  const outside = [...requested].filter((u) => !u.startsWith(`http://127.0.0.1:${PORT}/`));
  check(outside.length === 0, 'no outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log(failures ? `\n${failures} check(s) failed` : '\nAll checks passed');
  process.exit(failures ? 1 : 0);
})();
