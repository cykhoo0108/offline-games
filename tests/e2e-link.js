// Browser test for Linked games (v1.223.0: js/link.js, Home chip and Rewards card, the Passport, Pip Swap Snap and Spool).
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8600-8624] node tests/e2e-link.js [outDir] [shotsDir]
// At 390 and 320: a fresh Home (chip 0, no badge, no card); a Target Sums daily won on its page (through Stats.record):
// the "+1 Snap for Pip Swap" toast with Open; Home: chip Pennies, red badge 1, the ☰ Passport row badge, the Rewards card
// (Snap with Claim, stamp and Pennies Added); x hides it (still hidden after a reload, the badge stays); the chip opens the
// Passport with Rewards at the top; 2 more Maths dailies: a Spool and the card is back; Claim on Home posts the Snap;
// opening Pip Swap claims the Spool, both land in the bag (toast), the card and badge go; the level card bag tiles with
// New; placing a Snap in level 1; the next day the hidden card shows again; the switch off hides chip, row and card and
// pays nothing. No sideways scroll, 0 outside requests, no page errors.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link');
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
  const [lo, hi] = (process.env.E2E_PORTS || '8600-8624').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = `http://127.0.0.1:${PORT}/`;
  const BASE = `http://127.0.0.1:${PORT}${SUB}`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  const shot = async (page, name) => { if (SHOTS) await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: false }); };

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light' });
      context.on('request', (r) => requested.add(r.url()));
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(tag + ' ' + String(e)));
      page.on('console', (m) => { if (m.type() === 'error') errors.push(tag + ' ' + m.text()); });
      const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
      const link = () => page.evaluate(() => JSON.parse(localStorage.getItem('og.link.v1') || 'null'));
      const wide = () => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);
      const vis = (sel) => page.isVisible(sel);
      // A daily won on a Maths page, through the real hook (Stats.record -> OGLink.note -> 'oglink').
      const winDaily = async (dir, id) => { await go(BASE + 'games/' + dir + '/'); await page.evaluate((g) => Stats.record(g, { result: 'win', daily: true, level: 'l1' }), id); };

      // 1. A fresh Home
      await go(BASE);
      await page.evaluate(() => localStorage.clear()); await page.reload();
      check(await vis('#ln-chip') && (await page.textContent('#ln-coins')) === '0', tag + ': fresh Home: the coin chip, 0');
      check(!(await vis('#ln-badge')) && !(await vis('#rw')), tag + ': no badge, no Rewards card');
      const order = await page.evaluate(() => { const b = document.querySelector('.bar.hb'); const c = [...b.children].map((e) => e.id); return c.indexOf('ln-chip') < c.indexOf('q-open'); });
      check(order, tag + ': the chip is left of Search');
      await shot(page, 'after-home-fresh-' + W);

      // 2. Target daily: toast
      await winDaily('target', 'target');
      await page.waitForSelector('.ln-toast:not([hidden])', { timeout: 3000 }).catch(() => {});
      const toast = await page.textContent('.ln-toast').catch(() => '');
      check(toast.includes('+1 Snap for Pip Swap') && toast.includes('Open'), tag + ': Maths daily toast: +1 Snap for Pip Swap, Open');
      check(/games\/pipswap\/$/.test(await page.getAttribute('.ln-toast a', 'href')), tag + ': Open goes to Pip Swap');
      check(await page.evaluate(() => { const r = document.querySelector('.ln-toast').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth; }), tag + ': the toast fits');
      await shot(page, 'after-toast-' + W);

      // 3. Home: chip, badge, ☰ row, card (after the badge pop)
      await go(BASE); await sleep(600);
      check((await page.textContent('#ln-coins')) === '7', tag + ': chip 7 (stamp 5, first win 1, daily 1)');
      const bd = await page.evaluate(() => { const b = document.getElementById('ln-badge'), r = b.getBoundingClientRect(); return { hidden: b.hidden, t: b.textContent, w: r.width, right: r.right, vw: innerWidth }; });
      check(await vis('#ln-badge') && bd.t === '1', tag + ': red badge 1 (items only) ' + JSON.stringify(bd));
      check(await vis('#rw'), tag + ': the Rewards card shows');
      const rows = await page.$$eval('#rw-list .rw-row', (l) => l.map((e) => e.className + '|' + e.textContent));
      check(rows.length === 3 && /rw-item/.test(rows[0]) && rows[0].includes('1 Snap') && rows[0].includes('Claim'), tag + ': Snap row first, with Claim');
      check(rows.some((r) => r.includes('New stamp') && r.includes('Added')) && rows.some((r) => r.includes('+2 Pennies') && r.includes('Added')), tag + ': stamp and Pennies say Added');
      const below = await page.evaluate(() => { const c = document.getElementById('continue-wrap'), r = document.getElementById('rw'); return !!(c.compareDocumentPosition(r) & Node.DOCUMENT_POSITION_FOLLOWING); });
      check(below, tag + ': the card sits under Continue');
      check(await wide(), tag + ': Home: no sideways scroll');
      await shot(page, 'after-home-rewards-' + W);
      await page.click('#menu-open');
      check(await vis('#m-pass') && (await page.textContent('#m-pass-n')) === '1', tag + ': ☰ Passport row with badge 1');
      await shot(page, 'after-menu-' + W);
      await page.keyboard.press('Escape');

      // 4. x hides it for now
      await page.click('#rw-x');
      check(!(await vis('#rw')) && await vis('#ln-badge'), tag + ': x hides the card; the badge stays');
      await page.reload();
      check(!(await vis('#rw')), tag + ': still hidden after a reload');
      check(((await link()).wait || {}).snap === 1, tag + ': nothing lost on x');
      await page.click('#ln-chip'); await page.waitForSelector('#pp'); await page.waitForLoadState('load');   // #pp is parsed before the page's scripts run
      check(await vis('#rw') && (await page.textContent('#rw-list')).includes('1 Snap'), tag + ': chip opens the Passport, Rewards at the top');
      check(await page.evaluate(() => document.getElementById('rw').getBoundingClientRect().top < document.querySelector('.pp-bal').getBoundingClientRect().top), tag + ': Rewards above the balance');

      // 5. Two more Maths dailies: a Spool; the card is back
      await winDaily('letters', 'letters');
      await winDaily('barmodels', 'barmodels');
      await go(BASE);
      check(await vis('#rw') && (await page.textContent('#ln-badge')) === '2', tag + ': a new item (Spool) brings the card back, badge 2');
      check((await page.textContent('#rw-list')).includes('1 Spool') && (await page.textContent('#rw-list')).includes('3 Maths dailies'), tag + ': the Spool row');
      // 6. Claim the Snap on Home
      await page.click('#rw-list .rw-item button[data-item="snap"]');
      await sleep(700);
      check((await page.textContent('#ln-badge')) === '1', tag + ': Claim: badge 1');
      check(await page.evaluate(() => JSON.parse(localStorage.getItem('og.mail.v1')).box.pipswapsnap === 1), tag + ': the Snap is in Pip Swap\u2019s mail box');

      // Passport page at this width
      await go(BASE + 'passport/');
      check(await page.getAttribute('#pp-tabs [aria-selected="true"]', 'id') === 'pp-t-maths', tag + ': Passport opens on Maths');
      check((await page.textContent('#pp-of')) === '3 of 7 stamps' && (await page.$$('#pp-stamps .pp-st:not(.empty)')).length === 3, tag + ': Maths page: 3 of 7 stamps');
      check((await page.textContent('#pp-mt')).includes('Sent'), tag + ': Maths today: Snap sent');
      check(await wide(), tag + ': Passport: no sideways scroll');
      await shot(page, 'after-passport-' + W);
      await page.focus('#pp-t-maths'); await page.keyboard.press('ArrowRight');
      check(await page.getAttribute('#pp-tabs [aria-selected="true"]', 'id') === 'pp-t-word', tag + ': arrow keys move the tabs');

      // 7. Open Pip Swap: claims the Spool; both land in the bag
      await go(BASE + 'games/pipswap/');
      await page.waitForFunction(() => window.__pipswap);
      await page.waitForFunction(() => document.getElementById('toast').textContent.length > 0, null, { timeout: 3000 }).catch(() => {});
      check((await page.textContent('#toast')).includes('From your Passport: 1 Snap and 1 Spool'), tag + ': Pip Swap toast: from your Passport');
      const sv = await page.evaluate(() => window.__pipswap.save().items);
      check(sv.snap === 1 && sv.spool === 1, tag + ': bag Snap 1, Spool 1');
      check(await page.evaluate(() => document.documentElement.dataset.themeOnly === 'light'), tag + ': Pip Swap light only');
      await page.click('.wcard[data-w="0"]'); await page.click('.node[data-lv="1"]');
      check((await page.$$('#lc-bag .bt')).length === 3 && (await page.$$('#lc-bag .bt .new')).length === 2, tag + ': level card bag: 3 tiles, 2 New');
      check((await page.textContent('#lc-bag')).includes('tap Snap or Spool, then a plain button'), tag + ': how to place');
      await sleep(700); await shot(page, 'after-pipswap-card-' + W);
      await page.click('#lc-go'); await page.waitForSelector('#v-play:not([hidden])');
      check(await page.isVisible('#items [data-item="snap"]') && await page.isVisible('#items [data-item="spool"]'), tag + ': Snap and Spool by the goals');
      await page.click('#items [data-item="snap"]');
      check(await page.getAttribute('#items [data-item="snap"]', 'aria-pressed') === 'true', tag + ': Snap picked: placing');
      const at = await page.evaluate(() => { const S = window.__pipswap.state(); for (let i = 0; i < 64; i++) if (window.PipSwapItems.canPlace(S, i)) return i; return -1; });
      const xy = await page.evaluate((i) => { const b = document.querySelector('#cv').getBoundingClientRect(), c = window.__pipswap.cell(); return [b.left + c.ox + (i % 8) * c.cell + c.cell / 2, b.top + c.oy + Math.floor(i / 8) * c.cell + c.cell / 2]; }, at);
      await shot(page, 'after-pipswap-placing-' + W);
      await page.mouse.click(xy[0], xy[1]);
      await sleep(300);
      const after = await page.evaluate((i) => { const S = window.__pipswap.state(); return { sp: window.PipSwap.spec(S.p[i]), moves: S.moves, ml: S.ml, bag: window.__pipswap.save().items.snap || 0 }; }, at);
      check(after.sp === 3 && after.bag === 0, tag + ': the tapped button is a Snap, the bag 0');
      check(!(await page.isVisible('#items [data-item="snap"]')), tag + ': no Snap left: its button goes');
      check(await page.evaluate(() => { const b = document.querySelector('#board').getBoundingClientRect(); return b.right <= innerWidth + 0.5 && b.left >= 0; }) && await wide(), tag + ': the board still fits');
      await shot(page, 'after-pipswap-placed-' + W);

      // 8. Home: nothing waits: no card, no badge
      await go(BASE);
      check(!(await vis('#rw')) && !(await vis('#ln-badge')), tag + ': all claimed: no card, no badge');
      // 9. Next day: a card hidden with x shows again
      await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('og.link.v1')); s.wait = { snap: 1 }; s.iseq = s.seq; s.hid = { s: s.seq, d: '2000-01-01' }; localStorage.setItem('og.link.v1', JSON.stringify(s)); });
      await page.reload();
      check(await vis('#rw'), tag + ': hidden yesterday, items still wait: the card is back');
      // 10. Switch off
      await page.click('#menu-open'); await page.click('#m-cfg');
      check((await page.textContent('#ln-toggle')) === 'Linked games: On', tag + ': Configuration: Linked games On');
      await shot(page, 'after-config-' + W);
      await page.click('#ln-toggle');
      check((await page.textContent('#ln-toggle')) === 'Linked games: Off', tag + ': switched Off');
      await page.keyboard.press('Escape');
      check(!(await vis('#ln-chip')) && !(await vis('#rw')), tag + ': Off: chip and card hide');
      await page.click('#menu-open');
      check(!(await vis('#m-pass')), tag + ': Off: no Passport row');
      await page.keyboard.press('Escape');
      const c0 = (await link()).coins;
      await page.evaluate(() => Stats.record('golf', { result: 'win' }));
      check((await link()).coins === c0 && !(await link()).stamps.golf, tag + ': Off: nothing new comes in');
      await go(BASE + 'passport/');
      await page.click('#pp-foot a'); await page.waitForSelector('#ln-toggle', { state: 'visible', timeout: 3000 }).catch(() => {});
      check(await page.evaluate(() => document.getElementById('cfg-sheet').open), tag + ': ../#config opens Configuration');
      await context.close();
    }
    const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
    check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(', ') : ''));
    check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  } catch (e) {
    failures++; console.log('FAIL crashed: ' + (e && e.stack || e));
  } finally {
    await browser.close();
    server.kill();
  }
  console.log('e2e-link: ' + passes + ' pass, ' + failures + ' fail');
  process.exit(failures ? 1 : 0);
})();
