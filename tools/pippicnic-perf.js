#!/usr/bin/env node
// Pip Picnic frame time on big boards (v4 column queue). Dev-only, not shipped. Headless Chromium at 390 x 844,
// pixel ratio 2, CPU slowed 4x (a mid phone). For each level it taps the stored winning line (a column per tap), a
// tap every 0.5 s while the ants walk, and records the time between animation frames. Prints median, 95th
// percentile and worst frame, and the share of frames over 20 ms. Screenshots of each level mid-run go to the out
// dir. LEVEL_IDS=1,12,24 limits the run to those levels.
// Run: NODE_PATH=<dir with node_modules/playwright> [E2E_CHROME=<chromium>] node tools/pippicnic-perf.js [outDir] [rate]
'use strict';
const path = require('path');
const fs = require('fs');
const { chromium } = require('playwright');
const { freePortSync, startServer } = require('../tests/e2e-port');
const G = require('../games/pippicnic/logic/grid.js');
const LEVELS = require('../games/pippicnic/data/levels.js');
const ROOT = path.join(__dirname, '..'), OUT = process.argv[2] || path.join(ROOT, 'tests', 'out-pippicnic-perf'), RATE = +(process.argv[3] || 4);
const ONLY = process.env.LEVEL_IDS ? process.env.LEVEL_IDS.split(',').map(Number) : null;

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const PORT = freePortSync(), server = await startServer(ROOT, PORT);
  const browser = await chromium.launch(process.env.E2E_CHROME ? { executablePath: process.env.E2E_CHROME } : {});
  try {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
    const page = await ctx.newPage();
    await page.goto(`http://127.0.0.1:${PORT}/games/pippicnic/`);
    await page.waitForSelector('#tray .gt');
    const cdp = await ctx.newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: RATE });
    console.log(`| # | Level | Board | Blocks | Tiles | Cell px | Median ms | p95 ms | Worst ms | > 20 ms |`);
    console.log('|---|---|---|---|---|---|---|---|---|---|');
    for (const L of LEVELS) {
      if (ONLY && !ONLY.includes(L.id)) continue;
      await page.evaluate((id) => PicnicUI.start(id), L.id);
      await page.waitForTimeout(300);
      await page.evaluate(() => { window.__ft = []; let last = 0; window.__on = true;
        const f = (t) => { if (last) window.__ft.push(t - last); last = t; if (window.__on) requestAnimationFrame(f); }; requestAnimationFrame(f); });
      const line = L.line;
      let shot = false;
      for (let n = 0; n < line.length; n++) {
        await page.locator(`#tray .gt[data-col="${line[n]}"]`).click();
        await page.waitForTimeout(500);
        if (!shot && n === Math.floor(line.length / 3)) { await page.screenshot({ path: path.join(OUT, `big-l${L.id}.png`) }); shot = true; }
      }
      await page.waitForFunction(() => !PicnicUI.busy(), null, { timeout: 30000 }).catch(() => {});
      const ft = await page.evaluate(() => { window.__on = false; return window.__ft; });
      const cell = await page.evaluate(() => { const r = document.getElementById('wrap').getBoundingClientRect(), L = PicnicUI.level(); return Math.floor(Math.min(r.width / (L.rows[0].length + 2), r.height / (L.rows.length + 3.3))); });
      const s = ft.slice().sort((a, b) => a - b), q = (p) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
      const blocks = L.rows.join('').replace(/\./g, '').length, tiles = G.parse(L.tray).cards.filter((c) => c && !c.x).length;
      const mode = await page.evaluate(() => PicnicUI.mode());
      console.log(`| ${L.id} | ${L.name} | ${L.rows[0].length}x${L.rows.length} | ${blocks} | ${tiles} | ${cell} | ${q(0.5).toFixed(1)} | ${q(0.95).toFixed(1)} | ${s[s.length - 1].toFixed(1)} | ${(100 * s.filter((x) => x > 20).length / s.length).toFixed(1)}% | ${mode}`);
    }
    await ctx.close();
  } finally {
    await browser.close();
    server.kill();
  }
})();
