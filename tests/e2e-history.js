// Browser test for the one reward loop (v1.252.0, offline-apps-design/new-ideas/reward-loop/DESIGN.md): Home's coin chip
// opens the Passport's stamp book in 1 tap (on screen at 320 x 568), the hub bar (Stamps | Collection | Links | History |
// Town, 44 px, one row) on the Passport and on Pip Town, the History tab (an old v1.251 save migrated: dated rows newest
// first, Before history, the filter by game), and the "You got" card after a win on a game that had no toast before
// (Klondike: stamp + Pennies + the Town spend line, one button). 390 and 320 wide, light and dark (Town light only).
// No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8600-8624] node tests/e2e-history.js [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const SHOTS = process.argv[2] || '';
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

// A v1.251.5 save: no hx, no hm. 3 stamps, Sudoku's lot lit up, 80 Pennies (140 earned), a Collection piece.
function oldSave() {
  const t = new Date(), p = (n) => (n < 10 ? '0' : '') + n, day = (k) => { const d = new Date(t.getFullYear(), t.getMonth(), t.getDate() - k); return d.getFullYear() + '-' + p(d.getMonth() + 1) + '-' + p(d.getDate()); };
  return {
    v: 1, on: 1, coins: 80, life: 140, day: day(1), hi: day(1), t: {}, stamps: { sudoku: day(9), word: day(3), hidden: day(1) }, dsticks: {}, pages: {}, wait: {},
    iseq: 0, hid: null, seq: 2, seen: 2, log: [{ s: 1, d: day(9), k: 'stamp', g: 'sudoku', n: 5 }, { s: 2, d: day(2), k: 'build', g: 'sudoku', n: -40 }],
    town: { sudoku: 2 }, pd: { sudoku: 6, word: 1 }, own: { 'xiangqi.pieces.modern': day(4) }
  };
}

