// Browser test for the Link Book (v1.243.0, offline-apps-design/linked-games/link-book/DESIGN.md). At 390 and 320, light
// and dark: Passport > Links opens (third tab, arrow keys move between the tabs), Pip Climb's page with Comes in and
// Goes out, home icons, ??? rows with a hint, found rows with a tick (a Chess Medium win opens Short Temper; the row turns
// over once, then not again); group chips and game buttons change the page and are kept; the Any game page; Home's
// Configuration has Show all links (Off), On shows every name with empty rings; #links opens the tab; the files are
// precached. No sideways scroll, 0 outside requests, no page errors.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8700-8724] node tests/e2e-link10.js [outDir] [shotsDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-link10');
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
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8724').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let NAV = 0;
const PASS = () => 'passport/?n=' + (++NAV) + '#links';   // a fresh load each time (a hash change alone does not reload)
const LINK = (x) => JSON.stringify(Object.assign({ v: 1, on: 1, coins: 40, life: 40 }, x || {}));

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort();
  const ORIGIN = 'http://127.0.0.1:' + PORT + '/';
  const BASE = 'http://127.0.0.1:' + PORT + SUB;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await sleep(800);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const requested = new Set(), errors = [];
  const shot = async (page, name, sel) => { if (!SHOTS) return; await sleep(250); const f = path.join(SHOTS, name + '.png'); if (sel) await page.locator(sel).first().screenshot({ path: f }); else await page.screenshot({ path: f, fullPage: true }); };

  async function open(W, theme, motion) {
    const context = await browser.newContext({ viewport: { width: W, height: 844 }, deviceScaleFactor: 2, hasTouch: true, colorScheme: theme, reducedMotion: motion || 'reduce' });
    context.on('request', (r) => requested.add(r.url()));
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(W + ' ' + String(e)));
    page.on('console', (m) => { if (m.type() === 'error' && !/OpenSSL/.test(m.text())) errors.push(W + ' ' + m.text()); });
    const go = async (url) => { for (let i = 0; i < 20; i++) { const r = await page.goto(url).catch(() => null); if (r && r.ok()) return; await sleep(250); } };
    const put = (o) => page.evaluate((o) => { localStorage.clear(); Object.keys(o).forEach((k) => localStorage.setItem(k, o[k])); }, o);
    const noScroll = async (tag) => check(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), tag + ': no sideways scroll');
    return { context, page, go, put, noScroll };
  }
  const rowsOf = (page, h) => page.evaluate((h) => {
    const hs = [...document.querySelectorAll('#lb .lb-h')], i = hs.findIndex((x) => x.textContent.startsWith(h));
    const ul = i >= 0 ? hs[i].nextElementSibling : null;
    return ul && ul.tagName === 'UL' ? [...ul.children].map((li) => ({ id: li.dataset.id, cls: li.className, t: li.querySelector('.lb-t').textContent, tick: !!li.querySelector('.lb-mark svg circle[fill="var(--ok)"]'), ring: !!li.querySelector('.lb-mark svg circle[stroke-dasharray]'), icon: !!li.querySelector('.lb-ic svg') })) : [];
  }, h);

  try {
    for (const theme of ['light', 'dark']) {
      for (const W of [390, 320]) {
        const tag = W + ' ' + theme, c = await open(W, theme);
        await c.go(BASE + 'passport/'); await sleep(300);
        await c.put({ 'og.link.v1': LINK() });
        await c.go(BASE + 'passport/'); await sleep(400);
        const tabs = await c.page.$$eval('#pp-top [role="tab"]', (b) => b.map((x) => x.textContent.trim()));
        check(JSON.stringify(tabs.map((x) => x.replace(/\s*\d*$/, ''))) === '["Stamps","Collection","Links","History"]', tag + ': 4 tabs Stamps, Collection, Links, History (v1.252.0): ' + tabs);
        await c.page.click('#pp-tab-l'); await sleep(300);
        check(await c.page.isVisible('#lb') && !(await c.page.isVisible('#cl')) && !(await c.page.isVisible('#pp-page')), tag + ': Links shows alone');
        check(/#links$/.test(c.page.url()), tag + ': #links in the address');
        check((await c.page.textContent('#lb-ph')) === 'Pip Climb', tag + ': opens on Pip Climb (nothing played)');
        let inR = await rowsOf(c.page, 'Comes in'), outR = await rowsOf(c.page, 'Goes out');
        check(inR.length >= 7 && outR.length >= 5, tag + ': Comes in ' + inR.length + ', Goes out ' + outR.length);
        check(inR.concat(outR).every((r) => r.icon), tag + ': every row has an icon');
        const t = inR.find((r) => r.id === 'open.temper');
        check(t && /hid/.test(t.cls) && /^\?\?\?/.test(t.t) && /Warrior pact/.test(t.t) && !/Short Temper/.test(t.t) && !t.tick && !t.ring, tag + ': Short Temper not found: ???, hint A Warrior pact, no tick: ' + JSON.stringify(t));
        check(/0 of \d+ links found/.test(await c.page.textContent('.lb-head p')), tag + ': 0 found');
        await c.noScroll(tag + ' Links');
        if (W === 390 && theme === 'light') { await shot(c.page, 'links-new-' + W + '-' + theme); }
        // arrows on the top tabs
        await c.page.focus('#pp-tab-l'); await c.page.keyboard.press('ArrowRight'); await sleep(200);
        check(await c.page.evaluate(() => document.activeElement.id === 'pp-tab-h' && !document.getElementById('lb').offsetParent), tag + ': ArrowRight from Links goes to History (v1.252.0)');
        await c.page.keyboard.press('ArrowLeft'); await sleep(200);
        check(await c.page.evaluate(() => document.activeElement.id === 'pp-tab-l'), tag + ': ArrowLeft back to Links');

        // A Chess Medium win, in the game's own way (Stats.record goes through OGLink.note): Short Temper opens.
        await c.page.evaluate(() => { const L = window.OGLink, s = localStorage; L.note(s, 'chess', { result: 'win', extra: { medium: true } }); L.note(s, 'hidden-div', { result: 'win', daily: true }); });
        await c.go(BASE + PASS()); await sleep(250);
        check(await c.page.isVisible('#lb'), tag + ': #links opens the tab');
        inR = await rowsOf(c.page, 'Comes in');
        const f = inR.find((r) => r.id === 'open.temper');
        check(f && /found/.test(f.cls) && /Short Temper/.test(f.t) && /Beat the computer/.test(f.t) && f.tick, tag + ': Short Temper found: name, task, tick');
        check(/1 of \d+ links found/.test(await c.page.textContent('.lb-head p')), tag + ': 1 found');
        check(await c.page.evaluate(() => !!JSON.parse(localStorage.getItem('og.link.book.v1')).f['open.temper']), tag + ': the book keeps it');
        if (theme === 'light' || W === 390) await shot(c.page, 'links-found-' + W + '-' + theme);
        // Chess's page goes out to Pip Climb; via the group chips
        await c.page.click('#lb [data-grp="two"]'); await sleep(200);
        check((await c.page.textContent('#lb-ph')) === 'Chess', tag + ': Two players chip opens its first game, Chess');
        outR = await rowsOf(c.page, 'Goes out');
        check(outR.some((r) => r.id === 'open.temper' && r.tick), tag + ': Chess goes out: Short Temper, found');
        await c.page.click('#lb [data-g="xiangqi"]'); await sleep(200);
        check((await c.page.textContent('#lb-ph')) === 'Chinese Chess', tag + ': game button opens Chinese Chess');
        await c.page.click('#lb [data-grp="maths"]'); await sleep(200);
        outR = await rowsOf(c.page, 'Goes out');
        check((await c.page.textContent('#lb-ph')) === 'Hidden Sums' && outR.some((r) => r.id === 'mail.snap' && r.tick), tag + ': Hidden Sums: the Snap for Pip Swap, found');
        await c.page.click('#lb [data-grp="any"]'); await sleep(200);
        const anyR = await rowsOf(c.page, 'Any game gives');
        check((await c.page.textContent('#lb-ph')) === 'Any game' && anyR.length >= 15 && (await rowsOf(c.page, 'Comes in')).length === 0, tag + ': Any game page, ' + anyR.length + ' rows, no Comes in');
        await c.noScroll(tag + ' Any game');
        await c.page.click('#lb [data-grp="adventure"]'); await sleep(150);
        await c.go(BASE + PASS()); await sleep(250);
        check((await c.page.textContent('#lb-ph')) === 'Pip Climb', tag + ': the last page is kept');

        // Home: Configuration > Show all links (Off), turn it On
        await c.go(BASE); await sleep(400);
        await c.page.evaluate(() => { const d = document.getElementById('cfg-sheet'); if (!d.open) d.showModal(); });
        await sleep(200);
        const b = await c.page.evaluate(() => { const x = document.getElementById('ln-all'); const r = x.getBoundingClientRect(); return { t: x.textContent, p: x.getAttribute('aria-pressed'), vis: !!x.offsetParent, h: r.height, fits: r.right <= innerWidth + 1 }; });
        check(b.vis && b.t === 'Show all links: Off' && b.p === 'false' && b.h >= 44 && b.fits, tag + ' Home: Show all links: Off, 44 px, fits: ' + JSON.stringify(b));
        await c.page.click('#ln-all'); await sleep(150);
        check((await c.page.textContent('#ln-all')) === 'Show all links: On' && (await c.page.getAttribute('#ln-all', 'aria-pressed')) === 'true', tag + ' Home: tap: On');
        if (W === 390) await shot(c.page, 'config-showall-' + W + '-' + theme, '#cfg-sheet');
        await c.noScroll(tag + ' Home');
        await c.go(BASE + PASS()); await sleep(300);
        inR = await rowsOf(c.page, 'Comes in');
        const s1 = inR.find((r) => r.id === 'open.steady');
        check(await c.page.isVisible('.lb-all') && s1 && /Steady Draw/.test(s1.t) && s1.ring && !s1.tick && !inR.some((r) => /^\?\?\?/.test(r.t)), tag + ': Show all on: every name, empty ring when not found');
        await shot(c.page, 'links-all-' + W + '-' + theme);
        await c.noScroll(tag + ' Show all');
        await c.context.close();
      }
    }
    // The flip: motion on, a link found since the book last looked turns over once.
    {
      const c = await open(390, 'light', 'no-preference');
      await c.go(BASE + 'passport/'); await sleep(300);
      await c.put({ 'og.link.v1': LINK({ open: { 'dice.pact.p-steady': '2027-01-01' } }) });
      await c.go(BASE + PASS()); await sleep(100);
      check(await c.page.evaluate(() => { const r = document.querySelector('.lb-row[data-id="open.steady"]'); return !!r && r.classList.contains('flip'); }), 'motion: a new find turns over');
      await c.go(BASE + PASS()); await sleep(100);
      check(await c.page.evaluate(() => !document.querySelector('.lb-row.flip')), 'motion: not again on the next visit');
      // precache: every Link Book file is in the cache
      const cached = await c.page.evaluate(async () => {
        await navigator.serviceWorker.ready; await new Promise((r) => setTimeout(r, 1500));
        const keys = await caches.keys(), files = ['js/link-book.js', 'js/link-book-art.js', 'js/link-book-ui.js', 'css/link-book.css', 'js/menu/icons.js'];
        const out = {};
        for (const f of files) { out[f] = false; for (const k of keys) { const m = await (await caches.open(k)).match(new URL('../' + f, location.href).href); if (m) out[f] = true; } }
        return out;
      }).catch((e) => ({ err: String(e) }));
      check(Object.values(cached).every((x) => x === true), 'offline: the Link Book files are precached: ' + JSON.stringify(cached));
      await c.context.close();
    }
  } catch (e) { failures++; console.log('FAIL exception ' + (e && e.stack || e)); }

  const outside = [...requested].filter((u) => !u.startsWith(ORIGIN) && !u.startsWith('data:') && !u.startsWith('blob:'));
  check(outside.length === 0, '0 outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
  server.kill();
  console.log('e2e-link10: ' + passes + ' pass, ' + failures + ' fail, ' + outside.length + ' outside requests');
  process.exit(failures ? 1 : 0);
})();
