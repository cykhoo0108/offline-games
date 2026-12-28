// Browser test for Linked games Phase 7 (v1.233.0, offline-apps-design/linked-games/phase7/NOTES.md), gated modes. At 390 and
// 320, light: Chess Shuffled start locked on a fresh save (the New game box says its task, a tap keeps Normal), open after
// 5 wins vs the computer (a shuffled game starts); Sudoku Cross locked (the pick says so, a C- link does not start), open
// after 5 Expert+ wins (a Cross game: diagonals tinted, its rule line, no daily); Nonogram Pip pack locked in the gallery,
// open after 30 puzzles (10 pictures, one plays); the Collection's Gated modes block, a Ready Cross, Claim, Play it in
// Sudoku. Dark: Sudoku Cross diagonals in dark colours. No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8650-8674] node tests/e2e-link7.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link7');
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
  const [lo, hi] = (process.env.E2E_PORTS || '8650-8674').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 60, life: 60 }, x || {}));
// games: { id: { won, sums, best } }
const STATS = (games) => { const g = {}; Object.keys(games).forEach((k) => { const x = games[k]; g[k] = { played: x.won || 0, won: x.won || 0, streak: 0, bestStreak: 0, lastDay: null, best: x.best || {}, sums: x.sums || {}, dist: {} }; }); return JSON.stringify({ v: 1, games: g }); };

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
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
      const get = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const seed = (o, theme) => page.evaluate(([o, theme]) => { localStorage.clear(); localStorage.setItem('og.theme.v1', theme || 'light'); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, [o, theme]);
      await go(BASE);

      // 1. Chess, fresh: Shuffled start locked
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS({ chess: { sums: { easy: 2, two: 4 } } }) });
      await go(BASE + 'games/chess/');
      await sleep(300); if (!(await page.isVisible('#setup.show'))) await page.click('#new');
      await page.waitForSelector('#setup.show');
      check(await page.locator('#su-shuf.lk[aria-disabled="true"]').count() === 1, tag + ': Chess: Shuffled start locked');
      const lk = await page.textContent('#su-lock');
      check(await page.isVisible('#su-lock') && /Win 5 games vs the computer/.test(lk) && /2 of 5/.test(lk), tag + ': Chess: its task, 2 of 5 (two-player games do not count)');
      await page.click('#su-shuf', { force: true });   // aria-disabled: a tap still says the task
      check(await page.getAttribute('#su-shuf', 'aria-pressed') === 'false', tag + ': Chess: a tap keeps Normal');
      await shot(page, 'after-chess-locked-' + W, '#setup .panel');
      await page.click('#su-go');
      await sleep(300);
      check((await get('og.chess.v1') || {}).n == null, tag + ': Chess: the new game is a Normal start');
      check(await wide(), tag + ': Chess no sideways scroll');

      // 2. Chess with 5 wins vs the computer: open, a shuffled game starts
      await seed({ 'og.link.v1': LINK({ on: 0 }), 'og.stats.v1': STATS({ chess: { sums: { easy: 3, hard: 2 } } }) });
      await go(BASE + 'games/chess/');
      await sleep(300); if (!(await page.isVisible('#setup.show'))) await page.click('#new');
      await page.waitForSelector('#setup.show');
      check(await page.locator('#su-shuf.lk').count() === 0 && !(await page.isVisible('#su-lock')), tag + ': Chess: open by its own route, Linked games off too');
      await page.click('#su-shuf');
      await page.click('#su-go');
      await sleep(300);
      const cg = await get('og.chess.v1') || {};
      check(typeof cg.n === 'number' && cg.n !== 518, tag + ': Chess: a Shuffled start game (' + cg.n + ')');

      // 3. Sudoku, fresh: Cross locked
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS({ sudoku: { won: 4, sums: { top: 2 } } }) });
      await go(BASE + 'games/sudoku/?p=C-00042');
      await page.waitForSelector('.cell');
      await sleep(400);
      check(/Cross is locked/.test(await page.textContent('#status')) && /2 of 5/.test(await page.textContent('#status')), tag + ': Sudoku: a C- link says locked, 2 of 5');
      check(((await get('og.sudoku.v1')) || {}).difficulty !== 'cross', tag + ': Sudoku: the C- link did not start');
      check(await page.textContent('#difficulty option[value="cross"]') === 'Cross (locked)', tag + ': Sudoku: the pick says locked');
      await page.selectOption('#difficulty', 'cross');
      await sleep(300);
      check(await page.inputValue('#difficulty') !== 'cross' && /Cross is locked/.test(await page.textContent('#status')), tag + ': Sudoku: picking Cross says locked and keeps the level');

      // 4. Sudoku with 5 Expert+ wins: a Cross game
      await seed({ 'og.link.v1': LINK({ on: 0 }), 'og.stats.v1': STATS({ sudoku: { won: 5, sums: { top: 5 } } }) });
      await go(BASE + 'games/sudoku/');
      await page.waitForSelector('.cell');
      check(await page.textContent('#difficulty option[value="cross"]') === 'Cross', tag + ': Sudoku: Cross open by its own route (off too)');
      await page.selectOption('#difficulty', 'cross');
      await page.waitForFunction(() => { const s = JSON.parse(localStorage.getItem('og.sudoku.v1') || 'null'); return s && s.difficulty === 'cross'; });
      await sleep(300);
      const sg = await get('og.sudoku.v1');
      check(/^C-\d{5}$/.test(sg.code), tag + ': Sudoku: a Cross code ' + sg.code);
      check(await page.locator('#board.cross .cell.dg').count() === 17 && await page.isVisible('#cross-line'), tag + ': Sudoku: 17 diagonal cells tinted, the rule line shows');
      const tint = await page.evaluate(() => { const a = [...document.querySelectorAll('.cell.dg')].find((e) => !/sel|rel|same/.test(e.className)), b = [...document.querySelectorAll('.cell')].find((e) => !/dg|sel|rel|same/.test(e.className)); return [getComputedStyle(a).backgroundColor, getComputedStyle(b).backgroundColor]; });
      check(tint[0] !== tint[1], tag + ': Sudoku: the tint differs from a plain cell ' + tint.join(' / '));
      check(/^C-/.test(await page.textContent('#code')), tag + ': Sudoku: the code shows');
      await shot(page, 'after-sudoku-cross-' + W, 'main');
      await page.click('#daily');
      await sleep(200);
      check(/no daily/.test(await page.textContent('#status')) && (await get('og.sudoku.v1')).code === sg.code, tag + ': Sudoku: Cross has no daily');
      await page.reload(); await page.waitForSelector('.cell.dg');
      check(await page.inputValue('#difficulty') === 'cross', tag + ': Sudoku: Cross reloads');
      check(await wide(), tag + ': Sudoku no sideways scroll');

      // 5. Nonogram, fresh: the Pip pack locked in the gallery
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS({ nonogram: { won: 12 } }) });
      await go(BASE + 'games/nonogram/');
      await page.waitForSelector('.nc');
      await page.click('#gallery summary');
      check(await page.locator('#ng-pack.ng-pack-lock').count() === 1 && /12 of 30/.test(await page.textContent('#ng-pack')), tag + ': Nonogram: Pip pack locked, 12 of 30');
      await shot(page, 'after-nonogram-locked-' + W, '#gallery');
      await go(BASE + 'games/nonogram/?p=P10-0001');
      await page.waitForSelector('.nc'); await sleep(300);
      check(/Pip pack is locked/.test(await page.textContent('#status')) && ((await get('og.nonogram.v1')) || {}).code !== 'P10-0001', tag + ': Nonogram: a P link does not start while locked');

      // 6. Nonogram with 30 solved: 10 pictures, one plays
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS({ nonogram: { won: 30 } }), 'og.nonogram.pics.v1': JSON.stringify(['P10-0001']) });
      await go(BASE + 'games/nonogram/');
      await page.waitForSelector('.nc');
      await page.click('#gallery summary');
      check(await page.locator('#ng-pack [data-code^="P"]').count() === 10 && /1 of 10/.test(await page.textContent('#gallery-body h3')), tag + ': Nonogram: 10 Pip pack pictures, 1 solved');
      await shot(page, 'after-nonogram-pack-' + W, '#gallery');
      await page.click('#ng-pack [data-code="P10-0002"]');
      await sleep(400);
      check(((await get('og.nonogram.v1')) || {}).code === 'P10-0002', tag + ': Nonogram: a pack picture plays');
      check(await wide(), tag + ': Nonogram no sideways scroll');

      // 7. The Collection: Gated modes, Cross Ready by its link (Futoshiki 7 x 7), Claim, Play it
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS({ chess: { sums: { medium: 3 } }, futoshiki: { won: 1, best: { s7: { timeMs: 99000 } } } }) });
      await go(BASE + 'passport/#collection');
      await page.click('#cl-filt [data-f="modes"]');
      check(/Gated modes/.test(await page.textContent('#cl-list')) && await page.locator('#cl-list .cl-tile[data-id$=".mode.shuffled"], #cl-list .cl-tile[data-id="sudoku.mode.cross"], #cl-list .cl-tile[data-id="nonogram.mode.pip"]').count() === 3, tag + ': Collection: 3 gated mode tiles');
      check(/Early modes/.test(await page.textContent('#cl-list')) && await page.locator('#cl-list .cl-tile.mode').count() === 3, tag + ': Collection: the 3 early modes still there');
      check(await page.locator('#cl-list .cl-tile.ready[data-id="sudoku.mode.cross"]').count() === 1 && await page.locator('#cl-list .cl-tile.lock[data-id="chess.mode.shuffled"]').count() === 1, tag + ': Collection: Cross Ready, Shuffled start locked');
      check(await page.locator('#cl-filt [data-f="looks"]').count() === 1, tag + ': filters');
      await shot(page, 'after-collection-modes-' + W, '#cl');
      await page.click('#cl-list [data-id="sudoku.mode.cross"]');
      const sh = await page.textContent('#cl-sheet');
      check(/a mode, new rules/.test(sh) && /Expert or harder/.test(sh) && /Futoshiki/.test(sh) && /30 Pip Pennies/.test(sh), tag + ": Cross sheet: routes and Pennies");
      check(await page.locator('#cl-sheet a[href*="?try="]').count() === 0, tag + ': Cross sheet: no Try for a mode');
      await shot(page, 'after-sheet-cross-' + W, '#cl-sheet .in');
      await page.click('#cl-sheet [data-act="claim"]');
      await sleep(200);
      check(!!(await get('og.link.v1')).own['sudoku.mode.cross'] && await page.locator('#cl-sheet a[href$="games/sudoku/"]').count() === 1 && /Play it in Sudoku/.test(await page.textContent('#cl-sheet')), tag + ': Claim: owned, Play it in Sudoku');
      await page.click('#cl-sheet [data-act="x"]');
      await page.click('#cl-filt [data-f="looks"]');
      check(await page.locator('#cl-list .cl-tile[data-id*=".mode."]').count() === 0, tag + ': Looks does not list modes');
      check(await wide(), tag + ': Collection no sideways scroll');
      await context.close();
    }

    // 8. Dark: Sudoku Cross diagonals in dark colours
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, colorScheme: 'dark' });
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push('dark ' + String(e)));
    page.on('dialog', (d) => d.accept());
    await page.goto(BASE);
    await page.evaluate((s) => { localStorage.clear(); localStorage.setItem('og.theme.v1', 'dark'); localStorage.setItem('og.stats.v1', s); }, STATS({ sudoku: { won: 5, sums: { top: 5 } } }));
    await page.goto(BASE + 'games/sudoku/?p=C-00042');
    await page.waitForSelector('#board.cross .cell.dg');
    const dk = await page.evaluate(() => { const a = [...document.querySelectorAll('.cell.dg')].find((e) => !/sel|rel|same/.test(e.className)); return [document.documentElement.getAttribute('data-theme'), getComputedStyle(a).backgroundColor]; });
    const nums = (dk[1].replace(/^color\(srgb/, '').match(/[\d.]+/g) || []).map(Number), rgb = /^color\(/.test(dk[1]) ? nums.map((v) => v * 255) : nums;
    check(dk[0] === 'dark' && rgb.length >= 3 && rgb[0] + rgb[1] + rgb[2] < 3 * 110, 'dark: Cross diagonals in a dark tint ' + dk[1]);
    if (SHOTS) await page.locator('main').screenshot({ path: path.join(SHOTS, 'after-sudoku-cross-dark-390.png') });
    await context.close();
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-link7: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
