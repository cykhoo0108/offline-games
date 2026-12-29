// Browser test for v1.269.0 Grid Zoom (js/grid-zoom.js, css/grid-zoom.css) in Sudoku, CalcuDoku, Futoshiki,
// Skyscrapers and Hidden Sums (review SUD-01, CAL-01, FUT-01, SKY-01, HID-02). Dev-only, not shipped.
// At 320 x 568 (light and dark): the Zoom shows when squares are under 44 px, the tip only under 34 px and only until a
// choice; zoomed squares are 44 px or more, the board keeps its place and size (the keys never move) and pans; arrow
// keys keep the selected square in view; the puzzle code is never cut; Simulate carries the button into its bar and
// Fill notes still works zoomed; the choice is kept per game across reloads. iPad landscape and roomy boards: no button.
// Run: NODE_PATH=<dir with node_modules/playwright> node tests/e2e-gridzoom.js [outDir]
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('./e2e-port');

const ROOT = path.join(__dirname, '..');
const OUT = process.argv[2] || path.join(process.env.KIROCREW_SCRATCH || ROOT, 'out-gridzoom');
const PORT = freePortSync();
const BASE = `http://127.0.0.1:${PORT}/${path.basename(ROOT)}/`;

// size: the #level value for the big board; tip: the tip shows at 320 x 568 (under 34 px, and since v1.275.1 only with
// room for it under the board: the number keys stay on the first screen). Sudoku, Futoshiki and Skyscrapers show it at 640.
const GAMES = [
  { id: 'sudoku', tip640: true, q: '?p=E-1', cell: '#board .cell', sel: '#board .cell.sel', tip: false, notes: true },
  { id: 'calcudoku', size: '7', cell: '#board .cell', sel: '#board .cell.sel', tip: false, notes: true },
  { id: 'futoshiki', tip640: true, size: '7', cell: '#board .cell', sel: '#board .cell.sel', tip: false, notes: true },
  { id: 'skyscrapers', tip640: true, size: '7', cell: '#board .cell', sel: '#board .cell.sel', tip: false, notes: true },
  { id: 'hidden', q: '?p=D4-00001', cell: '#sheet .box', sel: '#sheet .box.on', tip: true, notes: false }
];

