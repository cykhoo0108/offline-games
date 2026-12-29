// Browser test for Spider Red & Black (Linked games Phase 7.2, item spider.mode.two,
// offline-apps-design/linked-games/phase7-2/spider/NOTES.md). At 390 and 320, light, and 390 dark: locked when fresh
// (the line says the task and the count, a tap starts nothing, an SPR link does not open), the count from Stats,
// open by its own route (3 wins at 2+ suits, Linked games off) and once claimed in the Collection; a Red & Black deal
// (SPR code, no daily, a tap move by the alternating rule); a win records Stats under 'two' and leaves w2 as it was;
// Enter # takes an SPR code; a suit level leaves the mode. No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8760-8779] node tests/e2e-spider-mode.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');
const M = require('../games/spider/spider-mode.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-spider-mode');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.spider.v1';
// A won Red & Black deal (found by tools/spider-sim.js's casual bot): the moves from the deal to the last run home.
const WIN = { code: 'SPR-00051', moves: [[2,5,1],[0,6,1],[2,1,1],[1,2,2],[2,9,3],[6,9,2],[1,6,1],[1,2,1],[1,8,1],[1,3,1],[0,2,1],[0,7,1],[8,2,2],[8,6,1],[4,8,1],[8,6,2],[4,8,1],[1,3,1],[4,2,1],[4,1,1],[4,3,1],[8,4,2],[5,8,2],[7,1,2],[8,0,3],[6,2,4],[7,8,1],[7,0,1],[9,0,2],[8,9,1],[0,8,4],[8,6,4],[9,8,4],[9,7,1],[5,9,1],[8,7,4],[0,8,3],[0,9,1],[5,0,1],[5,2,1],[5,0,1],[3,9,1],[6,5,5],[6,8,1],[6,0,1],[6,0,1],[8,0,4],[3,8,3],[9,6,2],[0,9,7],[6,0,2],[7,6,4],[5,7,5],[1,5,2],[5,6,2],[2,5,8],[7,2,7],[10],[1,4,1],[5,0,1],[0,7,2],[1,8,1],[4,8,2],[7,1,3],[7,2,1],[3,2,1],[3,1,1],[9,4,1],[9,6,8],[9,7,1],[8,9,2],[10],[1,6,1],[2,9,1],[5,8,1],[6,2,2],[5,2,8],[8,1,2],[9,0,2],[9,5,3],[0,9,3],[2,0,9],[6,0,9],[6,1,2],[1,0,4],[9,0,4],[6,3,4],[1,6,1],[0,1,4],[8,0,1],[5,8,3],[8,4,4],[7,8,1],[3,5,4],[3,9,1],[5,9,4],[3,5,1],[10],[6,1,1],[0,6,1],[0,4,1],[1,4,2],[7,1,1],[6,2,2],[8,3,1],[3,5,2],[9,3,1],[3,0,2],[3,6,1],[4,3,4],[10],[0,2,1],[0,7,2],[4,7,1],[4,2,5],[6,5,1],[6,5,1],[9,5,1],[3,9,1],[1,9,1],[1,7,8],[5,8,4],[4,1,1],[9,4,1],[2,0,7],[1,9,1],[4,2,3],[9,1,6],[2,9,6],[9,8,8],[2,4,2],[8,2,11],[4,8,2],[2,5,8],[2,4,2],[2,7,1],[0,7,7],[1,2,6],[5,0,10],[8,5,2],[0,8,10],[7,1,1],[1,8,1],[8,0,12],[8,1,1],[0,8,9],[0,1,3],[2,0,1],[7,6,1],[2,8,1],[7,9,1],[10],[2,6,1],[2,8,5],[6,0,2],[1,6,1],[8,3,6],[8,3,1],[9,0,1],[1,5,3],[6,9,2],[7,1,1],[9,7,3],[7,4,8],[4,5,9],[0,4,4],[0,3,1],[3,5,9],[4,1,6],[3,1,5]] };

let failures = 0, passes = 0;
function check(ok, msg) {
  if (ok) passes++; else failures++;
  if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg);
}
function free(port) {
  return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); });
}
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8760-8779').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 60, life: 60 }, x || {}));
const STATS = (w2) => JSON.stringify({ v: 1, games: { spider: { played: w2, won: w2, streak: 0, bestStreak: w2, lastDay: null, best: {}, sums: { w2 }, dist: {} } } });

