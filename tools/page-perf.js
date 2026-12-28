// Page load numbers for a few pages, as a first-time visitor on a slow phone (critic 2026-12-29, CTO point 4).
// No service worker (blocked), CPU 6x slower, 1.6 Mbit down, 150 ms latency. A local server on 127.0.0.1, no gzip.
//   NODE_PATH=<dir>/node_modules node tools/page-perf.js [--fast] [runs=3] [page ...]
// Prints, per page, the median of the runs: requests, bytes, script tags run before playable, first paint (FP, ms),
// first contentful paint (FCP), playable (the page's own ready element is in the DOM and a frame has painted after it),
// and load (every script, meta included, has run). Also counts CSP violations and outside requests.
const path = require('path');
const { spawn } = require('child_process');
const { chromium } = require('playwright');

const ROOT = path.join(__dirname, '..');
const PAGES = {
  home: { url: '', ready: 'a.card' },
  sudoku: { url: 'games/sudoku/', ready: '.cell' },
  codewords: { url: 'games/codewords/', ready: '.sq' },
  dice: { url: 'games/dice/', ready: '#cover.on' },
};

function median(a) { const s = a.slice().sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; }

let FAST = false;   // --fast: no network limit (a phone with the app cached), CPU 6x only
async function one(browser, base, pg) {
  const ctx = await browser.newContext({ serviceWorkers: 'block', viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (!FAST) await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  let reqs = 0, bytes = 0, outside = 0, csp = 0;
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; });
  page.on('request', (r) => { reqs++; if (!r.url().startsWith(base)) outside++; });
  page.on('console', (m) => { if (/Content.Security.Policy/i.test(m.text())) csp++; });
  await page.addInitScript((sel) => {
    window.__ready = 0;
    const mo = new MutationObserver(() => {
      if (window.__ready || !document.querySelector(sel)) return;
      window.__ready = -1;
      requestAnimationFrame(() => setTimeout(() => { window.__ready = performance.now(); }, 0));
      mo.disconnect();
    });
    mo.observe(document, { childList: true, subtree: true, attributes: true });
  }, pg.ready);
  await page.goto(base + pg.url, { waitUntil: 'load', timeout: 120000 });
  await page.waitForFunction(() => window.__ready > 0, null, { timeout: 60000 });
  await page.waitForTimeout(300);
  const t = await page.evaluate(() => {
    const p = {}; performance.getEntriesByType('paint').forEach((e) => { p[e.name] = e.startTime; });
    const n = performance.getEntriesByType('navigation')[0];
    return { fp: p['first-paint'], fcp: p['first-contentful-paint'], ready: window.__ready, load: n.loadEventEnd,
      tags: document.querySelectorAll('script[src]').length };
  });
  await ctx.close();
  return Object.assign(t, { reqs, bytes, outside, csp });
}

(async () => {
  const args = process.argv.slice(2).filter((a) => !(a === '--fast' && (FAST = true)));
  const runs = /^\d+$/.test(args[0] || '') ? +args.shift() : 3;
  const names = args.length ? args : Object.keys(PAGES);
  const port = 20000 + Math.floor(Math.random() * 20000);
  const server = spawn('python3', ['-m', 'http.server', String(port), '--bind', '127.0.0.1', '--directory', ROOT], { stdio: 'ignore' });
  await new Promise((r) => setTimeout(r, 800));
  const base = 'http://127.0.0.1:' + port + '/';
  const browser = await chromium.launch();
  try {
    console.log('page        reqs   KB  tags    FP   FCP  playable  load  csp outside');
    for (const n of names) {
      const all = [];
      for (let i = 0; i < runs; i++) all.push(await one(browser, base, PAGES[n]));
      const m = (k) => Math.round(median(all.map((x) => x[k] || 0)));
      console.log(n.padEnd(10), String(m('reqs')).padStart(5), String(Math.round(m('bytes') / 1024)).padStart(5),
        String(m('tags')).padStart(5), String(m('fp')).padStart(5), String(m('fcp')).padStart(5),
        String(m('ready')).padStart(9), String(m('load')).padStart(5), String(m('csp')).padStart(4), String(m('outside')).padStart(7));
    }
  } finally { await browser.close(); server.kill(); }
})();
