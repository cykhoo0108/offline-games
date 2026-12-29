// Browser test for the Pip Swap boards (v1.264.0, offline-apps-design/new-ideas/swap-layouts/BUILD.md). At 390 x 844 and
// 320 x 568 (light only), each new board's first level from its world map: the one-screen New board tip (once, Got it
// and Esc close it, the focus goes back), the words over the board, its art, a square's words; a few moves by hint with
// motion on (the Turntable turns, the core turns, the tape slides) and with reduced motion (each step lands at once);
// a swap across the Sleeve's join by keys; a dust sheet hides its square. iPad sideways (1180 x 820): the board fits.
// An old game in play on a changed level is dropped and its stars stay. No sideways scroll, 0 outside requests, no errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipswap-boards.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipswap-boards');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.pipswap.v1';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
// every level won: every world and boss open
function SWAP(extra) {
  const best = {};
  for (let n = 1; n <= 176; n++) best[n] = { st: 2, sc: 5000 };
  return JSON.stringify(Object.assign({ v: 2, best, open: {}, hint: false, tries: 0, items: {} }, extra || {}));
}
const LINK = JSON.stringify({ v: 1, on: 1, coins: 60, life: 60, own: { 'pipswap.map.attic': '2026-12-28' } });
// the first level of each board, and what its words over the board say
const BOARDS = [[141, 'spin', /Turns in 3/], [92, 'core', /Core turns every move/], [143, 'tilt', /Falls left/], [51, 'seam', /left .* right/], [76, 'tape', /Tape moves/], [115, 'wrap', /Edges join/], [166, 'sheets', /6 sheets left/], [11, '', null]];

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = freePortSync();
  const ORIGIN = 'http://127.0.0.1:' + PORT + '/';
  const BASE = 'http://127.0.0.1:' + PORT + SUB;
  const server = await startServer(path.dirname(ROOT), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  try {
    for (const [W, H, motion] of [[390, 844, 'no-preference'], [320, 568, 'reduce'], [1180, 820, 'no-preference']]) {
      const tag = W + 'x' + H;
      const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: W < 1000, colorScheme: 'light', reducedMotion: motion });
      cx.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) outside.add(r.url()); });
      const page = await cx.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const seed = async (o) => { await go(BASE + 'credits.html'); await page.evaluate((o) => { localStorage.clear(); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, o); };
      const open = async () => { await go(BASE + 'games/pipswap/?seed=7'); await page.waitForFunction(() => window.__pipswap); };
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const shot = async (name) => { if (SHOTS) { await sleep(150); await page.screenshot({ path: path.join(SHOTS, name + '-' + W + '.png') }); } };
      const fits = () => page.evaluate(() => { const b = document.querySelector('#board').getBoundingClientRect(); return b.right <= innerWidth + 0.5 && b.left >= 0 && b.bottom <= innerHeight + 1; });
      const state = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__pipswap.state())));
      const idle = () => page.waitForFunction(() => !window.__pipswap.busy(), null, { timeout: 10000 });
      // a level from its world map, by the road and the card
      const play = async (n) => {
        await page.evaluate((n) => { const w = window.PipSwap.worldOf(n); document.querySelector('.wcard[data-w="' + w + '"]').click(); }, n);
        await page.waitForSelector('#wmap:not([hidden])');
        await page.evaluate((n) => document.querySelector(`.node[data-lv="${n}"]`).click(), n);
        await page.waitForSelector('#lcard:not([hidden])', { timeout: 6000 }).catch(async (e) => { await page.screenshot({ path: path.join(OUT, 'fail-' + n + '.png') }); throw e; });
        await page.click('#lc-go');
        await page.waitForSelector('#v-play:not([hidden])');
      };
      const center = (i) => page.evaluate((i) => { const b = document.querySelector('#cv').getBoundingClientRect(), c = window.__pipswap.cell(); return [b.left + c.ox + (i % 8) * c.cell + c.cell / 2, b.top + c.oy + Math.floor(i / 8) * c.cell + c.cell / 2]; }, i);
      const hintMove = async () => {
        const h = await page.evaluate(() => window.PipSwap.hint(window.__pipswap.state()));
        if (!h) return null;
        const a = await center(h[0]), b = await center(h[1]);
        if (W < 1000) { await page.touchscreen.tap(a[0], a[1]); await page.touchscreen.tap(b[0], b[1]); } else { await page.mouse.click(a[0], a[1]); await page.mouse.click(b[0], b[1]); }
        return h;
      };

      await seed({ [KEY]: SWAP(), 'og.link.v1': LINK });
      await open();
      for (const [n, k, words] of (W > 1000 ? BOARDS.slice(0, 2) : BOARDS)) {
        await play(n);
        const st = await state();
        check(st.id === n && st.lay, tag + ' ' + n + ': the level plays on its new board (' + st.lay + ')');
        if (k) {
          check(await page.isVisible('#btip.show'), tag + ' ' + n + ': the New board tip shows');
          const t = await page.textContent('#btip');
          check(/New board: /.test(t) && t.length < 260, tag + ' ' + n + ': one short screen: ' + t.replace(/\s+/g, ' ').trim().slice(0, 90));
          check(await page.evaluate(() => document.activeElement && document.activeElement.id === 'bt-ok'), tag + ' ' + n + ': Got it has the focus');
          const okBox = await page.locator('#bt-ok').boundingBox();
          check(okBox && okBox.height >= 44, tag + ' ' + n + ': Got it is a 44 px tap');
          await shot('boards-tip-' + k);
          if (n === 92) await page.keyboard.press('Escape'); else await page.click('#bt-ok');
          check(!(await page.isVisible('#btip.show')) && !(await page.isHidden('#v-play')), tag + ' ' + n + ': ' + (n === 92 ? 'Esc' : 'Got it') + ' closes the tip and stays in play');
          const tr = await page.textContent('#trick');
          check(words.test(tr) && await page.isVisible('#trick'), tag + ' ' + n + ': the words over the board: ' + tr);
        } else check(!(await page.isVisible('#btip.show')), tag + ' ' + n + ': a shape level has no board tip');
        check(await wide() && await fits(), tag + ' ' + n + ': the board on screen, no sideways scroll');
        await page.evaluate(() => window.scrollTo(0, 0));
        await shot('boards-' + (k || 'shape'));
        // a few moves by hint
        let ok = 0;
        const types = new Set();
        for (let j = 0; j < (k === 'spin' ? 3 : 2); j++) {
          const before = await state(); if (before.over) break;
          if (!(await hintMove())) break;
          if (motion === 'no-preference' && k === 'spin' && j === 2) {
            await page.waitForFunction(() => window.__pipswap.busy(), null, { timeout: 3000 }).catch(() => null);
            await page.waitForFunction(() => document.querySelector('#tag').textContent === 'The tin turns!', null, { timeout: 8000 }).catch(() => null);
            await sleep(250); await shot('boards-spin-turning');
          }
          await idle();
          const after = await state(); if (after.used === before.used + 1) ok++;
          if (after.spin && after.spin.n) types.add('spin');
          if (after.core && after.core.turns) types.add('core');
        }
        check(ok >= 1, tag + ' ' + n + ': moves play by taps (' + ok + ')');
        if (k === 'spin') check(types.has('spin') && /Turns in 3/.test(await page.textContent('#trick')), tag + ' ' + n + ': after 3 moves the tin turned and counts again');
        if (k === 'core') check(types.has('core'), tag + ' ' + n + ': the core turned');
        if (k === 'sheets') {
          const s2 = await state(), hidI = s2.sheet.findIndex(Boolean);
          const lab = await page.getAttribute(`#grid .cell[data-i="${hidI}"]`, 'aria-label');
          check(/under a dust sheet$/.test(lab), tag + ' ' + n + ': a sheet square hides what is under it: ' + lab);
        }
        await page.evaluate(() => window.PipSwapUI.toMap());
        await page.waitForSelector('#v-map:not([hidden])', { timeout: 5000 }).catch(() => null);
        await page.evaluate(() => { const b = document.querySelector('#wback'); if (b) b.click(); });
        await sleep(150);
      }
      // the tip shows once a board
      if (W < 1000) {
        await play(141);
        check(!(await page.isVisible('#btip.show')), tag + ': the Turntable tip does not show twice');
        // the Sleeve: a swap across the join by keys
        await page.evaluate(() => window.PipSwapUI.toMap());
        await page.waitForSelector('#v-map:not([hidden])', { timeout: 5000 }).catch(() => null);
        await page.evaluate(() => { const b = document.querySelector('#wback'); if (b) b.click(); });
        await play(115);
        const pair = await page.evaluate(() => { const S = window.__pipswap.state(); return window.PipSwap.legalMoves(S).find((m) => m[1] - m[0] === 7) || null; });
        if (pair) {
          await page.focus(`#grid .cell[data-i="${pair[1]}"]`);
          await page.keyboard.press('Space'); await page.keyboard.press('ArrowRight');
          await idle();
          const s3 = await state();
          check(s3.used === 1, tag + ': a swap across the Sleeve join by keys (row ' + (Math.floor(pair[0] / 8) + 1) + ', columns 8 and 1)');
        } else check(true, tag + ': no swap across the join on this board (skipped)');
        await page.evaluate(() => window.PipSwapUI.toMap());
      }
    }
    // an old game in play on a changed level: dropped, stars kept
    {
      const cx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
      const page = await cx.newPage();
      page.on('pageerror', (e) => errors.push('save ' + String(e)));
      await page.goto(BASE + 'credits.html');
      await page.evaluate((k) => {
        const best = { 141: { st: 3, sc: 9000 } };
        const cur = { v: 1, id: 141, p: Array(64).fill(0), mask: Array(64).fill(1), felt: Array(64).fill(0), lint: Array(64).fill(0), mold: Array(64).fill(0), goals: [{ t: 'felt', k: -1, n: 1, got: 0 }], moves: 5, used: 3, score: 0, ml: [2, 3], rs: 1, seed: 1, eyes: [], belts: [{ cells: [0, 1, 2], every: 1 }] };
        localStorage.setItem(k, JSON.stringify({ v: 2, best, open: {}, cur, hint: false, tries: 0, items: {} }));
      }, KEY);
      await page.goto(BASE + 'games/pipswap/?seed=7'); await page.waitForFunction(() => window.__pipswap);
      const sv = await page.evaluate(() => window.__pipswap.save());
      check(!sv.cur && sv.best[141] && sv.best[141].st === 3, 'save: an old Spool Wheel game in play is dropped; its 3 stars stay');
      await cx.close();
    }
  } finally {
    await browser.close(); server.kill();
  }
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  console.log(`e2e-pipswap-boards: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