let failures = 0, passes = 0;
function check(ok, msg) { console.log((ok ? 'PASS ' : 'FAIL ') + msg); if (ok) passes++; else failures++; }

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const srv = await startServer(path.dirname(ROOT), PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  const errors = [];
  async function open(G, w, h, scheme, ctx) {
    ctx = ctx || await browser.newContext({ viewport: { width: w, height: h }, hasTouch: true, colorScheme: scheme || 'light', serviceWorkers: 'block' });
    const p = await ctx.newPage();
    p.on('pageerror', (e) => errors.push(G.id + ': ' + e));
    p.on('dialog', (d) => d.accept());
    p.on('request', (r) => { if (!r.url().startsWith(`http://127.0.0.1:${PORT}/`) && !r.url().startsWith('data:')) errors.push(G.id + ': outside request ' + r.url()); });
    await p.goto(BASE + 'games/' + G.id + '/' + (G.q || ''));
    await p.waitForSelector('.gz-btn', { state: 'attached' });
    if (G.size) { await p.selectOption('#level', G.size); await p.waitForTimeout(150); }
    await p.evaluate(() => { const r = document.getElementById('resume'); if (r && !document.getElementById('pause-ov').hidden) r.click(); });
    return { p, ctx };
  }
  const look = (p, G) => p.evaluate((G) => {
    const box = (s) => { const e = document.querySelector(s); if (!e) return null; const b = e.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height, r: b.right, b: b.bottom }; };
    const btn = document.querySelector('.gz-btn'), tip = document.querySelector('.gz-tip'), view = document.querySelector('.gz-view');
    const code = document.getElementById('code');
    return { cell: box(G.cell), view: box('.gz-view'), tipBox: tip && !tip.hidden && getComputedStyle(tip).visibility !== 'hidden' ? box('.gz-tip') : null, pad: box('#pad'), undo: box('#undo'), sel: box(G.sel),
      shown: !!btn && !btn.hidden && btn.offsetParent !== null, pressed: btn && btn.getAttribute('aria-pressed'),
      inBar: !!btn && !!btn.closest('#sim-bar'), tip: !!tip && !tip.hidden && getComputedStyle(tip).visibility !== 'hidden', on: view.classList.contains('gz-on'),
      sx: view.scrollLeft, sy: view.scrollTop, codeCut: code.scrollWidth > code.clientWidth + 1 || code.getBoundingClientRect().right > code.parentNode.getBoundingClientRect().right + 1,
      docW: document.documentElement.scrollWidth };
  }, G);

  try {
    for (const scheme of ['light', 'dark']) {
      for (const G of GAMES) {
        const tag = `${G.id} ${scheme} 320`;
        const { p, ctx } = await open(G, 320, 568, scheme);
        const a = await look(p, G);
        check(a.shown && a.pressed === 'false' && !a.on && a.cell.w < 44, `${tag}: Zoom shows, off, squares ${a.cell.w.toFixed(1)} px`);
        check(a.tip === G.tip, `${tag}: tip ${G.tip ? 'suggests Zoom (under 34 px)' : 'stays away (34 px or more, or no room under the board)'}`);
        // v1.275.1: the tip sits under the board (never over a square) and off the number keys.
        if (a.tipBox) check(a.tipBox.y >= a.view.b && (a.pad.b <= a.tipBox.y || a.pad.y >= a.tipBox.b),
          `${tag}: the tip sits under the board, off the squares and the keys (tip ${a.tipBox.y.toFixed(0)}-${a.tipBox.b.toFixed(0)}, board bottom ${a.view.b.toFixed(0)}, keys ${a.pad.y.toFixed(0)}-${a.pad.b.toFixed(0)})`);
        check(!a.codeCut && a.docW <= 320, `${tag}: puzzle code fits and the page is no wider than 320`);
        await p.click('.gz-btn');
        const b = await look(p, G);
        check(b.on && b.pressed === 'true' && b.cell.w >= 44 && b.cell.h >= 44, `${tag}: zoomed squares ${b.cell.w.toFixed(1)} x ${b.cell.h.toFixed(1)} px`);
        check(Math.abs(b.view.w - a.view.w) < 1 && Math.abs(b.view.h - a.view.h) < 1 && Math.abs(b.pad.y - a.pad.y) < 1 && Math.abs(b.undo.y - a.undo.y) < 1 && b.docW <= 320,
          `${tag}: the board keeps its place (${Math.round(b.view.w)} x ${Math.round(b.view.h)}); keys and tools do not move`);
        check(!b.tip, `${tag}: the tip goes once Zoom is chosen`);
        // Pan: the view scrolls (a finger drag or two fingers pan it natively).
        const pan = await p.evaluate(() => { const v = document.querySelector('.gz-view'); v.scrollLeft = 9999; v.scrollTop = 9999; return [v.scrollLeft, v.scrollTop, v.scrollWidth > v.clientWidth]; });
        check(pan[2] && pan[0] > 0, `${tag}: the zoomed board pans (${pan[0]}, ${pan[1]} px)`);
        // Keys: arrows to the far corner and back; the selected square stays in view (Hidden Sums' top row sits right).
        await p.evaluate((G) => { const c = document.querySelector(G.cell); c.click(); }, G);
        for (let i = 0; i < 9; i++) await p.keyboard.press('ArrowRight');
        for (let i = 0; i < 9; i++) await p.keyboard.press('ArrowDown');
        await p.waitForTimeout(900);   // a smooth scroll ends
        let c = await look(p, G);
        const inView = (c) => c.sel && c.sel.x >= c.view.x - 1 && c.sel.r <= c.view.r + 1 && c.sel.y >= c.view.y - 1 && c.sel.b <= c.view.b + 1;
        check(inView(c), `${tag}: arrow keys to the far corner keep the selected square in view`);
        for (let i = 0; i < 9; i++) await p.keyboard.press('ArrowLeft');
        for (let i = 0; i < 9; i++) await p.keyboard.press('ArrowUp');
        await p.waitForTimeout(900);   // a smooth scroll ends
        c = await look(p, G);
        check(inView(c) && (G.id === 'hidden' || c.sx < pan[0]), `${tag}: and back to the first corner (scroll ${c.sx}, ${c.sy})`);
        // Simulate: the button rides in the bar, the board stays zoomed; Fill notes (More) works zoomed.
        await p.click('#sim-go');
        c = await look(p, G);
        check(c.inBar && c.shown && c.on && c.cell.w >= 44, `${tag}: Simulate keeps the zoom; the Zoom button is in the Simulating bar`);
        if (G.notes && scheme === 'light') {
          await p.click('#more-btn');
          await p.click('#sim-fill');
          await p.waitForTimeout(100);
          const n = await p.locator(`${G.cell} .notes`).count();
          check(n > 0 && (await look(p, G)).on, `${tag}: Fill notes works while zoomed (${n} squares)`);
        }
        await p.click('.gz-btn');
        c = await look(p, G);
        check(!c.on && c.pressed === 'false' && c.inBar, `${tag}: Zoom out from the Simulating bar`);
        await p.click('.gz-btn');
        await p.click('#sim-reset');
        await p.click('#sim-submit').catch(() => {});
        await p.waitForTimeout(150);
        c = await look(p, G);
        check(!c.inBar && c.shown, `${tag}: after Simulate the button is back by the timer`);
        if (scheme === 'light') await p.screenshot({ path: path.join(OUT, `${G.id}-${scheme}-320-zoom.png`) });
        // Kept per game: reload is zoomed, no tip.
        await p.reload();
        await p.waitForSelector('.gz-btn', { state: 'attached' });
        await p.evaluate(() => { const r = document.getElementById('resume'); if (r && !document.getElementById('pause-ov').hidden) r.click(); });
        c = await look(p, G);
        check(c.on && !c.tip && c.cell.w >= 44, `${tag}: the choice is kept after a reload`);
        await ctx.close();
      }
    }
    // v1.275.1 the tip at 320 x 640: a line under the board, off the squares, the keys still on the first screen; a tap
    // on the board closes it and keeps its room (the keys do not jump), and so does Zoom.
    for (const G of GAMES.filter((g) => g.tip640)) {
      const { p, ctx } = await open(G, 320, 640);
      const a = await look(p, G);
      check(a.tip && a.tipBox && a.tipBox.y >= a.view.b && a.pad.y >= a.tipBox.b && a.pad.b <= 641,
        `${G.id} 320 x 640: the tip is under the board and the keys stay on screen (tip ${a.tipBox ? a.tipBox.y.toFixed(0) + '-' + a.tipBox.b.toFixed(0) : '-'}, board bottom ${a.view.b.toFixed(0)}, keys ${a.pad.y.toFixed(0)}-${a.pad.b.toFixed(0)})`);
      const hit = await p.evaluate((G) => { const c = document.querySelector(G.cell), r = c.getBoundingClientRect(); const e = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!e && !!e.closest(G.cell.split(' ').pop()); }, G);
      check(hit, `${G.id} 320 x 640: the first square takes a tap`);
      await p.click(G.cell);
      const b = await look(p, G);
      check(!b.tip && Math.abs(b.pad.y - a.pad.y) < 1 && Math.abs(b.undo.y - a.undo.y) < 1, `${G.id} 320 x 640: a tap on the board closes the tip, the keys do not move`);
      await p.click('.gz-btn');
      const c = await look(p, G);
      check(c.on && Math.abs(c.pad.y - a.pad.y) < 1, `${G.id} 320 x 640: Zoom after the tip, the keys still do not move`);
      await ctx.close();
    }
    // "No thanks": the tip goes and stays gone; Zoom stays off.
    {
      const G = GAMES[2];
      const { p, ctx } = await open(G, 320, 640);
      await p.click('.gz-tip .gz-no');
      let c = await look(p, G);
      check(!c.tip && !c.on && c.shown, 'futoshiki: No thanks closes the tip, Zoom stays off and still offered');
      await p.reload();
      await p.waitForSelector('.gz-btn', { state: 'attached' });
      c = await look(p, G);
      check(!c.tip && !c.on, 'futoshiki: after No thanks no tip on reload');
      await ctx.close();
    }
    // Room enough: no button (iPad landscape, a 4 x 4 board on a phone).
    for (const G of GAMES) {
      const { p, ctx } = await open(G, 1024, 768);
      const c = await look(p, G);
      check(!c.shown && !c.tip && !c.on && c.cell.w >= 44, `${G.id} iPad landscape: squares ${c.cell.w.toFixed(1)} px, no Zoom`);
      await ctx.close();
    }
    {
      const G = Object.assign({}, GAMES[2], { size: '4' });
      const { p, ctx } = await open(G, 320, 568);
      const c = await look(p, G);
      check(!c.shown && !c.tip, `futoshiki 4 x 4 at 320: squares ${c.cell.w.toFixed(1)} px, no Zoom`);
      await ctx.close();
    }
    // Reduced motion: the selected square jumps into view (no smooth scroll), the tip does not slide in.
    {
      const G = GAMES[0];
      const ctx = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, reducedMotion: 'reduce', serviceWorkers: 'block' });
      const { p } = await open(G, 320, 568, 'light', ctx);
      const anim = await p.evaluate(() => getComputedStyle(document.querySelector('.gz-tip')).animationName);
      await p.click('.gz-btn');
      await p.evaluate((G) => document.querySelector(G.cell).click(), G);
      for (let i = 0; i < 8; i++) await p.keyboard.press('ArrowRight');
      const sx = await p.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(document.querySelector('.gz-view').scrollLeft)))));
      check(anim === 'none' && sx > 0, `sudoku reduced motion: no tip animation, the view jumps at once (scroll ${sx})`);
      await ctx.close();
    }
  } finally {
    await browser.close();
    srv.kill();
  }
  check(errors.length === 0, 'no page errors, no outside requests' + (errors.length ? ': ' + errors.slice(0, 5).join(' | ') : ''));
  console.log(`e2e-gridzoom: ${failures ? failures + ' fail' : 'all passed'} (${passes} checks)`);
  process.exit(failures ? 1 : 0);
})();
