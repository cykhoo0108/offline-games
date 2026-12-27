// Browser test for Bug Path's progress at a glance (design offline-apps-design/bugpath-progress). Dev-only.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8640-8659] node tests/e2e-bugpath-progress.js [outDir] [shotsDir]
// World cards: Stages, Swarm, Challenges rows with segments and n/5, "win stage 5" while Swarm is shut, a crown on a
// done world (the Desk here) and none elsewhere; the card's label says the counts. World map: a tick on each won stage
// and none on others, a star pill only under won stages, the stage and challenge chips. 390 x 844 and 320 x 568, light,
// no page side-scroll, the rows fit the card; offline, no outside requests, no script errors.
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-bugpath-progress');
const SHOTS = process.argv[3] || OUT;
const SUB = '/' + path.basename(ROOT) + '/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function free(port) { return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); }); }
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8640-8659').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}
(async () => {
  fs.mkdirSync(OUT, { recursive: true }); fs.mkdirSync(SHOTS, { recursive: true });
  const PORT = await pickPort(), ORIGIN = `http://127.0.0.1:${PORT}/`, GAME = `http://127.0.0.1:${PORT}${SUB}games/bugpath/`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  try {
    for (const [W, Ht] of [[390, 844], [320, 568]]) {
      const tag = W + 'x' + Ht;
      const context = await browser.newContext({ viewport: { width: W, height: Ht }, deviceScaleFactor: 2, hasTouch: true, colorScheme: 'light', reducedMotion: 'reduce' });
      context.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('data:')) outside.add(u); });
      // The Desk all done (15 stars, Swarm on all 5, 5 gold flags); the Garden: 1-3 won (20, 12, 3 lives), 4-5 not, one silver flag
      await context.addInitScript(() => {
        if (localStorage.getItem('og.bugpath.v2')) return;
        const L = { 1: 20, 2: 20, 3: 20, 4: 20, 5: 20, 6: 20, 7: 12, 8: 3 }, best = {};
        Object.keys(L).forEach((m) => { best[m] = { won: true, wave: 99, lives: L[m] }; });
        const chal = { 1: { f: 2, l: 0 }, 2: { f: 2, l: 0 }, 3: { f: 2, l: 0 }, 4: { f: 2, l: 0 }, 5: { f: 2, l: 0 }, 6: { f: 1, l: 0 } };
        localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, mkBack: 1, mk: { 1: 3, 2: 1, 3: 2, 4: 1, 5: 5, 6: 2 }, chal, hs: 7 }));
      });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(GAME); await page.waitForSelector('.wmap:not([hidden]) .walker', { state: 'attached' }); await page.waitForTimeout(400);
      // the Garden's map: ticks and pills on 1-3 only, chips 3/5 and 1/5
      const M = await page.evaluate(() => {
        const sec = document.querySelector('.wmap:not([hidden])'), b = [...sec.querySelectorAll('.stg')];
        return { w: +sec.dataset.w, tick: b.map((e) => !!e.querySelector('.stok')), pill: b.map((e) => e.querySelector('.s.stars') ? e.querySelectorAll('.s.stars i.on').length : -1),
          chips: [...sec.querySelectorAll('.mrow .pchip')].map((e) => e.textContent.trim()), labels: [...sec.querySelectorAll('.mrow .pchip')].map((e) => e.getAttribute('aria-label')),
          wide: document.documentElement.scrollWidth <= innerWidth };
      });
      check(M.w === 2, `${tag}: opens on the Garden (${M.w})`);
      check(M.tick.join() === 'true,true,true,false,false', `${tag}: a tick on each won stage only (${M.tick})`);
      check(M.pill.join() === '3,2,1,-1,-1', `${tag}: a star pill only under won stages, its gold stars (${M.pill})`);
      check(M.chips.join('|') === '\u2713 3/5|1/5', `${tag}: map chips: stages won, challenges won (${M.chips.join('|')})`);
      check(M.labels[0] === '3 of 5 stages won' && M.labels[1] === '1 of 5 challenges won', `${tag}: map chips say what they count`);
      check(M.wide, `${tag}: map: no page side-scroll`);
      await page.screenshot({ path: path.join(SHOTS, `progress-map-${tag}.png`) });
      // Worlds
      await page.click('.wmap:not([hidden]) .wback'); await page.waitForTimeout(500);
      const C = await page.evaluate(() => {
        const out = {};
        document.querySelectorAll('.wcar .world').forEach((c) => {
          const rows = c.querySelector('.wprog'), id = +c.dataset.w;
          out[id] = { done: c.classList.contains('done'), crown: !!c.querySelector('.wcrown'), label: c.getAttribute('aria-label'),
            counts: rows ? [...rows.querySelectorAll('.pc')].map((e) => e.textContent) : null, off: rows ? [...rows.querySelectorAll('.poff')].map((e) => e.textContent) : null,
            seg: rows ? [...rows.querySelectorAll('.pseg')].map((s) => [...s.querySelectorAll('i')].map((i) => i.className || '-').join(' ')) : null,
            fit: rows ? [...rows.children].every((e) => { const r = e.getBoundingClientRect(), cr = c.getBoundingClientRect(); return r.left >= cr.left - 0.5 && r.right <= cr.right + 0.5; }) : true };
        });
        return { cards: out, wide: document.documentElement.scrollWidth <= innerWidth };
      });
      const D = C.cards[1], G = C.cards[2];
      check(D && D.done && D.crown, `${tag}: the Desk (all done) has the crown and the gold edge`);
      check(D && D.counts.join() === '5/5,5/5,5/5' && D.seg[2] === 'gd gd gd gd gd', `${tag}: Desk rows 5/5, 5/5, 5/5, gold flags (${D && D.counts})`);
      check(D && /all done/.test(D.label), `${tag}: the Desk's label says all done`);
      check(G && !G.done && !G.crown, `${tag}: the Garden has no crown`);
      check(G && G.counts.join() === '3/5,1/5' && G.off.join() === 'win stage 5', `${tag}: Garden: stages 3/5, Swarm shut, challenges 1/5 (${G && G.counts} ${G && G.off})`);
      check(G && G.seg[0] === 'on on on - -' && G.seg[1] === 'sv - - - -', `${tag}: Garden segments by stage (${G && G.seg})`);
      check(G && /3 of 5 stages won, Swarm opens after stage 5, 1 of 5 challenges won \(0 gold\)/.test(G.label), `${tag}: Garden label says the counts (${G && G.label})`);
      check(Object.keys(C.cards).filter((k) => C.cards[k].counts).length === 2 && Object.values(C.cards).every((c) => c.fit), `${tag}: rows on the 2 open cards only, inside the card (${JSON.stringify(Object.keys(C.cards).map((k) => [k, !!C.cards[k].counts, C.cards[k].fit]))})`);
      check(C.wide, `${tag}: Worlds: no page side-scroll`);
      await page.screenshot({ path: path.join(SHOTS, `progress-worlds-${tag}.png`) });
      await page.evaluate(() => { const c = document.querySelector('.wcar .world[data-w="1"]'); c.scrollIntoView({ inline: 'center', block: 'nearest' }); });
      await page.waitForTimeout(300); await page.screenshot({ path: path.join(SHOTS, `progress-crown-${tag}.png`) });
      await context.close();
    }
  } catch (e) { failures++; console.log('FAIL exception ' + (e && e.stack || e)); }
  await browser.close(); server.kill();
  check(outside.size === 0, 'no outside requests' + (outside.size ? ': ' + [...outside].join(' ') : ''));
  check(errors.length === 0, 'no script errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  console.log(`e2e-bugpath-progress: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
