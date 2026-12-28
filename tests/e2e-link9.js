// Browser test for the Chinese New Year festival (v1.240.0, offline-apps-design/linked-games/cny/DESIGN.md). At 390 and
// 320, light, the clock faked per context, in 2 years: on 8 Feb 2027 and 27 Jan 2028 Home shows the Chinese New Year
// banner (with the red packet line) and the top-bar drawing, Pip Town hangs its lantern string; on 5 Feb 2027 and
// 21 Feb 2027 neither shows. A win opens the day's red packet (+2, the banner says opened, one a day). The Collection lists
// 5 festivals with this year's dates; in season the Mandarin back has no Buy, after it 50. The Mandarin back goes on
// Klondike, the Lion hat on your Pip. No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8675-8699] node tests/e2e-link9.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link9');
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
  const [lo, hi] = (process.env.E2E_PORTS || '8675-8699').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 120, life: 120 }, x || {}));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = 'http://127.0.0.1:' + PORT + '/';
  const BASE = 'http://127.0.0.1:' + PORT + SUB;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  require('./e2e-more').patch(browser);   // v1.251.0: buttons in the More sheet stay clickable by id
  const requested = new Set(), errors = [];
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(250); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f }); };

  // One context a (width, day): the clock is faked to that local day, 10:00.
  async function open(W, day) {
    const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', reducedMotion: 'reduce' });
    await context.addInitScript((d) => {
      const a = d.split('-'), T = new Date(+a[0], +a[1] - 1, +a[2], 10).getTime(), R = Date, off = T - R.now();
      class F extends R { constructor(...x) { if (!x.length) super(R.now() + off); else super(...x); } static now() { return R.now() + off; } }
      globalThis.Date = F;
    }, day);
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(W + ' ' + day + ' ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(W + ' ' + m.text()); });
    page.on('dialog', (d) => d.accept());
    const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
    const get = (k) => page.evaluate((k) => JSON.parse(localStorage.getItem(k) || 'null'), k);
    const put = (o) => page.evaluate((o) => { localStorage.clear(); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, o);
    const noScroll = async (tag) => check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), tag + ': no sideways scroll');
    return { context, page, go, get, put, noScroll };
  }

  try {
    for (const W of [390, 320]) {
      const tag = String(W);
      for (const [day, left, dates] of [['2027-02-08', 13, '6-20 Feb 2027'], ['2028-01-27', 14, '26 Jan-9 Feb 2028']]) {
        const y = day.slice(0, 4);
        let c = await open(W, day);
        await c.go(BASE); await c.put({ 'og.link.v1': LINK() }); await c.go(BASE); await sleep(300);
        check(await c.page.isVisible('#fsn') && /Chinese New Year/.test(await c.page.textContent('#fsn-n')), tag + ' ' + y + ': Home shows the Chinese New Year banner');
        const t0 = await c.page.textContent('#fsn-s');
        check(/0 of 5/.test(t0) && new RegExp(left + ' days left').test(t0) && /Red packet: \+2 on your first win today/.test(t0), tag + ' ' + y + ': 0 of 5, ' + left + ' days left, red packet line');
        check(await c.page.isVisible('#fsd') && (await c.page.$$('#fsd svg g')).length >= 4, tag + ' ' + y + ': top-bar drawing');
        await c.noScroll(tag + ' ' + y + ' Home');
        if (y === '2027') await shot(c.page, 'home-cny-' + W);
        // a win: the red packet
        const r = await c.page.evaluate(() => window.OGLink.note(localStorage, 'klondike', { result: 'win' }));
        check(r && r.packet && r.packet.n === 2, tag + ' ' + y + ': a win opens a red packet of 2');
        const r2 = await c.page.evaluate(() => window.OGLink.note(localStorage, 'sudoku', { result: 'win' }));
        check(!r2 || !r2.packet, tag + ' ' + y + ': one red packet a day');
        await c.go(BASE); await sleep(300);
        const t1 = await c.page.textContent('#fsn-s');
        check(/1 of 5/.test(t1) && /Red packet opened today/.test(t1), tag + ' ' + y + ': banner 1 of 5, packet opened');
        if (y === '2027') await shot(c.page, 'home-cny-packet-' + W, '#fsn');
        // Collection
        await c.put({ 'og.link.v1': LINK() });
        await c.go(BASE + 'passport/#collection'); await sleep(400);
        await c.page.click('[data-f="festival"]'); await sleep(200);
        check(await c.page.$$eval('.cf-row', (a) => a.length) === 5, tag + ' ' + y + ': Collection lists 5 festivals');
        const row = await c.page.textContent('.cf-row[data-fest="cny"]');
        check(row.indexOf(dates) >= 0 && /On now/.test(row), tag + ' ' + y + ': CNY row says ' + dates + ', On now');
        await c.noScroll(tag + ' ' + y + ' Collection');
        if (y === '2027') {
          await shot(c.page, 'collection-cny-' + W, '.cf-row[data-fest="cny"]');
          await c.page.click('.cf-row[data-fest="cny"] [data-id="cards.back.mandarin"]'); await sleep(200);
          check(!(await c.page.$('#cl-sheet [data-act="buy"]')) && /is on now/.test(await c.page.textContent('#cl-sheet')), tag + ' in season: the Mandarin back has no Buy');
          await shot(c.page, 'sheet-mandarin-' + W, '#cl-sheet .in');
        }
        // Pip Town: the lantern string, a Pip in the Lion hat
        await c.put({ 'og.link.v1': LINK({ own: { 'avatar.hat.lion': day }, wear: { hat: 'avatar.hat.lion' } }) });
        await c.go(BASE + 'town/'); await sleep(400);
        check((await c.page.$$('#tw-sky .tw-fest > g')).length === 9, tag + ' ' + y + ': Pip Town hangs the lantern string');
        check(/d8433b/.test(await c.page.innerHTML('#tw-me')), tag + ' ' + y + ': Pip wears the Lion hat');
        await c.noScroll(tag + ' ' + y + ' Pip Town');
        if (y === '2027') await shot(c.page, 'town-cny-' + W, '.tw-hero');
        await c.context.close();
      }
      // ---- Outside the window: the day before and the day after (2027)
      for (const day of ['2027-02-05', '2027-02-21']) {
        const c = await open(W, day);
        await c.go(BASE); await c.put({ 'og.link.v1': LINK() }); await c.go(BASE); await sleep(300);
        check(!(await c.page.isVisible('#fsn')) && !(await c.page.isVisible('#fsd')), tag + ' ' + day + ': no banner, no drawing');
        const r = await c.page.evaluate(() => window.OGLink.note(localStorage, 'klondike', { result: 'win' }));
        check(!r || !r.packet, tag + ' ' + day + ': no red packet');
        await c.go(BASE + 'town/'); await sleep(300);
        check(!(await c.page.$('#tw-sky .tw-fest')), tag + ' ' + day + ': Pip Town has no lantern string');
        if (day === '2027-02-21') {
          await c.put({ 'og.link.v1': LINK() });
          await c.go(BASE + 'passport/#collection'); await sleep(400);
          await c.page.click('[data-f="festival"]'); await sleep(200);
          check(/Back on 26 Jan 2028/.test(await c.page.textContent('.cf-row[data-fest="cny"]')), tag + ' after: the row says Back on 26 Jan 2028');
          await c.page.click('.cf-row[data-fest="cny"] [data-id="cards.back.mandarin"]'); await sleep(200);
          const sh = await c.page.textContent('#cl-sheet');
          check(/Buy for 50/.test(sh) && /comes back on 26 Jan 2028/.test(sh), tag + ' after: Mandarin back Buy for 50, comes back 26 Jan 2028');
          await shot(c.page, 'sheet-mandarin-after-' + W, '#cl-sheet .in');
          // the look in Klondike
          await c.put({ 'og.link.v1': LINK({ own: { 'cards.back.mandarin': '2027-02-20' } }), 'og.cards.looks.v1': JSON.stringify({ back: 'mandarin' }) });
          await c.go(BASE + 'games/klondike/'); await sleep(500);
          check(await c.page.evaluate(() => document.documentElement.classList.contains('lk-back-mandarin')), tag + ' Klondike: the Mandarin back is on');
          await c.noScroll(tag + ' Klondike');
          await shot(c.page, 'look-klondike-' + W);
        }
        await c.context.close();
      }
    }
  } catch (e) { failures++; console.log('FAIL exception ' + (e && e.stack || e)); }

  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log('e2e-link9: ' + passes + ' pass, ' + failures + ' fail, ' + outside.length + ' outside requests');
  process.exit(failures ? 1 : 0);
})();