(async () => {
  if (!M.replay(M.fromCode(WIN.code), WIN.moves).won) { console.log('FAIL the win fixture no longer wins'); process.exit(1); }
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = 'http://127.0.0.1:' + PORT + '/';
  const BASE = 'http://127.0.0.1:' + PORT + SUB;
  const GAME = BASE + 'games/spider/';
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const requested = new Set(), errors = [];
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(250); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f }); };

  try {
    for (const [W, theme] of [[390, 'light'], [320, 'light'], [390, 'dark']]) {
      const tag = W + ' ' + theme;
      const context = await browser.newContext({ viewport: { width: W, height: W === 320 ? 568 : 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: theme, reducedMotion: 'reduce' });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(tag + ' ' + m.text()); });
      page.on('dialog', (d) => d.accept());
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const get = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const seed = async (o) => { await go(BASE + 'credits.html'); await page.evaluate(([o, th]) => { localStorage.clear(); localStorage.setItem('og.theme.v1', th); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, [o, theme]); };
      const game = async (q) => { await go(GAME + (q || '')); await page.waitForFunction((k) => !!localStorage.getItem(k), KEY); await page.waitForSelector('.pc', { state: 'attached' }); await sleep(80); };
      await go(BASE);

      // 1. Fresh, Linked games on: locked
      await seed({ 'og.link.v1': LINK() });
      await game();
      check(await page.locator('#mode-btn.lk').count() === 1, tag + ': locked button');
      const ln = await page.textContent('#mode-lk');
      check(await page.isVisible('#mode-lk') && /Win 3 Spider games at 2 or 4 suits/.test(ln) && /0 of 3/.test(ln), tag + ': the line says the task, 0 of 3 (' + ln + ')');
      const code0 = (await get(KEY)).code;
      await page.click('#mode-btn');
      await sleep(150);
      check((await get(KEY)).code === code0 && !(await get(KEY)).mode, tag + ': a tap on the locked button starts nothing');
      check(/locked/.test(await page.textContent('#status')) && await page.locator('#mode-lk.hit').count() === 1, tag + ': it says locked, the line shakes');
      await shot(page, 'after-locked-' + W + '-' + theme, 'main.spider');
      await game('?p=SPR-00005');
      check(!/^SPR/.test((await get(KEY)).code), tag + ': an SPR link does not open while locked');
      check(await wide(), tag + ': locked: no sideways scroll');

      // 2. Two wins at 2 suits: 2 of 3
      await seed({ 'og.link.v1': LINK(), 'og.stats.v1': STATS(2) });
      await game();
      check(/2 of 3/.test(await page.textContent('#mode-lk')), tag + ': 2 wins at 2+ suits: 2 of 3');

      // 3. Own route, Linked games off: open; a Red & Black deal
      await seed({ 'og.link.v1': LINK({ on: 0 }), 'og.stats.v1': STATS(3) });
      await game();
      check(await page.locator('#mode-btn:not(.lk)').count() === 1 && await page.isHidden('#mode-lk'), tag + ': open by its own route (Linked games off)');
      await page.click('#mode-btn');
      await page.waitForFunction((k) => /^SPR-/.test((JSON.parse(localStorage.getItem(k)) || {}).code), KEY);
      let sv = await get(KEY);
      check(sv.mode === 'two' && !sv.daily && /^SPR-\d{5}$/.test(await page.textContent('#code')), tag + ': a Red & Black deal, its SPR code shown');
      check(await page.getAttribute('#mode-btn', 'aria-pressed') === 'true' && await page.locator('.levels .btn[data-ns][aria-pressed="true"]').count() === 0, tag + ': the mode button is pressed, no suit level');
      check(await page.isDisabled('#daily'), tag + ': no daily in Red & Black');
      // one tap move: the hint's move, by tapping its card
      const trayPick = async (sel) => {
        if (!(await page.isVisible('.mtray'))) return;
        const c = await page.getAttribute(sel, 'data-c');
        await page.click(`.mtray .mt-card[data-c="${c}"]`);
      };
      const mv = await page.evaluate(() => {
        const s = JSON.parse(localStorage.getItem('og.spider.v1')), d = SpiderMode.fromCode(s.code), b = SpiderMode.replay(d, s.moves).board;
        const list = SpiderMode.moves(b).filter((m) => SpiderMode.bestMove(b, m[0], b.cols[m[0]].length - m[2]));
        const m = list[0]; return m ? { p: m[0], k: b.cols[m[0]].length - m[2], best: SpiderMode.bestMove(b, m[0], b.cols[m[0]].length - m[2]) } : null;
      });
      if (mv) {
        await page.click(`#cols .pc[data-p="${mv.p}"][data-k="${mv.k}"]`, { position: { x: 8, y: 5 } });
        // SP-01: under 44 px columns the tap opens the move tray; play the card from there.
        await trayPick(`#cols .pc[data-p="${mv.p}"][data-k="${mv.k}"]`);
        await sleep(150);
        sv = await get(KEY);
        check(sv.moves.length === 1 && JSON.stringify(sv.moves[0]) === JSON.stringify(mv.best), tag + ': a tap moves by the Red & Black rule');
      } else check(true, tag + ': (no tap move on this deal)');
      check(/Red &amp; Black|Red & Black/.test(await page.innerHTML('.howto-body')), tag + ': How to play has the rule');
      await shot(page, 'after-play-' + W + '-' + theme, 'main.spider');
      check(await wide(), tag + ': play: no sideways scroll');

      // 4. A win: Stats under 'two', w2 stays 3
      await seed({ 'og.link.v1': LINK({ on: 0 }), 'og.stats.v1': STATS(3), 'og.spider.level': 'two',
        [KEY]: JSON.stringify({ code: WIN.code, ns: 4, mode: 'two', daily: null, moves: WIN.moves.slice(0, -1), undos: 0, hints: 0, elapsed: 60000, paused: false, won: false }) });
      await game();
      await page.click('#resume').catch(() => {});
      await sleep(100);
      const last = WIN.moves[WIN.moves.length - 1];
      const k = await page.evaluate((p) => document.querySelectorAll('#cols .col')[p].querySelectorAll('.pc').length, last[0]) - last[2];
      await page.click(`#cols .pc[data-p="${last[0]}"][data-k="${k}"]`, { position: { x: 8, y: 5 } });
      // SP-01: under 44 px columns the tap opens the move tray; play the card from there.
      await trayPick(`#cols .pc[data-p="${last[0]}"][data-k="${k}"]`);
      await page.waitForSelector('#overlay.show', { timeout: 5000 }).catch(() => {});
      check(await page.isVisible('#overlay') && /Red & Black/.test(await page.textContent('#ov-text')), tag + ': the win panel says Red & Black');
      const st = (await get('og.stats.v1')).games.spider;
      check(st.best.two && st.best.two.score > 0 && st.won === 4, tag + ': Stats records the win under two');
      check(st.sums.w2 === 3, tag + ': a Red & Black win does not count toward w2');
      await shot(page, 'after-win-' + W + '-' + theme, '#overlay .panel');

      // 5. Claimed in the Collection (no wins): open; Enter # takes an SPR code; a suit level leaves the mode
      await seed({ 'og.link.v1': LINK({ own: { 'spider.mode.two': '2026-12-28' } }) });
      await game();
      check(await page.locator('#mode-btn:not(.lk)').count() === 1, tag + ': open once claimed in the Collection');
      await page.click('#enter');
      await page.fill('#code-input', 'SPR-00007');
      await page.click('#code-go');
      await sleep(150);
      sv = await get(KEY);
      check(sv.code === 'SPR-00007' && sv.mode === 'two', tag + ': Enter # plays an SPR code');
      await page.click('.levels .btn[data-ns="2"]');
      await sleep(150);
      sv = await get(KEY);
      check(/^SP2-/.test(sv.code) && !sv.mode && !(await page.isDisabled('#daily')), tag + ': 2 suits leaves Red & Black');
      await game('?p=SPR-00009');
      check((await get(KEY)).code === 'SPR-00009', tag + ': an SPR link opens once open');
      check(await wide(), tag + ': no sideways scroll');
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, 'outside requests: ' + outside.length + (outside.length ? ' ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'page errors: ' + errors.length + (errors.length ? ' ' + errors.slice(0, 3).join(' | ') : ''));
  console.log('e2e-spider-mode: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
