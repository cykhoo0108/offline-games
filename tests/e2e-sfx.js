// Browser test for v1.253.0 sound effects (js/sfx.js): Configuration > Sound effects and Volume (44 px, saved,
// light and dark, 390 and 320), off = no AudioContext in a game, on = sound after the first tap, and a few game
// moves that play sounds with no error. Dev-only, not shipped.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tests/e2e-sfx.js
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const PORT = require('./e2e-port').freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;
let failures = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (!ok) failures++; }
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// Counts AudioContexts and the sounds started on them (wraps the real ones, so sound still runs).
function spy() {
  window.__snd = { made: 0, starts: 0 };
  const AC = window.AudioContext;
  if (!AC) return;
  window.AudioContext = class extends AC { constructor(o) { super(o); window.__snd.made++; } };
  for (const P of [OscillatorNode.prototype, AudioBufferSourceNode.prototype]) {
    const st = P.start; P.start = function () { window.__snd.starts++; return st.apply(this, arguments); };
  }
}

(async () => {
  const server = spawn('python3', ['-m', 'http.server', String(PORT), '--bind', '127.0.0.1', '--directory', path.dirname(ROOT)], { stdio: 'ignore' });
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [], outside = [];
  try {
    await sleep(700);
    const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, serviceWorkers: 'block' });
    await context.addInitScript(spy);
    context.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${PORT}/`) && !r.url().startsWith('data:')) outside.push(r.url()); });
    const page = await context.newPage();
    page.on('pageerror', (e) => errors.push(String(e)));
    page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
    const snd = () => page.evaluate(() => window.__snd);
    for (let i = 0; i < 20; i++) { const r = await page.goto(BASE).catch(() => null); if (r && r.ok()) break; await sleep(250); }

    // ---- Configuration ----
    await page.waitForSelector('#sx-toggle', { state: 'attached' });
    check(await page.getAttribute('#sx-toggle', 'aria-pressed') === 'true', 'Sound effects is on by default');
    check((await snd()).made === 0, 'no AudioContext before a tap');
    for (const [w, h] of [[390, 844], [320, 568]]) for (const th of ['light', 'dark']) {
      await page.setViewportSize({ width: w, height: h });
      await page.evaluate((t) => { localStorage.setItem('og.theme.v1', t); document.documentElement.setAttribute('data-theme', t); }, th);
      if (!(await page.evaluate(() => document.getElementById('cfg-sheet').open))) { await page.click('#menu-open'); await page.click('#m-cfg'); }
      await page.waitForSelector('#cfg-sheet[open]');
      await page.locator('#sx-toggle').scrollIntoViewIfNeeded();
      const m = await page.evaluate(() => {
        const b = document.getElementById('sx-toggle').getBoundingClientRect(), v = document.getElementById('sx-vol').getBoundingClientRect();
        const lab = getComputedStyle(document.querySelector('.sx-vol span')).fontSize, sh = document.getElementById('cfg-sheet').getBoundingClientRect();
        return { bh: b.height, vh: v.height, vw: v.width, fs: parseFloat(lab), inside: v.right <= sh.right + 0.5 && b.left >= sh.left - 0.5 };
      });
      check(m.bh >= 44 && m.vh >= 44 && m.vw >= 80 && m.fs >= 12 && m.inside, `${w} ${th}: switch ${m.bh} px, slider ${m.vh} x ${Math.round(m.vw)} px, label ${m.fs} px, inside the sheet`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    check((await snd()).made === 1, 'the first tap made one AudioContext');
    await page.fill('#sx-vol', '40');
    await page.dispatchEvent('#sx-vol', 'change');
    await page.click('#sx-toggle');
    let saved = await page.evaluate(() => JSON.parse(localStorage.getItem('og.sfx.v1')));
    check(saved && saved.on === false && saved.vol === 0.4, 'off and volume 40 are saved (og.sfx.v1)');
    check(await page.isDisabled('#sx-vol'), 'volume is greyed out while sound is off');

    // ---- off: a game makes no AudioContext ----
    await page.goto(BASE + 'games/sudoku/');
    await page.waitForSelector('#board', { state: 'attached' }); await sleep(300);
    await page.mouse.click(200, 300); await page.keyboard.press('5');
    await sleep(200);
    let s = await snd();
    check(s.made === 0 && s.starts === 0, 'Sound off: Sudoku makes no AudioContext and plays nothing');
    check(await page.evaluate(() => window.SFX && SFX.play('win') === false), 'Sound off: SFX.play is false');

    // ---- on: sound after the first tap, in each game ----
    await page.evaluate(() => localStorage.setItem('og.sfx.v1', JSON.stringify({ on: true, vol: 0.4 })));
    for (const g of ['sudoku', 'klondike', 'dice', 'bugpath', 'pipswap', 'pipparade']) {
      await page.goto(BASE + 'games/' + g + '/');
      await page.waitForLoadState('load'); await sleep(300);
      check((await snd()).made === 0, g + ': no AudioContext before a tap');
      await page.mouse.click(5, 300);
      await sleep(100);
      const r = await page.evaluate(() => { const ok = ['tap', 'hit', 'win', 'match'].map((n) => SFX.play(n, { combo: 2 })); return { ok, state: SFX.state() }; });
      s = await snd();
      check(s.made === 1 && r.state === 'running' && r.ok.every(Boolean) && s.starts > 0, `${g}: the first tap starts sound (${s.starts} notes)`);
    }
    // Bug Path: a wave plays shots, squishes and the wave-held chime; shots stay rate-limited
    await page.goto(BASE + 'games/bugpath/');
    await page.waitForSelector('#board', { state: 'attached' }); await sleep(300);
    await page.mouse.click(5, 300); await sleep(100);
    const bp = await page.evaluate(() => {
      const log = {}, play = SFX.play; let t = 0;
      SFX.play = function (n, o) { const t0 = performance.now(), ok = play(n, o); t += performance.now() - t0; if (ok) log[n] = (log[n] || 0) + 1; return ok; };
      const U = BugPath.ui; U.begin(1, ['pin']); const mode = U.mode;
      const s = U.s; s.gold = 999;
      let built = 0;
      for (let c = 0; c < 12 && built < 4; c++) for (let r = 0; r < 12 && built < 4; r++) if (BugPath.build(s, 'pin', c, r)) built++;
      U.start();
      const t1 = Date.now();
      for (let i = 0; i < 6000 && s.running; i++) U.step(1);
      return { log, built, ms: Date.now() - t1, sndMs: t, running: s.running, mode, wave: s.wave };
    });
    check(bp.built > 0 && bp.log.shoot >= 1 && bp.log.squish >= 1 && bp.log.clear === 1 && !bp.running,
      `Bug Path wave ${bp.wave} (${bp.mode}): ${JSON.stringify(bp.log)}, ${bp.built} towers, sounds took ${bp.sndMs.toFixed(1)} ms of ${bp.ms} ms`);
    check(bp.sndMs < 50, 'Bug Path: all the sound calls of a wave cost under 50 ms');
    // Klondike: D turns the stock and plays its flip (a fresh deal: the visit above left a paused one)
    await page.evaluate(() => localStorage.removeItem('og.klondike.v1'));
    await page.goto(BASE + 'games/klondike/');
    await page.waitForSelector('.slot.stock', { state: 'attached' }); await sleep(300);
    await page.mouse.click(5, 300); await sleep(100);
    const n0 = (await snd()).starts;
    await page.keyboard.press('d'); await sleep(300);
    check((await snd()).starts > n0, 'Klondike: turning the stock plays a sound');
    // a hidden page plays nothing
    const hid = await page.evaluate(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); return SFX.play('win'); });
    check(hid === false, 'a hidden page plays nothing');
    await context.close();
  } finally {
    await browser.close(); server.kill();
  }
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  check(outside.length === 0, 'no outside requests' + (outside.length ? ': ' + outside.slice(0, 3).join(' ') : ''));
  console.log(failures ? `e2e-sfx: ${failures} FAIL` : 'e2e-sfx: all PASS');
  process.exit(failures ? 1 : 0);
})();
