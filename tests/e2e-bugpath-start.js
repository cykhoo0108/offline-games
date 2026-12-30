// Browser test (v1.295.0): Bug Path Starter help loaners and Pause while building (gamer review 2026-12-30 BUG-1, BUG-2).
// Dev-only, not shipped. A new save on Switchback: the start toast, the ring's Free loaner, the gold kept; a wave held
// while a menu is open (the tag shows), on again when it closes; the pause-menu switch (Off: the wave runs on, saved).
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] [E2E_PORTS=8700-8719] node tests/e2e-bugpath-start.js [outDir]
const path = require('path');
const fs = require('fs');
const net = require('net');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-bugpath-start');
const SUB = '/' + path.basename(ROOT) + '/';
let failures = 0, passes = 0;
function check(ok, msg) { if (ok) passes++; else failures++; if (!ok || process.env.E2E_VERBOSE) console.log((ok ? 'PASS ' : 'FAIL ') + msg); }
function free(port) { return new Promise((res) => { const s = net.createServer(); s.once('error', () => res(false)); s.listen(port, '127.0.0.1', () => s.close(() => res(true))); }); }
async function pickPort() {
  const [lo, hi] = (process.env.E2E_PORTS || '8700-8719').split('-').map(Number);
  for (let p = lo; p <= hi; p++) if (p !== 8765 && p !== 8000 && await free(p)) return p;
  throw new Error('no free port in ' + lo + '-' + hi);
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = await pickPort(), ORIGIN = `http://127.0.0.1:${PORT}/`, GAME = `http://127.0.0.1:${PORT}${SUB}games/bugpath/`;
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const outside = new Set(), errors = [];
  try {
    for (const W of [390, 320]) {
      const context = await browser.newContext({ viewport: { width: W, height: W === 320 ? 568 : 844 }, deviceScaleFactor: 2, colorScheme: 'light' });
      context.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('data:')) outside.add(u); });
      const page = await context.newPage();
      page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
      await page.goto(GAME); await page.waitForFunction(() => window.BugPath && BugPath.ui);
      // ---- Starter help: a new save, stage 1
      const st = await page.evaluate(() => {
        const U = BugPath.ui; U.setMode('pick'); U.begin(1);
        return { loan: U.s.loan, gold: U.s.gold, toast: document.getElementById('toast').textContent };
      });
      check(st.loan === 2 && /Starter help: your first 2 towers are free loaners/.test(st.toast), `${W}: a new save starts stage 1 with 2 loaners and says so (${JSON.stringify(st)})`);
      const sq = await page.evaluate(() => {
        const U = BugPath.ui, B = BugPath, s = U.s;
        for (let r = 0; r < s.rows; r++) for (let c = 0; c < s.cols; c++) {
          if (s.pathTiles[c + ',' + r] || !B.canBuild(s, c, r, null, 'pin')) continue;
          let adj = 0; for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (s.pathTiles[(c + dc) + ',' + (r + dr)]) adj++;
          if (adj) { window.BugPathUI.sel = { tile: 1, c, r }; window.BugPathUI.refresh(); return [c, r]; }
        }
        return null;
      });
      const ring = await page.evaluate(() => { const b = document.querySelector('#tmenu [data-k="pin"]'); return b ? { text: b.querySelector('.c').textContent, loan: b.classList.contains('loan'), label: b.getAttribute('aria-label') } : null; });
      check(sq && ring && ring.text === 'Free' && ring.loan && /free, a loaner/.test(ring.label), `${W}: the ring shows the Pin as Free (${JSON.stringify(ring)})`);
      await page.click('#tmenu [data-k="pin"]'); await page.waitForTimeout(150);
      const cap = await page.evaluate(() => document.querySelector('#tmenu .tm-cap').textContent);
      check(/free loaner/.test(cap), `${W}: the caption says it is a loaner (${cap.slice(0, 120)})`);
      await page.screenshot({ path: path.join(OUT, W + '-loaner-ring.png') });
      await page.click('#tmenu [data-k="pin"]'); await page.waitForTimeout(150);
      const after = await page.evaluate(() => { const s = BugPath.ui.s; return { gold: s.gold, loan: s.loan, towers: s.towers.length, isLoan: !!(s.towers[0] && s.towers[0].loan) }; });
      check(after.gold === st.gold && after.loan === 1 && after.towers === 1 && after.isLoan, `${W}: the Pin is built free, 1 loaner left (${JSON.stringify(after)})`);
      // ---- Pause while building: a wave, then a menu
      await page.evaluate(() => { const U = BugPath.ui; window.BugPathUI.sel = null; window.BugPathUI.refresh(); U.s.lives = 999; U.start(); });
      await page.waitForTimeout(900);
      const t0 = await page.evaluate(() => { const U = BugPath.ui, s = U.s, q = s.towers[0]; window.BugPathUI.sel = { tower: q, r: q.r }; window.BugPathUI.refresh(); return s.time; });
      await page.waitForTimeout(1200);
      const held = await page.evaluate(() => { const s = BugPath.ui.s; return { time: s.time, running: s.running, tag: !document.getElementById('holdtag').hidden, text: document.getElementById('holdtag').textContent, menu: !document.getElementById('tmenu').hidden }; });
      check(t0 > 0 && held.running && held.menu && held.tag && Math.abs(held.time - t0) < 0.2 && /Paused while you build/.test(held.text), `${W}: a tower card open mid-wave holds the wave and shows the tag (t0 ${t0}, ${JSON.stringify(held)})`);
      await page.screenshot({ path: path.join(OUT, W + '-hold.png') });
      await page.evaluate(() => { const U = BugPath.ui; window.BugPathUI.sel = null; window.BugPathUI.refresh(); });
      await page.waitForTimeout(900);
      const go = await page.evaluate(() => ({ time: BugPath.ui.s.time, tag: !document.getElementById('holdtag').hidden }));
      check(go.time > held.time + 0.3 && !go.tag, `${W}: closed, the wave runs again and the tag goes (${JSON.stringify(go)})`);
      if (W === 390) {
        // ---- the switch in the pause menu
        await page.evaluate(() => BugPath.ui.setMode('paused'));
        const sw = await page.evaluate(() => { const b = document.getElementById('holdp'); return { shown: !b.hidden, pressed: b.getAttribute('aria-pressed'), text: b.textContent }; });
        check(sw.shown && sw.pressed === 'true' && /On$/.test(sw.text), `the pause menu has Pause while building: On (${JSON.stringify(sw)})`);
        await page.click('#holdp');
        const off = await page.evaluate(() => ({ pressed: document.getElementById('holdp').getAttribute('aria-pressed'), text: document.getElementById('holdp').textContent, set: JSON.parse(localStorage.getItem('og.bugpath.settings') || '{}') }));
        check(off.pressed === 'false' && /Off$/.test(off.text) && off.set.hold === false, `a tap turns it Off and saves it (${JSON.stringify(off)})`);
        await page.evaluate(() => BugPath.ui.setMode('play'));
        const t1 = await page.evaluate(() => { const U = BugPath.ui, s = U.s, q = s.towers[0]; window.BugPathUI.sel = { tower: q, r: q.r }; window.BugPathUI.refresh(); return s.time; });
        await page.waitForTimeout(900);
        const run = await page.evaluate(() => ({ time: BugPath.ui.s.time, tag: !document.getElementById('holdtag').hidden }));
        check(run.time > t1 + 0.3 && !run.tag, `Off: the wave keeps going with a menu open (${t1} -> ${JSON.stringify(run)})`);
        await page.evaluate(() => { const U = BugPath.ui; window.BugPathUI.sel = null; window.BugPathUI.refresh(); U.setMode('paused'); });
        await page.click('#holdp'); await page.evaluate(() => BugPath.ui.setMode('play'));
      }
      await context.close();
    }
    // ---- an old save with a bought tree: fewer loaners; a Challenge-free Kitchen stage: none
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, colorScheme: 'light' });
    ctx.on('request', (r) => { const u = r.url(); if (!u.startsWith(ORIGIN) && !u.startsWith('data:')) outside.add(u); });
    await ctx.addInitScript(() => { const best = {}; for (let m = 1; m <= 30; m++) best[m] = { won: true, wave: 20, lives: 20 };
      localStorage.setItem('og.bugpath.v2', JSON.stringify({ v: 2, best, crumbs: 0, tree: {}, run: null, starBack: 1, mkBack: 1 })); });
    const p2 = await ctx.newPage(); p2.on('pageerror', (e) => errors.push(String(e)));
    await p2.goto(GAME); await p2.waitForFunction(() => window.BugPath && BugPath.ui);
    const w3 = await p2.evaluate(() => { const U = BugPath.ui; U.setMode('pick'); U.begin(11, U.s.kit && BugPath.ORDER.slice(0, BugPath.KIT)); return { map: U.s.map, loan: U.s.loan }; });
    check(w3.loan === 0, `a Kitchen stage has no loaners (${JSON.stringify(w3)})`);
    await ctx.close();
    check(!errors.length, `no page errors (${errors.slice(0, 3).join(' | ')})`);
    check(!outside.size, `no outside requests (${[...outside].slice(0, 3).join(', ')})`);
  } catch (e) { failures++; console.log('FAIL ' + (e && e.stack || e)); }
  await browser.close(); server.kill();
  console.log(`e2e-bugpath-start: ${passes} pass, ${failures} fail`);
  process.exit(failures ? 1 : 0);
})();