(async () => {
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`, BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  try {
    for (const scheme of ['light', 'dark']) for (const [W, Hh] of [[390, 844], [320, 568]]) {
      const tag = W + ' ' + scheme;
      const ctx = await browser.newContext({ viewport: { width: W, height: Hh }, deviceScaleFactor: 2, hasTouch: true, colorScheme: scheme });
      ctx.on('request', (r) => requested.add(r.url()));
      const page = await ctx.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const shot = async (name, full) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '-' + W + '-' + scheme + '.png'), fullPage: !!full }); };
      await go(BASE);
      await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('og.link.v1', JSON.stringify(s)); localStorage.setItem('og.stats.v1', JSON.stringify({ v: 1, games: { sudoku: { played: 3, won: 3, streak: 0, bestStreak: 1, lastDay: null, best: { easy: { timeMs: 192000 } }, sums: {}, dist: {} } } })); }, oldSave());
      // 1. Home: the chip opens the stamp book in 1 tap.
      await go(BASE);
      await page.waitForSelector('#ln-chip:not([hidden])', { timeout: 4000 }).catch(() => {});
      check(/passport\/#stamps$/.test(await page.getAttribute('#ln-chip', 'href')), tag + ': Home chip -> passport/#stamps');
      await page.click('#ln-chip');
      await page.waitForSelector('#pp-stamps li', { timeout: 4000 }).catch(() => {});
      check(/passport\/(#stamps)?$/.test(page.url()), tag + ': one tap opens the Passport');
      const book = await page.evaluate(() => { const r = document.getElementById('pp-page').getBoundingClientRect(); return { top: r.top, h: innerHeight }; });
      check(book.top < book.h - 120, tag + ': the stamp book is on screen (top ' + Math.round(book.top) + ' of ' + book.h + ')');
      const hub = await page.evaluate(() => Array.from(document.querySelectorAll('#hub button, #hub a')).map((b) => { const r = b.getBoundingClientRect(); return { t: b.textContent.trim(), h: r.height, top: Math.round(r.top), r: r.right }; }));
      check(hub.length === 5 && hub.every((b) => b.h >= 44) && new Set(hub.map((b) => b.top)).size === 1 && hub.every((b) => b.r <= W), tag + ': hub bar, 5 parts, one row, 44 px: ' + JSON.stringify(hub));
      check(await wide(), tag + ': Passport no sideways scroll');
      await shot('passport-stamps', true);
      // 2. History: migrated rows, Before history, filter.
      await page.click('#pp-tab-h');
      await page.waitForSelector('#hx .hx-list li', { timeout: 3000 }).catch(() => {});
      const hx = await page.evaluate(() => ({ days: Array.from(document.querySelectorAll('#hx .hx-day')).map((e) => e.textContent), rows: Array.from(document.querySelectorAll('#hx li b')).map((e) => e.textContent), stampsHidden: getComputedStyle(document.getElementById('pp-page')).display === 'none' }));
      check(hx.stampsHidden, tag + ': History hides the stamp book');
      check(hx.days[0] === 'Yesterday' && hx.days[hx.days.length - 1] === 'Before history', tag + ': days newest first, Before history last: ' + hx.days.join('|'));
      check(hx.rows.includes('Stamp: Sudoku') && hx.rows.includes('Got Modern') && hx.rows.some((t) => /Town stage/.test(t)) && hx.rows.includes('Earned 100 Pip Pennies'), tag + ': rows: ' + hx.rows.join('|'));
      check(/#history$/.test(page.url()), tag + ': #history in the address');
      const sel = await page.evaluate(() => document.getElementById('hx-g').getBoundingClientRect().height);
      check(sel >= 44, tag + ': filter 44 px');
      const tiny = await page.evaluate(() => Array.from(document.querySelectorAll('#hx *')).filter((e) => e.childNodes.length && Array.from(e.childNodes).some((n) => n.nodeType === 3 && n.textContent.trim()) && parseFloat(getComputedStyle(e).fontSize) < 12).length);
      check(tiny === 0, tag + ': no History text under 12 px (' + tiny + ')');
      check(await wide(), tag + ': History no sideways scroll');
      await shot('history', true);
      await page.selectOption('#hx-g', 'sudoku');
      const only = await page.evaluate(() => Array.from(document.querySelectorAll('#hx li b')).map((e) => e.textContent));
      check(only.includes('Stamp: Sudoku') && !only.includes('Stamp: Word'), tag + ': filter Sudoku: ' + only.join('|'));
      if (scheme === 'dark') {
        const bg = await page.evaluate(() => getComputedStyle(document.querySelector('.hx-list')).backgroundColor);
        check(/rgb\((\d+), \1, \1\)|rgb\(2\d, 2\d, 2\d\)/.test(bg) && !/rgb\(2[45]\d/.test(bg), tag + ': History list is dark (' + bg + ')');
      }
      // 3. Pip Town: the same bar, Town current, links back to the Passport.
      await go(BASE + 'town/');
      await page.waitForSelector('.hub-tw', { timeout: 3000 }).catch(() => {});
      const th = await page.evaluate(() => Array.from(document.querySelectorAll('.hub-tw a')).map((a) => ({ t: a.textContent.trim(), h: a.getBoundingClientRect().height, cur: a.getAttribute('aria-current'), href: a.getAttribute('href'), r: a.getBoundingClientRect().right })));
      check(th.length === 5 && th.every((a) => a.h >= 44 && a.r <= W) && th[4].cur === 'page' && th[3].href === '../passport/#history', tag + ': Town hub bar: ' + JSON.stringify(th));
      check(await wide(), tag + ': Town no sideways scroll');
      await shot('town-hub');
      await page.click('.hub-tw a[href$="#history"]');
      await page.waitForSelector('#hx .hx-list li', { timeout: 3000 }).catch(() => {});
      check(await page.isVisible('#hx'), tag + ': Town -> History opens the History tab');
      // 4. A win on Klondike (no toast there before v1.252.0): the "You got" card.
      await go(BASE + 'games/klondike/');
      await page.waitForFunction(() => window.OGLink && window.OGLinkUI && window.Stats, null, { timeout: 5000 }).catch(() => {});
      await page.evaluate(() => window.Stats.record('klondike', { result: 'win' }));
      await page.waitForSelector('.lt-card:not([hidden])', { timeout: 3000 }).catch(() => {});
      await sleep(450);   // the slide-in ends
      const card = await page.evaluate(() => { const c = document.querySelector('.lt-card'); if (!c) return null; const r = c.getBoundingClientRect(); const a = c.querySelector('.lt-go'); return { rows: Array.from(c.querySelectorAll('.lt-rows b')).map((b) => b.textContent), spend: c.querySelector('.lt-spend').hidden ? '' : c.querySelector('.lt-spend').textContent, href: a.getAttribute('href'), go: a.textContent, ah: a.getBoundingClientRect().height, xh: c.querySelector('.lt-x').getBoundingClientRect().height, l: r.left, r: r.right, b: r.bottom, H: innerHeight }; });
      check(card && card.rows[0] === 'Stamp: Klondike' && card.rows.some((t) => /Pip Pennies/.test(t)), tag + ': You got: ' + JSON.stringify(card && card.rows));
      check(card && /Enough to build/.test(card.spend) && /town\/$/.test(card.href) && card.go === 'Build in Town', tag + ': the spend line and Build in Town: ' + JSON.stringify(card && [card.spend, card.href, card.go]));
      check(card && card.ah >= 44 && card.xh >= 44 && card.l >= 0 && card.r <= W && card.b <= card.H, tag + ': card fits, 44 px buttons');
      await shot('you-got');
      await ctx.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = Array.from(requested).filter((u) => !u.startsWith(ORIGIN) && !/^(data|blob|about):/.test(u));
  check(outside.length === 0, '0 outside requests (' + outside.slice(0, 3).join(' ') + ')');
  check(errors.length === 0, 'no page errors: ' + errors.slice(0, 5).join(' | '));
  console.log(`e2e-history: ${passes} passed, ${failures} failed`);
  process.exit(failures ? 1 : 0);
})();
