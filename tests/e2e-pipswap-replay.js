// Browser test for Pip Swap Replay new boards (v1.268.1, games/pipswap/ui/replay.js). At 390 x 844 and 320 x 568
// (light only): the button shows on the Worlds screen only while one of the 20 new-board levels has stars, is at least
// 44 px tall and on screen with no sideways scroll; the sheet lists the levels, opens with focus on No; Esc, No and a tap
// off it change nothing; Yes clears those stars only (others, days, items, map kept), the levels and the next ones stay
// open, the Collection's World 1 and 2 boss items stay open, the button hides, and a reload keeps it all.
// 0 outside requests, no errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-pipswap-replay.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port.js');
const E = require('../games/pipswap/pipswap.js');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pipswap-replay');
const SHOTS = process.argv[3] || '';
const SUB = '/' + path.basename(ROOT) + '/';
const KEY = 'og.pipswap.v1';
const IDS = [11, 18, 141, 32, 143, 51, 53, 58, 70, 76, 148, 92, 149, 115, 118, 132, 135, 166, 171, 176];
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LINK = JSON.stringify({ v: 1, on: 1, coins: 10, life: 10 });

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
    for (const [W, H] of [[390, 844], [320, 568]]) {
      const tag = W + 'x' + H;
      const cx = await browser.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light' });
      cx.on('request', (r) => { if (!r.url().startsWith(ORIGIN)) outside.add(r.url()); });
      const page = await cx.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const open = async () => { await go(BASE + 'games/pipswap/?seed=7'); await page.waitForFunction(() => window.__pipswap && window.PipSwapUI && window.PipSwapUI.replayOpen); };
      // seed from another page: the game saves its own state on pagehide
      const seed = async (o) => { await go(BASE + 'credits.html'); await page.evaluate((o) => { localStorage.clear(); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, o); };
      const raw = () => page.evaluate((k) => localStorage.getItem(k), KEY);
      const shot = async (name) => { if (SHOTS) { await sleep(150); await page.screenshot({ path: path.join(SHOTS, name + '-' + W + '.png') }); } };
      const shown = (sel) => page.evaluate((s) => { const e = document.querySelector(s); return !!e && !e.hidden && !!e.offsetParent; }, sel);

      // a fresh save: no button
      await seed({});
      await open();
      check(!(await shown('#b-replay')), tag + ': a new player sees no Replay new boards button');
      // a save without any of the 20 won (World 1 levels 1-11): no button
      const b11 = {}; for (let p = 1; p <= 11; p++) b11[E.idAt(0, p)] = { st: 3, sc: 1 };
      await seed({ [KEY]: JSON.stringify({ v: 2, best: b11, open: {}, hint: false, tries: 0, items: {} }) });
      await open();
      check(!(await shown('#b-replay')), tag + ': none of the 20 won: no button');

      // the save: World 1 all won but Boss 2, World 2 up to 15 and Boss 1, a Daily, a bag, Pip on the map
      const best = {};
      for (let p = 1; p <= 21; p++) best[E.idAt(0, p)] = { st: 2, sc: 100 + p };
      for (let p = 1; p <= 15; p++) best[E.idAt(1, p)] = { st: 3, sc: 200 + p };
      best[E.idAt(1, 21)] = { st: 1, sc: 50 };
      await seed({ [KEY]: JSON.stringify({ v: 2, best, open: {}, days: { '2026-12-28': { st: 3, sc: 900 } }, hint: false, tries: 4, items: { snap: 2 }, map: { at: { 0: 11 }, gate: { 0: 1, 1: 1 } } }), 'og.link.v1': LINK });
      await open();
      const b = await page.evaluate(() => { const e = document.querySelector('#b-replay').getBoundingClientRect(); return { h: e.height, l: e.left, r: e.right }; });
      check(await shown('#b-replay'), tag + ': the button shows (5 of the 20 won)');
      check(b.h >= 44 && b.l >= 0 && b.r <= W + 0.5, tag + ': the button is 44 px or more and on screen (' + b.h.toFixed(1) + ')');
      check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), tag + ': no sideways scroll');
      const calm0 = await page.evaluate(() => [window.OGLink.itemOf(localStorage, 'pipswap.mode.calm').open, window.OGLink.itemOf(localStorage, 'pipswap.buttons.wood').open]);
      check(calm0[0] && calm0[1], tag + ': Calm Swap and Wood Toggles open before');
      const before = await raw();
      const openState = () => page.evaluate((ids) => { const E = window.PipSwap, sv = window.PipSwapUI.sv; return E.WORLDS.flatMap((W) => W.ids.filter((n) => E.levelOpen(sv, n))); }, IDS);
      const op0 = await openState();
      await shot('replay-button');

      // the sheet: Esc, No, a tap off it change nothing
      await page.tap('#b-replay');
      await page.waitForSelector('#rpl.show');
      check(await page.evaluate(() => document.activeElement.id === 'rp-no'), tag + ': the sheet opens with focus on No');
      const words = await page.evaluate(() => [document.querySelector('#rp-list').textContent, document.querySelector('#rp-yes').textContent]);
      check(/World 1: 12, 14, Boss 1\. World 2: 33, Boss 1\./.test(words[0]) && words[1] === 'Yes, clear 5 levels', tag + ': the sheet lists them: ' + words.join(' / '));
      const pb = await page.evaluate(() => { const p = document.querySelector('#rpl .panel').getBoundingClientRect(); return p.left >= 0 && p.right <= innerWidth + 0.5 && p.bottom <= innerHeight + 1; });
      check(pb, tag + ': the sheet fits the screen');
      const hs = await page.evaluate(() => ['rp-yes', 'rp-no'].map((id) => document.getElementById(id).getBoundingClientRect().height));
      check(hs.every((h) => h >= 44), tag + ': sheet buttons 44 px or more');
      await shot('replay-sheet');
      await page.keyboard.press('Escape');
      check(!(await page.evaluate(() => document.querySelector('#rpl').classList.contains('show'))) && (await raw()) === before, tag + ': Esc closes it, nothing changes');
      await page.tap('#b-replay'); await page.waitForSelector('#rpl.show');
      await page.tap('#rp-no');
      check((await raw()) === before && (await page.evaluate(() => document.activeElement.id === 'b-replay')), tag + ': No closes it, nothing changes, focus back on the button');
      await page.tap('#b-replay'); await page.waitForSelector('#rpl.show');
      await page.mouse.click(4, 4);
      check(!(await page.evaluate(() => document.querySelector('#rpl').classList.contains('show'))) && (await raw()) === before, tag + ': a tap off the sheet closes it, nothing changes');

      // Yes
      await page.tap('#b-replay'); await page.waitForSelector('#rpl.show');
      await page.tap('#rp-yes');
      await sleep(100);
      const a = JSON.parse(await raw()), o = JSON.parse(before);
      const cleared = IDS.filter((n) => o.best[n]);
      check(cleared.length === 5 && cleared.every((n) => !a.best[n]), tag + ': Yes clears the 5 won new-board levels');
      check(Object.keys(o.best).filter((k) => !IDS.includes(+k)).every((k) => JSON.stringify(a.best[k]) === JSON.stringify(o.best[k])), tag + ': every other star stays');
      check(JSON.stringify(a.days) === JSON.stringify(o.days) && JSON.stringify(a.items) === JSON.stringify(o.items) && JSON.stringify(a.map) === JSON.stringify(o.map) && a.tries === o.tries, tag + ': Daily, bag, map and tries stay');
      check(JSON.stringify(await openState()) === JSON.stringify(op0), tag + ': the same levels and bosses stay open');
      check(!(await shown('#b-replay')) && /5 levels cleared/.test(await page.evaluate(() => document.querySelector('#toast').textContent)), tag + ': the button hides; a toast says it');
      const calm1 = await page.evaluate(() => [window.OGLink.itemOf(localStorage, 'pipswap.mode.calm').open, window.OGLink.itemOf(localStorage, 'pipswap.buttons.wood').open]);
      check(calm1[0] && calm1[1], tag + ': Calm Swap and Wood Toggles stay open');
      await shot('replay-done');

      // reload: kept; World 1's map has 12 open and not won, 13 open
      await open();
      check(!(await shown('#b-replay')), tag + ': after a reload no button');
      check(JSON.stringify(await openState()) === JSON.stringify(op0), tag + ': after a reload the same levels stay open');
      await page.evaluate(() => document.querySelector('.wcard[data-w="0"]').click());
      await page.waitForSelector('#wmap:not([hidden])');
      const nodes = await page.evaluate(() => { const E = window.PipSwap, q = (n) => document.querySelector('.node[data-lv="' + n + '"]'); return [q(11), q(E.idAt(0, 13)), q(141)].map((e) => [!e.disabled, e.classList.contains('won')]); });
      check(nodes[0][0] && !nodes[0][1] && nodes[1][0] && nodes[1][1] && nodes[2][0] && !nodes[2][1], tag + ': on the map 12 and Boss 1 are open and not won; 13 is open and won');
      await cx.close();
    }
  } finally {
    await browser.close(); server.kill();
  }
  check(outside.size === 0, '0 outside requests' + (outside.size ? ': ' + [...outside].slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  console.log(`e2e-pipswap-replay: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
