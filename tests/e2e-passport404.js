// Browser test for the "You got" card's button after a missed daily won late (v1.283.1 fix, offline-apps-design/
// reviews/passport-404): the Passport's Missed dailies buys a ticket, the game opens that day, a real win shows the card,
// and its "Open Passport" goes to <site>/passport/ (200), not <site>/games/<id>/passport/ (the GitHub 404 a phone saw:
// the first card built its hrefs before js/link-toast.js knew the site root). CalcuDoku, Futoshiki and Sudoku, served
// under a sub-path like GitHub Pages. 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8600-8624] node tests/e2e-passport404.js
const path = require('path');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const SUB = '/' + path.basename(ROOT) + '/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function free(port) { return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); }); }
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8600-8624').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

function save() {
  const t = new Date(), p = (n) => (n < 10 ? '0' : '') + n, day = (k) => { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - k); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  return { v: 1, on: 1, coins: 80, life: 140, day: day(1), hi: day(1), t: {}, stamps: { sudoku: day(9), calcudoku: day(9), futoshiki: day(9) }, dsticks: {}, pages: {}, wait: {}, iseq: 0, hid: null, seq: 0, seen: 0, log: [] };
}
// [id, Passport row name, page global with fromCode (Latin games) or null (Sudoku keeps its solution in the save)]
const GAMES = [['calcudoku', 'CalcuDoku', 'CalcuDoku'], ['futoshiki', 'Futoshiki', 'Futoshiki'], ['sudoku', 'Sudoku', null]];

(async () => {
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`, BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  try {
    for (const [id, name, glob] of GAMES) {
      const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
      ctx.on('request', (r) => requested.add(r.url()));
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(id + ' ' + String(e)));
      const navs = [];
      page.on('response', (r) => { if (r.request().isNavigationRequest() && r.request().frame() === page.mainFrame()) navs.push([r.status(), r.url()]); });
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      await go(BASE);
      await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('og.link.v1', JSON.stringify(s)); }, save());
      await go(BASE + 'passport/');
      const row = page.locator('#pl-rows .pl-row', { hasText: name });
      check(await row.count() === 1, id + ': a Missed dailies row');
      await row.locator('.pl-b').click();
      await page.waitForURL(new RegExp('games/' + id + '/'));
      await sleep(1200);
      const todo = await page.evaluate(([id, glob]) => {
        const s = JSON.parse(localStorage.getItem('og.' + id + '.v1')), sol = glob ? window[glob].fromCode(s.code).solution : s.solution, a = [];
        for (let i = 0; i < sol.length; i++) if (s.values[i] !== sol[i]) a.push([i, sol[i]]);
        return a;
      }, [id, glob]);
      check(todo.length > 0, id + ': a late daily to solve (' + todo.length + ' cells)');
      const cells = page.locator('#board .cell');
      for (const [i, v] of todo) { await cells.nth(i).click(); await page.keyboard.press(String(v)); }
      await page.waitForSelector('.ln-toast:not([hidden])', { timeout: 6000 }).catch(() => {});
      const btn = await page.evaluate(() => { const a = document.querySelector('.ln-toast .lt-go'); return a ? { label: a.textContent, href: a.href } : null; });
      check(!!btn && btn.label === 'Open Passport', id + ': the card says Open Passport (' + (btn && btn.label) + ')');
      check(!!btn && btn.href === BASE + 'passport/', id + ': its href is the site Passport (' + (btn && btn.href) + ')');
      navs.length = 0;
      await page.locator('.ln-toast .lt-go').click({ force: true });
      await page.waitForURL(BASE + 'passport/', { timeout: 5000 }).catch(() => {});
      await page.waitForSelector('#pl-late', { timeout: 4000 }).catch(() => {});
      const nav = navs.find((n) => /passport\//.test(n[1]));
      check(!!nav && nav[0] === 200 && nav[1] === BASE + 'passport/', id + ': the tap loads ' + (nav ? nav[0] + ' ' + nav[1] : 'nothing'));
      check(page.url() === BASE + 'passport/' && await page.isVisible('#pl-late'), id + ': the Passport shows (' + page.url() + ')');
      const lk = await page.evaluate(() => JSON.parse(localStorage.getItem('og.link.v1')));
      check(!!(lk.late && lk.late.done && lk.late.done[id] && lk.late.done[id].length), id + ': the late stick is saved');
      await ctx.close();
    }
    const outside = [...requested].filter((u) => !u.startsWith(ORIGIN));
    check(outside.length === 0, 'no outside requests (' + outside.length + ')');
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } finally {
    await browser.close();
    server.kill();
  }
  console.log(`e2e-passport404: ${passes} passed, ${failures} failed`);
  process.exit(failures ? 1 : 0);
})().catch((e) => { console.error(e); process.exit(1); });
